/* ---------- index and tools: a ledger with a preview that follows the row ---------- */
function buildLedger(root, heads, items, { sortable = false } = {}) {
  const img = el('img', { alt: '' });
  const peek = el('div', { className: 'peek', ariaHidden: 'true' }, img);
  const list = el('ol');

  const show = (row, src) => {
    if (img.getAttribute('src') !== src) img.src = src;
    const below = row.offsetTop + row.offsetHeight;
    const fits = below + peek.offsetHeight <= list.offsetTop + list.offsetHeight;
    // a short (filtered) list may have no room either way: hang below rather than cover what's above
    const above = row.offsetTop - peek.offsetHeight;
    peek.style.translate = `0 ${fits || above < list.offsetTop ? below : above}px`;
    peek.classList.add('on');
  };

  const rows = items.map((item) => {
    const row = el(item.href ? 'a' : 'button', item.href ? { href: item.href } : { type: 'button' },
      el('span', { className: 'key', textContent: item.key }),
      el('span', { className: 'name', textContent: item.name }),
      el('span', { className: 'kind', textContent: item.kind }),
      el('img', { className: 'mini', src: item.img, alt: '', loading: 'lazy' }));
    if (item.href?.startsWith('http')) Object.assign(row, { target: '_blank', rel: 'noopener' });
    if (item.open) row.addEventListener('click', item.open);
    row.addEventListener('pointerenter', () => show(row, item.img));
    row.addEventListener('focus', () => show(row, item.img));
    const li = el('li', {}, row);
    list.append(li);
    return { item, li };
  });

  list.addEventListener('pointerleave', () => peek.classList.remove('on'));
  list.addEventListener('focusout', () => peek.classList.remove('on'));
  if (!sortable) {
    root.append(
      el('div', { className: 'ledger-head', ariaHidden: 'true' }, ...heads.map((h) => el('span', { textContent: h }))),
      list, peek);
    return;
  }

  // filter by category, sort by any column; a row keeps its number wherever it lands
  const by = ['key', 'name', 'kind'];
  let only = '';
  let sort = 'key';
  let down = false;
  const press = (label, onClick, extra = {}) => {
    const b = el('button', { type: 'button', textContent: label, ...extra });
    b.addEventListener('click', onClick);
    return b;
  };
  const kinds = [...new Set(items.map((i) => i.kind).filter(Boolean))];
  const count = (kind) => (kind ? items.filter((i) => i.kind === kind).length : items.length);
  const filters = ['', ...kinds.sort((a, b) => count(b) - count(a) || a.localeCompare(b))].map((kind) => {
    const b = press(kind || 'All', () => { only = kind; apply(); });
    b.append(el('sup', { textContent: count(kind) }));
    return { kind, b };
  });
  const sorts = heads.map((h, i) => press(h, () => {
    down = sort === by[i] && !down;
    sort = by[i];
    apply();
  }));

  function apply() {
    rows.sort((a, b) => (String(a.item[sort]).localeCompare(String(b.item[sort])) || a.item.key.localeCompare(b.item.key)) * (down ? -1 : 1));
    rows.forEach(({ item, li }) => {
      li.hidden = Boolean(only) && item.kind !== only;
      list.append(li);
    });
    filters.forEach(({ kind, b }) => b.setAttribute('aria-pressed', kind === only));
    sorts.forEach((b, i) => {
      const on = by[i] === sort;
      b.dataset.dir = on ? (down ? 'down' : 'up') : '';
      b.setAttribute('aria-label', `Sort by ${heads[i]}${on ? `, now ${down ? 'descending' : 'ascending'}` : ''}`);
    });
    peek.classList.remove('on');
  }

  root.append(
    el('div', { className: 'filters', role: 'group', ariaLabel: 'Show one category' }, ...filters.map((f) => f.b)),
    el('div', { className: 'ledger-head' }, ...sorts),
    list, peek);
  apply();
}

buildLedger($('#index-ledger'), ['Year', 'Title', 'Category'],
  [...PROJECTS].sort((a, b) => b.year - a.year).map((p) => ({
    key: p.year,
    name: p.title,
    kind: p.tag,
    img: p.cover,
    href: p.study ? `work/${p.id}` : p.external,
  })));

// Experiments: every one, opening in the viewer.
buildLedger($('#tools-ledger'), ['No.', 'Title', 'Category'],
  EXPERIMENTS.map((x, i) => ({
    key: String(i + 1).padStart(2, '0'),
    name: x.title,
    kind: x.category,
    img: x.thumb,
    open: () => openViewer(x),
  })), { sortable: true });

/* ---------- carnet: a film case and a disc ---------- */
(function buildCarnet() {
  const part = (name, ...kids) => el('span', { className: name }, ...kids);
  const things = {};

  Object.entries(CARNET).forEach(([key, d]) => {
    let live = null;
    const item = el('button', { type: 'button', className: `thing ${key}`, ariaPressed: 'false' });
    const draw = (data) => item.replaceChildren(
      CarnetArt[key](data),
      part('kicker', data.kicker),
      part('title', data.title),
      part('sub', data.sub));
    draw(d);
    // a pointer can already hover to play, so its click opens the source; a tap starts and stops
    item.addEventListener('click', () => {
      if (live?.url && matchMedia('(hover: hover)').matches) return void open(live.url, '_blank', 'noopener');
      item.setAttribute('aria-pressed', item.getAttribute('aria-pressed') !== 'true');
    });
    $('#shelf').append(item);
    things[key] = (found) => {
      live = found;
      const https = (s) => (/^https:\/\/[^"\\]+$/.test(s) ? s : '');
      live.url = https(found.url);
      draw({ kicker: d.kicker, title: found.title, sub: found.sub, art: https(found.art) || (found.title === d.title ? d.art : '') });
    };
  });

  // live data, when the server function is there; otherwise the text in carnet.js stays
  fetch('/api/carnet')
    .then((res) => (res.ok ? res.json() : {}))
    .then((data) => Object.entries(data).forEach(([key, found]) => things[key]?.(found)))
    .catch(() => {});
})();

/* ---------- carnet: everyday carry, and the switch between the two ---------- */
(function buildCarry() {
  $('#carry').append(...CARRY.map((item) => {
    const li = el('li', { tabIndex: 0 },
      el('img', { src: item.img, alt: '', loading: 'lazy' }),
      el('span', { className: 'dim', ariaHidden: 'true' }),
      el('span', { className: 'name', textContent: item.name }));
    li.style.setProperty('--size', `${item.size}%`);
    return li;
  }));

  const buttons = document.querySelectorAll('.toggle button');
  buttons.forEach((button) => button.addEventListener('click', () => {
    buttons.forEach((b) => b.setAttribute('aria-pressed', b === button));
    for (const id of ['shelf', 'carry']) $(`#${id}`).hidden = id !== button.dataset.view;
  }));
})();

/* ---------- about: pointing at a line brings up its picture ---------- */
document.querySelectorAll('.entry[data-img]').forEach((entry) => {
  entry.append(el('img', { className: 'mini', src: entry.dataset.img, alt: '', loading: 'lazy' }));
});

/* ---------- about: the film and the album, each with three suggestions behind it ---------- */
(function buildPack() {
  const https = (s) => (/^https:\/\/[^"\\\s]+$/.test(s || '') ? s : '');
  const picture = (s) => (/^art\//.test(s || '') ? s : https(s));

  const tile = (key) => {
    const object = el('button', { type: 'button', className: 'object' });
    const picks = el('ul', { className: 'picks' });
    const title = el('strong');
    const line = el('span');
    const node = el('div', { className: `bit ${key}` }, el('div', { className: 'stage' }, object, picks), el('p', {}, title, line));
    $('#pack').append(node);

    let rest = ['', ''];
    const say = (a, b) => {
      if (title.textContent === a && line.textContent === b) return;
      title.textContent = a;
      line.textContent = b;
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
        for (const text of [title, line]) text.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220 });
      }
    };
    const open = (on) => { node.classList.toggle('open', on); object.setAttribute('aria-expanded', on); };
    // a mouse opens it by pointing; a finger or the keyboard opens it by pressing
    object.addEventListener('click', () => open(!node.classList.contains('open')));
    node.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') open(true); });
    node.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') { open(false); say(...rest); } });
    node.addEventListener('keydown', (e) => { if (e.key === 'Escape') open(false); });
    node.addEventListener('focusout', (e) => { if (!node.contains(e.relatedTarget)) { open(false); say(...rest); } });
    // a finger has no leaving, so a press anywhere else closes it
    document.addEventListener('pointerdown', (e) => {
      if (node.classList.contains('open') && !node.contains(e.target)) { open(false); say(...rest); }
    });
    open(false);

    return {
      show(d) {
        rest = [d.title, `${d.sub} · ${d.kicker.toLowerCase()}`];
        object.setAttribute('aria-label', `${rest[0]}. Show suggestions`);
        object.replaceChildren(CarnetArt[key](d));
        say(...rest);
      },
      suggest(list, why) {
        picks.replaceChildren(...list.filter((pick) => picture(pick.art)).slice(0, 3).map((pick, i) => {
          const link = https(pick.url);
          const item = el(link ? 'a' : 'button', link ? { href: link, target: '_blank', rel: 'noopener' } : { type: 'button' },
            el('img', { src: picture(pick.art), alt: '' }));
          item.setAttribute('aria-label', pick.title || `Suggestion ${i + 1}`);
          const name = () => say(pick.title || `Suggestion ${i + 1}`, [pick.sub, why].filter(Boolean).join(' · '));
          item.addEventListener('pointerenter', name);
          item.addEventListener('focus', name);
          const li = el('li', {}, item);
          li.style.setProperty('--i', i);
          return li;
        }));
      },
    };
  };

  const tiles = { watch: tile('watch'), repeat: tile('repeat') };
  const own = (key) => (CARNET[key].picks || []).filter((pick) => pick.art);
  for (const key of ['watch', 'repeat']) tiles[key].show(CARNET[key]);

  // the same live data as the Carnet page; picks made on the edit page come first
  fetch('/api/carnet')
    .then((res) => (res.ok ? res.json() : {}))
    .catch(() => ({}))
    .then((data) => {
      const current = {};
      for (const key of ['watch', 'repeat']) {
        const found = data[key];
        current[key] = found ? { ...CARNET[key], title: found.title, sub: found.sub, art: https(found.art) || (found.title === CARNET[key].title ? CARNET[key].art : '') } : CARNET[key];
        if (found) tiles[key].show(current[key]);
        if (own(key).length) tiles[key].suggest(own(key), 'suggested');
      }
      if (!own('watch').length) tiles.watch.suggest(data.watch?.picks || [], 'also watched');
      if (!own('repeat').length) {
        sameArtist(current.repeat).then((list) => tiles.repeat.suggest(list, `more by ${current.repeat.sub.split('·')[0].trim()}`)).catch(() => {});
      }
    });
})();

/* ---------- about: three lines of each list, the rest on pointing at "Show more" ---------- */
document.querySelectorAll('.spot ul').forEach((list) => {
  const extra = [...list.children].slice(3);
  if (!extra.length) return;

  const inner = el('ul', {}, ...extra);
  const rest = el('li', { className: 'rest', inert: true }, inner);
  list.append(rest);

  const more = el('button', { type: 'button', className: 'more ruled' });
  const group = el('div', { className: 'fold' });
  list.before(group);
  group.append(list, more);

  let opened = 0;
  let leaving;
  const open = (on) => {
    clearTimeout(leaving);
    if (on === group.classList.contains('open')) return;
    opened = performance.now();
    group.classList.remove('settled');
    group.classList.toggle('open', on);
    rest.inert = !on;
    more.textContent = on ? 'Show less' : `Show ${extra.length} more`;
    more.setAttribute('aria-expanded', on);
  };
  // pictures may hang outside their rows once the list has finished opening
  rest.addEventListener('transitionend', (e) => {
    if (e.target === rest && group.classList.contains('open')) group.classList.add('settled');
  });
  more.textContent = `Show ${extra.length} more`;
  more.setAttribute('aria-expanded', false);

  more.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') open(true); });
  // a press right after pointing opened it should not shut it again
  more.addEventListener('click', () => { if (performance.now() - opened > 500) open(!group.classList.contains('open')); });
  group.addEventListener('pointerenter', () => clearTimeout(leaving));
  group.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') leaving = setTimeout(() => open(false), 500); });
});
