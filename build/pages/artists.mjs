// Концерты и фестивали: /muse-lisbon-2027/, /nos-alive-2027/
// Португалия: страница есть, если артист или фестиваль записан в facts.json.
// Испания: у тех, кто в Португалию не едет, если известна площадка (events.mjs).
import { SHOW_CALENDAR, YEAR, today } from '../config.mjs';
import { T } from '../strings.mjs';
import { es, inPortugal, inSpain, pt, selling } from '../events.mjs';
import { card, festPricing, nearCard, placeLink, portugalCard, poster, spainCard, thereCard, timeline } from '../blocks.mjs';
import { calendar } from '../calendar.mjs';
import { lastTime, setlistCard, videoCard } from '../live.mjs';
import { page } from '../layout.mjs';
import { soonCard, timetableCard } from '../timetable.mjs';
import { description } from '../meta.mjs';
import { ogImage } from '../og.mjs';
import { cityName, formatDates, placeName, prepPt, priceText } from '../../src/shared/format.js';
import { saleButton, saleCards } from '../sale.mjs';
import { areaOf, clock, esc, fullDates, fullExactDates, url } from '../util.mjs';

export function artistPages(l) {
    const en = l === 'en';
    for (const e of [...pt, ...es].filter((x) => x.slug)) {
        const abroad = e.country === 'ES';
        const land = abroad ? T[l].spain : 'Portugal';
        const past = e.last < today;
        const place = placeName(e.city, l);
        const multi = e.stops.length > 1;
        const area = areaOf(e.city);
        const inn = prepPt(e.city);
        const where = multi ? land : place;
        // Пригород ищут по большому городу: в названии страницы «Lisbon (Oeiras)»
        const suburb = !multi && area && cityName(e.city, l) !== area.name[l];
        const found = suburb ? `${area.name[l]} (${place})` : where;
        const innFound = suburb && area.name.en === 'Porto' ? 'no' : inn;
        const when = (e.fest ? fullDates : fullExactDates)(e.dates, l);
        const price = priceText(e.price, l);
        const sold = e.price === 'Sold out';
        const cell = (k, v) => `<div class="fact"><dt>${k}</dt><dd>${v}</dd></div>`;
        const whereHtml = (city) => placeLink(esc([e.venue, e.venue.includes(cityName(city, l)) ? '' : cityName(city, l)].filter(Boolean).join(', ')), e.guide, e.map, l);
        // В туре по городам ссылки на карту либо у всех залов, либо ни у одного
        const maps = multi && e.stops.some((s) => s.guide && !s.guide.page && !s.guide.getThere);
        const rows = [
            ...(multi ? e.stops.map((s) => cell(esc(cityName(s.city, l)), esc(fullDates(s.dates, l)) + (s.guide ? `<br>${placeLink(esc(s.guide.name), s.guide, s.guide.mapLink, l, maps)}` : '') + (s.start ? `<br>${clock(s.start, l)}` : '')))
                : [cell(e.dates.length > 1 ? T[l].dates : T[l].date, esc(when)), cell(T[l].place, whereHtml(e.city))]),
        ].filter(Boolean).join('\n\t\t\t');
        const evening = e.fest ? '' : timeline(e, l, past);
        // У фестиваля цены по дням стоят под кнопкой, на самой кнопке их не повторяем
        const label = `${T[l].tickets}${price && !(e.fest && e.pricing) ? ` <span>${esc(price)}</span>` : ''}`;
        const onSale = !past && !sold && selling(e);
        const button = past ? '' : onSale ? saleButton(e.sale, l, Date.now()) : sold ? `<p class="page-button sold">${T[l].soldOut}</p>` : `<a class="page-button" href="${esc(e.link)}" target="_blank" rel="noopener">${label}</a>`;
        const lineup = e.fest ? poster(e.concerts.map((c) => ({ heads: c.artist.split(', '), rest: c.support || [], dates: c.dates })), l) : '';
        const know = [e.fact && e.fact[l] ? `<p>${esc(e.fact[l])}</p>` : '', past ? '' : lastTime(e, l)].filter(Boolean).join('\n\t\t');
        const fact = know ? card(T[l].know, know, 'page-fact page-know') : '';
        // Дату проверки (note.checked) и возраст (info.age) пока не выводим:
        // данные остаются в concerts.json, место на странице ещё не выбрано.
        const small = past ? [] : [
            e.fest && e.pricing ? `${esc(festPricing(e.pricing, l))}.` : '',
            e.note ? esc(e.note[l]) : '',
        ].filter(Boolean);
        const note = small.length ? `<p class="page-note">${small.join(' ')}</p>` : '';
        const t0 = Date.parse(e.dates[0]);
        // Четыре ближайших по дате артиста. Тур по разным городам — один артист, одна строка
        const rest = (abroad ? es.filter((x) => !x.fest) : pt).filter((x) => x !== e && x.last >= today).sort((a, b) => Math.abs(Date.parse(a.dates[0]) - t0) - Math.abs(Date.parse(b.dates[0]) - t0));
        const who = [...new Set(rest.map((x) => x.key))].slice(0, 4);
        const near = rest.filter((x, i) => who.includes(x.key) && rest.findIndex((y) => y.key === x.key) === i).sort((a, b) => (a.dates[0] < b.dates[0] ? -1 : 1));
        const also = nearCard(near, l, past ? T[l].comingUp : undefined);
        // Назавтра после концерта страница меняется: что сыграли, видео, что дальше
        const thanks = card(T[l].wereYou, `<p>${T[l].wereYouText} <a href="https://patreon.com/concerts_pt" target="_blank" rel="noopener">Patreon</a>.</p>`, 'page-fact page-thanks');
        const there = thereCard(multi ? e.stops.map((s) => s.guide) : [e.guide], l);
        const body = past ? [setlistCard(e, l, true), videoCard(e, l), fact, thanks, portugalCard(inPortugal(e), l), also]
            : [onSale ? saleCards(e.sale, l, Date.now()) : '', ...(e.fest ? [there, e.timetable ? timetableCard(e.timetable, e.look, l) : soonCard(e, l), fact] : [fact, there]), setlistCard(e, l), videoCard(e, l), portugalCard(inPortugal(e), l), abroad ? '' : spainCard(inSpain(e), l), also];
        const short = e.fest ? `${e.name}, ${e.name.includes(place) ? '' : `${place}, `}${when}` : `${e.name} ${en ? 'in' : multi ? 'em' : innFound} ${found}, ${when}`;
        page(l, e.slug, {
            // В чате только имя, город и дата. Для поиска добавляем слово, по которому ищут билеты.
            title: e.fest ? (en ? `${e.name} ${YEAR}: Line-up, Dates and Tickets` : `${e.name} ${YEAR}: Cartaz, Datas e Bilhetes`)
                : `${short}${sold || past ? '' : en ? ' – Tickets' : ' – Bilhetes'}`,
            social: short, desc: description(e, l), socialDesc: description(e, l, true),
            act: e.name, h1: e.fest ? e.name : (en ? `${e.name} in ${where}` : `${e.name} ${multi ? 'em' : inn} ${where}`),
            crumbs: abroad ? [{ name: land, href: url(l, en ? 'spain' : 'espanha') }] : area ? [{ name: area.name[l], href: url(l, area.slug[l]) }] : [],
            // Дата и место стоят сразу под заголовком, поэтому вводной строки нет
            intro: past ? T[l].past : '', under: e.fest ? `${esc(when)}<br>${whereHtml(e.city)}` : '', tour: e.tour[l] || e.tour, look: e.look,
            facts: `${e.fest ? lineup : `<dl>
			${rows}
		</dl>`}
		${[evening, button, note, SHOW_CALENDAR && !past ? calendar(e, l) : ''].filter(Boolean).join('\n\t\t')}`,
            body: body.filter(Boolean).join('\n\n\t'),
            events: [e], index: true, image: ogImage(e, l),
        });
    }
}
