import sharp from 'sharp';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

// Generate one thumbnail per local cover. Keep originals for share images and artwork.
export async function optimizeCovers(dist, catalogues) {
  const sources = [...new Set(catalogues.flatMap(({ games }) => games.map(game => game.cover)))]
    .filter(src => /^\/assets\/.*\.(png|jpg)$/i.test(src));
  const replacements = new Map();
  await mkdir(path.join(dist, 'assets/thumbs'), { recursive: true });
  async function convert() {
    while (sources.length) {
      const src = sources.pop();
      const original = await readFile(path.join(dist, src));
      const bytes = await sharp(original).resize(480, 480, { fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 84, effort: 2 }).toBuffer();
      if (bytes.length >= original.length) continue;
      const file = '/assets/thumbs/' + src.slice(8).replaceAll('/', '_') + '.webp';
      await writeFile(path.join(dist, file), bytes);
      replacements.set(src, file);
    }
  }
  await Promise.all(Array.from({ length: 4 }, convert));
  for (const { games } of catalogues) {
    for (const game of games) game.cover = replacements.get(game.cover) ?? game.cover;
  }
  console.log(`Optimized ${replacements.size} game covers.`);
}
