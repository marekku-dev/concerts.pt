// Прошлые приезды в Португалию и сетлист текущего тура. Данные: data/live.json
import { T } from './strings.mjs';
import { card } from './blocks.mjs';
import { MONTHS, cityName, formatDates, parts } from '../src/shared/format.js';
import { esc } from './util.mjs';

const monthYear = (iso, l) => { const { y, m } = parts(iso); return l === 'pt' ? `${MONTHS.pt[m]} de ${y}` : `${MONTHS.en[m]} ${y}`; };
const fact = (k, v) => `<div class="fact"><dt>${k}</dt><dd>${v}</dd></div>`;

// Шкала лет: серые точки — прошлые приезды, чёрная — этот концерт
function scale(visits, date, l) {
    const from = Date.parse(visits[0].date);
    const at = (iso) => ((Date.parse(iso) - from) / (Date.parse(date) - from)).toFixed(4);
    return `<div class="visits" aria-hidden="true">${visits.map((v) => `<i style="--at: ${at(v.date)}"></i>`).join('')}<i style="--at: 1"></i></div>
		<p class="visits-years"><span>${parts(visits[0].date).y}</span><b>${T[l].shows(visits.length)}</b><span>${parts(date).y}</span></p>`;
}

function history(who, e, l, many) {
    const title = many ? `<h3>${esc(who.name)}</h3>\n\t\t` : '';
    const visits = who.portugal;
    if (!visits.length) return `${title}<p>${T[l].firstTime}</p>`;
    const city = (v) => (v.festival || v.place.includes(v.city) ? '' : `, ${cityName(v.city, l)}`);
    const show = (v) => `${esc(v.place + city(v))}<br>${monthYear(v.date, l)}`;
    const tour = (v) => (v.tour ? `<br><span>${esc(v.tour)}</span>` : '');
    const last = visits[visits.length - 1];
    // Последний приезд был на фестиваль — показываем и последний собственный концерт.
    // ownUnknown: по данным не понять, какие концерты были собственными.
    const own = !who.ownUnknown && last.festival && visits.filter((v) => !v.festival).pop();
    return `${title}${scale(visits, e.dates[0], l)}
		<dl>
			${own ? fact(T[l].lastTime, show(last) + tour(last)) + '\n\t\t\t' + fact(T[l].lastOwn, show(own) + tour(own))
        : fact(T[l].lastTime, show(last)) + (last.tour ? '\n\t\t\t' + fact(T[l].tour, esc(last.tour)) : '')}
		</dl>`;
}

export const beforeCard = (e, l) => {
    const known = (e.live || []).filter((w) => w.portugal);
    return known.length ? card(T[l].before, known.map((w) => history(w, e, l, known.length > 1)).join('\n\t\t'), 'page-before') : '';
};

// Сетлист свёрнут: не все хотят знать заранее, что будет
export const setlistCard = (e, l) => (e.live || []).filter((w) => w.setlist).map((w) => {
    const s = w.setlist;
    const list = (songs, from = 1) => `<ol start="${from}">${songs.map((n) => `<li>${esc(n)}</li>`).join('')}</ol>`;
    return card(T[l].setlist, `<p class="setlist-from">${esc(s.tour)}<br><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.city)}, ${formatDates([s.date], l, { long: true })}</a></p>
		<details>
			<summary><span class="closed">${T[l].showSongs}</span><span class="opened">${T[l].hideSongs}</span></summary>
			${list(s.songs)}${s.encore ? `
			<p>${T[l].encore}</p>
			${list(s.encore, s.songs.length + 1)}` : ''}
		</details>`, 'page-setlist');
}).join('\n\n\t');
