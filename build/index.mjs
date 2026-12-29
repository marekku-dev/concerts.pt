#!/usr/bin/env node
/*
 * Сборка сайта: npm run build. Из data/ и src/ получается готовая папка dist/,
 * её и публикует Netlify. dist/ в git не хранится и каждый раз собирается заново.
 */
import fs from 'node:fs';
import path from 'node:path';
import { DIST, ROOT, SITE, today, write } from './config.mjs';
import { urls } from './layout.mjs';
import { homePages } from './home.mjs';
import { venuePages } from './pages/venues.mjs';
import { cityPages } from './pages/cities.mjs';
import { spainPage } from './pages/spain.mjs';
import { artistPages } from './pages/artists.mjs';
import { archivePage } from './pages/archive.mjs';

// Повторы нужны, когда рядом работает npm run dev и собирает ту же папку
fs.rmSync(DIST, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });

// Файлы, которые идут в dist как есть
function copy(from, to) {
    const src = path.join(ROOT, from);
    if (!fs.statSync(src).isDirectory()) { write(to, fs.readFileSync(src)); return; }
    for (const f of fs.readdirSync(src)) if (f !== '.DS_Store') copy(path.join(from, f), path.join(to, f));
}
copy('src/static', '.');
copy('src/css', 'css');
copy('src/js', 'js');
copy('src/shared', 'shared');
for (const f of ['concerts.json', 'venues.json']) copy(`data/${f}`, `data/${f}`);

for (const l of ['en', 'pt']) {
    venuePages(l);
    cityPages(l);
    spainPage(l);
    artistPages(l);
    archivePage(l);
}
homePages();

write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${SITE}/</loc>
    <lastmod>${today}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>1.0</priority>
  </url>
${urls.map((u) => `  <url>\n    <loc>${SITE}${u}</loc>\n  </url>\n`).join('')}</urlset>
`);

console.log(`[build] Готово: dist/, страниц — ${urls.length + 1}`);
