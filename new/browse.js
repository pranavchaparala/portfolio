/* Two things the footer does. The first time it is scrolled to, a swarm of cursor agents
   (swarm.js) builds it. "Let AI browse" then has one agent walk the visitor through the case
   studies, framing each part, until the visitor scrolls, taps, clicks or types. It is a scripted tour:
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
  const click = async (node, mine) => {
    const r = node.getBoundingClientRect();
    move(clampX(r.left + Math.min(r.width / 2, 60)), clampY(r.top + r.height / 2));
    await wait(1000);
    if (tour !== mine) return false;
    agent.classList.add('press');
    await wait(300);
    agent.classList.remove('press');
    return tour === mine;
  };
  const kind = (node) => (node.matches('img, video') ? 'Image' : node.matches('.meta-grid') ? 'Details' : 'Section');

  // bring one part of the case study up, drag a frame around it, and hold while it is read
  const show = async (node, mine) => {
    const top = node.getBoundingClientRect().top + scrollY;
    const from = scrollY, to = Math.max(0, top - Math.max(72, innerHeight * .16));
    frame.classList.remove('on');
    move(clampX(node.getBoundingClientRect().left), clampY(node.getBoundingClientRect().top + from - to));
    if (!(await tween(900, mine, (e) => scrollAt(from + (to - from) * e)))) return;
    const r = node.getBoundingClientRect();
    const height = Math.min(r.height, innerHeight - r.top - 72);
    Object.assign(frame.style, { left: `${r.left}px`, top: `${r.top + scrollY}px`, width: '0px', height: '0px' });
    tag.textContent = kind(node);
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
    // a tall picture is walked down, cursor leading; anything else is simply held
    const more = r.bottom - innerHeight + 72;
    if (more > 80) {
      await wait(700);
      const start = scrollY;
      await tween(Math.min(9000, more * 4), mine, (e) => {
        scrollAt(start + more * e);
        move(clampX(r.left + r.width * (.5 + .2 * Math.sin(e * 9))), innerHeight * .55);
      });
      await wait(500);
    } else {
      await wait(node.matches('img, video') ? 1900 : 1500);
    }
  };

  const read = async (mine) => {
    // headings and the details table, then pictures; parts that sit together are one stop
    let last = -Infinity;
    for (const node of document.querySelectorAll('#study-body :is(h1, h2, h3, .tagline, .list-title, .meta-grid, img, video)')) {
      if (tour !== mine) return;
      if (!node.offsetWidth) continue;
      if (node.matches('img') && !node.complete) { node.loading = 'eager'; await Promise.race([node.decode().catch(() => {}), wait(2500)]); }
      const y = node.getBoundingClientRect().top + scrollY;
      if (y - last < 160) continue;
      last = y + node.offsetHeight - 160;
      await show(node, mine);
    }
    frame.classList.remove('on');
  };

  async function start() {
    const studies = PROJECTS.filter((p) => p.study);
    if (tour || !studies.length) return;
    finish(); // show the footer whole if the agents are still on it
    const mine = (tour = {});
    const here = studies.findIndex((p) => location.pathname.endsWith(`/work/${p.id}`));
    const from = button.getBoundingClientRect();
    move(from.left, from.top);
    document.body.append(frame, agent, note);
    STOPPERS.forEach((type) => addEventListener(type, stop, { capture: true, passive: true }));

    for (let n = 0; n < studies.length; n++) {
      const i = (here + 1 + n) % studies.length;
      note.textContent = `AI is showing you ${studies[i].title} · ${n + 1}/${studies.length} · touch, scroll or press a key to stop`;
      // later case studies are opened the way a visitor would, from the link at the end
      const next = n && document.querySelector('#study-body .next');
      if (next) {
        const top = Math.max(0, next.getBoundingClientRect().top + scrollY - innerHeight * .5);
        const at = scrollY;
        if (!(await tween(900, mine, (e) => scrollAt(at + (top - at) * e)))) return;
        if (!(await click(next, mine))) return;
      }
      if (!(await follow(`work/${studies[i].id}`, mine))) return;
      await wait(900);
      if (tour !== mine) return;
      await read(mine);
      if (tour !== mine) return;
    }
    stop();
  }

  button.addEventListener('click', start);
  near.observe(foot);
})();
