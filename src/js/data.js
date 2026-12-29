// Данные для главной: загрузка и площадки
import { allDates } from '../shared/tours.js';
import { LANG } from './ui.js';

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
