import type { ImageMetadata } from 'astro';
import { assetPath } from './source.ts';

const assets = import.meta.glob<ImageMetadata>('/src/assets/**/*.*', { import: 'default' });

export async function loadContentImage(filePath: string | undefined, src: string) {
  const importImage = filePath && assets[`/${assetPath(filePath, src)}`];
  if (!importImage) throw new Error(`Could not import image "${src}" from "${filePath}".`);
  return importImage();
}
