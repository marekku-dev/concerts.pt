// Повторяющиеся куски страниц
import { today } from './config.mjs';
import { T } from './strings.mjs';
import { MONTHS, exactDates, formatDates, parts, placeName, priceText } from '../src/shared/format.js';
import { cardHTML } from '../src/shared/card.js';
import { allDates, groupTours } from '../src/shared/tours.js';
import { clock, esc, url } from './util.mjs';

// Белая карточка с серым заголовком
export const card = (title, body, cls = '') => `<section class="month-group${cls && ' ' + cls}">
		<h2 class="month-heading">${title}</h2>
		${body}
	</section>`;

// Строка списка: артист, дата, город, цена
export function row(e, l) {
    const name = e.slug ? `<a href="${url(l, e.slug[l])}">${esc(e.name)}</a>` : esc(e.name);
    const price = priceText(e.price, l);
    const city = esc(placeName(e.city, l));
    const lineup = e.fest ? `<p class="support">${e.concerts.map((c) => esc(c.artist)).join(', ')}</p>` : '';
    return `<div class="page-row${e.last < today ? ' past' : ''}" data-last="${e.last}">
			<div class="concert-row"><h3>${name}</h3><p class="page-date">${(e.fest ? formatDates : exactDates)(e.dates, l)}</p></div>
			<div class="concert-row"><p class="concert-city">${city}</p>${price ? `<a href="${esc(e.link)}" target="_blank" rel="noopener" class="price-wrapper ticket-link"><span class="price">${esc(price)}</span><img src="/img/ticket.svg" alt="" class="ticket-icon"></a>` : `<a href="${esc(e.link)}" target="_blank" rel="noopener" class="price-wrapper ticket-link"><span class="price">${l === 'pt' ? 'Bilhetes' : 'Tickets'}</span><img src="/img/ticket.svg" alt="" class="ticket-icon"></a>`}</div>
			${lineup}
		</div>`;
}

// Событие в виде записи для карточки списка (src/shared/card.js)
const listItem = (e, l) => ({
    type: e.fest ? 'festival' : undefined, name: e.fest ? esc(e.key) : undefined, // короткое имя, как на афише
    artist: esc(e.name), nameLink: true,
    dates: e.dates, city: esc(e.city), mapLink: esc((e.stops.length === 1 && e.stops[0].guide && e.stops[0].guide.mapLink) || e.map),
    price: e.price, pricing: e.pricing, link: esc(e.link), lastInPortugal: e.lastInPortugal, page: e.slug && url(l, e.slug[l]), look: e.look,
    concerts: (e.concerts || []).map((c) => ({ ...c, artist: esc(c.artist), support: (c.support || []).map(esc) })),
    cities: e.stops.length > 1 ? e.stops.map((s) => ({ city: esc(s.city), dates: s.dates, mapLink: s.guide && esc(s.guide.mapLink) })) : undefined,
});

// Карточка списка: по клику раскрывается, внутри градиент артиста
const lastDay = (item) => allDates(item).pop();
const block = (item, l, open) => `<div class="${item.type === 'festival' ? 'festival-block' : 'concert'}${lastDay(item) < today ? ' past' : ''}${open ? ' expanded' : ''}${item.look ? ` tinted ${item.look.text}` : ''}"${item.look ? ` style="--base: ${item.look.base}; --mesh: url(/img/mesh/${item.look.file}.webp)${item.look.row ? `; --row: ${item.look.row}` : ''}"` : ''} data-last="${lastDay(item)}">${cardHTML(item, l)}</div>`;

// Карточка с соседними концертами на странице концерта
export const nearCard = (list, l) => (list.length ? card(T[l].also, groupTours(list.map((e) => listItem(e, l))).map((x) => block(x, l)).join('\n\t\t'), 'cards') : '');

// Даты того же артиста в Испании: карточка на город или фестиваль.
// Имя артиста пишем, только если из двух групп едет одна.
const calm = (name) => name.replace(/\p{L}+/gu, (w) => w[0] + w.slice(1).toLowerCase());
export const spainCard = (list, l) => (list.length ? card(T[l].alsoSpain, list.map((x) => block({
    artist: esc(x.festival ? calm(x.festival) : placeName(x.city, l)),
    city: esc([x.who, x.festival && x.city].filter(Boolean).join(', ')),
    dates: x.dates, price: x.price, link: esc(x.link), look: x.look,
}, l)).join('\n\t\t'), 'cards page-spain') : '');

// «Worth the trip»: свёрнутая строка в конце месяца, артисты только из Испании
const tripsRow = (list, l) => `<details class="trips">
		<summary><span class="trips-label">${T[l].trip}</span><span class="trips-names">: ${list.map((e) => esc(e.name)).join(', ')}</span></summary>
		${list.map((e) => row(e, l)).join('\n\t\t')}
	</details>`;

// Концерты карточками по месяцам: по клику раскрываются, первый предстоящий
// раскрыт сразу. data-last нужен, чтобы прошедшие исчезали сами (src/js/cards.js).
export function monthCards(list, l, trips = []) {
    const items = groupTours(list.map((e) => listItem(e, l)));
    const first = items.find((item) => lastDay(item) >= today);
    const month = (iso) => parts(iso).m;
    const months = [...new Set([...items.map((x) => month(allDates(x)[0])), ...trips.map((e) => month(e.dates[0]))])].sort((a, b) => a - b);
    return `<div id="concerts" class="cards">
	${months.map((m) => {
        const away = trips.filter((e) => month(e.dates[0]) === m);
        return card(MONTHS[l][m], [...items.filter((x) => month(allDates(x)[0]) === m).map((x) => block(x, l, x === first)), ...(away.length ? [tripsRow(away, l)] : [])].join('\n\t\t'));
    }).join('\n\n\t')}
	</div>`;
}

// Как добраться до площадки
export const thereCard = (v, l, link) => (v && v.getThere ? card(T[l].there, `<p>${esc(v.getThere[l])}${v.getHome ? ' ' + esc(v.getHome[l]) : ''}</p>${link && v.page ? `
		<p class="page-more"><a href="${url(l, v.page)}">${T[l].allAt} ${esc(v.name)}</a></p>` : ''}`, 'page-fact') : '');

// График вечера: двери, разогрев, артист, конец. Колонки пропорциональны времени.
// info.expected (set, end) — оценка по setlist.fm, выводится со знаком «~».
export function timeline(e, l) {
    const { doors, start, support, expected = {} } = e.info;
    if (!start) return '';
    const min = (t) => { const [h, m] = t.split(':').map(Number); return (h < 6 ? h + 24 : h) * 60 + m; };
    const marks = [];
    if (doors) marks.push({ name: T[l].doors, at: doors });
    marks.push({ name: support ? support.join(', ') || T[l].opener : T[l].start, at: start, main: !support });
    if (support) marks.push(expected.set ? { name: e.name, at: expected.set, about: true, main: true } : { name: e.name, text: T[l].later });
    if (expected.end) marks.push({ name: T[l].end, at: expected.end, about: true });
    if (marks.length < 2) return '';
    const cols = marks.slice(0, -1).map((m, i) => {
        const next = marks[i + 1];
        return `minmax(min-content, ${next.at ? min(next.at) - min(m.at) : 90}fr)`;
    });
    return `<ol class="timeline" style="grid-template-columns: ${cols.join(' ')} fit-content(45%)">
			${marks.map((m) => `<li${m.main && expected.end ? ' class="main"' : ''}><span>${esc(m.name)}</span> ${m.at ? (m.about ? '~' : '') + clock(m.at, l) : m.text}</li>`).join('\n\t\t\t')}
		</ol>`;
}

// «1 day – €89» → «1 dia – €89»
export function festPricing(p, l) {
    return l === 'pt' ? p.replace(/(\d+) days?/g, (_, n) => `${n} dia${n === '1' ? '' : 's'}`) : p;
}
