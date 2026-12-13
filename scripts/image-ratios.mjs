import { readFile, readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const IMAGE_ROOT = 'web/assets/images';
const OUTPUT = 'shared/image-ratios.ts';

function readWebpSize(buffer) {
  if (buffer.toString('ascii', 0, 4) !== 'RIFF') return null;
  const chunk = buffer.toString('ascii', 12, 16);
  if (chunk === 'VP8X') {
    return {
      width: buffer.readUIntLE(24, 3) + 1,
      height: buffer.readUIntLE(27, 3) + 1,
    };
  }
  if (chunk === 'VP8 ') {
    return {
      width: buffer.readUInt16LE(26) & 0x3fff,
      height: buffer.readUInt16LE(28) & 0x3fff,
    };
  }
  if (chunk === 'VP8L') {
    const bits = buffer.readUInt32LE(21);
    return {
      width: (bits & 0x3fff) + 1,
      height: ((bits >> 14) & 0x3fff) + 1,
    };
  }
  return null;
}

async function listWebp(dir, prefix) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const absolute = join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await listWebp(absolute, `${prefix}/${entry.name}`)));
    } else if (entry.name.endsWith('.webp')) {
      files.push({ absolute, publicPath: `${prefix}/${entry.name}` });
    }
  }
  return files;
}

const files = await listWebp(IMAGE_ROOT, '/assets/images');
const ratios = {};
for (const file of files) {
  const size = readWebpSize(await readFile(file.absolute));
  if (size) ratios[file.publicPath] = size;
}

const entries = Object.keys(ratios)
  .sort()
  .map((key) => `  ${JSON.stringify(key)}: { width: ${ratios[key].width}, height: ${ratios[key].height} },`)
  .join('\n');

const content = `// 由 scripts/image-ratios.mjs 生成，请勿手动修改。
export interface ImageSize {
  width: number;
  height: number;
}

export const IMAGE_RATIOS: Record<string, ImageSize> = {
${entries}
};

export function getImageRatio(path: string | null | undefined): ImageSize | undefined {
  return path ? IMAGE_RATIOS[path] : undefined;
}
`;

await writeFile(OUTPUT, content, 'utf8');
console.log(`Wrote ${Object.keys(ratios).length} image sizes to ${OUTPUT}`);
