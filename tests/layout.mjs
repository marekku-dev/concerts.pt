// Проверка вёрстки в браузере: npm run test:layout, после npm run build.
//   npm run test:layout              все страницы
//   npm run test:layout -- muse u2   только те, где в адресе есть эти слова
// Нужен Google Chrome. Смотрим собранный dist/, живой сайт не открываем.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { chromium } from 'playwright-core';

const DIST = new URL('../dist/', import.meta.url).pathname;
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
    let file = path.join(DIST, decodeURIComponent(req.url.split('?')[0]));
    if (file.endsWith('/')) file += 'index.html';
    if (!file.startsWith(DIST) || !fs.existsSync(file)) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
});
await new Promise((ok) => { server.listen(0, '127.0.0.1', ok); });
const base = `http://127.0.0.1:${server.address().port}`;

const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? walk(path.join(dir, f.name)) : path.join(dir, f.name)));
const only = process.argv.slice(2);
const urls = walk(DIST).filter((f) => f.endsWith('index.html')).map((f) => `/${f.slice(DIST.length, -10)}`)
    .filter((u) => !/draft|festival-demo/.test(u) && (!only.length || only.some((w) => u.includes(w)))).sort();

// Выполняется на странице. Возвращает список замечаний
function look() {
    const out = [];
    const box = (e) => e.getBoundingClientRect();
    const wide = document.documentElement.scrollWidth - innerWidth;
    if (wide > 0) out.push(`страница шире экрана на ${wide}px`);
    for (const h of document.querySelectorAll('.event .month-heading')) {
        if (!h.offsetParent || h.closest('.page-video')) continue;
        if (box(h).height > 60) out.push(`заголовок в три строки: ${h.textContent}`);
        const card = box(h.closest('.month-group'));
        if (Math.abs(box(h).left - card.left - 12) > 1) out.push(`заголовок не по левому краю: ${h.textContent}`);
    }
    const line = document.querySelector('.timeline');
    if (line) {
        const all = box(line);
        const marks = [...line.querySelectorAll('time, .end')].map(box);
        marks.forEach((m, i) => { if (i && m.left < marks[i - 1].right + 5) out.push('график вечера: подписи слиплись'); });
        const last = [...line.querySelectorAll('li:not(.end)')].pop();
        if (Math.abs(box(last).right - all.right) > 1) out.push('график вечера не доходит до края');
        const main = line.querySelector('.main');
        const where = document.querySelectorAll('.page-facts dl .fact')[1];
        // Артист стоит либо слева, либо ровно под Where, либо раньше него
        if (where && box(main).left > box(where).left + 1) out.push('график вечера: артист правее колонки Where');
    }
    return out;
}

const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME, args: ['--no-sandbox'] } : { channel: 'chrome' });
const jobs = urls.flatMap((u) => [360, 1280].map((w) => [u, w]));
const count = jobs.length;
const bad = [];
await Promise.all(Array.from({ length: 6 }, async () => {
    const page = await browser.newPage();
    let now = '';
    page.on('pageerror', (e) => bad.push(`${now}: ошибка в скрипте: ${e.message}`));
    // Наружу не ходим: ни счётчиков, ни YouTube
    await page.route('**/*', (r) => (r.request().url().startsWith(base) ? r.continue() : r.abort()));
    while (jobs.length) {
        const [u, w] = jobs.shift();
        now = `${u} ${w}px`;
        await page.setViewportSize({ width: w, height: 900 });
        await page.goto(base + u, { waitUntil: 'load' });
        for (const m of await page.evaluate(look)) bad.push(`${now}: ${m}`);
    }
}));
await browser.close();
server.close();
if (bad.length) { console.error(`${bad.sort().join('\n')}\n\nЗамечаний: ${bad.length}`); process.exit(1); }
console.log(`Вёрстка в порядке: страниц ${urls.length}, проверок ${count}`);
