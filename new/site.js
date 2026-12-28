/* Draws the home and About words and links from content.js. */
(function buildSite() {
  const outside = (url) => /^https?:/.test(url);
  const link = (url, props = {}, ...kids) => el('a', { href: url, ...(outside(url) ? { target: '_blank', rel: 'noopener' } : {}), ...props }, ...kids);
  const { home, about } = SITE;

  if (SITE.github) $('#nav-github').href = SITE.github;

  $('#home-lede').replaceChildren(`${home.intro} `, el('span', { textContent: home.tagline }));
  $('#home-facts').replaceChildren(...home.highlights.map((f) => {
    const words = [el('b', { textContent: f.title }), el('span', { textContent: f.description })];
    return el('li', {}, f.link
      ? link(f.link, {}, ...words, el('i', { textContent: '→', ariaHidden: 'true' }))
      : el('p', {}, ...words));
  }));
  $('#home-links').replaceChildren(...home.links.filter((l) => l.url).map((l) =>
    link(l.url, {}, `${l.label} `, el('span', { textContent: '↗', ariaHidden: 'true' }))));

  $('#foot-links').replaceChildren(...[...$('#home-links').children].map((a) => a.cloneNode(true)));
  $('#home-facts').hidden = !home.highlights.length;

  $('#about-lede').textContent = about.intro;
  $('#about-links').replaceChildren(...about.links.filter((l) => l.url).map((l) =>
    link(l.url, { className: 'ruled', textContent: l.label })));

  // 2024, or 2024–26, or 2024–Present
  const years = ({ year, end }) => {
    if (!year) return '';
    if (!end) return year;
    return `${year}–${/^\d{4}$/.test(end) && end.slice(0, 2) === year.slice(0, 2) ? end.slice(2) : end}`;
  };
  const row = (e) => {
    const name = el('b', {}, e.link ? link(e.link, { textContent: e.title }) : e.title);
    const node = el('li', { className: e.link ? 'entry linked' : 'entry' }, name);
    if (!e.link) node.tabIndex = 0;
    if (e.description) node.append(el('p', { textContent: e.description }));
    if (years(e)) node.append(el('time', { textContent: years(e) }));
    if (e.image) node.dataset.img = e.image;
    return node;
  };
  $('#about-sections').replaceChildren(...about.sections.filter((s) => s.entries.length).flatMap((s) =>
    [el('h2', { className: 'label', textContent: s.title }), el('ul', {}, ...s.entries.map(row))]));
})();

/* The menu's one measuring line: it glides to the word you point at, then back to where you are. */
(function buildGauge() {
  const nav = $('.corner');
  const words = [...nav.querySelectorAll('.word')];
  const line = el('span', { className: 'gauge', ariaHidden: 'true' });
  nav.append(line);
  let pointed = null;

  const place = () => {
    const word = pointed || words.find((w) => w.hasAttribute('aria-current'));
    line.classList.toggle('on', !!word);
    if (!word) return;
    line.style.width = `${word.offsetWidth - 14}px`;
    line.style.translate = `${word.offsetLeft + 7}px 0`;
  };
  const point = (word) => { pointed = word; place(); };
  words.forEach((word) => {
    word.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') point(word); });
    word.addEventListener('focus', () => { if (word.matches(':focus-visible')) point(word); });
    word.addEventListener('blur', () => point(null));
  });
  nav.addEventListener('pointerleave', () => point(null));
  // main.js has already marked the new page by the time this runs
  addEventListener('routed', () => point(null)); // once the new page is in place
  addEventListener('resize', place);
  document.fonts.ready.then(() => {
    place();
    requestAnimationFrame(() => line.classList.add('glide')); // no slide on arrival
  });
})();
