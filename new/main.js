const $ = (s, el = document) => el.querySelector(s);
const still = matchMedia('(prefers-reduced-motion: reduce)');

function el(tag, props = {}, ...kids) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...kids);
  return node;
}

/* ---------- wordmark ---------- */
// Real type, one font per letter. The pixel letters are drawn to match the sans:
// one cell is its stroke, 8 cells its capital height and 6 its x-height.
const PIXELS = {
  P: ['#####.', '#...##', '#....#', '#...##', '#####.', '#.....', '#.....', '#.....'],
  r: ['#.##', '##..', '#...', '#...', '#...', '#...'],
  a: ['.###.', '....#', '.####', '#...#', '#..##', '.##.#'],
  n: ['####.', '#...#', '#...#', '#...#', '#...#', '#...#'],
  v: ['#...#', '#...#', '#...#', '.#.#.', '.#.#.', '..#..'],
  // the capitals a letter turns into when it is pulled to full height
  R: ['#####.', '#...##', '#....#', '#...##', '#####.', '#..#..', '#...#.', '#....#'],
  A: ['..##..', '.#..#.', '#....#', '#....#', '######', '#....#', '#....#', '#....#'],
  N: ['#....#', '##...#', '##...#', '#.#..#', '#..#.#', '#...##', '#...##', '#....#'],
  V: ['#.....#', '#.....#', '.#...#.', '.#...#.', '.#...#.', '..#.#..', '..#.#..', '...#...'],
};
const CELL = 0.091; // in em of the logo
const WORD = [...'Pranav'];
const FONTS = ['sans', 'pixel', 'serif', 'slab', 'mono']; // click a letter to move through these
const ACCENTS = FONTS.filter((f) => f !== 'sans' && f !== 'pixel');

// Every font is matched to the pixel grid. The weights were measured so that
// each one's upright stroke is one pixel cell thick at the logo's size.
const TYPE = {
  sans:  { family: 'Inter Tight', weight: 400 },
  serif: { family: 'Newsreader', weight: 370, capWeight: 390 },
  slab:  { family: 'Roboto Slab', weight: 370 },
  mono:  { family: 'Geist Mono', weight: 400 },
};
const X_HEIGHT = 6 * CELL, CAP_HEIGHT = 8 * CELL;

const ruler = document.createElement('canvas').getContext('2d');
function fit(ch, name) {
  const { family, weight, capWeight } = TYPE[name];
  const capital = ch === ch.toUpperCase();
  const wght = capital ? capWeight || weight : weight;
  ruler.font = `${wght} 100px "${family}"`;
  const height = ruler.measureText(capital ? 'H' : 'x').actualBoundingBoxAscent / 100;
  const scale = (capital ? CAP_HEIGHT : X_HEIGHT) / height;
  const m = ruler.measureText(ch);
  return { wght, scale, left: -m.actualBoundingBoxLeft / 100, right: (m.width - m.actualBoundingBoxRight) / 100 };
}

// Letters can be resized. A bigger letter takes a lighter weight (and a smaller
// one a heavier weight) so its stroke stays as thick as its neighbours'.
const MIN = 0.65, MAX = 1.3; // the sizes a letter is allowed to rest at
const FLOOR = 0.35, CEILING = 1.9; // how far a drag can stretch past them
// A lowercase letter pulled past MAX is about as tall as a capital, so it becomes one.
const CAP_MAX = 1, DROP = 0.8; // capitals stop on the cap height line; below DROP they turn back
const stems = new Map();     // font → [weight, stem as a share of x-height]
function stemTable(name) {
  if (stems.has(name)) return stems.get(name);
  const { family, range = [200, 800] } = TYPE[name];
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 300;
  const c = canvas.getContext('2d', { willReadFrequently: true });
  const table = [];
  for (let w = range[0]; w <= range[1]; w += 100) {
    c.font = `${w} 200px "${family}"`;
    const x = c.measureText('x').actualBoundingBoxAscent;
    c.clearRect(0, 0, 300, 300);
    c.fillText('n', 60, 220);
    const row = c.getImageData(0, Math.round(220 - x * 0.35), 300, 1).data;
    let stem = 0;
    for (let i = 3; i < row.length; i += 4) {
      if (row[i]) stem += row[i] / 255;
      else if (stem) break;
    }
    table.push([w, stem / x]);
  }
  stems.set(name, table);
  return table;
}
function weightFor(name, wght, k) {
  if (Math.abs(k - 1) < 0.01) return wght;
  const table = stemTable(name);
  // the stem at a weight, then the weight for a stem, on straight lines between samples
  const read = (value, from, to) => {
    let i = table.findIndex((row) => row[from] >= value);
    if (i === -1) return table.at(-1)[to];
    if (i === 0) return table[0][to];
    const [a, b] = [table[i - 1], table[i]];
    return a[to] + ((value - a[from]) / (b[from] - a[from])) * (b[to] - a[to]);
  };
  return Math.round(read(read(wght, 0, 1) / k, 1, 0));
}

// Spacing rules, in em of the logo. Every pair is spaced from the two shapes:
// 1. two upright stems sit SPACE apart;
// 2. open or slanted sides (r, a, v) move closer, by part of the white they add;
// 3. no two letters ever come nearer than CLEAR, at any height.
const SPACE = 0.11, CLEAR = 0.065, DEPTH = 0.1, OPTICAL = 0.5;
const TOUCH = 0.004; // the gap the logo starts from as the page loads
const STEP = 0.01; // height between the rows a shape is read at
const shapes = new Map(); // font + letter → how far each row sits in from the sides
function shapeOf(name, ch) {
  const key = name + ch;
  if (shapes.has(key)) return shapes.get(key);
  const left = [];
  const right = [];
  if (name === 'pixel') {
    const rows = PIXELS[ch];
    for (let y = 0; y < 0.76; y += STEP) {
      const row = rows[rows.length - 1 - Math.floor((y + STEP / 2) / CELL)] || '';
      const first = row.indexOf('#');
      left.push(first < 0 ? Infinity : first * CELL);
      right.push(first < 0 ? Infinity : (row.length - 1 - row.lastIndexOf('#')) * CELL);
    }
  } else {
    const f = fit(ch, name);
    const EM = 200; // px per em of the logo while reading
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 400;
    const c = canvas.getContext('2d', { willReadFrequently: true });
    c.font = `${f.wght} ${EM * f.scale}px "${TYPE[name].family}"`;
    const m = c.measureText(ch);
    c.fillText(ch, 100, 300);
    const { data } = c.getImageData(0, 0, 400, 400);
    const from = 100 - m.actualBoundingBoxLeft;
    const to = 100 + m.actualBoundingBoxRight;
    for (let y = 0; y < 0.76; y += STEP) {
      const line = Math.round(300 - (y + STEP / 2) * EM);
      let first = -1;
      let last = -1;
      for (let x = 0; x < 400; x++) {
        if (data[(line * 400 + x) * 4 + 3] < 100) continue;
        if (first < 0) first = x;
        last = x;
      }
      left.push(first < 0 ? Infinity : Math.max(0, first - from) / EM);
      right.push(first < 0 ? Infinity : Math.max(0, to - last - 1) / EM);
    }
  }
  const shape = { left, right };
  shapes.set(key, shape);
  return shape;
}
// the gap between the ink boxes of letters a and b: { name, ch, k, height }
function gapBetween(a, b) {
  const sa = shapeOf(a.name, a.ch).right;
  const sb = shapeOf(b.name, b.ch).left;
  const top = Math.min(a.height, b.height);
  let white = 0, rows = 0, nearest = Infinity;
  for (let y = STEP; y < top - STEP; y += STEP) {
    const da = (sa[Math.floor(y / a.k / STEP)] ?? Infinity) * a.k;
    const db = (sb[Math.floor(y / b.k / STEP)] ?? Infinity) * b.k;
    nearest = Math.min(nearest, da + db);
    white += Math.min(da, DEPTH) + Math.min(db, DEPTH);
    rows++;
  }
  return Math.max(SPACE - (white / rows) * OPTICAL, CLEAR - nearest);
}

function shuffled(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const k = Math.floor(Math.random() * (i + 1));
    [a[i], a[k]] = [a[k], a[i]];
  }
  return a;
}
// mostly sans, always one pixel letter and two of the others, in random places
const newMix = () => shuffled(['sans', 'sans', 'sans', 'pixel', ...shuffled(ACCENTS).slice(0, 2)]);

function pixelLetter(ch) {
  const rows = PIXELS[ch];
  const cols = rows[0].length;
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', `0 0 ${cols} ${rows.length}`);
  svg.setAttribute('aria-hidden', 'true');
  Object.assign(svg.style, { width: `${cols * CELL}em`, height: `${rows.length * CELL}em` });
  const path = document.createElementNS(NS, 'path');
  // a hair of overlap so neighbouring cells read as one stroke
  path.setAttribute('d', rows.flatMap((line, y) => [...line].map((on, x) =>
    (on === '#' ? `M${x} ${y}h1.03v1.03h-1.03z` : ''))).join(''));
  svg.append(path);
  return svg;
}

// one part of each letter to name on hover: [name, across, down] within its box
const PARTS = { P: ['bowl', 0.93, 0.27], r: ['terminal', 0.86, 0.07], a: ['aperture', 0.28, 0.31], n: ['shoulder', 0.68, 0.04], v: ['stroke', 0.85, 0.14], R: ['leg', 0.8, 0.8], A: ['apex', 0.5, 0.03], N: ['diagonal', 0.5, 0.5], V: ['vertex', 0.5, 0.96] };
// the arm of the r and the opening of the a sit differently in each font,
// so these are measured from the letter shapes: [across, down]
const SPOTS = {
  r: { sans: [0.9, 0.06], pixel: [0.88, 0.08], serif: [0.94, 0.09], slab: [0.93, 0.07], mono: [0.94, 0.07] },
  a: { sans: [0.24, 0.35], pixel: [0.24, 0.25], serif: [0.24, 0.3], slab: [0.24, 0.31], mono: [0.24, 0.35] },
};
const EVERY = 1700;  // ms between the logo's own changes
const REST = 6000;   // ms it waits after a visitor's click

function buildMark() {
  const mark = $('.mark');
  const letters = WORD.map((ch, i) => el('span', { role: 'button', tabIndex: 0, ariaLabel: `Change the font of letter ${i + 1}, ${ch}` }));

  // type guides, in em above the baseline (Inter Tight's metrics)
  const METRICS = { ascender: 0.76, 'cap height': 0.727, 'x-height': 0.546, baseline: 0, descender: -0.21 };
  const guides = Object.keys(METRICS).map((name) => el('i', { className: 'guide', ariaHidden: 'true' }, el('b', { textContent: name })));
  const box = el('span', { className: 'select', ariaHidden: 'true' }, ...['nw', 'ne', 'sw', 'se'].map((c) => el('i', { className: c })));
  const probe = el('span', { className: 'probe' }); // sits on the baseline, so it can be measured
  const part = el('span', { className: 'part', ariaHidden: 'true' }, el('b'));
  // upright lines at both sides of every letter, drawn only while the page loads
  const uprights = letters.flatMap(() => [el('i', { className: 'stem', ariaHidden: 'true' }), el('i', { className: 'stem', ariaHidden: 'true' })]);
  guides.forEach((line, i) => line.style.setProperty('--i', i));
  uprights.forEach((line, i) => line.style.setProperty('--i', i));
  mark.replaceChildren(...letters, probe, ...guides, ...uprights, box, part);

  const scales = WORD.map(() => 1);
  let tight = still.matches ? 0 : 1; // 1 while the page arrives: letters almost touching
  const upper = WORD.map(() => false); // letters that have grown into capitals
  const pops = WORD.map(() => 1);      // the bounce as a letter changes case
  const charOf = (i) => (upper[i] ? WORD[i].toUpperCase() : WORD[i]);
  const heightOf = (i) => METRICS[charOf(i) === charOf(i).toUpperCase() ? 'cap height' : 'x-height'];
  let current = null; // the letter being pointed at
  let drag = null;    // the corner being pulled
  const limit = (i) => (charOf(i) === charOf(i).toUpperCase() ? CAP_MAX : MAX); // the largest size letter i may rest at
  // a word too wide for the line (all capitals on a phone) shrinks as a whole
  const fitWord = () => {
    Object.assign(mark.style, { fontSize: '', height: '', lineHeight: '' });
    const width = letters.at(-1).offsetLeft + letters.at(-1).offsetWidth - letters[0].offsetLeft;
    const room = mark.parentElement.clientWidth - 8;
    if (width <= room) return;
    const full = parseFloat(getComputedStyle(mark).fontSize);
    // keep the line's height, so nothing below moves
    Object.assign(mark.style, { fontSize: `${full * (room / width)}px`, height: `${full}px`, lineHeight: `${full}px` });
  };
  const measure = () => {
    space();
    fitWord();
    const em = parseFloat(getComputedStyle(mark).fontSize);
    const base = probe.offsetTop;
    const at = (name) => base - METRICS[name] * em;
    Object.keys(METRICS).forEach((name, i) => { guides[i].style.top = `${Math.round(at(name))}px`; });
    letters.forEach((letter, i) => {
      const sides = [letter.offsetLeft + Number(letter.dataset.left || 0) * em, letter.offsetLeft + letter.offsetWidth - Number(letter.dataset.right || 0) * em];
      sides.forEach((x, k) => Object.assign(uprights[i * 2 + k].style, {
        left: `${Math.round(x)}px`, top: `${Math.round(at('ascender'))}px`, height: `${Math.round(at('descender') - at('ascender'))}px`,
      }));
    });
    // the box hugs one letter, or the whole word at rest
    const from = current || letters[0];
    const to = current || letters.at(-1);
    const k = current ? scales[letters.indexOf(current)] : 1;
    const tallest = current ? heightOf(letters.indexOf(current)) * k : Math.max(...scales.map((s, i) => s * heightOf(i)));
    const top = base - tallest * em;
    const pad = 5;
    const inkLeft = from.offsetLeft + Number(from.dataset.left || 0) * em;
    const inkRight = to.offsetLeft + to.offsetWidth - Number(to.dataset.right || 0) * em;
    Object.assign(box.style, {
      left: `${inkLeft - pad}px`, top: `${top - pad}px`,
      width: `${inkRight - inkLeft + pad * 2}px`, height: `${base - top + pad * 2}px`,
    });
    mark.classList.toggle('pointing', Boolean(current));
    letters.forEach((letter) => letter.classList.toggle('on', letter === current));
    part.classList.toggle('on', Boolean(current));
    if (!current) return mark.classList.remove('over');
    const index = letters.indexOf(current);
    const ch = charOf(index);
    const [name, ...usual] = PARTS[ch];
    const [across, down] = SPOTS[ch]?.[current.classList[1]] || usual;
    const broken = k > limit(index) + 0.005 ? 'too big' : k < MIN - 0.005 ? 'too small' : '';
    mark.classList.toggle('over', Boolean(broken));
    const labelTop = Math.min(at('ascender'), top) - 22;
    part.firstChild.textContent = broken || name;
    Object.assign(part.style, {
      left: `${Math.round(inkLeft + across * (inkRight - inkLeft))}px`, top: `${labelTop}px`,
      height: `${top + down * (base - top) - labelTop}px`,
    });
  };
  const point = (letter) => { current = letter; measure(); };
  // A mouse points by hovering. A finger can't, so a tap changes the letter,
  // shows its box and part name for a few seconds, then lets go.
  const SHOWN = 3500; // ms
  let byTouch = false;
  let fading = 0;
  const release = () => {
    clearTimeout(fading);
    if (mark.contains(document.activeElement)) document.activeElement.blur();
    point(null);
  };
  letters.forEach((letter) => {
    letter.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch' && !drag) point(letter); });
    letter.addEventListener('pointerdown', (e) => { byTouch = e.pointerType === 'touch'; });
    letter.addEventListener('focus', () => { if (letter.matches(':focus-visible')) point(letter); });
    letter.addEventListener('blur', () => { if (current === letter && !byTouch) point(null); });
    letter.addEventListener('click', () => {
      point(letter);
      clearTimeout(fading);
      if (byTouch) fading = setTimeout(release, SHOWN);
    });
  });
  mark.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch' && !drag) point(null); });
  mark.addEventListener('keydown', () => { byTouch = false; });
  document.addEventListener('pointerdown', (e) => { if (current && !mark.contains(e.target)) release(); });
  if (matchMedia('(hover: none)').matches) $('.hint span').textContent = 'Tap a letter to change its font. Drag a corner to resize it.';
  new ResizeObserver(() => {
    if (!mark.clientWidth) return;
    measure();
  }).observe(mark);
  document.fonts.addEventListener('loadingdone', () => { stems.clear(); shapes.clear(); measure(); });

  const mix = newMix(); // this visit's arrangement
  let fontOf = [...mix];
  let touched = false;
  let quietUntil = 0;

  const size = (i) => {
    const letter = letters[i];
    const name = fontOf[i];
    const ch = charOf(i);
    const k = scales[i];
    const bounce = k * pops[i];
    if (name === 'pixel') {
      const rows = PIXELS[ch];
      Object.assign(letter.style, { fontFamily: '', fontWeight: '', fontSize: '', marginRight: '0' });
      Object.assign(letter.firstChild.style, { width: `${rows[0].length * CELL * bounce}em`, height: `${rows.length * CELL * bounce}em` });
      letter.dataset.left = letter.dataset.right = 0;
      return;
    }
    const f = fit(ch, name);
    const s = f.scale * bounce;
    // margins strip each font's own side bearings; space() puts the gaps in
    Object.assign(letter.style, {
      fontFamily: `"${TYPE[name].family}"`, fontWeight: weightFor(name, f.wght, k), fontSize: `${s}em`,
      marginRight: `${-f.right}em`,
    });
    letter.dataset.left = f.left * s;
    letter.dataset.right = f.right * s;
  };

  const space = () => {
    const sides = letters.map((_, i) => ({ name: fontOf[i], ch: charOf(i), k: scales[i] * pops[i], height: heightOf(i) * scales[i] }));
    letters.forEach((letter, i) => {
      const gap = i ? gapBetween(sides[i - 1], sides[i]) * (1 - tight) + TOUCH * tight : 0;
      // margins are in the letter's own em, which the pixel letters leave at the logo's
      const unit = parseFloat(letter.style.fontSize) || 1;
      const bearing = fontOf[i] === 'pixel' ? 0 : Number(letter.dataset.left) / unit;
      letter.style.marginLeft = `${gap / unit - bearing}em`;
    });
  };

  const draw = (i) => {
    const letter = letters[i];
    letter.className = `letter ${fontOf[i]}`;
    letter.replaceChildren(fontOf[i] === 'pixel' ? pixelLetter(charOf(i)) : charOf(i));
    letter.ariaLabel = `Change the font of letter ${i + 1}, ${charOf(i)}`;
    size(i);
  };
  const paint = () => {
    letters.forEach((_, i) => draw(i));
    measure();
  };

  // ---- resizing: pull a corner; past the limit, the letter eases back down ----
  const springs = WORD.map(() => 0);
  const resize = (i, k) => { scales[i] = k; size(i); measure(); };
  const stop = (i) => { cancelAnimationFrame(springs[i]); springs[i] = 0; };

  // change case, landing with a short springy pop
  const popping = WORD.map(() => 0);
  const turn = (i, toUpper, k) => {
    const on = letters[i].classList.contains('on');
    upper[i] = toUpper;
    scales[i] = k;
    cancelAnimationFrame(popping[i]);
    pops[i] = still.matches ? 1 : 0.8;
    draw(i);
    letters[i].classList.toggle('on', on);
    measure();
    if (still.matches) return;
    const from = performance.now();
    const step = (now) => {
      const t = (now - from) / 1000;
      pops[i] = t > 0.6 ? 1 : 1 - 0.2 * Math.exp(-7 * t) * Math.cos(16 * t);
      size(i);
      measure();
      if (t <= 0.6) popping[i] = requestAnimationFrame(step);
    };
    popping[i] = requestAnimationFrame(step);
  };
  // turns the letter if size k calls for it, and returns the size it is now
  const recase = (i, k) => {
    if (WORD[i] === 'P') return k;
    if (!upper[i] && k > MAX) { turn(i, true, 1); return 1; }
    if (upper[i] && k < DROP) { turn(i, false, 1.06); return 1.06; }
    return k;
  };
  const settle = (i, then = () => {}) => {
    stop(i);
    const target = Math.max(MIN, Math.min(scales[i], limit(i)));
    if (Math.abs(target - scales[i]) < 0.005) return then();
    if (still.matches) { resize(i, target); return then(); }
    const STIFF = 38, DAMP = 9.5; // slow, with one soft bounce
    let speed = 0;
    let last = performance.now();
    const step = (now) => {
      const dt = Math.min((now - last) / 1000, 0.032);
      last = now;
      speed += (STIFF * (target - scales[i]) - DAMP * speed) * dt;
      const k = scales[i] + speed * dt;
      const done = Math.abs(k - target) < 0.002 && Math.abs(speed) < 0.02;
      resize(i, done ? target : k);
      quietUntil = Date.now() + REST;
      springs[i] = done ? 0 : requestAnimationFrame(step);
      if (done) then();
    };
    springs[i] = requestAnimationFrame(step);
  };

  box.querySelectorAll('i').forEach((handle) => {
    const sx = handle.className.endsWith('w') ? -1 : 1;
    const sy = handle.className.startsWith('n') ? -1 : 1;
    handle.addEventListener('pointerdown', (e) => {
      if (!current) return;
      e.preventDefault();
      const i = letters.indexOf(current);
      stop(i);
      clearTimeout(fading);
      handle.setPointerCapture(e.pointerId);
      drag = { i, x: e.clientX, y: e.clientY, from: scales[i], max: limit(i), height: parseFloat(getComputedStyle(mark).fontSize) * X_HEIGHT };
      touched = true;
    });
    handle.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const pull = ((e.clientX - drag.x) * sx + (e.clientY - drag.y) * sy) / (drag.height * 1.4);
      let k = drag.from + pull;
      const next = recase(drag.i, k);
      if (next !== k) { // carry on dragging from the new size
        drag.from += next - k;
        drag.max = limit(drag.i);
        k = next;
      }
      // resists past either limit
      if (k > drag.max) k = drag.max + (k - drag.max) * 0.5;
      if (k < MIN) k = MIN - (MIN - k) * 0.5;
      resize(drag.i, Math.max(FLOOR, Math.min(k, CEILING)));
      quietUntil = Date.now() + REST;
    });
    const end = (e) => {
      if (!drag) return;
      const { i } = drag;
      drag = null;
      const touch = e.pointerType === 'touch';
      // stay on the letter until it has eased back, then let go if the mouse has left
      settle(i, () => { if (!touch && !drag && current === letters[i] && !mark.matches(':hover')) point(null); });
      if (touch) fading = setTimeout(release, SHOWN);
    };
    handle.addEventListener('pointerup', end);
    handle.addEventListener('pointercancel', end);
  });
  // arrow keys resize a focused letter
  mark.addEventListener('keydown', (e) => {
    const i = letters.indexOf(e.target);
    if (i < 0 || (e.key !== 'ArrowUp' && e.key !== 'ArrowDown')) return;
    e.preventDefault();
    stop(i);
    point(letters[i]);
    resize(i, recase(i, Math.min(CEILING, Math.max(FLOOR, scales[i] + (e.key === 'ArrowUp' ? 0.1 : -0.1)))));
    quietUntil = Date.now() + REST;
    settle(i);
  });

  letters.forEach((letter, i) => letter.addEventListener('click', () => {
    fontOf[i] = FONTS[(FONTS.indexOf(fontOf[i]) + 1) % FONTS.length];
    touched = true;
    quietUntil = Date.now() + REST;
    paint();
  }));
  // Enter and Space work like a click
  mark.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    e.target.click();
  });

  // every so often an accent font moves to another letter, so the logo stays alive
  const pick = (list) => list[Math.floor(Math.random() * list.length)];
  const drift = () => {
    // hold still while someone is looking closely, or prefers less motion
    if (still.matches || document.hidden || Date.now() < quietUntil || current) return;
    const all = [...fontOf.keys()];
    const accents = all.filter((i) => fontOf[i] !== 'sans');
    const plain = all.filter((i) => fontOf[i] === 'sans');
    if (!accents.length || !plain.length) { fontOf = newMix(); return paint(); }
    const from = pick(accents);
    const to = pick(plain);
    fontOf[to] = fontOf[from] === 'pixel' ? 'pixel' : pick(ACCENTS.filter((f) => f !== fontOf[from]));
    fontOf[from] = 'sans';
    paint();
  };
  setInterval(drift, EVERY);

  // Arrival: the construction draws itself and stays until the page is ready.
  if (!still.matches) {
    mark.classList.add('building');
    document.documentElement.classList.add('arriving');
    const pause = (ms) => new Promise((done) => setTimeout(done, ms));
    const loaded = new Promise((done) => (document.readyState === 'complete' ? done() : addEventListener('load', done, { once: true })));
    // hold the letters together for a moment, then let them out slowly
    const HOLD = 700, SPREAD = 2200; // ms
    const spread = new Promise((done) => {
      const from = performance.now();
      const step = (now) => {
        const t = Math.min(1, Math.max(0, (now - from - HOLD) / SPREAD));
        tight = 1 - (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
        if (mark.clientWidth) measure();
        if (t < 1) requestAnimationFrame(step);
        else done();
      };
      requestAnimationFrame(step);
    });
    // never stuck behind a slow image
    Promise.all([spread, Promise.race([Promise.all([loaded, document.fonts.ready]), pause(5000)])])
      .then(() => {
        mark.classList.remove('building');
        document.documentElement.classList.remove('arriving');
      });
  }

  // a short shuffle on arrival, like type being tried out
  (async () => {
    paint();
    await Promise.all(Object.values(TYPE).map((f) =>
      document.fonts.load(`${f.weight} 100px "${f.family}"`, 'PranvHxRAV').catch(() => {})));
    shapes.clear(); // anything read before the fonts arrived
    paint();
    if (still.matches) return;
    for (let tick = 0; tick < 6; tick++) {
      fontOf = newMix();
      paint();
      await new Promise((done) => setTimeout(done, 90 + tick * 15));
      if (touched) return; // the visitor has already taken over
    }
    fontOf = [...mix];
    paint();
  })();
}

/* ---------- projects ---------- */
const HOME = { projects: 5, experiments: 6 }; // how many the home page shows; the rest are a click away

function projectCard(p, i) {
  const href = p.study ? `work/${p.id}` : p.external;
  const card = el('a', { className: i === 0 ? 'card lead' : 'card', href });
  if (!p.study) Object.assign(card, { target: '_blank', rel: 'noopener' });

  card.append(
    el('div', { className: 'shot' },
      el('img', { src: p.cover, alt: '', loading: 'lazy' })),
    el('div', { className: 'meta' },
      el('h3', { textContent: p.title }),
      el('span', { className: 'go', ariaHidden: 'true', textContent: p.study ? '→' : '↗' }),
      el('span', { className: 'year', textContent: `${p.org} · ${p.year}` })),
    el('p', { textContent: p.caption, title: p.caption }),
  );
  return card;
}

function experimentTile(x) {
  const tile = el('button', { type: 'button', className: 'tile' },
    el('img', { src: x.thumb, alt: '', loading: 'lazy' }),
    el('span', { textContent: x.title }));
  tile.addEventListener('click', () => openViewer(x));
  return tile;
}

function render(name) {
  if (name === 'projects') {
    $('#project-cards').replaceChildren(...PROJECTS.slice(0, HOME.projects).map(projectCard));
    $('#projects-label sup').textContent = PROJECTS.length;
  } else {
    $('#experiment-tiles').replaceChildren(...EXPERIMENTS.slice(0, HOME.experiments).map(experimentTile));
    $('#experiments-label sup').textContent = EXPERIMENTS.length;
  }
  const hidden = (name === 'projects' ? PROJECTS : EXPERIMENTS).length - HOME[name];
  $(`#${name}-more`).hidden = hidden <= 0;
  $(`#${name}-more`).replaceChildren(`See ${hidden} more `, el('span', { className: 'arrow', textContent: '→' }));
}

function setView(view) {
  localStorage.setItem('view', view);
  document.querySelectorAll('.cards').forEach((c) => c.classList.toggle('list', view === 'list'));
  document.querySelectorAll('[data-view]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.view === view));
}
document.querySelectorAll('[data-view]').forEach((b) => b.addEventListener('click', () => setView(b.dataset.view)));

/* ---------- experiment viewer ---------- */
const viewer = $('#viewer');

function openViewer(x) {
  const isVideo = x.media.endsWith('.mp4');
  const media = isVideo
    ? el('video', { src: x.media, controls: true, loop: true, autoplay: true, playsInline: true })
    : el('img', { src: x.media, alt: x.title });
  $('#viewer-media').replaceChildren(media);
  $('#viewer-title').textContent = x.title;
  $('#viewer-text').textContent = x.description || '';
  $('#viewer-tools').textContent = [x.category, x.tools].filter(Boolean).join(' · ');
  viewer.showModal();
}
$('.close', viewer).addEventListener('click', () => viewer.close());
viewer.addEventListener('click', (e) => { if (e.target === viewer) viewer.close(); });
viewer.addEventListener('close', () => $('#viewer-media').replaceChildren());

/* ---------- case studies (/work/<id>) ---------- */
const studyId = () => (location.hash ? undefined : location.pathname.match(/^\/new\/work\/([\w-]+)\/?$/)?.[1]);
let homeScroll = 0;
const PAGES = { index: 'Index', experiments: 'Experiments', about: 'About' };

// fetched before the transition starts, so the screen never freezes waiting on the network
const studies_ = new Map();
function fetchStudy(id) {
  if (!studies_.has(id)) studies_.set(id, fetch(`/new/projects/${id}/index.html`, { cache: 'no-cache' })
    .then((res) => { if (!res.ok) throw new Error(res.status); return res.text(); })
    .catch((e) => { studies_.delete(id); throw e; }));
  return studies_.get(id);
}

async function route() {
  // links saved in the old #work/<id> form move to the real address
  const old = location.hash.match(/^#work\/([\w-]+)$/)?.[1];
  if (old) history.replaceState(null, '', `/new/work/${old}`);
  const id = studyId();
  const project = PROJECTS.find((p) => p.id === id && p.study);
  const wasHome = !$('#home').hidden;
  const page = PAGES[location.hash.slice(1)];
  Object.keys(PAGES).forEach((key) => { $(`#${key}`).hidden = PAGES[key] !== page; });
  document.querySelectorAll('.corner .word').forEach((a) => a.toggleAttribute('aria-current', !id && a.hash === location.hash));
  if (page) {
    if (wasHome) homeScroll = scrollY;
    $('#home').hidden = true;
    $('#study').hidden = true;
    document.title = `${page} — Pranav Chaparala`;
    scrollTo(0, 0);
    return;
  }

  if (!project) {
    $('#home').hidden = false;
    $('#study').hidden = true;
    document.title = 'Pranav Chaparala — Designer & Creative Technologist';
    if (!wasHome) scrollTo(0, homeScroll);
    return;
  }

  if (wasHome) homeScroll = scrollY;
  const body = $('#study-body');
  body.replaceChildren(el('p', { textContent: 'Loading…' }));
  $('#home').hidden = true;
  $('#study').hidden = false;
  document.title = `${project.title} — Pranav Chaparala`;
  scrollTo(0, 0);

  const base = `projects/${project.id}/`;
  try {
    const doc = new DOMParser().parseFromString(await fetchStudy(project.id), 'text/html');
    const content = doc.querySelector('.case-study-container');
    if (studyId() !== project.id) return;

    content.querySelectorAll('[src]').forEach((n) => {
      const src = n.getAttribute('src');
      if (!/^(https?:|\/|data:)/.test(src)) n.setAttribute('src', base + src);
    });
    // drop the old site's inline styling so this stylesheet applies
    content.querySelectorAll('[style]').forEach((n) => n.removeAttribute('style'));

    if (project.intro) {
      const meta = content.querySelector('.meta-grid');
      [...content.children].filter((n) => n.matches('.body-text, .tagline') && meta && n.compareDocumentPosition(meta) & Node.DOCUMENT_POSITION_FOLLOWING).forEach((n) => n.remove());
      meta?.before(...project.intro.map((text) => el('p', { className: 'body-text', textContent: text })));
    }
    body.replaceChildren(...content.childNodes);
    if (project.external) {
      const link = el('a', { className: 'visit', href: project.external, target: '_blank', rel: 'noopener', textContent: 'Visit live ↗' });
      const title = body.querySelector('h1');
      if (title) title.after(link); else body.prepend(link);
    }
    const studies = PROJECTS.filter((p) => p.study);
    const next = studies[(studies.indexOf(project) + 1) % studies.length];
    body.append(el('a', { className: 'next', href: `work/${next.id}` },
      el('span', { textContent: 'Next project' }), el('span', { textContent: `${next.title} →` })));
    body.querySelectorAll('video').forEach((v) => { v.muted = true; v.play().catch(() => {}); });
    body.querySelectorAll('img').forEach((img) => {
      if (img.closest('a')) return;
      img.tabIndex = 0;
      img.setAttribute('role', 'button');
      img.setAttribute('aria-label', `Enlarge ${img.alt || 'image'}`);
    });
  } catch {
    body.replaceChildren(el('p', { textContent: 'This case study could not be loaded.' }));
  }
}
// hash changes and Back/Forward can both fire for one move; route once per address
let routed = location.href;
const moved = async () => {
  if (location.href === routed) return;
  routed = location.href;
  // the browser photographs the old page, route() builds the new one, then one gives way to the other
  const show = () => route().then(() => dispatchEvent(new Event('routed')));
  const id = studyId();
  if (id) await fetchStudy(id).catch(() => {}); // route() reports a failure itself
  if (routed !== location.href) return;
  if (!document.startViewTransition || document.hidden || matchMedia('(prefers-reduced-motion: reduce)').matches) return show();
  // a second click part-way through skips the first transition; that is not an error
  const transition = document.startViewTransition(show);
  transition.ready.catch(() => {});
};
addEventListener('hashchange', moved);
addEventListener('popstate', moved);
// moving to or from a case study changes the path, so do it here rather than reload
addEventListener('click', (e) => {
  const a = e.target.closest?.('a[href]');
  if (!a || a.target || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const to = new URL(a.href);
  const study = /^\/new\/work\/[\w-]+\/?$/;
  if (to.origin !== location.origin || !(study.test(to.pathname) || (study.test(location.pathname) && to.pathname === '/new/'))) return;
  e.preventDefault();
  history.pushState(null, '', to.pathname + to.hash);
  dispatchEvent(new HashChangeEvent('hashchange'));
});

/* ---------- theme ---------- */
$('#theme').addEventListener('click', () => {
  const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = next;
  localStorage.setItem('theme', next);
});

buildMark();
render('projects');
render('experiments');
setView(localStorage.getItem('view') || 'grid');
route();

/* ---------- margin lines come back once the page is scrolled ---------- */
const markScroll = () => document.documentElement.classList.toggle('scrolled', scrollY > 160);
addEventListener('scroll', markScroll, { passive: true });
markScroll();

/* ---------- tap a case study picture to read it up close ---------- */
const zoomImg = el('img', { alt: '' });
const zoomPan = el('div', { className: 'pan' }, zoomImg);
const zoomClose = el('button', { type: 'button', className: 'close', textContent: 'Close' });
const zoom = el('dialog', { id: 'zoom' }, zoomPan, zoomClose);
zoom.setAttribute('aria-label', 'Enlarged image');
document.body.append(zoom);

// at: where on the picture was tapped, 0 to 1, so that spot is what comes up
function enlarge(img, at = { x: .5, y: .5 }) {
  zoomImg.src = img.currentSrc || img.src;
  zoomImg.alt = img.alt;
  zoom.showModal();
  // a phone gets up to 2.5 screens of width to pan across; never past the file's own pixels
  const room = innerWidth > 600 ? innerWidth - 64 : innerWidth * 2.5;
  zoomImg.style.width = `${Math.max(Math.min(img.naturalWidth, room), Math.min(innerWidth, img.clientWidth))}px`;
  zoomPan.scrollTo(at.x * zoomImg.offsetWidth - zoomPan.clientWidth / 2, at.y * zoomImg.offsetHeight - zoomPan.clientHeight / 2);
}

$('#study-body').addEventListener('click', (e) => {
  const img = e.target.closest('img[role="button"]');
  if (!img || !img.naturalWidth) return;
  const box = img.getBoundingClientRect();
  // a click from the keyboard or a screen reader has no position
  enlarge(img, e.detail ? { x: (e.clientX - box.left) / box.width, y: (e.clientY - box.top) / box.height } : undefined);
});
$('#study-body').addEventListener('keydown', (e) => {
  if ((e.key !== 'Enter' && e.key !== ' ') || !e.target.matches('img[role="button"]') || !e.target.naturalWidth) return;
  e.preventDefault();
  enlarge(e.target);
});
zoom.addEventListener('click', () => zoom.close()); // a drag pans; only a tap gets here
addEventListener('popstate', () => zoom.close());
addEventListener('hashchange', () => zoom.close());
