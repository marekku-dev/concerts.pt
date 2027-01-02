// Данные → события, из которых собираются все страницы, и их разметка для Google
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, SITE, YEAR, readJSON, today } from './config.mjs';
import data from './data.cjs';
import { cityName, festivalPrice } from '../src/shared/format.js';
import { saleEnds, saleOf } from './sale-data.mjs';
import { BIG_TOUR } from '../src/shared/tours.js';
import { fullDates, slugify, url } from './util.mjs';

export const venues = readJSON('venues.json');
export const artists = data.folder('artists');
export const festivals = data.folder('festivals');
const timetables = readJSON('timetables.json');
const wayhome = readJSON('wayhome.json');

// Своя страница концерта: адрес, факт, история приездов и сетлист
const LAND = { PT: { en: 'portugal', pt: 'portugal' }, ES: { en: 'spain', pt: 'espanha' } };
function addPage(e) {
    e.fact = (artists[e.key] || {}).fact;
    // «Группа А, Группа Б»: у каждой своя история
    e.live = e.key.split(', ').filter((n) => artists[n]).map((n) => artists[n]);
    const where = (l) => (e.cities.length > 1 ? LAND[e.country][l] : slugify(cityName(e.city, l)));
    e.slug = { en: `${slugify(e.name)}-${where('en')}-${e.year}`, pt: `${slugify(e.name)}-${where('pt')}-${e.year}` };
}

// Год последнего своего приезда: если он был давно, на карточке плашка «since 2004»
const lastVisit = (name) => { const v = ((artists[name] || {}).portugal || []).slice(-1)[0]; return v ? Number(v.date.slice(0, 4)) : null; };

// archived — прошлые годы из data/archive/: страниц у них нет, только строка в архиве
function normalize(list, country, archived = false) {
    return list.map((x) => {
        const fest = x.type === 'festival';
        const v = (x.venue && venues[x.venue]) || {};
        const dates = (fest ? [...new Set(x.concerts.flatMap((c) => c.dates))] : x.dates).slice().sort();
        const f = fest && country === 'PT' && (festivals[x.name] || {}).slug ? festivals[x.name] : null;
        const e = {
            fest, dates, country, year: dates[0].slice(0, 4), link: x.link, concerts: x.concerts,
            key: fest ? x.name : x.artist, tour: x.tour || '',
            name: f ? f.title : fest ? x.name : x.artist,
            city: x.city || v.city || '', venue: v.name ? v.name + (x.info && x.info.hall ? `, ${x.info.hall}` : '') : '', guide: v, info: x.info || {}, note: x.ticketNote || null, map: x.mapLink || v.mapLink || '',
            price: fest ? festivalPrice(x.pricing) : x.price || '',
            pricing: x.pricing || '', soldOut: x.soldOut || [], links: x.links || {}, sale: saleOf(x.sale, x.link) || null, lastInPortugal: fest || country !== 'PT' || archived ? null : lastVisit(x.artist), announced: x.announced || '', added: x.added || '',
            // Громкий концерт: арена или стадион. Поле big у концерта важнее площадки.
            big: !fest && (x.big ?? Boolean(v.big && !(x.info && x.info.hall))),
        };
        e.last = dates[dates.length - 1];
        // Свой градиент с цветами тура или фестиваля, рисует tools/mesh.py. Нет записи — карточка белая.
        const { look } = (fest ? festivals : artists)[e.key] || {};
        if (look) e.look = { file: slugify(e.key), text: look.text, base: look.base, row: look.row, palette: [...look.points.map((p) => p[2]), look.base] };
        e.cities = e.city.split(/ & |, /);
        // «Porto & Lisbon» с двумя датами: по одной дате на город
        e.stops = e.cities.length > 1 && e.cities.length === dates.length
            ? e.cities.map((c, i) => ({ city: c, dates: [dates[i]], guide: venues[(x.venues || [])[i]], start: ((x.info || {}).starts || [])[i] })) : [{ city: e.city, dates, guide: v }];
        if (country === 'PT' && !archived) {
            if (fest && timetables[x.name] && timetables[x.name].days.some((d) => dates.includes(d.date))) e.timetable = timetables[x.name];
            if (fest && wayhome[x.name]) e.wayHome = wayhome[x.name];
            if (f) e.slug = { en: `${f.slug}-${e.year}`, pt: `${f.slug}-${e.year}` };
            else if (!fest && (artists[x.artist] || {}).fact) addPage(e);
        }
        return e;
    });
}

export const pt = normalize(readJSON('concerts.json'), 'PT');
export const es = normalize(readJSON('concerts-es.json'), 'ES');
// Прошлые годы: 2026.json — Португалия, 2026-es.json — Испания. Новые файлы подхватываются сами
const old = fs.readdirSync(path.join(ROOT, 'data/archive')).filter((f) => f.endsWith('.json')).sort();
export const archive = {
    pt: old.filter((f) => !f.includes('-es')).flatMap((f) => normalize(readJSON(`archive/${f}`), 'PT', true)),
    es: old.filter((f) => f.includes('-es')).flatMap((f) => normalize(readJSON(`archive/${f}`), 'ES', true)),
};

// Годы для заголовков: «2027», а когда объявят концерты следующего года — «2027–2028»
export const span = (list) => {
    const last = list.filter((e) => e.last >= today).map((e) => e.year).sort().pop() || YEAR;
    return last > YEAR ? `${YEAR}–${last}` : YEAR;
};
export const thisYear = (list, l) => (span(list) === YEAR ? (l === 'pt' ? 'este ano' : 'this year') : (l === 'pt' ? 'este ano e no próximo' : 'this year and next'));

// Большие туры по стране: пять городов и больше. В списке вместо строк — сетка городов (src/shared/card.js)
export const bigTours = new Set(pt.filter((e) => e.slug && pt.filter((x) => x.key === e.key && x.slug).length >= BIG_TOUR).map((e) => e.key));

// Одна остановка тура как отдельное событие: со своим городом и датой
const atStop = (e, s) => ({ ...e, city: s.city, dates: s.dates, last: s.dates[s.dates.length - 1], stops: [s] });
const byDate = (a, b) => (a.dates[0] < b.dates[0] ? -1 : a.dates[0] > b.dates[0] ? 1 : 0);
export const inArea = (area) => pt.flatMap((e) => e.stops.filter((s) => area.cities.includes(s.city)).map((s) => atStop(e, s))).sort(byDate);
export const atVenue = (venue) => pt.flatMap((e) => e.stops.filter((s) => s.guide === venue).map((s) => atStop(e, s))).sort(byDate);

// Где артист ещё играет в Испании: свои концерты по городам и фестивали.
// «Группа А, Группа Б» на одной афише: в who остаётся, кто именно играет.
const names = (s) => s.replace(/^.*?: /, '').split(', ');
// Другие концерты артиста в той же стране, у которых своя страница
export const sameTour = (e) => (e.fest ? [] : (e.country === 'PT' ? pt : es).filter((x) => x !== e && !x.fest && x.key === e.key && x.slug && x.last >= today).sort(byDate));

export function inSpain(e) {
    if (e.fest) return [];
    const band = names(e.key);
    return es.filter((x) => x.last >= today).flatMap((x) => {
        const plays = x.fest ? x.concerts.filter((c) => names(c.artist).some((n) => band.includes(n))) : [];
        const who = band.filter((n) => (x.fest ? plays.some((c) => names(c.artist).includes(n)) : names(x.key).includes(n)));
        if (!who.length) return [];
        const item = { link: x.link, look: x.look, price: x.fest ? '' : x.price, who: who.length < band.length ? who.join(', ') : '' };
        return x.fest ? [{ ...item, festival: x.name, city: x.city, dates: [...new Set(plays.flatMap((c) => c.dates))].sort() }]
            : x.stops.map((s) => ({ ...item, city: s.city, dates: s.dates }));
    }).filter((x) => x.dates[x.dates.length - 1] >= today).sort(byDate);
}

// «Worth the trip»: артисты, которые в этом году играют в Испании, а в Португалии нет
function onlyInSpain() {
    const here = new Set(pt.flatMap((e) => (e.fest ? e.concerts.flatMap((c) => [...names(c.artist), ...(c.support || [])]) : names(e.key))).map((n) => n.toLowerCase()));
    return es.filter((e) => !e.fest && !names(e.key).some((n) => here.has(n.toLowerCase())));
}
const away = onlyInSpain();
export const trips = away.filter((e) => e.last >= today);
// Страница есть, когда известны площадки. Факт об артисте желателен, но не обязателен.
// После концерта страница остаётся, как и португальские.
away.filter((e) => e.stops.every((s) => s.guide && s.guide.name)).forEach(addPage);

// Кто играет и в Испании, и в Португалии: «more» ведёт на португальскую страницу, там есть «Also in Spain»
for (const e of es.filter((x) => !x.fest && !x.slug)) {
    const same = pt.find((x) => !x.fest && x.slug && x.last >= today && names(x.key).some((n) => names(e.key).includes(n)));
    if (same) e.home = same.slug;
}

// «Just announced»: объявленные за последние полтора месяца, свежие сверху. Распроданные не дразним.
const FRESH_DAYS = 45;
const addDays = (iso, n) => new Date(Date.parse(iso) + n * 864e5).toISOString().slice(0, 10);
// Пока билеты не продаются и в первые дни продажи плитка держится дольше и стоит первой.
export const selling = (e) => Boolean(e.sale && saleEnds(e.sale) > Date.now());
const freshUntil = (e) => [e.last, [addDays(e.announced, FRESH_DAYS), selling(e) ? new Date(saleEnds(e.sale)).toISOString().slice(0, 10) : ''].sort()[1]].sort()[0];
export const fresh = pt.filter((e) => e.announced && e.price !== 'Sold out' && freshUntil(e) >= today)
    .map((e) => ({ ...e, until: freshUntil(e) }))
    .sort((a, b) => selling(b) - selling(a) || (a.announced < b.announced ? 1 : a.announced > b.announced ? -1 : 0));

// Три громких имени для описания страницы: сначала те, у кого есть своя страница
export const topNames = (list, n = 3) => list.filter((e) => e.last >= today).slice(0, 40)
    .sort((a, b) => (b.slug ? 1 : 0) - (a.slug ? 1 : 0)).slice(0, n).map((e) => e.name).join(', ');

// Местное время концерта со сдвигом, для разметки: 2027-01-10T19:30+00:00
export const stamp = (iso, time, country) => {
    const off = new Intl.DateTimeFormat('en', { timeZone: country === 'ES' ? 'Europe/Madrid' : 'Europe/Lisbon', timeZoneName: 'longOffset' })
        .formatToParts(new Date(`${iso}T12:00:00Z`)).find((p) => p.type === 'timeZoneName').value.replace('GMT', '');
    return `${iso}T${time}${off || '+00:00'}`;
};

// Разметка schema.org
export function jsonLd(e, l) {
    return e.stops.map((s) => {
        const min = (e.price.match(/\d+(\.\d+)?/) || [])[0];
        const hall = e.venue || (s.guide && s.guide.name) || '';
        const place = [hall, cityName(s.city, l)].filter(Boolean).join(', ');
        const when = fullDates(s.dates, l);
        const lineup = e.fest ? e.concerts.map((c) => c.artist).join(', ') : '';
        const description = (e.fest
            ? (l === 'pt' ? `${e.name}, ${when}, ${place}. Cartaz: ${lineup}.` : `${e.name}, ${when}, ${place}. Line-up: ${lineup}.`)
            : (l === 'pt' ? `${e.name} ao vivo: ${place}, ${when}.` : `${e.name} live at ${place}, ${when}.`)) + (e.fact ? ` ${e.fact[l]}` : '');
        const node = {
            '@type': e.fest ? 'Festival' : 'MusicEvent', name: e.name,
            description, image: [`${SITE}/opengraph.png`], ...(e.slug ? { url: SITE + url(l, e.slug[l]) } : {}),
            startDate: s.dates[0], endDate: s.dates[s.dates.length - 1],
            eventStatus: 'https://schema.org/EventScheduled', eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
            location: { '@type': 'Place', name: hall || cityName(s.city, l), address: { '@type': 'PostalAddress', addressLocality: cityName(s.city, l), addressCountry: e.country } },
            performer: (e.fest ? e.concerts.flatMap((c) => [...c.artist.replace(/^.*?: /, '').split(', '), ...(c.support || [])]) : e.name.split(', ')).map((n) => ({ '@type': 'MusicGroup', name: n })),
            offers: { '@type': 'Offer', url: e.link, availability: `https://schema.org/${e.price === 'Sold out' ? 'SoldOut' : 'InStock'}` },
        };
        const start = s.start || e.info.start;
        if (start && s.dates.length === 1) { node.startDate = stamp(s.dates[0], start, e.country); if (e.info.doors) node.doorTime = stamp(s.dates[0], e.info.doors, e.country); }
        if (min) Object.assign(node.offers, { price: min, priceCurrency: 'EUR' });
        return node;
    });
}
