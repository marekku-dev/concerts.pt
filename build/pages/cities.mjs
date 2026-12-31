// Города и месяцы: /lisbon/, /lisbon/march-2027/, если событий два и больше
import { AREAS, YEAR, today } from '../config.mjs';
import { T } from '../strings.mjs';
import { inArea, topNames } from '../events.mjs';
import { card, monthCards } from '../blocks.mjs';
import { page } from '../layout.mjs';
import { venueNav } from './venues.mjs';
import { MONTHS, parts } from '../../src/shared/format.js';
import { cap, slugify, url } from '../util.mjs';

const areaMonthSlug = (a, l, m) => `${a.slug[l]}/${slugify(MONTHS[l][m])}-${YEAR}`;

export function cityPages(l) {
    const en = l === 'en';
    for (const [id, area] of Object.entries(AREAS)) {
        const all = inArea(area);
        const upcoming = all.filter((e) => e.last >= today);
        const name = area.name[l];
        const byMonth = new Map();
        all.forEach((e) => { const m = parts(e.dates[0]).m; byMonth.set(m, [...(byMonth.get(m) || []), e]); });
        const months = [...byMonth].filter(([, g]) => g.length >= 2);
        const live = months.filter(([, g]) => g.some((e) => e.last >= today));
        const monthNav = live.length ? card(T[l].byMonth, `<p>${live.map(([m]) => `<a href="${url(l, areaMonthSlug(area, l, m))}">${cap(MONTHS[l][m])}</a>`).join(' ')}</p>`, 'page-links') : '';

        page(l, area.slug, {
            city: id,
            title: en ? `Concerts in ${name} ${YEAR}: Dates, Prices and Tickets` : `Concertos ${name === 'Porto' ? 'no' : 'em'} ${name} ${YEAR}: Datas, Preços e Bilhetes`,
            desc: en ? `Major international artists playing ${name} in ${YEAR}: ${topNames(upcoming)} and more. Dates, venues, prices and ticket links.`
                : `Grandes artistas internacionais ${name === 'Porto' ? 'no' : 'em'} ${name} em ${YEAR}: ${topNames(upcoming)} e mais. Datas, salas, preços e bilhetes.`,
            h1: en ? `Concerts in ${name}` : `Concertos ${name === 'Porto' ? 'no' : 'em'} ${name}`,
            intro: en ? `A hand-picked list of major international artists playing in and around ${name} this year.`
                : `Uma lista escolhida à mão dos grandes artistas internacionais que tocam ${name === 'Porto' ? 'no Porto' : 'em Lisboa'} e arredores este ano.`,
            body: [monthCards(upcoming, l), monthNav, venueNav(l, area.cities)].filter(Boolean).join('\n\n\t'), events: upcoming,
        });

        for (const [m, g] of months) {
            const M = MONTHS[l][m];
            const inCity = `${name === 'Porto' ? 'no' : 'em'} ${name}`;
            page(l, { en: areaMonthSlug(area, 'en', m), pt: areaMonthSlug(area, 'pt', m) }, {
                title: en ? `Concerts in ${name}, ${M} ${YEAR}` : `Concertos ${inCity} em ${M} de ${YEAR}`,
                desc: en ? `Who's playing ${name} in ${M} ${YEAR}: ${g.map((e) => e.name).slice(0, 5).join(', ')}. Dates, prices and ticket links.`
                    : `Quem toca ${inCity} em ${M} de ${YEAR}: ${g.map((e) => e.name).slice(0, 5).join(', ')}. Datas, preços e bilhetes.`,
                h1: en ? `${name} in ${M}` : `${name} em ${M}`,
                crumbs: [{ name, href: url(l, area.slug[l]) }],
                intro: en ? `Major international artists playing in and around ${name} in ${M} ${YEAR}.` : `Grandes artistas internacionais ${inCity} e arredores em ${M} de ${YEAR}.`,
                body: monthCards(g, l), events: g, index: g.some((e) => e.last >= today),
            });
        }
    }
}
