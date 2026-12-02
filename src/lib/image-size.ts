import { existsSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';

const dimensions = new Map<string, Promise<{ width: number; height: number } | undefined>>();

export function imageSize(src: string) {
  if (!dimensions.has(src)) {
    const file = join(process.cwd(), 'public', src.slice(1));
    dimensions.set(src, existsSync(file)
      ? sharp(file).metadata().then(({ width, height }) => width && height ? { width, height } : undefined)
      : Promise.resolve(undefined));
  }
  return dimensions.get(src);
}
