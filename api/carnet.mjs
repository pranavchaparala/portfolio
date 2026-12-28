/* GET /api/carnet: what was last watched (Letterboxd) and played (Apple Music).
   Anything not configured, or failing, is left out and the page keeps its own text.
   Settings come from environment variables; see CARNET.md. */
import { sign } from 'node:crypto';
import { readFileSync } from 'node:fs';

const APPLE = 'https://api.music.apple.com/v1/me';
const b64 = (x) => Buffer.from(JSON.stringify(x)).toString('base64url');

/** Apple's "developer token": a short-lived JWT signed with your MusicKit key. */
export function developerToken(env = process.env, now = Math.floor(Date.now() / 1000)) {
  const { APPLE_TEAM_ID: team, APPLE_KEY_ID: kid } = env;
  const key = env.APPLE_PRIVATE_KEY?.replace(/\\n/g, '\n')
    || (env.APPLE_PRIVATE_KEY_PATH && readFileSync(env.APPLE_PRIVATE_KEY_PATH, 'utf8'));
  if (!team || !kid || !key) return null;
  const body = `${b64({ alg: 'ES256', kid })}.${b64({ iss: team, iat: now, exp: now + 3600 })}`;
  return `${body}.${sign('sha256', Buffer.from(body), { key, dsaEncoding: 'ieee-p1363' }).toString('base64url')}`;
}

const decode = (s) => s
  .replace(/<!\[CDATA\[|\]\]>/g, '')
  .replace(/&#x([\da-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
  .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
  .replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
  .trim();

/** Diary entries in a Letterboxd feed, newest first (lists have no film title). */
export function films(xml) {
  const found = [];
  for (const [, item] of xml.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
    const tag = (name) => decode(item.match(new RegExp(`<${name}>([\\s\\S]*?)</${name}>`))?.[1] || '');
    const title = tag('letterboxd:filmTitle');
    if (!title) continue;
    const rating = +tag('letterboxd:memberRating');
    const stars = rating ? '★'.repeat(Math.floor(rating)) + (rating % 1 ? '½' : '') : '';
    found.push({
      title,
      sub: [tag('letterboxd:filmYear'), stars].filter(Boolean).join(' · '),
      art: item.match(/<img src="(https:[^"]+)"/)?.[1] || '',
      url: tag('link'),
      rating,
    });
  }
  return found;
}

/** The newest film, with the three best-rated other recent ones alongside. */
export function latestFilm(xml) {
  const [latest, ...rest] = films(xml);
  if (!latest) return null;
  const picks = rest
    .filter((f, i) => f.art && f.title !== latest.title && rest.findIndex((o) => o.title === f.title) === i)
    .sort((a, b) => b.rating - a.rating)
    .slice(0, 3)
    .map(({ title, sub, art, url }) => ({ title, sub, art, url }));
  const { rating, ...film } = latest;
  return { ...film, picks };
}

/** An Apple Music song or album, in the shape the page draws. */
export function music(resource) {
  const a = resource?.attributes;
  if (!a) return null;
  return {
    title: a.name,
    sub: [a.artistName || a.curatorName, a.albumName].filter(Boolean).join(' · '),
    art: a.artwork?.url.replace('{w}', '600').replace('{h}', '600') || '',
    url: a.url || '',
  };
}

async function get(url, headers) {
  const res = await fetch(url, { headers, signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`${new URL(url).hostname} answered ${res.status}`);
  return res;
}

export async function collect(env = process.env) {
  const jobs = {};
  const user = env.LETTERBOXD_USER || 'pranavchaparala'; // public, so no setup is needed
  if (user && /^\w+$/.test(user)) {
    jobs.watch = async () => latestFilm(await (await get(`https://letterboxd.com/${user}/rss/`, { 'User-Agent': 'carnet/1.0' })).text());
  }
  const apple = async (path) => {
    const res = await get(APPLE + path, { Authorization: `Bearer ${developerToken(env)}`, 'Music-User-Token': env.APPLE_MUSIC_USER_TOKEN });
    return music((await res.json()).data?.[0]);
  };
  if (env.APPLE_MUSIC_USER_TOKEN && env.APPLE_TEAM_ID) {
    jobs.listen = () => apple('/recent/played/tracks?limit=1');
    jobs.repeat = () => apple('/history/heavy-rotation?limit=1');
  }

  const out = {};
  await Promise.all(Object.entries(jobs).map(async ([name, job]) => {
    try {
      const found = await job();
      if (found) out[name] = found;
    } catch (error) {
      console.error(`carnet ${name}: ${error.message}`);
    }
  }));
  return out;
}

export default async function handler(req, res, env = process.env) {
  const data = await collect(env);
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  // Vercel keeps a copy for 5 minutes, so visitors don't each hit Apple and Letterboxd
  res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=3600');
  res.end(JSON.stringify(data));
}
