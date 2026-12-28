/* Two things the footer does. The first time it is scrolled to, a swarm of cursor agents
   (swarm.js) builds it. "Let AI browse" then has one agent show the visitor the highlights: the
   result, cover, one middle step and final screens of a few case studies, until the visitor scrolls, taps, clicks or types. It is a scripted tour:
   nothing is read by a model or sent anywhere. */
(function buildBrowse() {
  const foot = document.querySelector('.foot');
  const button = document.querySelector('.browse');
  if (!foot || !button) return;
  // with reduced motion, nothing should move on its own
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return void (button.hidden = true);

  // ---- the footer, built once, on first arrival ----
  const PARTS = { '.links': 'Links', '.play': 'Playground', '.play-end': 'Controls' };
  let swarm = null, arrived = false;
  const arm = () => {
    for (const [selector, label] of Object.entries(PARTS)) {
      foot.querySelectorAll(selector).forEach((part) => { part.dataset.swarmLabel = label; });
    }
    // the links arrive with their frame; three typists side by side was a crowd
    foot.querySelector('.links')?.setAttribute('data-swarm-skip', '');
    const css = getComputedStyle(document.documentElement);
    const ink = css.getPropertyValue('--ink').trim();
    swarm = window.createSwarm(foot, {
      selector: '[data-swarm-label]',
      trigger: 'manual', // hidden now, built when play() is called
      theme: { ink, paper: css.getPropertyValue('--bg').trim(), accent: ink },
      font: '500 9px "Geist Mono", ui-monospace, monospace',
      // the last agents are still flying off when this is called
      onComplete: () => setTimeout(finish, 700),
    });
  };
  const finish = () => { swarm?.destroy(); swarm = null; };

  // hide it just before it comes into view, build once it is properly there
  const near = new IntersectionObserver((seen) => {
    if (!seen.some((s) => s.isIntersecting) || arrived || swarm || tour) return;
    near.disconnect();
    arm();
    new IntersectionObserver((now, watch) => {
      if (!now.some((s) => s.intersectionRatio >= 0.5)) return;
      watch.disconnect();
      arrived = true;
      swarm?.play();
    }, { threshold: 0.5 }).observe(foot);
  }, { rootMargin: '0px 0px 240px 0px' });

  // ---- the tour ----
  // the projects with a stated result, and for each: its cover, one moment along the way
  // and the final screens, by picture file name
  const HIGHLIGHTS = {
    clanx: ['1-web.jpg', '8-web.jpg', '12-web.jpg'], // cover, three drafts, search screen
    'lectrix-ev': ['1-web.jpg', '3-web.jpg', '13-web.jpg'], // cover, the app before, final screens
    lunaring: ['1-web.jpg', '2-web.png', '6-web.jpg'], // cover, principles, home screen
  };

  const POINTER = '<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M1 1l12.6 4.6q1.4.8-.2 1.6L8.8 8.8 7.2 13.4q-.8 1.6-1.6.2z"/></svg>';
  let tour = null;
  const agent = el('div', { className: 'tour-agent', innerHTML: `${POINTER}<span>agent</span>` });
  const note = el('p', { className: 'tour-note' });
  const frame = el('div', { className: 'tour-frame' });
  const tag = el('span');
  frame.append(tag);
  agent.setAttribute('aria-hidden', 'true');
  frame.setAttribute('aria-hidden', 'true');
  note.setAttribute('role', 'status');
  const STOPPERS = ['wheel', 'touchstart', 'pointerdown', 'keydown', 'popstate', 'hashchange'];

  // the router fires its own hashchange, so only the visitor's doing counts
  const stop = (e) => {
    if (!tour || (e && !e.isTrusted)) return;
    tour = null;
    STOPPERS.forEach((type) => removeEventListener(type, stop, true));
    agent.remove();
    note.remove();
    frame.remove();
  };

  const wait = (ms) => new Promise((done) => setTimeout(done, ms));
  const move = (x, y) => { agent.style.translate = `${x}px ${y}px`; };
  // a link clicked from script goes through the same router as a real one
  const follow = async (href, mine) => {
    const routed = new Promise((done) => addEventListener('routed', done, { once: true }));
    const link = el('a', { href, hidden: true });
    document.body.append(link);
    link.click();
    link.remove();
    await Promise.race([routed, wait(5000)]);
    return tour === mine;
  };

  // one animation frame loop: progress 0 to 1, eased, until done or stopped
  const tween = (ms, mine, step) => new Promise((done) => {
    const from = performance.now();
    const tick = (now) => {
      if (tour !== mine) return done(false);
      const t = Math.min(1, (now - from) / ms);
      step(t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
      if (t < 1) requestAnimationFrame(tick); else done(true);
    };
    requestAnimationFrame(tick);
  });
  const scrollAt = (top) => scrollTo({ top, behavior: 'instant' });
  const clampX = (x) => Math.max(8, Math.min(x, innerWidth - 96));
  const clampY = (y) => Math.max(8, Math.min(y, innerHeight - 110));
  // bring one part of the case study up, drag a frame around it, and hold while it is read
  const show = async (node, name, mine) => {
    const top = node.getBoundingClientRect().top + scrollY;
    // centred where it fits, from near the top where it does not
    const from = scrollY, to = Math.max(0, top - Math.max(64, (innerHeight - node.offsetHeight) / 2));
    frame.classList.remove('on');
    move(clampX(node.getBoundingClientRect().left), clampY(node.getBoundingClientRect().top + from - to));
    if (!(await tween(900, mine, (e) => scrollAt(from + (to - from) * e)))) return;
    const r = node.getBoundingClientRect();
    const height = Math.min(r.height, innerHeight - r.top - 72);
    Object.assign(frame.style, { left: `${r.left}px`, top: `${r.top + scrollY}px`, width: '0px', height: '0px' });
    tag.textContent = name;
    frame.classList.add('on');
    move(r.left, r.top);
    await wait(300);
    agent.classList.add('drag');
    const dragged = await tween(650, mine, (e) => {
      Object.assign(frame.style, { width: `${r.width * e}px`, height: `${height * e}px` });
      move(clampX(r.left + r.width * e), r.top + height * e);
    });
    agent.classList.remove('drag');
    if (!dragged) return;
    frame.style.height = `${r.height}px`;
    // the rest of a picture taller than the screen, at a brisk pace
    const more = r.bottom - innerHeight + 72;
    if (more > 80) {
      await wait(600);
      const start = scrollY;
      await tween(Math.min(2400, more * 4), mine, (e) => {
        scrollAt(start + more * e);
        move(clampX(r.left + r.width * .6), innerHeight * .55);
      });
      await wait(500);
    } else {
      await wait(node.matches('img') ? 1700 : 2200);
    }
  };

  // only what is worth a visitor's time: what came of it, how it got there, how it ended
  const read = async (id, mine) => {
    const [cover, along, final] = HIGHLIGHTS[id];
    for (const [selector, name] of [['.meta-grid', 'Result'], [`img[src$="/${cover}"]`, 'Cover'], [`img[src$="/${along}"]`, 'Along the way'], [`img[src$="/${final}"]`, 'Final screens']]) {
      const node = document.querySelector(`#study-body ${selector}`);
      if (!node || tour !== mine) continue;
      if (node.matches('img') && !node.complete) { node.loading = 'eager'; await Promise.race([node.decode().catch(() => {}), wait(2500)]); }
      await show(node, name, mine);
    }
    frame.classList.remove('on');
  };

  async function start() {
    const studies = Object.keys(HIGHLIGHTS).map((id) => PROJECTS.find((p) => p.id === id && p.study)).filter(Boolean);
    if (tour || !studies.length) return;
    finish(); // show the footer whole if the agents are still on it
    const mine = (tour = {});
    const from = button.getBoundingClientRect();
    move(from.left, from.top);
    document.body.append(frame, agent, note);
    STOPPERS.forEach((type) => addEventListener(type, stop, { capture: true, passive: true }));

    for (const [n, study] of studies.entries()) {
      note.textContent = `AI is showing you the highlights · ${study.title} ${n + 1}/${studies.length} · touch, scroll or press a key to stop`;
      // straight to it; the router has nothing to do if the visitor is already there
      if (!location.pathname.endsWith(`/work/${study.id}`) && !(await follow(`work/${study.id}`, mine))) return;
      scrollAt(0);
      await wait(700);
      if (tour !== mine) return;
      await read(study.id, mine);
      if (tour !== mine) return;
    }
    stop();
  }

  button.addEventListener('click', start);
  near.observe(foot);
})();
