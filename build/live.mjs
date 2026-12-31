// Прошлые приезды в Португалию, видео (data/live.json) и сетлист (setlist.fm)
import { T } from './strings.mjs';
import { card } from './blocks.mjs';
import { MONTHS, cityName, formatDates, parts } from '../src/shared/format.js';
import { esc, slugify } from './util.mjs';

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
    // Приезд ещё не записан: спросим setlist.fm, как и про сетлист
    if (!known.length) return e.fest || e.key.includes(', ') ? '' : `<p data-last-visit="${slugify(e.key)}" hidden><span>${T[l].lastTime}</span><br><a target="_blank" rel="noopener"></a></p>`;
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

// Сетлист берёт из setlist.fm функция netlify/functions/setlist.js, вставляет src/js/setlist.js:
// хранить его у себя по их условиям нельзя. Пока данных нет, карточка скрыта.
// Обычно он свёрнут: не все хотят знать заранее, что будет.
// После концерта (past) — сетлист того самого вечера, сразу раскрытый.
const source = (cls) => `<p class="${cls}"><a data-source href="https://www.setlist.fm" target="_blank" rel="noopener">setlist.fm</a></p>`;
export const setlistCard = (e, l, past) => (e.fest ? [] : e.key.split(', ')).map((name, k, all) => {
    const title = `${past ? T[l].played : T[l].setlist}${all.length > 1 ? `: ${esc(name)}` : ''}`;
    const songs = `<ol data-songs></ol>
			<p data-encore hidden>${T[l].encore}</p>
			<ol data-encore-songs></ol>`;
    const inside = past ? `<div class="setlist-songs">${songs}</div>
		${source('page-more')}` : `<p class="setlist-from"><span data-tour></span><br><a data-source href="https://www.setlist.fm" target="_blank" rel="noopener">setlist.fm</a></p>
		<details>
			<summary><span class="closed">${T[l].showSongs}</span><span class="opened">${T[l].hideSongs}</span></summary>
			${songs}
			${source('page-more')}
		</details>`;
    return `<section class="month-group page-setlist" data-setlist="${slugify(name)}"${past ? ` data-dates="${e.dates.join(' ')}"` : ''} hidden>
		<h2 class="month-heading">${title}</h2>
		${inside}
		<script type="module" src="/js/setlist.js"></script>
	</section>`;
}).join('\n\n\t');
