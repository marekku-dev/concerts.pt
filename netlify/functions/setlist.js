// Netlify Function: сетлист и последний приезд в Португалию с setlist.fm.
//
//   /api/setlist?artist=editors                 свежий полный сетлист + последний приезд
//   /api/setlist?artist=muse&date=2027-01-10    сетлист именно этого вечера
//
// Ключ: переменная SETLIST_API_KEY в Netlify, в коде и в git его нет.
// По условиям setlist.fm данные у себя не храним: только короткий кэш Netlify,
// на странице всегда стоит ссылка из ответа (поле url).
// Артистов берём из newsletter/artists.json, он собирается вместе с сайтом:
// чужие запросы через нас не пройдут.
const artists = require('../../newsletter/artists.json');

const API = 'https://api.setlist.fm/rest/1.0/';
const HOUR = 3600;
const FULL = 8; // песен в полном сетлисте
const FRESH_DAYS = 240; // старше — это уже прошлый тур

const pause = (ms) => new Promise((ok) => { setTimeout(ok, ms); });

// Нет данных — 404, это не ошибка. Слишком частые запросы — ждём и пробуем ещё раз.
async function get(path, key, tries = 3) {
    const res = await fetch(API + path, { headers: { 'x-api-key': key, Accept: 'application/json' } });
    if (res.status === 404) return null;
    if (res.status === 429 && tries > 1) { await pause(1100); return get(path, key, tries - 1); }
    if (!res.ok) throw new Error(`setlist.fm ${res.status}`);
    return res.json();
}

const iso = (d) => d.split('-').reverse().join('-'); // 10-01-2027 → 2027-01-10
const same = (a, b) => a.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase() === b.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

function tidy(s) {
    const sets = (s.sets && s.sets.set) || [];
    // Части концерта как на setlist.fm: «Acoustic Set», бис. Музыку из записи (tape) не берём.
    const parts = sets.map((x) => ({
        name: (x.name || '').replace(/:\s*$/, ''), encore: x.encore || 0,
        songs: (x.song || []).filter((y) => y.name && !y.tape)
            .map((y) => ({ name: y.name, cover: y.cover && y.cover.name, with: y.with && y.with.name, info: y.info })),
    })).filter((x) => x.songs.length);
    return {
        date: iso(s.eventDate), venue: s.venue.name, city: s.venue.city.name, tour: (s.tour && s.tour.name) || '', url: s.url,
        parts, count: parts.reduce((n, x) => n + x.songs.length, 0),
    };
}

const answer = (status, body, seconds) => ({
    statusCode: status,
    headers: {
        'Content-Type': 'application/json; charset=utf-8', 'X-Robots-Tag': 'noindex',
        'Cache-Control': 'public, max-age=0, must-revalidate',
        ...(seconds ? { 'Netlify-CDN-Cache-Control': `public, durable, s-maxage=${seconds}`, 'Netlify-Vary': 'query=artist|date' } : {}),
    },
    body: JSON.stringify(body),
});

exports.handler = async (event) => {
    const { artist = '', date = '' } = event.queryStringParameters || {};
    const known = Object.prototype.hasOwnProperty.call(artists, artist) && artists[artist];
    if (!known || (date && !/^\d{4}-\d\d-\d\d$/.test(date))) return answer(404, { error: 'unknown' });
    const key = (process.env.SETLIST_API_KEY || '').trim();
    if (!key) return answer(503, { error: 'no key' });
    try {
        let { mbid } = known;
        if (!mbid) {
            const found = await get(`search/artists?artistName=${encodeURIComponent(known.name)}&p=1&sort=relevance`, key);
            const match = ((found && found.artist) || []).find((a) => same(a.name, known.name));
            if (!match) return answer(200, { artist: known.name, setlist: null, portugal: null }, 6 * HOUR);
            mbid = match.mbid;
        }
        const today = new Date().toISOString().slice(0, 10);
        if (date) {
            const night = await get(`search/setlists?artistMbid=${mbid}&date=${iso(date)}&p=1`, key);
            const setlist = ((night && night.setlist) || []).map(tidy).find((s) => s.count) || null;
            // Сразу после концерта список ещё дописывают, поэтому кэш короткий
            return answer(200, { artist: known.name, mbid, setlist }, HOUR);
        }
        const recent = await get(`artist/${mbid}/setlists?p=1`, key);
        const oldest = new Date(Date.now() - FRESH_DAYS * 864e5).toISOString().slice(0, 10);
        const setlist = ((recent && recent.setlist) || []).map(tidy)
            .find((s) => s.date <= today && s.date >= oldest && s.count >= FULL) || null;
        const here = await get(`search/setlists?artistMbid=${mbid}&countryCode=PT&p=1`, key);
        const last = ((here && here.setlist) || []).map(tidy).find((s) => s.date < today);
        const portugal = last ? { date: last.date, venue: last.venue, city: last.city, url: last.url } : null;
        return answer(200, { artist: known.name, mbid, setlist, portugal }, 6 * HOUR);
    } catch (e) {
        console.error(e.message);
        return answer(502, { error: 'setlist.fm' });
    }
};
