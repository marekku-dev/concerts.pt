#!/usr/bin/env node
/*
 * Сборка сайта: npm run build. Из data/ и src/ получается готовая папка dist/,
 * её и публикует Netlify. dist/ в git не хранится и каждый раз собирается заново.
 */
import fs from 'node:fs';
import path from 'node:path';
import { DIST, ROOT, SITE, today, write } from './config.mjs';
import { artists, pt, trips } from './events.mjs';
import { slugify } from './util.mjs';
import { urls } from './layout.mjs';
import { redirects } from './addresses.mjs';
import { homePage } from './home.mjs';
import { venuePages } from './pages/venues.mjs';
import { cityPages } from './pages/cities.mjs';
import { spainPage } from './pages/spain.mjs';
import { artistPages } from './pages/artists.mjs';
import { mailEvents } from './mail.mjs';
import { demoPage } from './pages/demo.mjs';
import { salePages } from './pages/demo-sale.mjs';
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
// Стили склеиваем в один файл, порядок важен
write('css/site.css', ['base', 'cards', 'subscribe', 'cookies', 'pages', 'timetable', 'wayhome', 'sale'].map((f) => fs.readFileSync(path.join(ROOT, `src/css/${f}.css`), 'utf8')).join('\n'));
copy('src/js', 'js');

for (const l of ['en', 'pt']) {
    homePage(l);
    venuePages(l);
    cityPages(l);
    spainPage(l);
    artistPages(l);
    archivePage(l);
}
// Черновик Primavera есть всегда, остальные демо только с DEMO: localhost (npm run dev)
// и адреса веток в Netlify. Там от поисковиков закрыто всё.
demoPage();
salePages();
if (process.env.DEMO) {
    write('_headers', '/*\n  X-Robots-Tag: noindex, nofollow\n');
}

// Номер сборки (CHANGELOG.md): открыл /build.txt и видно, что сейчас на сайте
const [, build, builtOn] = fs.readFileSync(path.join(ROOT, 'CHANGELOG.md'), 'utf8').match(/^## (\d+) — (.+)$/m) || [];
if (build) write('build.txt', `${build}\n${builtOn}\n`);

write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${SITE}/</loc>
    <lastmod>${today}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>1.0</priority>
  </url>
${urls.filter((u) => u !== '/').map((u) => `  <url>\n    <loc>${SITE}${u}</loc>\n  </url>\n`).join('')}</urlset>
`);

// Те же концерты для писем: отсюда их берут функции Netlify
fs.writeFileSync(path.join(ROOT, 'newsletter/events.json'), JSON.stringify(mailEvents(), null, 1));

// Для каких артистов функция setlist ходит на setlist.fm. Тёзку исправляет поле mbid в файле артиста.
const acts = [...new Set([...pt, ...trips].filter((e) => e.slug && !e.fest).flatMap((e) => e.key.split(', ')))];
fs.writeFileSync(path.join(ROOT, 'newsletter/artists.json'), JSON.stringify(Object.fromEntries(acts.map((name) => [slugify(name), { name, mbid: (artists[name] || {}).mbid }])), null, 1));

const moved = redirects();
console.log(`[build] Готово: dist/, страниц — ${urls.length}, перенаправлений со старых адресов — ${moved}`);
