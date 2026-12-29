// Архив прошедших концертов: /archive/, /pt/arquivo/
// Открывается только по прямой ссылке: на сайте на него ничего не ссылается,
// в sitemap его нет, поисковикам стоит noindex.
import { SITE, today } from '../config.mjs';
import { es, lastYear, pt } from '../events.mjs';
import { card } from '../blocks.mjs';
import { page } from '../layout.mjs';
import { MONTHS, formatDates, parts, placeName } from '../../src/shared/format.js';
import { cap, esc } from '../util.mjs';

const row = (e, l) => `<div class="page-row">
			<div class="concert-row"><h3>${esc(e.name)}</h3><p class="page-date">${formatDates(e.dates, l)}</p></div>
			<p class="concert-city">${esc(placeName(e.city, l))}</p>${e.fest ? `
			<p class="support">${e.concerts.map((c) => esc(c.artist)).join(', ')}</p>` : ''}
		</div>`;

// Свежие месяцы сверху
function months(list, l, country) {
    const groups = new Map();
    list.filter((e) => e.last < today).sort((a, b) => (a.dates[0] < b.dates[0] ? -1 : 1))
        .forEach((e) => { const k = e.dates[0].slice(0, 7); groups.set(k, [...(groups.get(k) || []), e]); });
    return [...groups].reverse().map(([k, g]) => {
        const { y, m } = parts(`${k}-01`);
        return card(`${country}, ${cap(MONTHS[l][m])} ${y}`, g.map((e) => row(e, l)).join('\n\t\t'));
    });
}

export function archivePage(l) {
    const en = l === 'en';
    page(l, { en: 'archive', pt: 'arquivo' }, {
        title: en ? 'Past Concerts' : 'Concertos passados',
        desc: en ? 'Concerts that have already happened.' : 'Concertos que já aconteceram.',
        h1: en ? 'Past concerts' : 'Concertos passados',
        body: [...months([...lastYear.pt, ...pt], l, 'Portugal'), ...months([...lastYear.es, ...es], l, en ? 'Spain' : 'Espanha')].join('\n\n\t'),
        events: [], index: false, image: `${SITE}/opengraph.png`,
    });
}
