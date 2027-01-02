// Города и месяцы: /lisbon/, /lisbon/march-2027/, если событий два и больше
import { AREAS, YEAR, today } from '../config.mjs';
import { T } from '../strings.mjs';
import { inArea, span, thisYear, topNames } from '../events.mjs';
import { card, monthCards } from '../blocks.mjs';
import { page } from '../layout.mjs';
import { venueNav } from './venues.mjs';
import { MONTHS, inCity as inCityName, parts } from '../../src/shared/format.js';
import { cap, slugify, url } from '../util.mjs';

// Месяц — «2027-03», адрес — lisbon/march-2027
const areaMonthSlug = (a, l, ym) => { const { y, m } = parts(`${ym}-01`); return `${a.slug[l]}/${slugify(MONTHS[l][m])}-${y}`; };
// Год у месяца пишем, только если он не текущий
const other = (ym) => (ym.startsWith(YEAR) ? '' : ` ${ym.slice(0, 4)}`);

export function cityPages(l) {
    const en = l === 'en';
    for (const [id, area] of Object.entries(AREAS)) {
        const all = inArea(area);
        const upcoming = all.filter((e) => e.last >= today);
        const name = area.name[l];
        const byMonth = new Map();
        all.forEach((e) => { const m = e.dates[0].slice(0, 7); byMonth.set(m, [...(byMonth.get(m) || []), e]); });
        const months = [...byMonth].filter(([, g]) => g.length >= 2);
        const live = months.filter(([, g]) => g.some((e) => e.last >= today));
        const monthNav = live.length ? card(T[l].byMonth, `<p>${live.map(([m]) => `<a href="${url(l, areaMonthSlug(area, l, m))}">${cap(MONTHS[l][parts(`${m}-01`).m])}${other(m)}</a>`).join(' ')}</p>`, 'page-links') : '';

        const years = span(upcoming);
        const inCity = inCityName(area.name.en, l); // «em Lisboa», «no Porto»
        page(l, area.slug, {
            city: id,
            title: en ? `Concerts in ${name} ${years}: Dates, Prices and Tickets` : `Concertos ${inCity} ${years}: Datas, Preços e Bilhetes`,
            desc: en ? `Major international artists playing ${name} in ${years}: ${topNames(upcoming)} and more. Dates, venues, prices and ticket links.`
                : `Grandes artistas internacionais ${inCity} em ${years}: ${topNames(upcoming)} e mais. Datas, salas, preços e bilhetes.`,
            h1: en ? `Concerts in ${name}` : `Concertos ${inCity}`,
            intro: en ? `A hand-picked list of major international artists playing in and around ${name} ${thisYear(upcoming, l)}.`
                : `Uma lista escolhida à mão dos grandes artistas internacionais que tocam ${inCity} e arredores ${thisYear(upcoming, l)}.`,
            body: [monthCards(upcoming, l), monthNav, venueNav(l, area.cities)].filter(Boolean).join('\n\n\t'), events: upcoming,
        });

        for (const [m, g] of months) {
            const { y, m: index } = parts(`${m}-01`);
            const M = MONTHS[l][index];
            page(l, { en: areaMonthSlug(area, 'en', m), pt: areaMonthSlug(area, 'pt', m) }, {
                title: en ? `Concerts in ${name}, ${M} ${y}` : `Concertos ${inCity} em ${M} de ${y}`,
                desc: en ? `Who's playing ${name} in ${M} ${y}: ${g.map((e) => e.name).slice(0, 5).join(', ')}. Dates, prices and ticket links.`
                    : `Quem toca ${inCity} em ${M} de ${y}: ${g.map((e) => e.name).slice(0, 5).join(', ')}. Datas, preços e bilhetes.`,
                h1: en ? `${name} in ${M}${other(m)}` : `${name} em ${M}${other(m)}`,
                crumbs: [{ name, href: url(l, area.slug[l]) }],
                intro: en ? `Major international artists playing in and around ${name} in ${M} ${y}.` : `Grandes artistas internacionais ${inCity} e arredores em ${M} de ${y}.`,
                body: monthCards(g, l), events: g, index: g.some((e) => e.last >= today),
            });
        }
    }
}
