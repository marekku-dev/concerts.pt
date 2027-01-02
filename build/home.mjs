// Главная: / и /pt/. Те же карточки, что на страницах городов, плюс «worth the trip»
import { SITE, today } from './config.mjs';
import { freshCard, monthCards } from './blocks.mjs';
import { fresh, jsonLd, pt, span, thisYear, trips } from './events.mjs';
import { page } from './layout.mjs';
import { T } from './strings.mjs';

// Все предстоящие события списком, для Google
function graph(list, l) {
    const name = `${T[l].home} ${span(list)}`;
    const events = list.flatMap((e) => jsonLd(e, l));
    return [
        { '@type': 'WebSite', name, url: `${SITE}/` },
        { '@type': 'ItemList', name, numberOfItems: events.length, itemListElement: events.map((item, i) => ({ '@type': 'ListItem', position: i + 1, item })) },
    ];
}

export function homePage(l) {
    const en = l === 'en';
    const upcoming = pt.filter((e) => e.last >= today);
    const years = span(upcoming);
    page(l, { en: '', pt: '' }, {
        title: en ? `Concerts in Portugal ${years} — Lisbon, Porto & Beyond` : `Concertos em Portugal ${years}: Lisboa, Porto e Mais`,
        desc: en ? `A hand-picked list of major international artists touring Portugal in ${years} — Lisbon, Porto, Faro and beyond. Dates, venues, prices and ticket links, all in one place.`
            : `Lista escolhida à mão dos grandes artistas internacionais em Portugal em ${years}: Lisboa, Porto e mais. Datas, salas, preços e bilhetes num só sítio.`,
        h1: T[l].home, intro: T[l].homeIntro(thisYear(upcoming, l)), city: 'all',
        body: [freshCard(fresh, l), monthCards(upcoming, l, trips)].filter(Boolean).join('\n\n\t'), events: [], graph: graph(upcoming, l),
    });
}
