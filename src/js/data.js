// Данные для главной: загрузка, площадки, туры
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

export async function loadConcerts() {
    const [concerts, trips, venues, pages] = await Promise.all([
        load('concerts.json'), load('trips.json').catch(() => []),
        load('venues.json').catch(() => ({})), load('pages.json').catch(() => ({})),
    ]);
    concerts.forEach(item => {
        const page = pages[`${item.name || item.artist}|${allDates(item)[0]}`];
        if (page) item.page = page[LANG];
    });
    return { concerts: resolveVenues(concerts, venues), trips };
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
