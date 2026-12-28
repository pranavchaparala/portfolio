/* The footer is a small type playground: whatever is typed is set between a cap line and a
   baseline, sized to fill the column. Click or tap a letter to change its typeface, and pull a
   corner of its box to resize it, by the same rules as the name at the top (limits, weights and
   the turn into a capital all come from main.js). Nothing typed here is saved or sent anywhere. */
(function buildFoot() {
  const svg = document.querySelector('.surname');
  const input = document.querySelector('#play-input');
  if (!svg || !input) return;
  const NAME = 'Say hello'; // what the line says until someone types
  const FACES = ['sans', 'serif', 'slab', 'mono'];
  const WIDTH = 680, GAP = 3, TOP = 10, SPACE = 28; // SPACE: width at 100px
  const CAPS = 0.727, EX = 0.546; // cap height and x-height
  const PAD = 4; // screen px between a letter's ink and its box
  const SHOWN = 3500; // ms a tapped letter keeps its box
  const hint = document.querySelector('.play-hint');
  const touch = matchMedia('(hover: none)').matches;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const make = (tag, attrs, into = svg) => {
    const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
    into.append(node);
    return node;
  };
  const set = (node, attrs) => Object.entries(attrs).forEach(([k, v]) => node.setAttribute(k, v));

  async function start() {
    await Promise.all(FACES.map((f) => document.fonts.load(`${TYPE[f].weight} 100px "${TYPE[f].family}"`, NAME).catch(() => {})));
    const capLine = make('line', { class: 'type-line' }), baseLine = make('line', { class: 'type-line' });
    const layer = make('g', {});
    const box = make('g', { class: 'box' });
    const frame = make('rect', {}, box);
    const corners = [0, 1, 2, 3].map(() => make('rect', { width: 7, height: 7 }, box));
    const note = make('text', { class: 'note', 'text-anchor': 'middle' }, box);
    const caret = make('line', { class: 'caret' });

    // one entry per character: face, size, whether it has grown into a capital, and its bounce
    let glyphs = [], cells = [], base = 0, biggest = 0, size = 0;
    let lit = -1, fade = 0, drag = null, dragged = false;

    const fresh = (ch) => ({ ch, face: 0, k: 1, upper: false, pop: 1, spring: 0, node: null });
    const shown = (g) => (g.upper ? g.ch.toUpperCase() : g.ch);
    const isCap = (g) => shown(g) === shown(g).toUpperCase();
    const limit = (g) => (isCap(g) ? CAP_MAX : MAX);
    const pen = document.createElement('canvas').getContext('2d');
    // the box hugs what is actually drawn, so ascenders and descenders are inside it
    const boundsOf = (i) => {
      const g = glyphs[i], cell = cells[i];
      const unit = WIDTH / (svg.getBoundingClientRect().width || WIDTH); // one screen px
      pen.font = `${g.node.style.fontWeight} 100px ${g.node.style.fontFamily}`;
      pen.textAlign = 'center';
      const m = pen.measureText(shown(g));
      const scale = (size * g.k * g.pop) / 100, middle = cell.x + cell.w / 2, pad = PAD * unit;
      return {
        unit,
        left: middle - m.actualBoundingBoxLeft * scale - pad,
        right: middle + m.actualBoundingBoxRight * scale + pad,
        top: base - m.actualBoundingBoxAscent * scale - pad,
        bottom: base + m.actualBoundingBoxDescent * scale + pad,
      };
    };

    function compose(text) {
      // letters that stay where they were keep their face and size
      const next = Array.from(text || NAME);
      const was = glyphs;
      let head = 0;
      while (head < was.length && head < next.length && was[head].ch === next[head]) head++;
      let tail = 0;
      while (tail < was.length - head && tail < next.length - head && was[was.length - 1 - tail].ch === next[next.length - 1 - tail]) tail++;
      was.forEach((g) => cancelAnimationFrame(g.spring));
      glyphs = next.map((ch, i) => {
        if (text && i < head) return was[i];
        if (text && i >= next.length - tail) return was[was.length - (next.length - i)];
        return fresh(ch);
      });
      svg.classList.toggle('typed', Boolean(text));
      drag = null;
      light(-1);
      layer.replaceChildren();
      glyphs.forEach((g) => { g.node = make('text', { 'text-anchor': 'middle' }, layer); });
      arrange();
    }

    function arrange() {
      // read every letter at 100px, then pick the size that lets the line fit
      const widths = glyphs.map((g) => {
        const name = FACES[g.face], f = TYPE[name];
        g.node.textContent = shown(g);
        Object.assign(g.node.style, { fontSize: '100px', fontFamily: `"${f.family}"`, fontWeight: weightFor(name, isCap(g) ? f.capWeight || f.weight : f.weight, g.k) });
        return (g.ch === ' ' ? SPACE : g.node.getComputedTextLength() || 55) * g.k * g.pop;
      });
      const fit = (100 * (WIDTH - GAP * (glyphs.length - 1))) / widths.reduce((a, b) => a + b, 0);
      if (!biggest) { // the opening words set the largest size and where the baseline sits
        biggest = fit;
        base = TOP + biggest * CAPS;
        svg.setAttribute('viewBox', `0 0 ${WIDTH} ${base + TOP}`);
      }
      size = Math.min(fit, biggest);
      let x = 0;
      cells = glyphs.map((g, i) => {
        const w = (widths[i] * size) / 100;
        const cell = { x, w };
        set(g.node, { x: x + w / 2, y: base });
        g.node.style.fontSize = `${size * g.k * g.pop}px`;
        g.node.style.setProperty('--from', `${(4 - i) * 7}px`); // starts close, like the name at the top
        x += w + GAP;
        return cell;
      });
      const top = base - size * CAPS;
      set(capLine, { x1: 0, x2: WIDTH, y1: top, y2: top });
      set(baseLine, { x1: 0, x2: WIDTH, y1: base, y2: base });
      const end = svg.classList.contains('typed') ? Math.min(WIDTH, x) : 0;
      set(caret, { x1: end, x2: end, y1: top, y2: base });
      outline();
    }

    function outline() {
      const g = glyphs[lit], cell = cells[lit];
      box.classList.toggle('on', Boolean(g && cell));
      glyphs.forEach((o, i) => o.node?.classList.toggle('hot', i === lit));
      input.style.touchAction = g ? 'none' : 'pan-y'; // a finger on a corner must not scroll the page
      if (!g || !cell) return svg.classList.remove('over');
      const { left, right, top, bottom, unit } = boundsOf(lit);
      set(frame, { x: left, y: top, width: right - left, height: bottom - top });
      corners.forEach((r, i) => set(r, { x: (i % 2 ? right : left) - 3.5 * unit, y: (i < 2 ? top : bottom) - 3.5 * unit, width: 7 * unit, height: 7 * unit }));
      const broken = g.k > limit(g) + 0.005 ? 'too big' : g.k < MIN - 0.005 ? 'too small' : '';
      svg.classList.toggle('over', Boolean(broken));
      note.textContent = broken;
      note.style.fontSize = `${11 * unit}px`;
      set(note, { x: (left + right) / 2, y: top - 8 * unit });
    }

    function light(i) {
      clearTimeout(fade);
      lit = i;
      outline();
    }
    const fadeAfter = (ms) => { clearTimeout(fade); fade = setTimeout(() => light(-1), ms); };

    // where a pointer is, in the drawing's own units
    const at = (e) => {
      const r = svg.getBoundingClientRect();
      const unit = WIDTH / r.width;
      return { x: (e.clientX - r.left) * unit, y: (e.clientY - r.top) * unit, unit };
    };
    const under = (e) => {
      const p = at(e);
      return cells.findIndex((c, i) => p.x >= c.x - GAP && p.x < c.x + c.w && glyphs[i].ch !== ' ');
    };
    // which corner of the lit box the pointer is on: [left or right, top or bottom]
    const corner = (e) => {
      if (!glyphs[lit]) return null;
      const p = at(e);
      const box_ = boundsOf(lit);
      const reach = (e.pointerType === 'touch' ? 20 : 9) * p.unit;
      for (const sy of [-1, 1]) {
        for (const sx of [-1, 1]) {
          const cx = sx < 0 ? box_.left : box_.right;
          const cy = sy < 0 ? box_.top : box_.bottom;
          if (Math.abs(p.x - cx) <= reach && Math.abs(p.y - cy) <= reach) return [sx, sy];
        }
      }
      return null;
    };

    // ---- resizing: past the limit it resists, then eases back ----
    const stop = (g) => { cancelAnimationFrame(g.spring); g.spring = 0; };
    const turn = (g, upper, k) => { // change case, landing with a short springy pop
      g.upper = upper;
      g.k = k;
      g.pop = calm ? 1 : 0.8;
      arrange();
      if (calm) return;
      const from = performance.now();
      const step = (now) => {
        const t = (now - from) / 1000;
        g.pop = t > 0.6 ? 1 : 1 - 0.2 * Math.exp(-7 * t) * Math.cos(16 * t);
        arrange();
        if (t <= 0.6) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };
    const recase = (g, k) => {
      const lower = g.ch !== g.ch.toUpperCase() && g.ch.toUpperCase().length === 1;
      if (lower && !g.upper && k > MAX) { turn(g, true, 1); return 1; }
      if (lower && g.upper && k < DROP) { turn(g, false, 1.06); return 1.06; }
      return k;
    };
    const settle = (g) => {
      stop(g);
      const target = Math.max(MIN, Math.min(g.k, limit(g)));
      if (Math.abs(target - g.k) < 0.005) return;
      if (calm) { g.k = target; return arrange(); }
      let speed = 0, last = performance.now();
      const step = (now) => {
        const dt = Math.min((now - last) / 1000, 0.032);
        last = now;
        speed += (38 * (target - g.k) - 9.5 * speed) * dt; // slow, with one soft bounce
        g.k += speed * dt;
        const done = Math.abs(g.k - target) < 0.002 && Math.abs(speed) < 0.02;
        if (done) g.k = target;
        arrange();
        g.spring = done ? 0 : requestAnimationFrame(step);
      };
      g.spring = requestAnimationFrame(step);
    };

    input.addEventListener('pointerdown', (e) => {
      dragged = false;
      const c = corner(e);
      if (!c) return;
      e.preventDefault();
      const g = glyphs[lit];
      stop(g);
      clearTimeout(fade);
      input.setPointerCapture(e.pointerId);
      const scale = svg.getBoundingClientRect().width / WIDTH;
      drag = { g, sx: c[0], sy: c[1], x: e.clientX, y: e.clientY, from: g.k, travel: Math.max(40, size * EX * scale * 1.4) };
    });
    input.addEventListener('pointermove', (e) => {
      if (drag) {
        const { g } = drag;
        let k = drag.from + ((e.clientX - drag.x) * drag.sx + (e.clientY - drag.y) * drag.sy) / drag.travel;
        if (Math.abs(e.clientX - drag.x) + Math.abs(e.clientY - drag.y) > 3) dragged = true;
        const next = recase(g, k);
        if (next !== k) { drag.from += next - k; k = next; } // carry on from the new size
        const max = limit(g);
        if (k > max) k = max + (k - max) * 0.5;
        if (k < MIN) k = MIN - (MIN - k) * 0.5;
        g.k = Math.max(FLOOR, Math.min(k, CEILING));
        return arrange();
      }
      const c = corner(e);
      input.style.cursor = c ? (c[0] === c[1] ? 'nwse-resize' : 'nesw-resize') : '';
      if (!c && e.pointerType === 'mouse') light(under(e));
    });
    const release = (e) => {
      if (!drag) return;
      const { g } = drag;
      drag = null;
      settle(g);
      if (e.pointerType !== 'mouse') fadeAfter(SHOWN);
    };
    input.addEventListener('pointerup', release);
    input.addEventListener('pointercancel', release);
    input.addEventListener('pointerleave', (e) => { if (!drag && e.pointerType === 'mouse') fadeAfter(300); });

    const say = () => {
      const focused = document.activeElement === input;
      hint.textContent = !focused ? (touch ? 'Tap and type anything' : 'Click and type anything')
        : `${touch ? 'Tap' : 'Click'} a letter for another face · pull a corner to resize`;
    };
    // the drawing has no cursor position, so typing always carries on from the end
    const toEnd = () => input.setSelectionRange(input.value.length, input.value.length);
    input.addEventListener('input', () => { compose(input.value); say(); });
    input.addEventListener('focus', say);
    input.addEventListener('blur', () => { if (!drag) light(-1); say(); });
    input.addEventListener('keyup', toEnd);
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') input.blur();
      if (e.key === 'Escape') { input.value = ''; compose(''); }
      // up and down resize the pointed letter, or else the last one
      if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
      e.preventDefault();
      const i = lit >= 0 ? lit : glyphs.findLastIndex((g) => g.ch !== ' ');
      const g = glyphs[i];
      if (!g) return;
      stop(g);
      light(i);
      g.k = recase(g, Math.min(CEILING, Math.max(FLOOR, g.k + (e.key === 'ArrowUp' ? 0.1 : -0.1))));
      arrange();
      settle(g);
    });
    input.addEventListener('click', (e) => {
      toEnd();
      if (dragged || corner(e)) { dragged = false; return; } // that was a pull, not a press
      const i = under(e);
      if (i < 0) return light(-1);
      glyphs[i].face = (glyphs[i].face + 1) % FACES.length;
      light(i);
      arrange();
      if (touch) fadeAfter(SHOWN);
    });

    compose('');
    say();
    new IntersectionObserver((seen, watch) => {
      if (!seen.some((s) => s.isIntersecting)) return;
      watch.disconnect();
      setTimeout(() => svg.classList.add('in'), 250);
    }, { threshold: 0.6 }).observe(svg);
  }
  // text can only be measured once it is on screen
  const whenShown = new ResizeObserver(() => {
    if (!svg.getBoundingClientRect().width) return;
    whenShown.disconnect();
    start();
  });
  whenShown.observe(svg);

  const clock = document.querySelector('#clock');
  const tick = () => { clock.textContent = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', hour: 'numeric', minute: '2-digit' }).format(new Date()); };
  tick();
  setInterval(tick, 20000);
})();
