// Карточки фестиваля на данных 2026 года.
// draft/primavera-porto публикуется и на concerts.pt: открыть её можно только по ссылке,
// noindex, не в карте сайта, счётчики на /draft/ не работают (src/js/analytics.js).
// Остальное только на localhost и в черновиках Netlify (DEMO).
// festival-demo — Primavera Sound Porto с расписанием, пятница, время застыло на 23:30.
// У остальных пока только дорога домой: festival-demo-nos-alive и другие.
import fs from 'node:fs';
import { SITE } from '../config.mjs';
import { pt } from '../events.mjs';
import { thereCard } from '../blocks.mjs';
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

export function demoPage() {
    const table = read('demo-timetable.json')['PRIMAVERA PORTO 2026'];
    const homes = read('demo-wayhome.json');
    for (const d of DEMOS.filter((x) => x.live || process.env.DEMO)) {
        const e = pt.find((x) => x.key === d.key);
        const { getHome, ...guide } = e.guide; // дорога домой теперь в своей карточке
        const main = d.key === 'PRIMAVERA PORTO';
        for (const l of ['en', 'pt']) {
            page(l, { en: d.slug, pt: d.slug }, {
                title: e.name, desc: '', h1: e.name, look: e.look, index: false, events: [], image: `${SITE}/opengraph.png`,
                facts: `<dl><div class="fact"><dt>${l === 'en' ? 'Dates' : 'Datas'}</dt><dd>${d[l]}</dd></div><div class="fact"><dt>${l === 'en' ? 'Where' : 'Local'}</dt><dd><a href="${e.map || '#'}">${guide.name}</a></dd></div></dl>`,
                body: [
                    main ? "<script>Date.now = () => Date.parse('2026-06-12T23:30:00+01:00');</script>" : '',
                    thereCard([guide], l),
                    main ? timetableCard(table, e.look, l) : '',
                    homeCard(homes[d.key], e.look, l),
                ].filter(Boolean).join('\n\n\t'),
            });
        }
    }
}
