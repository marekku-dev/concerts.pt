// Билеты ещё не продаются: что сделать и когда. Подпись на плитке, кнопка, шаги, цены.
// Всё, что зависит от времени, лежит в разметке с data-from и data-to,
// нужное показывает src/js/sale.js. При сборке показано то, что верно на момент now.
import { card } from './blocks.mjs';
import { esc as safe } from './util.mjs';

// Число не отрываем от слова рядом: «Sep 7», «11 pm», «7 set»
const esc = (s) => safe(s).replace(/\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec|September) (\d)/g, '$1\u00a0$2').replace(/(\d) (am|pm|jan|fev|mar|abr|mai|jun|jul|ago|set|out|nov|dez|de setembro)\b/g, '$1\u00a0$2');

const W = {
    en: { how: 'How to get a ticket', prices: 'What it costs', miss: "If you don't get one" },
    pt: { how: 'Como conseguir bilhete', prices: 'Quanto custa', miss: 'Se não conseguir' },
};
const span = (x) => `${x.from ? ` data-from="${x.from}"` : ''}${x.to ? ` data-to="${x.to}"` : ''}`;
const on = (x, now) => (!x.from || Date.parse(x.from) <= now) && (!x.to || now < Date.parse(x.to));
const stage = (x, now) => `${span(x)}${on(x, now) ? '' : ' hidden'}`;
const script = '<script type="module" src="/js/sale.js"></script>';

export const saleTile = (sale, l, now) => sale.stages.map((s) => `<span${stage(s, now)}>${esc(s.tile[l])}</span>`).join('');

export const saleButton = (sale, l, now) => `${sale.stages.map((s) => `<div${stage(s, now)}>${s.open
    ? `<a class="page-button" href="${esc(sale.link)}" target="_blank" rel="noopener">${esc(s.button[l])}</a>`
    : `<p class="page-button sold">${esc(s.button[l])}</p>`}${s.note ? `<p class="page-note">${esc(s.note[l])}</p>` : ''}</div>`).join('\n\t\t')}
		${script}`;

export function saleCards(sale, l, now) {
    const steps = sale.steps.map((s) => {
        const state = on(s, now) ? ' class="now"' : Date.parse(s.to) <= now ? ' class="past"' : '';
        return `<li${span(s)}${state}>
				<div class="step-name"><h3>${esc(s.name[l])}</h3><p>${esc(s.when[l])}</p></div>
				${s.text[l].map((p) => `<p>${esc(p)}</p>`).join('\n\t\t\t\t')}
			</li>`;
    }).join('\n\t\t\t');
    const prices = (sale.prices || []).map((x) => `<div class="step-name"><p>${esc(x.what[l])}</p><p>${esc(x.price)}</p></div>`).join('\n\t\t');
    return [
        steps && card(W[l].how, `<ol class="steps">
			${steps}
		</ol>`, 'sale-steps'),
        prices && card(W[l].prices, `${prices}
		${sale.priceNote ? `<p class="sale-note">${esc(sale.priceNote[l])}</p>` : ''}`, 'sale-prices'),
        sale.miss && card(W[l].miss, `<p>${esc(sale.miss[l])}</p>`, 'page-fact'),
    ].filter(Boolean).join('\n\n\t');
}
