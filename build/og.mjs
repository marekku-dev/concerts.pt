// Картинка для чата (og:image) у каждого концерта: имя, дата и город одним
// кеглем на чёрном. Текст рисуется прямо в сборке, браузер не нужен.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { ROOT, SITE, write } from './config.mjs';
import { esc, url } from './util.mjs';
import { formatDates, placeName } from '../src/shared/format.js';

const W = 1200;
const H = 630;
const PAD = 56;
const CAP = 0.675; // высота прописных у Funnel Display
const TOP = 60;
const BOTTOM = 62;

// Модуль ставится командой npm install. Без него сайт соберётся с общей картинкой.
let Resvg;
let font;
try {
    const lib = await import('@resvg/resvg-wasm');
    await lib.initWasm(fs.readFileSync(createRequire(import.meta.url).resolve('@resvg/resvg-wasm/index_bg.wasm')));
    font = { fontBuffers: [fs.readFileSync(path.join(ROOT, 'build/og/funnel-display.ttf'))], defaultFontFamily: 'Funnel Display Light', loadSystemFonts: false };
    Resvg = lib.Resvg;
} catch (e) {
    console.warn(`[build] Картинки для чата не нарисованы, нужен npm install (${e.message.split('\n')[0]})`);
}

const svg = (body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${body}</svg>`;
const text = (s, x, y, size, fill, extra = '') => `<text x="${x}" y="${y}" font-family="Funnel Display Light" font-weight="600" font-size="${size}" fill="${fill}" ${extra}>${esc(s)}</text>`;
const tight = (size) => `letter-spacing="${-0.025 * size}"`;

// Левый край и ширина строки при кегле 100
const sizes = new Map();
function measure(s) {
    if (!sizes.has(s)) {
        const b = new Resvg(svg(text(s, 0, 300, 100, '#000', tight(100))), { font }).getBBox();
        sizes.set(s, { left: b.x / 100, width: b.width / 100 });
    }
    return sizes.get(s);
}

// Делим имя на строки так, чтобы самая длинная была как можно короче
function split(name, count) {
    const words = name.split(' ');
    if (count === 1) return [name];
    let best = null;
    for (let i = 1; i <= words.length - count + 1; i++) {
        const lines = [words.slice(0, i).join(' '), ...split(words.slice(i).join(' '), count - 1)];
        const widest = Math.max(...lines.map((s) => measure(s).width));
        if (!best || widest < best.widest) best = { lines, widest };
    }
    return best.lines;
}

function draw(name, date, city) {
    const site = 34;
    const siteWidth = measure('concerts.pt').width * site;
    let best = null;
    for (let n = 1; n <= Math.min(3, name.split(' ').length); n++) {
        const lines = split(name, n);
        const size = Math.floor(Math.min(
            (W - 2 * PAD) / Math.max(...lines.map((s) => measure(s).width), measure(date).width),
            (W - 2 * PAD - siteWidth - 36) / measure(city).width, // справа от города стоит адрес сайта
            (H - TOP - BOTTOM) / (n + 1 + CAP + 0.1),
        ));
        if (!best || size > best.size) best = { lines, size };
    }
    const { lines, size } = best;
    const line = (s, y, fill) => text(s, PAD - measure(s).left * size, y, size, fill, tight(size));
    const base = H - BOTTOM;
    return svg(`<rect width="${W}" height="${H}"/>
${lines.map((s, i) => line(s, TOP + CAP * size + i * size, '#fff')).join('\n')}
${line(date, base - size, '#8c8c8c')}
${line(city, base, '#8c8c8c')}
${text('concerts.pt', W - PAD, base, site, '#8c8c8c', 'text-anchor="end"')}`);
}

// Рисует картинку и возвращает её адрес. Дата в адресе: при переносе концерта
// чаты увидят новую ссылку и не покажут старую картинку.
export function ogImage(e, l) {
    if (!Resvg) return `${SITE}/opengraph.png`;
    const file = `og${url(l, e.slug[l]).slice(0, -1)}-${e.dates[0].slice(5)}.png`;
    write(file, new Resvg(draw(e.name, formatDates(e.dates, l), placeName(e.city, l)), { font }).render().asPng());
    return `${SITE}/${file}`;
}
