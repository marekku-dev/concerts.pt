// Заголовок и описание страницы концерта для чатов и поиска
import { today } from './config.mjs';
import { inSpain } from './events.mjs';
import { cityName } from '../src/shared/format.js';
import { clock } from './util.mjs';

const LIMIT = 155; // длиннее Google обычно обрезает

const words = {
    en: {
        doors: (t) => `doors ${t}`, on: (n, t) => `${n} around ${t}`, start: (t) => `starts ${t}`, end: (t) => `over by about ${t}`,
        all: 'All you need for the night:', and: 'and', stage: 'stage times', full: 'start and end times', open: 'doors and start time', begin: 'start time', begins: 'start times', setlist: 'the tour setlist', there: 'how to get there', back: 'how to get there and home', map: 'a map', maps: 'venue maps', opener: 'who’s opening', spain: 'dates in Spain',
        tickets: 'tickets',
        lineup: 'Line-up by day:', more: (n) => `and ${n} more`, fest: 'Dates and tickets', festThere: ', plus how to get there and home',
    },
    pt: {
        doors: (t) => `portas ${t}`, on: (n, t) => `${n} pelas ${t}`, start: (t) => `início ${t}`, end: (t) => `fim pelas ${t}`,
        all: 'Tudo para a noite:', and: 'e', stage: 'os horários', full: 'os horários', open: 'os horários', begin: 'a hora de início', begins: 'os horários', setlist: 'o alinhamento da digressão', there: 'como chegar', back: 'como chegar e voltar', map: 'o mapa', maps: 'os mapas das salas', opener: 'quem abre', spain: 'datas em Espanha',
        tickets: 'bilhetes',
        lineup: 'Cartaz por dia:', more: (n) => `e mais ${n}`, fest: 'Datas e bilhetes', festThere: ', e como chegar e voltar',
    },
};

function festival(e, l) {
    const w = words[l];
    const all = e.concerts.flatMap((c) => c.artist.replace(/^.*?: /, '').split(', '));
    const total = new Set(e.concerts.flatMap((c) => [...c.artist.replace(/^.*?: /, '').split(', '), ...(c.support || [])])).size;
    const tail = `${w.fest}${e.guide && e.guide.getThere ? w.festThere : ''}.`;
    const text = (n) => `${w.lineup} ${all.slice(0, n).join(', ')}${total > n ? ` ${w.more(total - n)}` : ''}. ${tail}`;
    let n = Math.min(all.length, 7);
    while (n > 2 && text(n).length > LIMIT) n -= 1;
    return text(n);
}

// Для поиска часы пишем прямо в описании, для чата — только что они есть на странице
export function description(e, l, chat = false) {
    if (e.fest) return festival(e, l);
    const w = words[l];
    const { doors, start, starts, expected = {} } = e.info;
    const place = e.venue || e.stops.map((s) => cityName(s.city, l)).join(', ').replace(/, ([^,]*)$/, ` ${l === 'en' ? '&' : 'e'} $1`);
    if (e.last < today) return `${e.name}, ${place}.`;
    const times = [doors && w.doors(clock(doors, l)), expected.set ? w.on(e.name, clock(expected.set, l)) : start && w.start(clock(start, l)), expected.end && w.end(clock(expected.end, l))].filter(Boolean).join(', ');
    const first = `${place}${times && !chat ? `: ${times}` : ''}.`;
    const g = e.guide || {};
    const live = e.live || [];
    const when = expected.set ? w.stage : start && expected.end ? w.full : start && doors ? w.open : (starts || []).some(Boolean) ? w.begins : start && w.begin;
    const extras = [
        chat && when,
        live.some((x) => x.setlist) && w.setlist,
        e.stops.length > 1 ? w.maps : g.getThere ? (g.getHome ? w.back : w.there) : w.map,
        !expected.set && (e.info.support || []).length > 0 && w.opener,
        e.country === 'PT' && inSpain(e).length > 0 && w.spain,
    ].filter(Boolean);
    // Распродано — билеты не обещаем, но и не пишем об этом: статус может поменяться
    const sold = e.price === 'Sold out';
    const text = (n) => {
        const list = [...extras.slice(0, n), ...(sold ? [] : [w.tickets])];
        const inside = list.length > 1 ? `${list.slice(0, -1).join(', ')}${(l === 'en' && list.length > 2) || list[list.length - 2].includes(` ${w.and} `) ? ',' : ''} ${w.and} ${list[list.length - 1]}` : list[0];
        return `${first}${inside ? ` ${w.all} ${inside}.` : ''}`;
    };
    let n = extras.length;
    while (n && text(n).length > LIMIT) n -= 1;
    return text(n);
}
