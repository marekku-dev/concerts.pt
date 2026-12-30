// Демо: Primavera Sound Porto 2026, пятница, время застыло на 23:30. Только на localhost.
import fs from 'node:fs';
import { SITE } from '../config.mjs';
import { pt } from '../events.mjs';
import { thereCard } from '../blocks.mjs';
import { homeCard } from '../wayhome.mjs';
import { page } from '../layout.mjs';
import { timetableCard } from '../timetable.mjs';

export function demoPage() {
    const e = pt.find((x) => x.key === 'PRIMAVERA PORTO');
    const table = JSON.parse(fs.readFileSync(new URL('../demo-timetable.json', import.meta.url)))['PRIMAVERA PORTO 2026'];
    const home = JSON.parse(fs.readFileSync(new URL('../demo-wayhome.json', import.meta.url)))['PRIMAVERA PORTO 2026'];
    const { getHome, ...guide } = e.guide; // дорога домой теперь в своей карточке
    // Два варианта карты: выход (festival-demo) и маршруты (festival-demo-routes)
    for (const slug of ['festival-demo', 'festival-demo-routes']) for (const l of ['en', 'pt']) {
        const en = l === 'en';
        page(l, { en: slug, pt: slug }, {
            title: 'Primavera Sound Porto', desc: '', h1: 'Primavera Sound Porto', look: e.look, index: false, events: [], image: `${SITE}/opengraph.png`,
            facts: `<dl><div class="fact"><dt>${en ? 'Dates' : 'Datas'}</dt><dd>${en ? 'June 11–14, 2026' : '11–14 de junho de 2026'}</dd></div><div class="fact"><dt>${en ? 'Where' : 'Local'}</dt><dd><a href="${e.map || '#'}">Parque da Cidade, Porto</a></dd></div></dl>`,
            body: `<script>Date.now = () => Date.parse('2026-06-12T23:30:00+01:00');</script>
	${thereCard([guide], l)}

	${timetableCard(table, e.look, l)}

	${homeCard(home, e.look, l, slug.endsWith('routes'))}`,
        });
    }
}
