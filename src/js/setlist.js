// Сетлист и последний приезд с setlist.fm через функцию на Netlify. Нет данных — ничего не показываем.
const lang = document.documentElement.lang.startsWith('pt') ? 'pt-PT' : 'en-US';
const when = (iso, options) => new Date(`${iso}T12:00:00Z`).toLocaleDateString(lang, { timeZone: 'UTC', ...options });
const asked = new Map();
const ask = (query) => {
    if (!asked.has(query)) asked.set(query, fetch(`/api/setlist?${query}`).then((r) => (r.ok ? r.json() : {})).catch(() => ({})));
    return asked.get(query);
};
const list = (ol, songs, from = 1) => {
    ol.start = from;
    ol.replaceChildren(...songs.map((name) => Object.assign(document.createElement('li'), { textContent: name })));
};

function show(card, s) {
    const at = (name) => card.querySelector(`[data-${name}]`);
    const from = card.querySelector('.setlist-from');
    if (from) {
        at('tour').textContent = s.tour || s.venue;
        from.querySelector('a').textContent = `${s.city}, ${when(s.date, { day: 'numeric', month: 'long' })}`;
    }
    card.querySelectorAll('[data-source]').forEach((a) => { a.href = s.url; });
    list(at('songs'), s.songs);
    list(at('encore-songs'), s.encore, s.songs.length + 1);
    at('encore').hidden = !s.encore.length;
    card.hidden = false;
}

document.querySelectorAll('[data-setlist]').forEach(async (card) => {
    const { setlist, dates } = card.dataset;
    // После концерта ищем список того самого вечера, начиная с последнего
    for (const date of dates ? dates.split(' ').reverse().slice(0, 3) : ['']) {
        const { setlist: found } = await ask(`artist=${setlist}${date && `&date=${date}`}`);
        if (found && found.url) { show(card, found); return; }
    }
});

document.querySelectorAll('[data-last-visit]').forEach(async (p) => {
    const { portugal } = await ask(`artist=${p.dataset.lastVisit}`);
    if (!portugal) return;
    const a = p.querySelector('a');
    a.href = portugal.url;
    a.textContent = `${portugal.venue}${portugal.venue.includes(portugal.city) ? '' : `, ${portugal.city}`}, ${when(portugal.date, { month: 'long', year: 'numeric' })}`;
    p.hidden = false;
});
