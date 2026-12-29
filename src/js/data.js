// Данные для главной: загрузка, площадки, туры
import { formatDates } from '../shared/format.js';
import { LANG } from './ui.js';

// Дата концерта — местный день, а не полночь по UTC: иначе в Америке
// все даты показывались бы на день раньше.
export const parseDay = (iso) => new Date(`${iso}T00:00:00`);
export const allDates = (item) => (item.type === 'festival' ? item.concerts.flatMap(c => c.dates) : item.dates).slice().sort();

const load = (file) => fetch(`/data/${file}`).then(r => { if (!r.ok) throw new Error(`${file}: ${r.status}`); return r.json(); });

// Площадка хранится в записи как ссылка на venues.json, отсюда берутся город и карта.
// Свои city и mapLink у записи важнее.
function resolveVenues(data, venues) {
    data.forEach(item => {
        const v = venues[item.venue];
        if (!v) return;
        item.city = item.city || v.city;
        item.mapLink = item.mapLink || v.mapLink;
    });
    return data;
}

let venues = {};
export async function loadConcerts() {
    const [pt, es, places, pages] = await Promise.all([
        load('concerts.json'), load('concerts-es.json'),
        load('venues.json').catch(() => ({})), load('pages.json').catch(() => ({})),
    ]);
    venues = places;
    pt.forEach(item => {
        const page = pages[`${item.name || item.artist}|${allDates(item)[0]}`];
        if (page) item.page = page[LANG];
    });
    return { pt: resolveVenues(pt, venues), es: resolveVenues(es, venues) };
}

// Прошлый год загружается, только когда нажали «Show past concerts»
let archive;
export function loadArchive() {
    archive = archive || Promise.all([load('archive/2026.json'), load('archive/2026-es.json')])
        .then(([pt, es]) => ({ pt: resolveVenues(pt, venues), es: resolveVenues(es, venues) }))
        .catch(err => { archive = null; throw err; });
    return archive;
}

// Один тур, несколько городов: в данных это отдельные записи (у каждой своя
// страница и билеты), а в списке — одна строка с общими датами. Города видны
// в раскрытой карточке. Склеиваем записи одного артиста, если между датами
// не больше двух недель.
export function groupTours(data) {
    const out = [];
    data.forEach(item => {
        const same = item.type !== 'festival' && out.find(o => o.type !== 'festival' && o.artist === item.artist
            && Math.abs(parseDay(item.dates[0]) - parseDay(o.dates[o.dates.length - 1])) <= 14 * 864e5);
        if (!same) { out.push(item); return; }
        out[out.indexOf(same)] = {
            artist: item.artist,
            dates: [...same.dates, ...item.dates].sort(),
            lastInPortugal: same.lastInPortugal || item.lastInPortugal,
            stops: [...(same.stops || [same]), item],
        };
    });
    return out;
}

// Когда артист играет в Португалии: для подписи «Jan 10 in PT» в испанском списке.
// Ключ — имя и год, чтобы прошлогодняя дата не попала в подпись.
const key = (artist, dates) => `${artist.trim().toLowerCase()}|${dates[0].slice(0, 4)}`;
const inPortugal = new Map();
export function rememberPortugal(data) {
    const add = (names, dates) => names.forEach(n => {
        // Несколько дат — оставляем самую раннюю
        if (!inPortugal.has(key(n, dates))) inPortugal.set(key(n, dates), formatDates([dates[0]], LANG));
    });
    // «Faith No More, The xx» — запоминаем и целиком, и каждого по отдельности
    data.forEach(item => (item.type === 'festival' ? item.concerts : [item]).forEach(c => {
        add([c.artist, ...c.artist.split(', '), ...(item.type === 'festival' ? c.support || [] : [])], c.dates);
    }));
}
export const portugalDate = (artist, dates) => inPortugal.get(key(artist, dates));
