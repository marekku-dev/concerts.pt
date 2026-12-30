// Прошлые приезды в Португалию и сетлист текущего тура. Данные: data/live.json
import { T } from './strings.mjs';
import { card } from './blocks.mjs';
import { MONTHS, cityName, formatDates, parts } from '../src/shared/format.js';
import { esc } from './util.mjs';

const monthYear = (iso, l) => { const { y, m } = parts(iso); return l === 'pt' ? `${MONTHS.pt[m]} de ${y}` : `${MONTHS.en[m]} ${y}`; };

// Последний приезд одной строкой, фестиваль это или свой концерт — неважно
function lastVisit(who, l, abroad) {
    const v = who.portugal[who.portugal.length - 1];
    if (!v) return abroad ? T[l].never : T[l].firstTime;
    const city = v.festival || v.place.includes(v.city) ? '' : `, ${cityName(v.city, l)}`;
    return `${esc(v.place + city)}, ${monthYear(v.date, l)}`;
}

// Стоит в карточке Good to know под фактом
export const lastTime = (e, l) => {
    const known = (e.live || []).filter((w) => w.portugal);
    if (!known.length) return '';
    const abroad = e.country === 'ES';
    const label = `<span>${T[l].lastTime}</span><br>`;
    if (known.length > 1) return `<p>${label}${known.map((w) => `${esc(w.name)}: ${lastVisit(w, l, abroad)}`).join('<br>')}</p>`;
    return `<p>${known[0].portugal.length ? label : ''}${lastVisit(known[0], l, abroad)}</p>`;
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
