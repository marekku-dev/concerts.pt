// Расписание фестиваля по сценам: колонка — сцена, высота — время. Данные: data/timetables.json,
// сцены там идут по важности, главная первой. Здесь готовая разметка всех дней,
// «сейчас», дни и раскрытие добавляет src/js/timetable.js, вид — src/css/timetable.css.
import { formatDates, parts } from '../src/shared/format.js';
import { stageColors } from './color.mjs';
import { esc } from './util.mjs';

const W = {
    en: { title: 'Timetable', all: 'all stages', less: 'less', soon: 'Stages and set times come out closer to the festival. Come back on the day to see who’s on now and what’s next.', days: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] },
    pt: { title: 'Horários', all: 'mais palcos', less: 'menos', soon: 'Os palcos e as horas são anunciados mais perto do festival. Volte no próprio dia para ver quem está a tocar e quem vem a seguir.', days: ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'] },
};

// Минуты от полуночи дня фестиваля: 01:00 — ещё тот же вечер, 1500
const mins = (t) => { const [h, m] = t.split(':').map(Number); return (h < 8 ? h + 24 : h) * 60 + m; };
// Колонки: сначала n видимых, у остальных нулевая ширина, поэтому они плавно выезжают
const tracks = (all, n) => Array.from({ length: all }, (_, i) => (i < n ? 'minmax(0, 1fr)' : 'minmax(0, 0fr)')).join(' ');

function day(d, colors, i) {
    const sets = d.stages.flatMap((s) => s.sets);
    const from = Math.floor(Math.min(...sets.map((s) => mins(s[0]))) / 60) * 60;
    const to = Math.max(...sets.map((s) => mins(s[1])));
    const n = d.stages.length;
    const hours = Array.from({ length: Math.floor((to - from) / 60) + 1 }, (_, k) => from + k * 60);
    const paint = (s) => { const c = colors.get(s.name); return `--on: ${c.on}; --soon: ${c.soon}; --past: ${c.past}`; };
    return `<div class="tt-day" data-date="${d.date}" data-from="${from}" data-to="${to}" data-stages="${n}" style="--from: ${from}; --to: ${to}; --four: ${tracks(n, 4)}; --five: ${tracks(n, 5)}; --every: ${tracks(n, n)}; --stages: ${n}"${i ? ' hidden' : ''}>
			<div class="tt-heads"><div class="tt-grid">${d.stages.map((s) => `<h3><span>${esc(s.name)}</span></h3>`).join('')}</div></div>
			<div class="tt-body">
				<div class="tt-now" hidden><b></b></div>
				<div class="tt-scroll"><div class="tt-grid">
				${d.stages.map((s) => `<ul style="${paint(s)}">${s.sets.map(([a, b, name]) => `<li data-a="${mins(a)}" data-b="${mins(b)}" style="--a: ${mins(a)}; --b: ${mins(b)}" title="${esc(name)}, ${a}–${b}"><span>${esc(name)}</span></li>`).join('')}</ul>`).join('\n\t\t\t\t')}
				</div></div>
				<div class="tt-hours" aria-hidden="true">${hours.map((h) => `<span data-at="${h}" style="--a: ${h}">${String((h / 60) % 24).padStart(2, '0')}:00</span>`).join('')}</div>
			</div>
		</div>`;
}

const dayLabel = (iso, l) => { const { y, m, d } = parts(iso); return `${W[l].days[new Date(Date.UTC(y, m, d)).getUTCDay()]} ${d}`; };

// Заглушка до выхода расписания: колонка — день, в ней уже объявленные артисты, хедлайнеры
// внизу, как поздно вечером. Пустые места — те, кого ещё не объявили или чей день неизвестен.
// Часы и сцены не придумываем. Отдельные вечера вразбивку (Cooljazz) без карточки.
const ROWS = 4;
export function soonCard(e, l) {
    const days = e.dates;
    if (days.length < 2 || Date.parse(days[days.length - 1]) - Date.parse(days[0]) !== (days.length - 1) * 864e5) return '';
    const paints = stageColors(e.look ? e.look.palette : [], days.length);
    return `<section class="month-group page-fact tt-soon">
		<h2 class="month-heading">${W[l].title}</h2>
		<p>${W[l].soon}</p>
		<div class="tt-plan" style="--n: ${days.length}">${days.map((date, i) => {
        const c = e.concerts.find((x) => x.dates.length === 1 && x.dates[0] === date);
        const heads = c ? c.artist.split(': ').pop().split(', ').slice(0, ROWS - 1) : [];
        const rest = (c && c.support || []).slice(0, ROWS - heads.length);
        const empty = Array(ROWS - heads.length - rest.length).fill('');
        const names = [...empty, ...rest.reverse(), ...heads.reverse()];
        return `
			<div style="--head: ${paints[i].soon}; --rest: ${paints[i].past}"><h3>${dayLabel(date, l)}</h3><ul>${names.map((n, k) => `<li${k >= ROWS - heads.length ? ' class="head"' : n ? '' : ' aria-hidden="true"'}>${esc(n)}</li>`).join('')}</ul></div>`;
    }).join('')}
		</div>
	</section>`;
}

export function timetableCard(table, look, l) {
    const t = W[l];
    // Цвет закреплён за сценой на все дни
    const names = [...new Set(table.days.flatMap((d) => d.stages.map((s) => s.name)))];
    const paints = stageColors(look ? look.palette : [], names.length);
    const colors = new Map(names.map((n, i) => [n, paints[i]]));
    const label = (iso) => dayLabel(iso, l);
    return `<section class="month-group timetable" aria-label="${t.title}">
		<div class="tt-bar">
			${table.days.length > 1 ? `<div class="tt-days">${table.days.map((d, i) => `<button type="button" data-day="${d.date}" aria-pressed="${!i}" aria-label="${formatDates([d.date], l, { long: true })}">${label(d.date)}</button>`).join('')}</div>` : ''}
			<button type="button" class="tt-all" data-less="${t.less}" data-all="${t.all}" aria-expanded="false" hidden>${t.all}</button>
		</div>
		${table.days.map((d, i) => day(d, colors, i)).join('\n\t\t')}
		<script type="module" src="/js/timetable.js"></script>
	</section>`;
}
