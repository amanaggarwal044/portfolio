// Turns src/ into a static site in dist/. No dependencies.
import { createHash } from 'node:crypto';
import { cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TODO = 'TODO:';

const isTodo = (value) => value.startsWith(TODO);

const escape = (value) =>
  value.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// Placeholder values are shown on the page with a dashed outline.
const text = (value) =>
  isTodo(value) ? `<mark class="todo">${escape(value.slice(TODO.length).trim())}</mark>` : escape(value);

const link = (href, label) => `<a href="${escape(href)}">${escape(label)}</a>`;

function findTodos(value, key = 'site') {
  if (typeof value === 'string') return isTodo(value) ? [key] : [];
  return Object.entries(value).flatMap(([k, v]) => findTodos(v, `${key}.${k}`));
}

function fragments(site, visuals) {
  const contact = [
    { label: 'Email', html: isTodo(site.email) ? text(site.email) : link(`mailto:${site.email}`, site.email) },
    ...site.links.map(({ label, url }) => ({
      label,
      html: isTodo(url) ? text(url) : link(url, url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')),
    })),
  ];

  return {
    name: escape(site.name),
    nameLines: site.name.split(' ').map((word) => `<span>${escape(word)}</span>`).join(' '),
    role: text(site.role),
    intro: text(site.intro),
    builds: site.builds
      .map(({ word, shape }) => `<span data-shape="${escape(shape)}">${escape(word)}</span>`)
      .join('<span class="comma">, </span>'),
    bio: site.bio.map((p) => `<p>${text(p)}</p>`).join('\n'),
    projectCards: site.projects
      .map(
        (p) => `<a class="card" href="/projects/" draggable="false">
  <h3>${text(p.title)}</h3>
  ${visuals[p.visual] ?? ''}
</a>`,
      )
      .join('\n'),
    projectDetails: site.projects
      .map(
        (p) => `<article class="project">
  <h2>${text(p.title)}</h2>
  <div>
    <p>${text(p.details)}</p>
    <p class="muted">${text(p.tech)}</p>
    ${p.url ? `<p>${link(p.url, 'View project')}</p>` : ''}
  </div>
</article>`,
      )
      .join('\n'),
    skills: site.skills.map((s) => `<li>${text(s)}</li>`).join('\n'),
    experience: site.experience
      .map(
        (job) => `<article class="job">
  <div><h3>${text(job.title)}</h3><p>${text(job.place)}</p><p class="muted">${text(job.dates)}</p></div>
  <p>${text(job.summary)}</p>
</article>`,
      )
      .join('\n'),
    contact: contact.map((c) => `<div><dt>${escape(c.label)}</dt><dd>${c.html}</dd></div>`).join('\n'),
  };
}

function fill(template, values) {
  return template.replace(/\{\{(\w+)\}\}/g, (_, key) => {
    if (!(key in values)) throw new Error(`Unknown template value: {{${key}}}`);
    return values[key];
  });
}

export async function build({ src = path.join(root, 'src'), out = path.join(root, 'dist') } = {}) {
  const read = (file) => readFile(path.join(src, file), 'utf8');
  const site = JSON.parse(await read('site.json'));
  const [header, footer, ...versioned] = await Promise.all([
    read('partials/header.html'),
    read('partials/footer.html'),
    read('assets/styles.css'),
    read('assets/motion.js'),
    read('assets/shapes.js'),
  ]);
  const visuals = {};
  for (const file of await readdir(path.join(src, 'visuals'))) {
    visuals[path.basename(file, '.svg')] = await read(`visuals/${file}`);
  }
  const shared = {
    ...fragments(site, visuals),
    year: String(new Date().getFullYear()),
    assetVersion: createHash('sha256').update(versioned.join('')).digest('hex').slice(0, 10),
    pageDescription: escape(isTodo(site.intro) ? `${site.name}'s portfolio` : site.intro),
  };

  await rm(out, { recursive: true, force: true });
  await mkdir(out, { recursive: true });
  await cp(path.join(src, 'assets'), path.join(out, 'assets'), { recursive: true });

  const pages = (await readdir(path.join(src, 'pages'))).filter((f) => f.endsWith('.html'));
  for (const file of pages) {
    const slug = path.basename(file, '.html');
    const page = await read(`pages/${file}`);
    const title = page.match(/^<!-- title:(.*?)-->/)?.[1].trim();
    const values = { ...shared, pageTitle: escape(title ? `${title} | ${site.name}` : site.name) };
    const body = page.replace(/^<!--.*?-->\n/, '');
    const html = fill(header + body + footer, values).replace(
      `<a href="/${slug}/">`,
      `<a href="/${slug}/" aria-current="page">`,
    );

    // about.html becomes about/index.html, so its address is /about/.
    const target = ['index', '404'].includes(slug) ? file : `${slug}/index.html`;
    await mkdir(path.dirname(path.join(out, target)), { recursive: true });
    await writeFile(path.join(out, target), html);
  }

  return { pages: pages.length, todos: findTodos(site) };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { pages, todos } = await build();
  console.log(`Built ${pages} pages into dist/`);
  if (todos.length) console.log(`${todos.length} placeholders left in src/site.json:\n  ${todos.join('\n  ')}`);
}
