// Проверка собранного сайта без браузера: npm test, после npm run build.
// Запускается и на Netlify: нашлась ошибка — сайт не публикуется, остаётся прежний.
import fs from 'node:fs';
import path from 'node:path';

const DIST = new URL('../dist/', import.meta.url).pathname;
const SITE = 'https://concerts.pt';
const errors = [];
const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? walk(path.join(dir, f.name)) : path.join(dir, f.name)));
const files = walk(DIST).map((f) => f.slice(DIST.length - 1));
const has = new Set(files);
const exists = (p) => has.has(p) || has.has(`${p.replace(/\/$/, '')}/index.html`);
const pages = files.filter((f) => f.endsWith('.html'));
const draft = (f) => /^\/(pt\/)?(draft|festival-demo)/.test(f);
if (pages.length < 50) errors.push(`страниц всего ${pages.length}: сборка сломалась`);

const titles = new Map();
for (const f of pages) {
    const html = fs.readFileSync(DIST + f.slice(1), 'utf8');
    const bad = (m) => errors.push(`${f}: ${m}`);
    const one = (re) => (html.match(re) || [])[1] || '';
    // Битые ссылки, картинки, стили, градиенты
    const links = [...html.matchAll(/(?:href|src)="(\/[^"#?]*)/g), ...html.matchAll(/url\((\/[^)]+)\)/g)].map((m) => m[1]);
    for (const l of new Set(links)) if (!l.startsWith('//') && !l.startsWith('/api/') && !exists(decodeURI(l))) bad(`ведёт в никуда: ${l}`);
    // Дыры в данных видно по словам из кода
    const text = html.replace(/<(script|style)[\s\S]*?<\/\1>/g, ' ');
    const hole = text.replace(/<[^>]+>/g, ' ').match(/\b(undefined|NaN|null)\b|\[object/);
    if (hole) bad(`на странице слово «${hole[0]}»`);
    if (/="[^"]*\bundefined\b/.test(text)) bad('undefined в разметке');
    if ((html.match(/<h1/g) || []).length !== 1) bad('нужен ровно один заголовок h1');
    for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) try { JSON.parse(m[1]); } catch { bad('разметка для Google не читается'); }
    if (draft(f)) continue;
    if (!one(/<title>([^<]+)/)) bad('нет title');
    if (!one(/name="description" content="([^"]+)/)) bad('нет описания');
    // У закрытых от поисковиков страниц заголовки могут совпасть
    const title = one(/<title>([^<]+)/);
    if (!html.includes('content="noindex')) {
        if (titles.has(title)) bad(`такой же title, как у ${titles.get(title)}`);
        titles.set(title, f);
    }
    // Две языковые версии ссылаются друг на друга
    for (const l of ['en', 'pt']) { const to = one(new RegExp(`hreflang="${l}" href="${SITE}([^"]*)"`)); if (!exists(to)) bad(`нет версии ${l}: ${to}`); }
    const picture = one(/og:image" content="https:\/\/concerts\.pt([^"]+)/);
    if (!exists(picture)) bad(`нет картинки для чата ${picture}`);
}

for (const [, u] of fs.readFileSync(`${DIST}sitemap.xml`, 'utf8').matchAll(new RegExp(`<loc>${SITE}([^<]+)`, 'g'))) if (!exists(u)) errors.push(`sitemap: нет страницы ${u}`);
// Перенаправления: старого адреса нет, новый есть
for (const line of fs.readFileSync(`${DIST}_redirects`, 'utf8').split('\n').filter(Boolean)) {
    const [from, to] = line.split(' ');
    if (!exists(to)) errors.push(`перенаправление в никуда: ${line}`);
    if (exists(from.replace('*', ''))) errors.push(`перенаправление с живой страницы: ${line}`);
}
// Каждая страница, которая была на сайте, есть или перенаправлена
const moved = fs.readFileSync(`${DIST}_redirects`, 'utf8');
for (const x of JSON.parse(fs.readFileSync(new URL('../data/addresses.json', import.meta.url)))) for (const u of [`/${x.en}/`, `/pt/${x.pt}/`]) if (!exists(u) && !moved.includes(`${u}* `)) errors.push(`пропала страница ${u}`);

if (errors.length) { console.error(`${errors.slice(0, 40).join('\n')}\n\nОшибок: ${errors.length}`); process.exit(1); }
console.log(`Сайт в порядке: страниц ${pages.length}`);
