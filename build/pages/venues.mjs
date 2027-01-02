// Площадки со своей страницей: /meo-arena/, /pt/meo-arena/
import { today } from '../config.mjs';
import { T } from '../strings.mjs';
import { atVenue, span, topNames, venues } from '../events.mjs';
import { card, monthCards, thereCard } from '../blocks.mjs';
import { page } from '../layout.mjs';
import { cityName } from '../../src/shared/format.js';
import { areaOf, esc, url } from '../util.mjs';

const halls = Object.values(venues).filter((v) => v.page);

// Карточка «По площадкам» для страницы города
export const venueNav = (l, cities) => {
    const list = halls.filter((v) => cities.includes(v.city));
    return list.length ? card(T[l].venues, `<p>${list.map((v) => `<a href="${url(l, v.page)}">${esc(v.name)}</a>`).join(' ')}</p>`, 'page-links') : '';
};

export function venuePages(l) {
    const en = l === 'en';
    for (const v of halls) {
        const area = areaOf(v.city);
        const list = atVenue(v).filter((e) => e.last >= today);
        const years = span(list);
        page(l, { en: v.page, pt: v.page }, {
            title: en ? `${v.name} Concerts ${years}: Dates, Prices and Tickets` : `${v.name}: Agenda de Concertos Internacionais ${years}`,
            desc: en ? `Major international concerts at ${v.name}, ${cityName(v.city, l)}, in ${years}: ${topNames(list)}. Dates, prices, tickets and how to get there.`
                : `Grandes concertos internacionais em ${years}: ${v.name}, ${cityName(v.city, l)}. ${topNames(list)}. Datas, preços, bilhetes e como chegar.`,
            h1: v.name, picture: { date: `${en ? 'Concerts' : 'Concertos'} ${years}`, city: cityName(v.city, l) }, crumbs: [{ name: area.name[l], href: url(l, area.slug[l]) }], intro: T[l].selection,
            more: `<a href="${esc(v.agenda[l])}" target="_blank" rel="noopener">${T[l].officialAgenda}</a>`,
            body: [monthCards(list, l), thereCard([v], l)].filter(Boolean).join('\n\n\t'), events: list, index: list.length > 0,
        });
    }
}
