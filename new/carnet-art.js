/* The two Carnet objects. Each is a photo-style blank (in art/), with your cover in the middle
   and the same photo screened back over it, so its grooves, wrap and light sit on top. */
const CarnetArt = (() => {
  const div = (name, ...kids) => el('span', { className: name }, ...kids);
  const photo = (name, src) => el('img', { className: name, src, alt: '' });
  // one blank for each theme; the stylesheet shows the right one
  const blank = (name) => [photo('base lit', `art/${name}.jpg`), photo('base dim', `art/${name}-dark.jpg`)];
  const printed = (src) => {
    const node = div('print');
    node.style.backgroundImage = `url("${src}")`;
    return node;
  };
  // cover, then the photo again above it; nothing extra while there is no cover
  const layers = (src) => (src ? [printed(src), div('glaze')] : []);

  return {
    watch: (d) => div('case', ...blank('case'), ...layers(d.art), ...(d.art ? [] : [div('untitled', d.title)])),
    repeat: (d) => div('sleeve', ...blank('tray'), ...layers(d.art)),
  };
})();
