#!/usr/bin/env node
/*
 * Заготовка нового концерта: запись в нужном месте списка и файл артиста.
 *
 *   npm run new -- "Tom Waits" 2027-10-05 coliseu-lisboa
 *   npm run new -- "Tom Waits" 2027-10-05 coliseu-lisboa --price "€45...90" --link https://… --tour "Farewell" --announced 2027-01-02
 *   npm run new -- "Tom Waits" 2027-10-07,2027-10-08 palau-sant-jordi      страна берётся из площадки
 *
 * Площадка — ключ из data/venues.json, город берётся оттуда. Тур по городам: команда на каждый город.
 * Дальше заполни data/artists/<имя>.json: styles, fact (без него нет страницы), portugal, video.
 */
const fs = require('fs');
const path = require('path');
const { DATA, folder, pretty, slugify } = require('../build/data.cjs');

const args = process.argv.slice(2);
const flag = (name) => { const i = args.indexOf(`--${name}`); return i < 0 ? '' : args.splice(i, 2)[1]; };
const price = flag('price');
const link = flag('link');
const tour = flag('tour');
const announced = flag('announced');
const [name, days, place] = args;
const fail = (m) => { console.error(m); process.exit(1); };
if (!name || !/^\d{4}-\d\d-\d\d(,\d{4}-\d\d-\d\d)*$/.test(days || '') || !place) fail('Нужно: npm run new -- "Имя" ГГГГ-ММ-ДД площадка');

const venues = JSON.parse(fs.readFileSync(path.join(DATA, 'venues.json'), 'utf8'));
const venue = venues[place];
if (!venue) fail(`Нет площадки ${place} в venues.json. Похожие: ${Object.keys(venues).filter((v) => v.includes(place.split('-')[0])).join(', ') || 'нет'}`);

// Испания — если на этой площадке или в этом городе уже есть испанские концерты
const read = (f) => JSON.parse(fs.readFileSync(path.join(DATA, f), 'utf8'));
const es = read('concerts-es.json');
const cityOf = (x) => x.city || (venues[x.venue] || {}).city;
const spain = venue.country ? venue.country === 'ES' : es.some((x) => cityOf(x) === venue.city);
const file = spain ? 'concerts-es.json' : 'concerts.json';
const list = read(file);
const dates = days.split(',').sort();
if (list.some((x) => x.artist === name && x.dates.some((d) => dates.includes(d)))) fail('Такой концерт уже есть');

const first = (x) => (x.concerts ? x.concerts.flatMap((c) => c.dates) : x.dates).slice().sort()[0];
const entry = { artist: name, ...(tour && { tour }), dates, price, link, city: venue.city, added: new Date().toISOString().slice(0, 10), ...(announced && { announced }), venue: place };
const at = list.findIndex((x) => first(x) > dates[0]);
list.splice(at < 0 ? list.length : at, 0, entry);
fs.writeFileSync(path.join(DATA, file), `${JSON.stringify(list, null, 2)}\n`);
console.log(`data/${file}: ${name}, ${dates.join(', ')}, ${venue.name}, ${venue.city}`);

if (folder('artists')[name]) console.log('Файл артиста уже есть');
else {
    const to = path.join(DATA, 'artists', `${slugify(name)}.json`);
    fs.writeFileSync(to, `${pretty({ name, styles: [] })}\n`);
    console.log(`Заполни ${path.relative(path.join(DATA, '..'), to)}: пока нет факта, страницы у концерта не будет`);
}
if (!link) console.log('Не хватает ссылки на билеты (--link), без неё npm run check не пройдёт');
