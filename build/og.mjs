// Картинка для чата (og:image) у каждого концерта: имя, дата и город одним
// кеглем на чёрном. Текст рисуется прямо в сборке, браузер не нужен.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { ROOT, SITE, YEAR, write } from './config.mjs';
import { esc, url } from './util.mjs';
import { addYear, exactDates, formatDates, placeName } from '../src/shared/format.js';

const W = 1200;
const H = 630;
const PAD = 56;
const CAP = 0.675; // высота прописных у Funnel Display
const LEADING = 1; // шаг строк в долях кегля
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

// Делим на строки так, чтобы самая длинная была как можно короче
function split(words, count) {
    if (count === 1) return [words.join(' ')];
    let best = null;
    for (let i = 1; i <= words.length - count + 1; i++) {
        const lines = [words.slice(0, i).join(' '), ...split(words.slice(i), count - 1)];
        const widest = Math.max(...lines.map((s) => measure(s).width));
        if (!best || widest < best.widest) best = { lines, widest };
    }
    return best.lines;
}
// Предлог держим со следующим словом, «Super Bock» и «Campo Pequeno» не рвём
const words = (name) => name.replace(/ (in|em|no|na|to|de|da|do|dos) /g, ' $1\u00a0').replace(/(Super) (?=Bock)|(Campo) (?=Pequeno)/, (s) => s.trim() + '\u00a0').split(' ');
const variants = (words, max) => Array.from({ length: Math.min(max, words.length) }, (_, i) => split(words, i + 1));

// Имя белым, под ним серым дата и город. Города может не быть.
function draw(name, date, city = '', look = null) {
    const site = 34;
    const siteWidth = measure('concerts.pt').width * site;
    let best = null;
    // Города переносим только целиком: «Barcelona, A Coruña, | Bilbao & Madrid»
    for (const lines of variants(words(name), 3)) for (const cities of city ? variants(city.split(/(?<=,) | (?=[&e] )/), 2) : [[]]) {
        const widest = Math.max(...[...lines, date, ...cities].map((s) => measure(s).width));
        const size = Math.floor(Math.min(
            (W - 2 * PAD) / widest,
            (W - 2 * PAD - siteWidth - 36) / measure([date, ...cities].pop()).width, // справа стоит адрес сайта
            (H - TOP - BOTTOM) / ((lines.length + cities.length) * LEADING + CAP),
        ));
        if (!best || size > best.size) best = { lines, cities, size };
    }
    const { lines, cities, size } = best;
    // Имя, дата и город стоят с одним шагом, низ прижат к адресу сайта
    const rows = [...lines, date, ...cities];
    const base = H - BOTTOM;
    const dark = look && look.text === 'black';
    const main = dark ? '#000' : '#fff';
    const grey = !look ? '#8c8c8c' : dark ? '#000" fill-opacity=".62' : '#fff" fill-opacity=".72';
    const line = (s, i) => text(s, PAD - measure(s).left * size, base - (rows.length - 1 - i) * size * LEADING, size, i < lines.length ? main : grey, tight(size));
    return svg(`<rect width="${W}" height="${H}"/>${look ? `<image width="${W}" height="${H}" href="data:image/jpeg;base64,${fs.readFileSync(path.join(ROOT, `build/og/mesh/${look.file}.jpg`), 'base64')}"/>` : ''}
${rows.map(line).join('\n')}
${text('concerts.pt', W - PAD, base, site, grey, 'text-anchor="end"')}`);
}

const save = (file, picture) => { write(file, new Resvg(picture, { font }).render().asPng()); return `${SITE}/${file}`; };

// Рисует картинку и возвращает её адрес. Дата в адресе: при переносе концерта
// чаты увидят новую ссылку и не покажут старую картинку.
export function ogImage(e, l) {
    if (!Resvg) return `${SITE}/opengraph.png`;
    const file = `og${url(l, e.slug[l]).slice(0, -1)}-${e.dates[0].slice(5)}${e.look ? '-color' : ''}${e.year === YEAR ? '' : `-${e.year}`}.png`;
    return save(file, draw(e.name, addYear((e.fest ? formatDates : exactDates)(e.dates, l), e.year === YEAR ? '' : e.year, l), placeName(e.city, l), e.look));
}

// Картинка главной, города, месяца, площадки и Испании: заголовок страницы и год
export function ogPage(l, slug, h1, { date = YEAR, city } = {}) {
    if (!Resvg) return `${SITE}/opengraph.png`;
    const name = url(l, slug).slice(1, -1).replace(/\//g, '-');
    return save(`og/pages/${!slug ? `${l}-home` : name}${/-20\d\d$/.test(name) ? '' : `-${YEAR}`}.png`, draw(h1, date, city));
}
