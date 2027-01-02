// Сетлист и последний приезд с setlist.fm через функцию на Netlify. Нет данных — ничего не показываем.
import { MOVE, UI, calm } from './ui.js';

const lang = document.documentElement.lang.startsWith('pt') ? 'pt-PT' : 'en-US';
const when = (iso, options) => new Date(`${iso}T12:00:00Z`).toLocaleDateString(lang, { timeZone: 'UTC', ...options });
const asked = new Map();
const ask = (query) => {
    if (!asked.has(query)) asked.set(query, fetch(`/api/setlist?${query}`).then((r) => (r.ok ? r.json() : {})).catch(() => ({})));
    return asked.get(query);
};
const el = (tag, className, text) => Object.assign(document.createElement(tag), { className, textContent: text });

// Пометка к песне, серым: чей кавер, кто гость, акустика, ремикс
const note = (song) => [song.cover && UI.cover(song.cover), song.with && UI.guest(song.with), song.info].filter(Boolean).join(', ');

// Жирная отбивка — начало новой части: бис, акустический сет. Первая часть без имени идёт без неё.
function part(p, from, encore) {
    const name = p.encore ? [encore, p.name].filter(Boolean).join(': ') : p.name;
    const ol = el('ol', 'setlist-songs', '');
    ol.start = from;
    ol.append(...p.songs.map((song) => {
        const li = el('li', '', song.name);
        if (note(song)) li.append(' ', el('span', '', note(song)));
        return li;
    }));
    return name ? [el('h3', 'setlist-part', name), ol] : [ol];
}

function show(card, s) {
    // Ответ старого вида ещё может лежать в кэше
    const plain = (names) => names.map((name) => ({ name }));
    const parts = s.parts || [{ songs: plain(s.songs) }, { encore: 1, songs: plain(s.encore) }].filter((p) => p.songs.length);
    const encores = parts.filter((p) => p.encore).length;
    const box = card.querySelector('[data-parts]');
    let from = 1;
    box.replaceChildren(...parts.flatMap((p) => {
        const made = part(p, from, box.dataset.encore + (encores > 1 ? ` ${p.encore}` : ''));
        from += p.songs.length;
        return made;
    }));
    const place = card.querySelector('[data-from]');
    // «Setlist from Zurich, Dec 8»: день и месяц не разрываем
    if (place) {
        const month = when(s.date, { month: 'short' }).replace('.', '');
        const day = Number(s.date.slice(8));
        place.textContent = `${place.dataset.from}${s.city}, ${lang === 'pt-PT' ? `${day}\u00a0${month}` : `${month}\u00a0${day}`}`;
    }
    card.querySelectorAll('[data-source]').forEach((a) => { a.href = s.url; });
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

// Песни раскрываются и сворачиваются плавно: меняется высота всего <details>
document.querySelectorAll('.page-setlist details').forEach((details) => {
    const summary = details.querySelector('summary');
    let moving = false;
    summary.addEventListener('click', async (event) => {
        if (calm.matches || !details.animate) return;
        event.preventDefault();
        if (moving) return;
        moving = true;
        const opening = !details.open;
        const from = details.offsetHeight;
        details.open = opening;
        const to = details.offsetHeight;
        details.open = true;
        details.classList.toggle('closing', !opening);
        details.style.overflow = 'hidden';
        const fade = opening ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 1 }, { opacity: 0 }];
        const runs = [
            details.animate([{ height: `${from}px` }, { height: `${to}px` }], { ...MOVE, fill: 'both' }),
            ...[...details.children].filter((x) => x !== summary)
                .map((x) => x.animate(fade, { duration: opening ? MOVE.duration : 220, easing: 'ease-out', fill: 'both' })),
        ];
        await Promise.all(runs.map((run) => run.finished)).catch(() => {});
        details.open = opening;
        details.classList.remove('closing');
        runs.forEach((run) => run.cancel());
        details.style.overflow = '';
        moving = false;
    });
});
