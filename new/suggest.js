/* Other releases by the album's artist, from Apple's public catalogue.
   Used by the About page and by the local edit page. */
async function sameArtist(entry) {
  const artist = entry.sub.split('·')[0].trim();
  if (!entry.art || !artist) return [];
  const query = new URLSearchParams({ term: artist, attribute: 'artistTerm', entity: 'album', limit: 15 });
  const { results } = await (await fetch(`https://itunes.apple.com/search?${query}`)).json();
  const same = (a, b) => a.toLowerCase() === b.toLowerCase();
  const single = (r) => / - Single$/.test(r.collectionName);
  return results
    .filter((r) => same(r.artistName, artist) && !same(r.collectionName, entry.title))
    .sort((a, b) => single(a) - single(b)) // full records and EPs first
    .slice(0, 3)
    .map((r) => ({ title: r.collectionName, art: r.artworkUrl100.replace('100x100', '600x600'), url: r.collectionViewUrl }));
}
