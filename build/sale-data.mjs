// Поле sale из concerts.json: билеты ещё не продаются. Вид — build/sale.mjs
import { T } from './strings.mjs';
import { clock } from './util.mjs';
import { formatDates } from '../src/shared/format.js';

// Короткая запись { "on": "2027-02-05T10:00+00:00" }: известно только начало продажи.
// До него кнопка с датой, потом неделю «On sale now» на плитке, дальше страница обычная.
const DAY = 864e5;
const local = (iso) => ({ day: iso.slice(0, 10), time: iso.slice(11, 16) });
export function saleOf(sale, link) {
    if (!sale || sale.stages) return sale && { link, steps: [], ...sale };
    const { day, time } = local(sale.on);
    const each = (f) => ({ en: f('en'), pt: f('pt') });
    const until = new Date(Date.parse(sale.on) + 7 * DAY).toISOString();
    return {
        link, steps: [], ...sale, stages: [
            { to: sale.on, tile: each((l) => `${l === 'pt' ? 'Bilhetes a' : 'Tickets'} ${formatDates([day], l)}`), button: each((l) => `${l === 'pt' ? 'Bilhetes à venda a' : 'Tickets on sale'} ${formatDates([day], l)}, ${clock(time, l)}`) },
            { from: sale.on, to: until, open: true, tile: { en: 'On sale now', pt: 'À venda agora' }, button: each((l) => T[l].tickets) },
        ],
    };
}
// Какой этап идёт сейчас
export const saleStage = (sale, now = Date.now()) => sale.stages.find((s) => now < Date.parse(s.to));
export const saleEnds = (sale) => Date.parse(sale.stages[sale.stages.length - 1].to);
