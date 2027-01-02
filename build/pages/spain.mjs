// Испания: /spain/, /pt/espanha/
import { today } from '../config.mjs';
import { es, span, thisYear } from '../events.mjs';
import { monthCards } from '../blocks.mjs';
import { page } from '../layout.mjs';

export function spainPage(l) {
    const en = l === 'en';
    const esUp = es.filter((e) => e.last >= today);
    const years = span(esUp);
    page(l, { en: 'spain', pt: 'espanha' }, {
        title: en ? `Concerts in Spain ${years}: Madrid, Barcelona and Beyond` : `Concertos em Espanha ${years}: Madrid, Barcelona e Mais`,
        desc: en ? `Major international artists and festivals in Spain in ${years}: Madrid, Barcelona, Valencia, Sevilla, Bilbao. Dates and ticket links in one place.`
            : `Grandes artistas internacionais e festivais em Espanha em ${years}: Madrid, Barcelona, Valência, Sevilha, Bilbau. Datas e bilhetes num só sítio.`,
        h1: en ? 'Concerts in Spain' : 'Concertos em Espanha',
        intro: en ? `A hand-picked list of major international artists and festivals in Spain ${thisYear(esUp, l)}.` : `Uma lista escolhida à mão dos grandes artistas internacionais e festivais em Espanha ${thisYear(esUp, l)}.`,
        body: monthCards(esUp, l), events: esUp,
    });
}
