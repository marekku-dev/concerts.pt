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

// Живое видео с официального канала. До нажатия с YouTube ничего не грузится:
// показываем градиент артиста, плеер вставляет src/js/video.js. Без JS это ссылка.
export const videoCard = (e, l) => (e.live || []).filter((w) => w.video).map((w, k, all) => {
    const v = w.video;
    return `<section class="month-group page-video">
		<a class="video${e.look && e.look.text === 'black' ? ' black' : ''}" href="https://www.youtube.com/watch?v=${esc(v.id)}" data-video="${esc(v.id)}" target="_blank" rel="noopener" aria-label="${T[l].play}: ${esc(w.name)}, ${esc(v.title)} (YouTube)"${e.look ? ` style="background: ${e.look.base} url(/img/mesh/${e.look.file}.webp) 50% 0 / cover"` : ''}>
			<h2 class="month-heading">${all.length > 1 || e.fest ? `${esc(w.name)} ${T[l].live}` : T[l].video}</h2>
			<svg width="64" height="64" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="32"/><path d="M26 20.5v23L45 32z"/></svg>
		</a>
		<script type="module" src="/js/video.js"></script>
	</section>`;
}).join('\n\n\t');

// Сетлист свёрнут: не все хотят знать заранее, что будет.
// После концерта (past) — только сетлист того самого вечера, сразу раскрытый.
export const setlistCard = (e, l, past) => (e.live || []).filter((w) => w.setlist && (!past || e.dates.includes(w.setlist.date))).map((w, k, all) => {
    const s = w.setlist;
    const list = (songs, from = 1) => `<ol start="${from}">${songs.map((n) => `<li>${esc(n)}</li>`).join('')}</ol>`;
    const songs = `${list(s.songs)}${s.encore ? `
			<p>${T[l].encore}</p>
			${list(s.encore, s.songs.length + 1)}` : ''}`;
    if (past) return card(`${T[l].played}${all.length > 1 ? `: ${esc(w.name)}` : ''}`, `<div class="setlist-songs">${songs}</div>
		<p class="page-more"><a href="${esc(s.url)}" target="_blank" rel="noopener">setlist.fm</a></p>`, 'page-setlist');
    return card(T[l].setlist, `<p class="setlist-from">${esc(s.tour)}<br><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.city)}, ${formatDates([s.date], l, { long: true })}</a></p>
		<details>
			<summary><span class="closed">${T[l].showSongs}</span><span class="opened">${T[l].hideSongs}</span></summary>
			${songs}
		</details>`, 'page-setlist');
}).join('\n\n\t');
