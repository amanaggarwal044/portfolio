import assert from 'node:assert/strict';
import { access, mkdtemp, readFile, readdir, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { build } from '../scripts/build.js';

let out;
let pages;

before(async () => {
  out = await mkdtemp(path.join(os.tmpdir(), 'portfolio-'));
  await build({ out });
  const files = (await readdir(out, { recursive: true })).filter((f) => f.endsWith('.html'));
  pages = await Promise.all(files.map(async (file) => ({ file, html: await readFile(path.join(out, file), 'utf8') })));
});

after(() => rm(out, { recursive: true, force: true }));

test('builds every page', () => {
  assert.deepEqual(
    pages.map((p) => p.file).sort(),
    ['404.html', 'about/index.html', 'contact/index.html', 'index.html', 'projects/index.html'],
  );
});

test('leaves no unfilled template values', () => {
  for (const { file, html } of pages) assert.doesNotMatch(html, /\{\{|undefined|TODO:/, file);
});

test('every internal link and asset exists', async () => {
  for (const { html } of pages) {
    for (const [, url] of html.matchAll(/(?:href|src)="(\/[^"]*)"/g)) {
      const file = url.split('?')[0];
      await access(path.join(out, file.endsWith('/') ? `${file}index.html` : file));
    }
  }
});
