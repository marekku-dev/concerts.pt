// Черновик: концерт объявлен, билеты ещё не продаются. Тур Radiohead 2025 года, Мадрид,
// всё по настоящим правилам той продажи. Открыть можно только по ссылке: noindex, без счётчиков.
// draft/radiohead-madrid — страница концерта, draft/home — главная с плиткой.
// Время застыло на 5 сентября 2025, 12:00. Другой момент: ?now=2025-09-10
import fs from 'node:fs';
import { SITE, today } from '../config.mjs';
import { freshCard, monthCards } from '../blocks.mjs';
import { fresh, pt } from '../events.mjs';
import { page } from '../layout.mjs';
import { saleButton, saleCards, saleTile } from '../sale.mjs';
import { T } from '../strings.mjs';
import { url } from '../util.mjs';

const read = (path) => JSON.parse(fs.readFileSync(new URL(path, import.meta.url)));
const NOW = '2025-09-05T12:00:00+02:00';
const FREEZE = `<script>{ const Real = Date, stop = Real.parse(new URLSearchParams(location.search).get('now') || '${NOW}') || Real.parse('${NOW}'); window.Date = class extends Real { constructor(...a) { if (a.length) super(...a); else super(stop); } static now() { return stop; } }; }</script>`;

export function salePages() {
    const sale = read('../demo-sale.json').Radiohead;
    const { text, base } = read('../../data/looks.json').Radiohead;
    const look = { text, base, file: 'radiohead' };
    const now = Date.parse(NOW);
    const common = { desc: '', index: false, events: [], image: `${SITE}/opengraph.png` };
    for (const l of ['en', 'pt']) {
        const en = l === 'en';
        const slug = 'draft/radiohead-madrid';
        page(l, { en: slug, pt: slug }, {
            ...common, look, title: 'Radiohead', h1: en ? 'Radiohead in Madrid' : 'Radiohead em Madrid', tour: en ? 'First tour in seven years' : 'Primeira digressão em sete anos',
            facts: `${FREEZE}<dl><div class="fact"><dt>${T[l].dates}</dt><dd>${en ? 'November 4, 5, 7 & 8, 2025' : '4, 5, 7 e 8 de novembro de 2025'}</dd></div><div class="fact"><dt>${T[l].place}</dt><dd><a href="https://www.google.com/maps/search/?api=1&amp;query=Movistar+Arena+Madrid" target="_blank" rel="noopener">Movistar Arena, Madrid</a></dd></div></dl>
		${saleButton(sale, l, now)}`,
            body: saleCards(sale, l, now),
        });
        const tile = `<a class="fresh-tile ${text}" href="${url(l, slug)}" style="--base: ${base}; --mesh: url(/img/mesh/radiohead.webp)">
			<div>
				<p>${saleTile(sale, l, now)}</p>
				<h3>Radiohead</h3>
			</div>
			<p>Madrid<br>${en ? 'Nov 4–8' : '4–8 nov'}</p>
		</a>
		<script type="module" src="/js/sale.js"></script>
		`;
        page(l, { en: 'draft/home', pt: 'draft/home' }, {
            ...common, title: T[l].home, h1: T[l].home, intro: T[l].homeIntro, city: 'all',
            body: [FREEZE, freshCard(fresh, l, tile), monthCards(pt.filter((e) => e.last >= today).slice(0, 8), l)].join('\n\n\t'),
        });
    }
}
