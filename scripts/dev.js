// Local preview: serves dist/ and rebuilds when src/ changes.
import { watch } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import path from 'node:path';
import { build } from './build.js';

const dist = path.resolve('dist');
const port = Number(process.env.PORT) || 3000;
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.pdf': 'application/pdf',
};

await build();

let timer;
watch('src', { recursive: true }, () => {
  clearTimeout(timer);
  timer = setTimeout(() => build().then(() => console.log('Rebuilt'), (e) => console.error(e.message)), 100);
});

createServer(async (req, res) => {
  try {
    let file = path.join(dist, decodeURIComponent(new URL(req.url, 'http://localhost').pathname));
    if (file.endsWith(path.sep)) file += 'index.html';
    if (!file.startsWith(dist + path.sep)) throw new Error('Outside dist');
    const body = await readFile(file);
    res.writeHead(200, { 'Content-Type': types[path.extname(file)] ?? 'application/octet-stream' }).end(body);
  } catch {
    const body = await readFile(path.join(dist, '404.html')).catch(() => 'Not found');
    res.writeHead(404, { 'Content-Type': types['.html'] }).end(body);
  }
}).listen(port, '127.0.0.1', () => console.log(`http://localhost:${port}`));
