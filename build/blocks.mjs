// Повторяющиеся куски страниц
import { today } from './config.mjs';
import { T } from './strings.mjs';
import { cityName, formatDates, MONTHS, parts, placeName } from '../src/shared/format.js';
import { cardHTML } from '../src/shared/card.js';
import { allDates, groupTours } from '../src/shared/tours.js';
import { clock, esc, slugify, url } from './util.mjs';

// Белая карточка с серым заголовком
export const card = (title, body, cls = '') => `<section class="month-group${cls && ' ' + cls}">
		<h2 class="month-heading">${title}</h2>
		${body}
	</section>`;

// Событие в виде записи для карточки списка (src/shared/card.js)
const listItem = (e, l) => ({
    until: e.until, id: e.slug ? e.slug.en : `${slugify(e.key)}-${e.dates[0]}`,
    type: e.fest ? 'festival' : undefined, name: e.fest ? esc(e.key) : undefined, // короткое имя, как на афише
    artist: esc(e.name), nameLink: true,
    dates: e.dates, city: esc(e.city), mapLink: esc((e.stops.length === 1 && e.stops[0].guide && e.stops[0].guide.mapLink) || e.map),
    price: e.price, pricing: e.pricing, link: esc(e.link), lastInPortugal: e.lastInPortugal, page: e.slug && url(l, e.slug[l]), look: e.look,
    concerts: (e.concerts || []).map((c) => ({ ...c, artist: esc(c.artist), support: (c.support || []).map(esc) })),
    cities: e.stops.length > 1 ? e.stops.map((s) => ({ city: esc(s.city), dates: s.dates, mapLink: s.guide && esc(s.guide.mapLink) })) : undefined,
});

// Карточка списка: по клику раскрывается, внутри градиент артиста
const lastDay = (item) => allDates(item).pop();
const block = (item, l, open) => `<div class="${item.type === 'festival' ? 'festival-block' : 'concert'}${lastDay(item) < today ? ' past' : ''}${open ? ' expanded' : ''}${item.look ? ` tinted ${item.look.text}` : ''}"${item.look ? ` style="--base: ${item.look.base}; --mesh: url(/img/mesh/${item.look.file}.webp)${item.look.row ? `; --row: ${item.look.row}` : ''}"` : ''} ${item.id || item.stops ? `data-id="${(item.stops || [item]).map((s) => s.id).join(' ')}" ` : ''}data-last="${item.until || (item.stops && item.stops[0].until) || lastDay(item)}">${cardHTML(item, l)}</div>`;

// Карточка с соседними концертами на странице концерта
export const nearCard = (list, l, title = T[l].also) => (list.length ? card(title, groupTours(list.map((e) => listItem(e, l))).map((x) => block(x, l)).join('\n\t\t'), 'cards') : '');

// Недавно объявленные концерты над списком: две белые плитки, ведут на страницу концерта.
// Градиент артиста проступает по наведению.
// data-last у них — день, когда новость устареет (src/js/cards.js).
export const freshCard = (list, l) => {
    const items = groupTours(list.filter((e) => e.slug && e.look).map((e) => listItem(e, l))).slice(0, 2);
    const tile = (x) => {
        const stops = x.stops || [x];
        return `<a class="fresh-tile ${x.look.text}" href="${stops[0].page}" data-last="${stops[0].until}" style="--base: ${x.look.base}; --mesh: url(/img/mesh/${x.look.file}.webp)">
			<div>
				<p>${T[l].fresh}</p>
				<h3>${x.artist}</h3>
			</div>
			<p>${[...new Set(stops.map((s) => placeName(s.city, l)))].join(', ')}<br>${formatDates(x.dates, l)}</p>
		</a>`;
    };
    return items.length ? `<section class="month-group fresh">
		${items.map(tile).join('\n\t\t')}
	</section>` : '';
};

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
		${groupTours(list.map((e) => listItem(e, l))).map((x) => block(x, l)).join('\n\t\t')}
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

// Как добраться, со ссылкой на карту. У тура по нескольким городам — по абзацу на город.
export const thereCard = (places, l) => {
    const known = places.filter((v) => v && v.getThere);
    const one = (v) => `<p>${places.length > 1 ? `<span>${esc(cityName(v.city, l))}</span><br>` : ''}${esc(v.getThere[l])}${v.getHome ? ' ' + esc(v.getHome[l]) : ''}</p>
		<p class="page-more"><a href="${esc(v.mapLink)}" target="_blank" rel="noopener">${esc(v.name)} ${T[l].onMap}</a></p>`;
    return known.length ? card(T[l].there, known.map(one).join('\n\t\t'), 'page-fact') : '';
};

// «I'm going»: кнопка в верхней карточке и форма письма накануне под ней.
// Обе спрятаны, их показывает src/js/going.js. Фестиваль — одна запись на все дни.
const nights = (e) => (e.fest ? [{ date: e.dates[0], city: '' }] : e.stops.flatMap((s) => s.dates.map((date) => ({ date, city: s.city }))));
export const goingButton = (e, l) => {
    const data = { id: e.slug.en, name: e.fest ? e.key : e.name, url: { en: url('en', e.slug.en), pt: url('pt', e.slug.pt) }, nights: nights(e).map((n) => n.date), last: e.fest ? e.last : '' };
    return `<button type="button" class="page-button going${e.price === 'Sold out' ? ' main' : ''}" aria-pressed="false" data-going="${esc(JSON.stringify(data))}" hidden>${T[l].going}<svg width="12" height="10" viewBox="0 0 12 10" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M1 5l3.5 3.5L11 1.5"/></svg></button>
		<script type="module" src="/js/going.js"></script>`;
};
export const goingCard = (e, l) => {
    const all = nights(e);
    const pick = all.length > 1 ? `<fieldset class="going-nights">
				<legend>${T[l].whichNight}</legend>
				${all.map((n) => `<label><input type="radio" name="night" value="${n.date}"><span>${formatDates([n.date], l)}${e.stops.length > 1 ? `, ${esc(cityName(n.city, l))}` : ''}</span></label>`).join('\n\t\t\t\t')}
			</fieldset>` : '';
    return `<section class="month-group going-card" hidden>
		<h2 class="month-heading">${T[l].nightBefore}</h2>
		${pick}
		<p>${T[l].nightText}</p>
		<form class="subscribe-form" novalidate>
			<input type="email" name="email" class="subscribe-input" placeholder="your@email.com" aria-label="Email" autocomplete="email" required>
			<button type="submit" class="subscribe-button">${T[l].emailMe}</button>
		</form>
		<p class="subscribe-message" role="status" aria-live="polite"></p>
	</section>`;
};

// Площадка ссылкой: на свою страницу, а если её нет — на карту
export const placeLink = (text, v, map, l) => (v && v.page ? `<a href="${url(l, v.page)}">${text}</a>`
    : map ? `<a href="${esc(map)}" target="_blank" rel="noopener">${text}</a>` : text);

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
