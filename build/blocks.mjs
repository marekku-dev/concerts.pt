// Повторяющиеся куски страниц
import { today } from './config.mjs';
import { T } from './strings.mjs';
import { MONTHS, formatDates, parts, placeName, priceText } from '../src/shared/format.js';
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
    return `<div class="page-row${e.last < today ? ' past' : ''}">
			<div class="concert-row"><h3>${name}</h3><p class="page-date">${formatDates(e.dates, l)}</p></div>
			<div class="concert-row"><p class="concert-city">${city}</p>${price ? `<a href="${esc(e.link)}" target="_blank" rel="noopener" class="price-wrapper ticket-link"><span class="price">${esc(price)}</span><img src="/img/ticket.svg" alt="" class="ticket-icon"></a>` : `<a href="${esc(e.link)}" target="_blank" rel="noopener" class="price-wrapper ticket-link"><span class="price">${l === 'pt' ? 'Bilhetes' : 'Tickets'}</span><img src="/img/ticket.svg" alt="" class="ticket-icon"></a>`}</div>
			${lineup}
		</div>`;
}

// Даты того же артиста в Испании, по строке на город.
// Дни с перерывами пишем все («May 13, 15, 17»): по ним планируют поездку.
const exactDates = (dates, l) => {
    const gaps = dates.some((d, i) => i && Date.parse(d) - Date.parse(dates[i - 1]) > 864e5);
    if (dates.length < 3 || !gaps || parts(dates[0]).m !== parts(dates[dates.length - 1]).m) return formatDates(dates, l);
    const days = dates.map((d) => parts(d).d).join(', ');
    return formatDates([dates[0]], l).replace(/\d+/, days);
};
const calm = (name) => name.replace(/\p{L}+/gu, (w) => w[0] + w.slice(1).toLowerCase());
export const spainCard = (list, l) => (list.length ? card(T[l].alsoSpain, list.map((x) => {
    const place = esc([x.who, x.festival && calm(x.festival), placeName(x.city, l)].filter(Boolean).join(', '));
    const price = priceText(x.price, l);
    return `<div class="concert-row"><p><a href="${esc(x.link)}" target="_blank" rel="noopener">${place}</a>${price ? ` <span>${esc(price)}</span>` : ''}</p><p class="page-date">${exactDates(x.dates, l)}</p></div>`;
}).join('\n\t\t'), 'page-spain') : '');

// Концерты карточками по месяцам
export function monthCards(list, l) {
    const groups = new Map();
    list.forEach((e) => { const m = parts(e.dates[0]).m; groups.set(m, [...(groups.get(m) || []), e]); });
    return [...groups].map(([m, g]) => card(MONTHS[l][m], g.map((e) => row(e, l)).join('\n\t\t'))).join('\n\n\t');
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
    marks.push({ name: support ? support.join(', ') : T[l].start, at: start, main: !support });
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
