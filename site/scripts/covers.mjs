import { createHash } from 'node:crypto';
import sharp from 'sharp';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

// Preserve original artwork for social cards. Only the rendered page uses WebP.
export async function optimizeCovers(dist, catalogues) {
  const games = catalogues.flatMap(catalogue => catalogue.games);
  await mkdir(path.join(dist, 'assets/cache'), { recursive: true });

  async function convert(field, size, quality) {
    const sources = [...new Set(games.map(game => game[field]))]
      .filter(src => /^\/assets\/.*\.(png|jpe?g|webp)$/i.test(src));
    const replacements = new Map();
    async function processNext() {
      while (sources.length) {
        const src = sources.pop();
        const original = await readFile(path.join(dist, src));
        let bytes = await sharp(original).resize(size, size, { fit: 'inside', withoutEnlargement: true })
          .webp({ quality, effort: 2 }).toBuffer();
        if (bytes.length >= original.length) {
          // Even existing small covers need the same immutable URL in HTML and JSON.
          if (field !== 'cover') continue;
          bytes = original;
        }
        const hash = createHash('sha256').update(bytes).digest('hex').slice(0, 16);
        const file = '/assets/cache/' + hash + (bytes === original ? path.extname(src) : '.webp');
        await writeFile(path.join(dist, file), bytes);
        replacements.set(src, file);
      }
    }
    await Promise.all(Array.from({ length: 4 }, processNext));
    console.log(`Optimized ${replacements.size} ${field} images.`);
    return replacements;
  }

  const thumbnails = await convert('cover', 240, 72);
  const posters = await convert('artwork', 800, 74);
  for (const game of games) {
    game.cover = thumbnails.get(game.cover) ?? game.cover;
    game.poster = posters.get(game.artwork);
  }
}
