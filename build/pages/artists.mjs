// Концерты и фестивали: /muse-lisbon-2027/, /nos-alive-2027/
// Португалия: страница есть, если артист или фестиваль записан в facts.json.
// Испания: у тех, кто в Португалию не едет, если известна площадка (events.mjs).
import { SHOW_CALENDAR, YEAR, today } from '../config.mjs';
import { T } from '../strings.mjs';
import { es, inSpain, pt } from '../events.mjs';
import { card, festPricing, row, spainCard, thereCard, timeline } from '../blocks.mjs';
import { calendar } from '../calendar.mjs';
import { beforeCard, setlistCard } from '../live.mjs';
import { page } from '../layout.mjs';
import { ogImage } from '../og.mjs';
import { cityName, formatDates, placeName, priceText } from '../../src/shared/format.js';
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
        const inn = e.city === 'Porto' ? 'no' : e.city === 'Figueira da Foz' ? 'na' : 'em';
        const where = multi ? land : place;
        // Пригород ищут по большому городу: в названии страницы «Lisbon (Oeiras)»
        const suburb = !multi && area && cityName(e.city, l) !== area.name[l];
        const found = suburb ? `${area.name[l]} (${place})` : where;
        const innFound = suburb && area.name.en === 'Porto' ? 'no' : inn;
        const when = (e.fest ? fullDates : fullExactDates)(e.dates, l);
        const price = priceText(e.price, l);
        const sold = e.price === 'Sold out';
        const cell = (k, v) => `<div class="fact"><dt>${k}</dt><dd>${v}</dd></div>`;
        const whereHtml = (city) => { const t = esc([e.venue, cityName(city, l)].filter(Boolean).join(', ')); return e.map ? `<a href="${esc(e.map)}" target="_blank" rel="noopener">${t}</a>` : t; };
        const rows = [
            ...(multi ? e.stops.map((s) => cell(esc(cityName(s.city, l)), esc(fullDates(s.dates, l)) + (s.guide ? `<br><a href="${esc(s.guide.mapLink)}" target="_blank" rel="noopener">${esc(s.guide.name)}</a>` : '') + (s.start ? `<br>${clock(s.start, l)}` : '')))
                : [cell(e.dates.length > 1 ? T[l].dates : T[l].date, esc(when)), cell(T[l].place, whereHtml(e.city))]),
            // Разогрев уже объявлен, а времени ещё нет: графика вечера не будет, пишем строкой
            e.info.support && !e.info.start ? cell(T[l].opener, esc(e.info.support.join(', '))) : '',
            // Известно только начало: графику нужны хотя бы две отметки
            e.info.start && !timeline(e, l) ? cell(T[l].start, clock(e.info.start, l)) : '',
            !(e.live || []).length && e.fact && e.fact[en ? 'lastEn' : 'lastPt'] ? cell(T[l].last, esc(e.fact[en ? 'lastEn' : 'lastPt'])) : '',
        ].filter(Boolean).join('\n\t\t\t');
        const evening = timeline(e, l);
        const label = `${T[l].tickets}${price ? ` <span>${esc(price)}</span>` : ''}`;
        const button = past ? '' : sold ? `<p class="page-button sold">${T[l].soldOut}</p>` : `<a class="page-button" href="${esc(e.link)}" target="_blank" rel="noopener">${label}</a>`;
        const lineup = e.fest ? card(T[l].lineup, e.concerts.map((c) => `<div class="page-row"><div class="concert-row"><h3>${esc(c.artist)}</h3><p class="page-date">${formatDates(c.dates, l)}</p></div>${(c.support || []).length ? `<p class="support">${c.support.map(esc).join(', ')}</p>` : ''}</div>`).join('\n\t\t')) : '';
        const fact = e.fact ? card(T[l].know, `<p>${esc(e.fact[l])}</p>`, 'page-fact') : '';
        // Дату проверки (note.checked) и возраст (info.age) пока не выводим:
        // данные остаются в concerts.json, место на странице ещё не выбрано.
        const small = past ? [] : [
            e.fest && e.pricing ? `${esc(festPricing(e.pricing, l))}.` : '',
            e.note ? esc(e.note[l]) : '',
        ].filter(Boolean);
        const note = small.length ? `<p class="page-note">${small.join(' ')}</p>` : '';
        const t0 = Date.parse(e.dates[0]);
        const near = (abroad ? es.filter((x) => !x.fest) : pt).filter((x) => x !== e && x.last >= today).sort((a, b) => Math.abs(Date.parse(a.dates[0]) - t0) - Math.abs(Date.parse(b.dates[0]) - t0))
            .filter((x, i, all) => !abroad || all.findIndex((y) => y.key === x.key) === i).slice(0, 4).sort((a, b) => (a.dates[0] < b.dates[0] ? -1 : 1));
        const also = card(T[l].also, near.map((x) => row(x, l)).join('\n\t\t'));
        const artists = e.fest ? e.concerts.map((c) => c.artist).join(', ') : '';
        const venueEn = e.venue ? ` at ${e.venue}` : '';
        const venuePt = e.venue ? ` (${e.venue})` : '';
        page(l, e.slug, {
            title: e.fest ? (en ? `${e.name} ${YEAR}: Line-up, Dates and Tickets` : `${e.name} ${YEAR}: Cartaz, Datas e Bilhetes`)
                : (en ? `${e.name} in ${found} ${YEAR}: ` : `${e.name} ${multi ? 'em' : innFound} ${found} ${YEAR}: `) + (e.note ? e.note.title[l] : sold ? (en ? 'Sold Out, Date and Venue' : 'Bilhetes Esgotados, Data e Local') : en ? 'Date, Venue and Tickets' : 'Data, Local e Bilhetes'),
            desc: e.fest ? (en ? `${e.name}, ${when}, ${place}. Line-up so far: ${artists}. Prices and tickets.` : `${e.name}, ${when}, ${place}. Cartaz até agora: ${artists}. Preços e bilhetes.`)
                : (en ? `${e.name} live in ${suburb ? found : place}, ${when}${venueEn}.${sold ? ' Sold out.' : price ? ` Tickets ${price}.` : ''} Dates, venue and ticket link.`
                    : `${e.name} ${multi ? 'em' : innFound} ${suburb ? found : place}, ${when}${venuePt}.${sold ? ' Esgotado.' : price ? ` Bilhetes ${price}.` : ''} Data, local e link para bilhetes.`),
            h1: e.fest ? e.name : (en ? `${e.name} in ${where}` : `${e.name} ${multi ? 'em' : inn} ${where}`),
            crumbs: abroad ? [{ name: land, href: url(l, en ? 'spain' : 'espanha') }] : area ? [{ name: area.name[l], href: url(l, area.slug[l]) }] : [],
            // Дата и место стоят сразу под заголовком, поэтому вводной строки нет
            intro: past ? T[l].past : '', tour: e.tour[l] || e.tour, look: e.look,
            facts: `<dl>
			${rows}
		</dl>
		${[evening, button, note, SHOW_CALENDAR && !past ? calendar(e, l) : ''].filter(Boolean).join('\n\t\t')}`,
            body: [lineup, past || abroad ? '' : spainCard(inSpain(e), l), beforeCard(e, l), past ? '' : setlistCard(e, l), thereCard(multi ? null : e.guide, l, true), fact, also].filter(Boolean).join('\n\n\t'),
            events: [e], index: true, image: ogImage(e, l),
        });
    }
}
