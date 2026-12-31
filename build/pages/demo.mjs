// Карточки фестиваля на данных 2026 года.
// draft/primavera-porto публикуется и на concerts.pt: открыть её можно только по ссылке,
// noindex, не в карте сайта, счётчики на /draft/ не работают (src/js/analytics.js).
// Остальное только на localhost и в черновиках Netlify (DEMO).
// festival-demo — Primavera Sound Porto с расписанием, пятница, время застыло на 23:30.
// У остальных пока только дорога домой: festival-demo-nos-alive и другие.
import fs from 'node:fs';
import { SITE } from '../config.mjs';
import { lastYear, pt } from '../events.mjs';
import { card, festPricing, nearCard, thereCard } from '../blocks.mjs';
import { videoCard } from '../live.mjs';
import { T } from '../strings.mjs';
import { formatDates, priceText } from '../../src/shared/format.js';
import { esc } from '../util.mjs';
import { homeCard } from '../wayhome.mjs';
import { page } from '../layout.mjs';
import { timetableCard } from '../timetable.mjs';

const read = (name) => JSON.parse(fs.readFileSync(new URL(`../${name}`, import.meta.url)));
const DEMOS = [
    { key: 'PRIMAVERA PORTO', slug: 'draft/primavera-porto', live: true, en: 'June 11–14, 2026', pt: '11–14 de junho de 2026' },
    { key: 'PRIMAVERA PORTO', slug: 'festival-demo', en: 'June 11–14, 2026', pt: '11–14 de junho de 2026' },
    { key: 'NOS ALIVE', slug: 'festival-demo-nos-alive', en: 'July 9–11, 2026', pt: '9–11 de julho de 2026' },
    { key: 'Ageas Cooljazz', slug: 'festival-demo-cooljazz', en: 'July 8–31, 2026', pt: '8–31 de julho de 2026' },
    { key: 'MEO MARÉS', slug: 'festival-demo-meo-mares', en: 'July 17–19, 2026', pt: '17–19 de julho de 2026' },
    { key: 'VODAFONE', slug: 'festival-demo-paredes-de-coura', en: 'August 12–15, 2026', pt: '12–15 de agosto de 2026' },
];

// Primavera 2026 целиком, как будто страницу заполняли тогда. Даты, цены и соседние
// концерты — из data/archive/2026.json, состав — из расписания.
const FACT = {
    en: 'Mike D is one of the Beastie Boys, and JADE used to sing in Little Mix. The little boy on the cover of Ian Dury’s “New Boots and Panties!!” is his son Baxter Dury, who plays on Friday.',
    pt: 'Mike D é um dos Beastie Boys e JADE cantava nas Little Mix. O menino na capa de “New Boots and Panties!!”, de Ian Dury, é o filho dele, Baxter Dury, que toca na sexta-feira.',
};
// Официальный канал группы, фильм целиком, 52 минуты
const VIDEO = { name: 'Black Country, New Road', video: { id: 'VbHV8oObR54', title: 'Live at Bush Hall', place: 'London, 2022' } };

function lineupCard(table, heads, l) {
    const rows = table.days.map((day) => {
        // Главная сцена первой, на каждой сцене сначала поздние: так имена стоят на афише
        const names = day.stages.flatMap((s) => [...s.sets].reverse().map((x) => x[2]));
        const head = heads.find((c) => c.dates[0] === day.date).artist.toLowerCase();
        const first = names.find((n) => n.toLowerCase() === head);
        return `<div class="page-row"><div class="concert-row"><h3>${esc(first)}</h3><p class="page-date">${formatDates([day.date], l)}</p></div><p class="support">${names.filter((n) => n !== first).map(esc).join(', ')}</p></div>`;
    });
    return card(T[l].lineup, rows.join('\n\t\t'));
}

function around(old) {
    const t0 = Date.parse(old.dates[0]);
    const far = (x) => Math.abs(Date.parse(x.dates[0]) - t0);
    return lastYear.pt.filter((x) => x !== old && x.dates[0] > old.dates[0]).sort((a, b) => far(a) - far(b)).slice(0, 4);
}

export function demoPage() {
    const table = read('demo-timetable.json')['PRIMAVERA PORTO 2026'];
    const homes = read('demo-wayhome.json');
    for (const d of DEMOS.filter((x) => x.live || process.env.DEMO)) {
        const e = pt.find((x) => x.key === d.key);
        const { getHome, ...guide } = e.guide; // дорога домой теперь в своей карточке
        const main = d.key === 'PRIMAVERA PORTO';
        const old = lastYear.pt.find((x) => x.key === d.key);
        for (const l of ['en', 'pt']) {
            page(l, { en: d.slug, pt: d.slug }, {
                title: e.name, desc: '', h1: e.name, cls: main ? 'big-heads' : '', look: e.look, index: false, events: [], image: `${SITE}/opengraph.png`,
                facts: `<dl><div class="fact"><dt>${l === 'en' ? 'Dates' : 'Datas'}</dt><dd>${d[l]}</dd></div><div class="fact"><dt>${l === 'en' ? 'Where' : 'Local'}</dt><dd><a href="${e.map || '#'}">${guide.name}</a></dd></div></dl>${main ? `
		<a class="page-button" href="${esc(old.link)}" target="_blank" rel="noopener">${T[l].tickets} <span>${esc(priceText(old.price, l))}</span></a>
		<p class="page-note">${esc(festPricing(old.pricing, l))}.</p>` : ''}`,
                body: [
                    main ? "<script>{ const Real = Date, stop = Real.parse('2026-06-12T23:30:00+01:00'); window.Date = class extends Real { constructor(...a) { if (a.length) super(...a); else super(stop); } static now() { return stop; } }; }</script>" : '',
                    main ? lineupCard(table, old.concerts, l) : '',
                    thereCard([guide], l),
                    main ? timetableCard(table, e.look, l) : '',
                    homeCard(homes[d.key], e.look, l),
                    ...(main ? [
                        card(T[l].know, `<p>${esc(FACT[l])}</p>`, 'page-fact page-know'),
                        videoCard({ fest: true, look: e.look, live: [VIDEO] }, l),
                        nearCard(around(old), l).replace(/(class="[a-z-]+) past/g, '$1'), // в июне 2026 они ещё впереди
                    ] : []),
                ].filter(Boolean).join('\n\n\t'),
            });
        }
    }
}
