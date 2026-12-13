import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const templatePath = resolve('web/index.template.html');
const htmlPath = resolve('web/index.html');
const cssPath = resolve('.cache/app.css');

const template = await readFile(templatePath, 'utf8');
const css = await readFile(cssPath, 'utf8');
const marker = '/*__TAILWIND__*/';

if (!template.includes(marker)) {
  throw new Error(`Missing ${marker} marker in web/index.template.html`);
}

await writeFile(htmlPath, template.replace(marker, css));
process.stdout.write(
  `Wrote web/index.html with ${(css.length / 1024).toFixed(1)} KB of inlined CSS\n`,
);
