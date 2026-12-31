// Большой тур по стране: /benjamin-clementine-portugal-2027/. Все вечера одним календарём,
// каждая дата ведёт на страницу своего города. Какие туры большие, решает events.mjs.
import { today } from '../config.mjs';
import { T } from '../strings.mjs';
import { inSpain, pt, tours } from '../events.mjs';
import { card, nearCard, spainCard } from '../blocks.mjs';
import { lastTime, setlistCard, videoCard } from '../live.mjs';
import { page } from '../layout.mjs';
import { ogImage } from '../og.mjs';
import { MONTHS, cityName, festivalPrice, parts, priceText } from '../../src/shared/format.js';
import { cap, esc, fullDates, url } from '../util.mjs';

const DAY = 864e5;
const iso = (t) => new Date(t).toISOString().slice(0, 10);
const WEEK = { en: 'MTWTFSS', pt: 'STQQSSD' };
// Имя, которое не влезает в плашку даже в две строки
const SHORT = { 'Santa Maria da Feira': 'S. Maria da Feira' };

function calendar(tour, l) {
    const nights = new Map(tour.stops.flatMap((e) => e.dates.map((d) => [d, e])));
    const monday = (d) => Date.parse(d) - ((new Date(d).getUTCDay() + 6) % 7) * DAY;
    // Недели без концертов пропускаем
    const weeks = [...new Set([...nights.keys()].sort().map(monday))];
    const rows = weeks.map((w, i) => {
        const days = Array.from({ length: 7 }, (_, k) => iso(w + k * DAY));
        // Месяц стоит над первым своим днём, а после пропуска — над началом недели
        const names = days.map((d, k) => [d, k]).filter(([d, k]) => d.endsWith('-01') || (!k && (!i || w - weeks[i - 1] > 7 * DAY)));
        const cell = (d) => {
            const e = nights.get(d);
            const day = parts(d).d;
            if (!e) return `<p class="empty">${day}</p>`;
            const sold = e.price === 'Sold out' || e.soldOut.includes(d);
            const price = sold ? priceText('Sold out', l) : e.price.includes('...') ? festivalPrice(e.price) : e.price || T[l].ticketsShort;
            const city = cityName(e.city, l);
            return `<a href="${url(l, e.slug[l])}"${sold || d < today ? ' class="off"' : ''} aria-label="${esc(`${fullDates([d], l)}, ${city}, ${price}`)}"><b>${day}</b><span>${esc(SHORT[city] || city)}</span><i>${esc(price)}</i></a>`;
        };
        return `${names.length ? `<div class="nights-months">${names.map(([d, k]) => `<p style="grid-column: ${k + 1}">${cap(MONTHS[l][parts(d).m].slice(0, 3))}</p>`).join('')}</div>
			` : ''}<div class="nights-week">${days.map(cell).join('')}</div>`;
    });
    return `<div class="nights">
			<div class="nights-names" aria-hidden="true">${[...WEEK[l]].map((d) => `<p>${d}</p>`).join('')}</div>
			${rows.join('\n\t\t\t')}
		</div>`;
}

export function tourPages(l) {
    const en = l === 'en';
    for (const t of tours) {
        const past = t.last < today;
        const when = fullDates([t.dates[0], t.last], l).replace(en ? ' & ' : ' e ', ' – ');
        const show = t.tour[l] || t.tour;
        const count = `${t.stops.length} ${T[l].cities}`;
        const short = `${t.name} ${en ? 'in' : 'em'} Portugal, ${when}`;
        const know = [t.fact ? `<p>${esc(t.fact[l])}</p>` : '', past ? '' : lastTime(t, l)].filter(Boolean).join('\n\t\t');
        const near = pt.filter((x) => x.key !== t.key && x.last >= today && x.last >= t.dates[0]);
        page(l, t.slug, {
            title: `${short}${past ? '' : en ? ' – Tickets' : ' – Bilhetes'}`, social: short,
            desc: en ? `${t.name}${show ? `, ${show}` : ''}: ${count} in Portugal, ${when}. All the nights on one calendar, with venues, start times and tickets for each city.`
                : `${t.name}${show ? `, ${show}` : ''}: ${count} em Portugal, ${when}. Todas as noites num calendário, com salas, horários e bilhetes de cada cidade.`,
            h1: t.name, intro: past ? T[l].past : '', tour: show, look: t.look,
            facts: calendar(t, l),
            body: [know ? card(T[l].know, know, 'page-fact page-know') : '', setlistCard(t, l), videoCard(t, l), spainCard(inSpain(t), l), nearCard(near.filter((x, i) => near.findIndex((y) => y.key === x.key) === i).slice(0, 4), l)].filter(Boolean).join('\n\n\t'),
            events: t.stops, index: true, image: ogImage({ ...t, city: 'Portugal', range: true }, l),
        });
    }
}

// «Back to Basics, 15 cities»: со страницы города обратно к календарю
export const tourLine = (e, l) => {
    const t = tours.find((x) => x.stops.includes(e));
    return t && { href: url(l, t.slug[l]), text: `${t.tour ? `${t.tour[l] || t.tour}, ` : ''}${t.stops.length} ${T[l].cities}` };
};
