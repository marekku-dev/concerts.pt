#!/usr/bin/env node
/*
 * Локальный сайт: npm run dev → http://localhost:8000
 * Собирает dist/ и пересобирает при каждом изменении в data/, src/ и build/.
 * Другой порт: PORT=5000 npm run dev
 */
const fs = require('fs');
const http = require('http');
const path = require('path');
const { spawnSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const DIST = path.join(ROOT, 'dist');
const PORT = process.env.PORT || 8000;
const TYPES = {
    '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.ics': 'text/calendar; charset=utf-8', '.xml': 'application/xml', '.txt': 'text/plain; charset=utf-8',
};

const build = () => spawnSync(process.execPath, [path.join(ROOT, 'build/index.mjs')], { stdio: 'inherit', env: { ...process.env, DEMO: '1' } });
build();

let timer;
for (const dir of ['data', 'src', 'build']) {
    fs.watch(path.join(ROOT, dir), { recursive: true }, () => { clearTimeout(timer); timer = setTimeout(build, 150); });
}

http.createServer(async (req, res) => {
    // Функции Netlify локально не работают: сетлисты берём у опубликованной
    if (req.url.startsWith('/api/setlist?')) {
        const live = await fetch(`https://concerts.pt${req.url}`).catch(() => null);
        res.writeHead(live ? live.status : 502, { 'Content-Type': TYPES['.json'], 'Cache-Control': 'no-store' });
        res.end(live ? await live.text() : '{}');
        return;
    }
    // Подписка: та же функция, что на Netlify. Без BREVO_API_KEY ответит ошибкой
    if (req.url === '/api/subscribe') {
        let body = '';
        for await (const part of req) body += part;
        const { handler } = require('../netlify/functions/subscribe.js');
        const { statusCode, headers, body: text } = await handler({ httpMethod: req.method, body });
        res.writeHead(statusCode, headers);
        res.end(text);
        return;
    }
    let file = path.join(DIST, path.normalize(decodeURIComponent(req.url.split('?')[0])));
    if (!file.startsWith(DIST)) { res.writeHead(403); res.end(); return; }
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) {
        if (!req.url.split('?')[0].endsWith('/')) { res.writeHead(301, { Location: `${req.url}/` }); res.end(); return; }
        file = path.join(file, 'index.html');
    }
    if (!fs.existsSync(file)) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end('Нет такой страницы'); return; }
    // Без кэша, чтобы правки были видны сразу
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    fs.createReadStream(file).pipe(res);
}).listen(PORT, '127.0.0.1', () => console.log(`\nСайт: http://localhost:${PORT}\nОстановить: Ctrl+C\n`));
