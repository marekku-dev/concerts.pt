// Повторяющиеся куски страниц
import { YEAR, today } from './config.mjs';
import { T } from './strings.mjs';
import { bigTours, selling } from './events.mjs';
import { addYear, cityName, formatDates, MONTHS, parts, placeName } from '../src/shared/format.js';
import { cardHTML, tourGrid } from '../src/shared/card.js';
import { BIG_TOUR, allDates, groupTours } from '../src/shared/tours.js';
import { clock, esc, slugify, url } from './util.mjs';
import { saleStage } from './sale-data.mjs';
import { saleTile } from './sale.mjs';
import { whole } from './typograph.mjs';

// Белая карточка с серым заголовком
export const card = (title, body, cls = '') => `<section class="month-group${cls && ' ' + cls}">
		<h2 class="month-heading">${title}</h2>
		${body}
	</section>`;

// Событие в виде записи для карточки списка (src/shared/card.js)
const listItem = (e, l) => ({
    until: e.until, year: e.year === YEAR ? '' : e.year, id: e.slug ? e.slug.en : `${slugify(e.key)}-${e.dates[0]}`,
    type: e.fest ? 'festival' : undefined, name: e.fest ? esc(e.key) : undefined, // короткое имя, как на афише
    artist: esc(e.name), nameLink: true,
    dates: e.dates, city: esc(e.city),
    sale: selling(e) ? e.sale : undefined,
    // Билетов ещё нет: вместо цены день, когда они появятся
    price: selling(e) && !saleStage(e.sale).open ? saleStage(e.sale).tile[l] : e.price, pricing: e.pricing, link: esc(e.link), lastInPortugal: e.lastInPortugal, page: (e.slug || e.home) && url(l, (e.slug || e.home)[l]), look: e.look, soldOut: e.soldOut, bigTour: bigTours.has(e.key),
    concerts: (e.concerts || []).map((c) => ({ ...c, artist: esc(c.artist), support: (c.support || []).map(esc) })),
    cities: e.stops.length > 1 ? e.stops.map((s) => ({ city: esc(s.city), dates: s.dates })) : undefined,
});

// Карточка списка: по клику раскрывается, внутри градиент артиста
const lastDay = (item) => allDates(item).pop();
const block = (item, l, open) => `<div class="${item.type === 'festival' ? 'festival-block' : 'concert'}${lastDay(item) < today ? ' past' : ''}${open ? ' expanded' : ''}${item.look ? ` tinted ${item.look.text}` : ''}"${item.look ? ` style="--base: ${item.look.base}; --mesh: url(/img/mesh/${item.look.file}.webp)${item.look.row ? `; --row: ${item.look.row}` : ''}"` : ''} ${item.id || item.stops ? `data-id="${(item.stops || [item]).map((s) => s.id).join(' ')}" ` : ''}data-last="${item.until || (item.stops && item.stops[0].until) || lastDay(item)}">${cardHTML(item, l)}</div>`;

// Несколько вечеров в одном городе: кнопка на каждый, если вечера отличаются —
// у каждого своя страница билетов или часть распродана. Прошедшие вечера пропадают.
// Две и три кнопки в ряд, четыре — два на два, дальше рядами по три.
// Пусто — хватит одной обычной кнопки.
export function nightButtons(e, l) {
    const nights = e.fest ? [] : e.dates.filter((d) => d >= today).map((d) => ({ d, sold: e.soldOut.includes(d), link: e.links[d] || e.link }));
    const kinds = new Set(nights.map((n) => (n.sold ? '' : n.link)));
    if (nights.length < 2 || kinds.size < 2) return '';
    const buttons = nights.map((n) => {
        const text = `${esc(formatDates([n.d], l)).replace(' ', '\u00a0')} <span>${n.sold ? T[l].soldOut : T[l].nightTickets}</span>`;
        return n.sold ? `<p class="page-button sold">${text}</p>` : `<a class="page-button" href="${esc(n.link)}" target="_blank" rel="noopener">${text}</a>`;
    });
    return `<div class="page-nights" style="--cols: ${nights.length === 4 ? 2 : Math.min(nights.length, 3)}">
			${buttons.join('\n\t\t\t')}
		</div>`;
}

// Похожие артисты (build/similar.mjs). Артист с фестиваля — обычная строка, фестиваль виден в раскрытой.
// Тур — одна строка со всеми его городами.
export const similarCard = (list, all, l) => {
    const rows = list.flatMap((x) => (x.e.fest ? [{
        ...listItem(x.e, l), type: undefined, name: undefined, concerts: undefined, pricing: undefined,
        artist: esc(x.name), dates: x.dates, lastInPortugal: null,
        city: esc([x.e.name === x.e.name.toUpperCase() ? calm(x.e.name) : x.e.name, x.e.name.includes(placeName(x.e.city, l)) ? '' : placeName(x.e.city, l)].filter(Boolean).join(', ')),
    }] : all.filter((y) => !y.fest && y.key === x.e.key && y.last >= today).map((y) => listItem(y, l))));
    return rows.length ? card(T[l].similar, groupTours(rows).map((x) => block(x, l)).join('\n\t\t'), 'cards page-similar') : '';
};

// Карточка с соседними концертами, осталась у демо-страницы фестиваля
export const nearCard = (list, l, title = T[l].also) => (list.length ? card(title, groupTours(list.map((e) => listItem(e, l))).map((x) => block(x, l)).join('\n\t\t'), 'cards') : '');

// Недавно объявленные концерты над списком: две белые плитки, ведут на страницу концерта.
// Градиент артиста проступает по наведению.
// data-last у них — день, когда новость устареет (src/js/cards.js).
export const freshCard = (list, l, first = '') => {
    const items = groupTours(list.filter((e) => e.slug && e.look).map((e) => listItem(e, l))).slice(0, first ? 1 : 2);
    const tile = (x) => {
        const stops = x.stops || [x];
        const big = x.bigTour && stops.length > 2;
        return `<a class="fresh-tile ${x.look.text}" href="${stops[0].page}" data-last="${stops[0].until}" style="--base: ${x.look.base}; --mesh: url(/img/mesh/${x.look.file}.webp)">
			<div>
				<p>${x.sale ? saleTile(x.sale, l, Date.now()) : T[l].fresh}</p>
				<h3>${x.artist}</h3>
			</div>
			<p>${big ? `${stops.length} ${T[l].cities}` : [...new Set(stops.map((s) => placeName(s.city, l)))].join(', ')}<br>${addYear(formatDates(x.dates, l), stops[0].year, l)}</p>
		</a>`;
    };
    return items.length || first ? `<section class="month-group fresh">
		${first}${items.map(tile).join('\n\t\t')}${items.some((x) => x.sale) ? '\n\t\t<script type="module" src="/js/sale.js"></script>' : ''}
	</section>` : '';
};

// Остальные города того же тура в Португалии: пара строк, как «Also in Spain»,
// а у большого тура сетка, как в его карточке на главной. Ведут на страницы городов.
const cityRow = (x, l) => ({ ...x, artist: esc(placeName(x.city, l)), city: '', lastInPortugal: null, announced: '' });
export const portugalCard = (list, l) => {
    const stops = list.map((e) => listItem(e, l));
    return stops.length ? card(T[l].alsoPortugal, stops.length + 1 >= BIG_TOUR ? tourGrid(stops, l)
        : stops.map((x) => block(cityRow(x, l), l)).join('\n\t\t'), 'cards page-portugal') : '';
};

// Даты того же артиста в Испании: карточка на город или фестиваль.
// Имя артиста пишем, только если из двух групп едет одна.
// Страница испанского города: остальные города тура со ссылками на их страницы и фестивали
export const spainTourCard = (list, fests, l) => {
    const rows = [...list.map((e) => cityRow(listItem(e, l), l)), ...fests.map((x) => spainRow(x, l))].sort((a, b) => (a.dates[0] < b.dates[0] ? -1 : 1));
    return rows.length ? card(T[l].alsoSpain, rows.map((x) => block(x, l)).join('\n\t\t'), 'cards page-spain') : '';
};
const calm = (name) => name.replace(/\p{L}+/gu, (w) => (w === 'BBK' ? w : w === 'DO' ? 'do' : w[0] + w.slice(1).toLowerCase()));
const spainRow = (x, l) => ({
    artist: esc(x.festival ? calm(x.festival) : placeName(x.city, l)),
    city: esc([x.who, x.festival && x.city].filter(Boolean).join(', ')),
    dates: x.dates, year: x.dates[0].startsWith(YEAR) ? '' : x.dates[0].slice(0, 4), price: x.price, link: esc(x.link), look: x.look,
});
export const spainCard = (list, l) => (list.length ? card(T[l].alsoSpain, list.map((x) => block(spainRow(x, l), l)).join('\n\t\t'), 'cards page-spain') : '');

// «Worth the trip»: свёрнутая строка в конце месяца, артисты только из Испании
const tripsRow = (list, l) => `<details class="trips">
		<summary><span class="trips-label">${T[l].trip}</span><span class="trips-names">: ${[...new Set(list.map((e) => esc(e.name)))].join(', ')}</span></summary>
		${groupTours(list.map((e) => ({ ...listItem(e, l), year: '' }))).map((x) => block(x, l)).join('\n\t\t')}
	</details>`;

// Концерты карточками по месяцам: по клику раскрываются, первый предстоящий
// раскрыт сразу. data-last нужен, чтобы прошедшие исчезали сами (src/js/cards.js).
export function monthCards(list, l, trips = []) {
    // Год стоит в заголовке месяца, в строках он не нужен
    const items = groupTours(list.map((e) => ({ ...listItem(e, l), year: '' })));
    const first = items.find((item) => lastDay(item) >= today);
    const month = (iso) => iso.slice(0, 7);
    const title = (ym) => { const { y, m } = parts(`${ym}-01`); return MONTHS[l][m] + (String(y) === YEAR ? '' : ` ${y}`); };
    // Тур, который начался в апреле и кончился в мае, стоит один раз, в апреле
    const tripMonth = (e) => month(trips.filter((x) => x.key === e.key).map((x) => x.dates[0]).sort()[0]);
    const months = [...new Set([...items.map((x) => month(allDates(x)[0])), ...trips.map(tripMonth)])].sort();
    return `<div id="concerts" class="cards">
	${months.map((m) => {
        const away = trips.filter((e) => tripMonth(e) === m);
        return card(title(m), [...items.filter((x) => month(allDates(x)[0]) === m).map((x) => block(x, l, x === first)), ...(away.length ? [tripsRow(away, l)] : [])].join('\n\t\t'));
    }).join('\n\n\t')}
	</div>`;
}

// Как добраться, со ссылкой на карту. У тура по нескольким городам — по абзацу на город.
export const thereCard = (places, l) => {
    const known = places.filter((v) => v && v.getThere);
    const one = (v) => `<p>${places.length > 1 ? `<span>${esc(cityName(v.city, l))}</span><br>` : ''}${esc(v.getThere[l])}${v.getHome ? ' ' + esc(v.getHome[l]) : ''}</p>
		<p class="page-more"><a href="${esc(v.mapLink)}" target="_blank" rel="noopener">${esc(v.name)} ${T[l].onMap}</a></p>`;
    return known.length ? card(T[l].there, known.map(one).join('\n\t\t'), 'page-fact page-there') : '';
};

// Площадка на обложке: ссылка только на свою страницу. Карта стоит ниже, в «Getting there»,
// а если этого блока нет (туры по Испании), ссылка на карту остаётся здесь.
export const placeLink = (text, v, map, l, always) => (v && v.page ? `<a href="${url(l, v.page)}">${text}</a>`
    : map && (always || !(v && v.getThere)) ? `<a href="${esc(map)}" target="_blank" rel="noopener">${text}</a>` : text);

// График вечера: отрезки «двери, разогрев, артист», толстый отрезок — сам артист.
// Имя стоит над отрезком, под ним время начала, у правого края всегда конец вечера.
// Длина пропорциональна времени; если оно не объявлено, отрезок условный, а конец — TBA.
// info.expected (set, end) — оценка по setlist.fm, выводится со знаком «~».
export function timeline(e, l, past) {
    const { doors, start, support, expected = {} } = e.info;
    // Расписания ещё нет: та же линия, но пунктиром, и порядок вечера без времени.
    // В туре, где начало уже написано у каждого города, она не нужна.
    const soon = !start;
    if (soon && (past || e.stops.some((s) => s.start))) return '';
    const min = (t) => { const [h, m] = t.split(':').map(Number); return (h < 6 ? h + 24 : h) * 60 + m; };
    const { name } = e;
    const parts = [
        // Без времени двери можно опустить: двум именам разогрева нужна вся половина
        (doors || (soon && !(support && support.length > 1))) && { name: T[l].doors, at: doors },
        support && { name: support.join(', ') || T[l].opener, at: start },
        support ? { name, at: expected.set, about: true, main: true } : { name, at: start, main: true },
    ].filter(Boolean);
    const first = parts[0].at ? clock(parts[0].at, l) : '';
    // «6 pm, 7:30, ~9:15, ~11 pm»: am/pm в середине пишем только у ровных часов («8 pm»)
    const time = (p, i) => {
        const t = clock(p.at, l);
        return (p.about ? '~' : '') + (i && t.slice(-3) === first.slice(-3) ? t.replace(/(:\d\d) [ap]m$/, '$1') : t).replace(' ', '&nbsp;');
    };
    const long = parts.map((p, i) => {
        const to = i < parts.length - 1 ? parts[i + 1].at : expected.end;
        return p.at && to ? min(to) - min(p.at) : p.main ? 100 : 75;
    });
    // Артист выходит примерно в середине вечера — ставим его ровно под «Where», в сетку
    // карточки. Выходит заметно раньше (первая треть) — оставляем честную длину.
    const all = long.reduce((a, b) => a + b);
    const grid = parts.length > 1 && 1 - long[long.length - 1] / all > 1 / 3;
    const cols = long.map((n, i) => (grid && parts[i].main ? 'var(--half)' : `minmax(min-content, ${n}fr)`));
    const end = soon ? '' : expected.end ? `~${clock(expected.end, l).replace(' ', '&nbsp;')}` : past ? '' : `${T[l].end} <span>${T[l].tba}</span>`;
    return `<ol class="timeline${soon ? ' soon' : ''}" style="grid-template-columns: ${cols.join(' ')}">
			${parts.map((p, i) => `<li${p.main ? ' class="main"' : ''}><span>${esc(p.name)}</span>${p.at ? ` <time>${time(p, i)}</time>` : soon && !i ? ` <time>${T[l].timesTba}</time>` : ''}</li>`).join('\n\t\t\t')}${end ? `\n\t\t\t<li class="end"${expected.end ? ` title="${T[l].end}"` : ''}>${end}</li>` : ''}
		</ol>`;
}

// Афиша фестиваля на обложке: хедлайнеры дня крупно, под ними остальные.
// Видны первые три имени, весь состав открывает src/js/poster.js.
const SHOWN = 3;
export function poster(days, l) {
    const all = days.reduce((n, d) => n + d.heads.length + d.rest.length, 0);
    const join = (names, tail = '') => names.map((name, i) => {
        const x = esc(name.split(': ').map(whole).join(': '));
        return `<span>${i < names.length - 1 ? `${x},` : tail ? x.replace(/\S+$/, (w) => `<span class="poster-end">${w} ${tail}</span>`) : x}</span>`;
    }).join(' ');
    const html = days.map(({ heads, rest, dates }) => {
        const more = rest.length > SHOWN + 1 ? rest.slice(SHOWN) : [];
        const shown = rest.slice(0, rest.length - more.length);
        // Состав ещё без дней: даты уже стоят под названием фестиваля
        const date = days.length > 1 ? `<time>${formatDates(dates, l)}</time>` : '';
        // «Primavera Bits: Josh Baker, Cloonee» — одна строка, а не три артиста
        const flow = heads.some((x) => x.includes(':')) ? ' class="poster-flow"' : '';
        return `<div class="poster-day">
				<h2${flow}>${join(heads, date)}</h2>${rest.length ? `
				<p>${join(shown, more.length ? `<span class="poster-count">+${more.length}</span>` : '')}${more.length ? `<span class="poster-more">, ${join(more)}</span>` : ''}</p>` : ''}
			</div>`;
    });
    return `<div class="poster">
			${html.join('\n\t\t\t')}${html.some((x) => x.includes('poster-more')) ? `
			<button type="button" class="poster-all" aria-expanded="false" data-less="${T[l].lessArtists}">${T[l].allArtists(all)}</button>
			<script type="module" src="/js/poster.js"></script>` : ''}
		</div>`;
}

// «1 day – €89» → «1 dia – €89»
export function festPricing(p, l) {
    return l === 'pt' ? p.replace(/(\d+) days?/g, (_, n) => `${n} dia${n === '1' ? '' : 's'}`) : p;
}
