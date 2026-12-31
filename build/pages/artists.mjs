// Концерты и фестивали: /muse-lisbon-2027/, /nos-alive-2027/
// Португалия: страница есть, если артист или фестиваль записан в facts.json.
// Испания: у тех, кто в Португалию не едет, если известна площадка (events.mjs).
import { SHOW_CALENDAR, YEAR, today } from '../config.mjs';
import { T } from '../strings.mjs';
import { es, inSpain, pt, selling } from '../events.mjs';
import { card, festPricing, nearCard, placeLink, spainCard, thereCard, timeline } from '../blocks.mjs';
import { calendar } from '../calendar.mjs';
import { lastTime, setlistCard, videoCard } from '../live.mjs';
import { page } from '../layout.mjs';
import { timetableCard } from '../timetable.mjs';
import { description } from '../meta.mjs';
import { ogImage } from '../og.mjs';
import { cityName, formatDates, placeName, prepPt, priceText } from '../../src/shared/format.js';
import { saleButton, saleCards } from '../sale.mjs';
import { tourLine } from './tours.mjs';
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
        const whereHtml = (city) => placeLink(esc([e.venue, cityName(city, l)].filter(Boolean).join(', ')), e.guide, e.map, l);
        const rows = [
            ...(multi ? e.stops.map((s) => cell(esc(cityName(s.city, l)), esc(fullDates(s.dates, l)) + (s.guide ? `<br>${placeLink(esc(s.guide.name), s.guide, s.guide.mapLink, l)}` : '') + (s.start ? `<br>${clock(s.start, l)}` : '')))
                : [cell(e.dates.length > 1 ? T[l].dates : T[l].date, esc(when)), cell(T[l].place, whereHtml(e.city))]),
            // Разогрев уже объявлен, а времени ещё нет: графика вечера не будет, пишем строкой
            e.info.support && !e.info.start ? cell(T[l].opener, esc(e.info.support.join(', '))) : '',
            // Известно только начало: графику нужны хотя бы две отметки
            e.info.start && !timeline(e, l) ? cell(T[l].start, clock(e.info.start, l)) : '',
        ].filter(Boolean).join('\n\t\t\t');
        const evening = timeline(e, l);
        const label = `${T[l].tickets}${price ? ` <span>${esc(price)}</span>` : ''}`;
        const onSale = !past && !sold && selling(e);
        const button = past ? '' : onSale ? saleButton(e.sale, l, Date.now()) : sold ? `<p class="page-button sold">${T[l].soldOut}</p>` : `<a class="page-button" href="${esc(e.link)}" target="_blank" rel="noopener">${label}</a>`;
        const lineup = e.fest ? card(T[l].lineup, e.concerts.map((c) => `<div class="page-row"><div class="concert-row"><h3>${esc(c.artist)}</h3><p class="page-date">${formatDates(c.dates, l)}</p></div>${(c.support || []).length ? `<p class="support">${c.support.map(esc).join(', ')}</p>` : ''}</div>`).join('\n\t\t')) : '';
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
        const rest = (abroad ? es.filter((x) => !x.fest) : pt).filter((x) => x !== e && x.last >= today && !(tourLine(e, l) && x.key === e.key)).sort((a, b) => Math.abs(Date.parse(a.dates[0]) - t0) - Math.abs(Date.parse(b.dates[0]) - t0));
        const who = [...new Set(rest.map((x) => x.key))].slice(0, 4);
        const near = rest.filter((x, i) => who.includes(x.key) && rest.findIndex((y) => y.key === x.key) === i).sort((a, b) => (a.dates[0] < b.dates[0] ? -1 : 1));
        const also = nearCard(near, l, past ? T[l].comingUp : undefined);
        // Назавтра после концерта страница меняется: что сыграли, видео, что дальше
        const thanks = card(T[l].wereYou, `<p>${T[l].wereYouText} <a href="https://patreon.com/concerts_pt" target="_blank" rel="noopener">Patreon</a>.</p>`, 'page-fact page-thanks');
        const there = thereCard(multi ? e.stops.map((s) => s.guide) : [e.guide], l);
        const body = past ? [setlistCard(e, l, true), videoCard(e, l), lineup, fact, thanks, also]
            : [onSale ? saleCards(e.sale, l, Date.now()) : '', ...(e.timetable ? [lineup, there, timetableCard(e.timetable, e.look, l), fact] : [lineup, fact, there]), setlistCard(e, l), videoCard(e, l), abroad ? '' : spainCard(inSpain(e), l), also];
        const short = e.fest ? `${e.name}, ${e.name.includes(place) ? '' : `${place}, `}${when}` : `${e.name} ${en ? 'in' : multi ? 'em' : innFound} ${found}, ${when}`;
        page(l, e.slug, {
            // В чате только имя, город и дата. Для поиска добавляем слово, по которому ищут билеты.
            title: e.fest ? (en ? `${e.name} ${YEAR}: Line-up, Dates and Tickets` : `${e.name} ${YEAR}: Cartaz, Datas e Bilhetes`)
                : `${short}${sold || past ? '' : en ? ' – Tickets' : ' – Bilhetes'}`,
            social: short, desc: description(e, l), socialDesc: description(e, l, true),
            h1: e.fest ? e.name : (en ? `${e.name} in ${where}` : `${e.name} ${multi ? 'em' : inn} ${where}`),
            crumbs: abroad ? [{ name: land, href: url(l, en ? 'spain' : 'espanha') }] : area ? [{ name: area.name[l], href: url(l, area.slug[l]) }] : [],
            // Дата и место стоят сразу под заголовком, поэтому вводной строки нет
            intro: past ? T[l].past : '', tour: tourLine(e, l) || e.tour[l] || e.tour, look: e.look,
            facts: `<dl>
			${rows}
		</dl>
		${[evening, button, note, SHOW_CALENDAR && !past ? calendar(e, l) : ''].filter(Boolean).join('\n\t\t')}`,
            body: body.filter(Boolean).join('\n\n\t'),
            events: [e], index: true, image: ogImage(e, l),
        });
    }
}
