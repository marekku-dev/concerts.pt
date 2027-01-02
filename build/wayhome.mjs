// Как уехать с фестиваля: своя схема линий, часы и цена каждого пути. Данные приходят вместе с расписанием
// фестиваля, схема нарисована в них же. Цвета линий — из палитры обложки, вид — src/css/wayhome.css.
import { readFileSync } from 'node:fs';
import { card } from './blocks.mjs';
import { stageColors } from './color.mjs';
import { esc } from './util.mjs';

const W = {
    en: { title: 'Getting home', map: 'Map of the ways home from the festival', old: 'Last year’s routes. The new ones come out closer to the festival.' },
    pt: { title: 'Regresso', map: 'Mapa dos caminhos de regresso do festival', old: 'Percursos do ano passado. Os novos saem mais perto do festival.' },
};

// Скругление-сквиркл: угол линии заменяем дугой суперэллипса. Кривизна у неё нарастает
// от нуля, поэтому прямая переходит в поворот без заметного стыка.
const REACH = 38; // откуда от угла начинается поворот
const POWER = 2.8; // 2 — обычная окружность, больше — ближе к квадрату
function squircle(d, reach = REACH) {
    const points = [];
    for (const [, c, a, b] of d.matchAll(/([MLHV])\s*(-?[\d.]+)(?:\s+(-?[\d.]+))?/g)) {
        const [x, y] = points.at(-1) || [];
        points.push(c === 'H' ? [+a, y] : c === 'V' ? [x, +a] : [+a, +b]);
    }
    const length = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1]);
    // Крайний отрезок поворот может занять целиком, средний делят два угла
    const room = (i) => length(points[i], points[i + 1]) * (i === 0 || i === points.length - 2 ? 1 : 0.5);
    const out = [points[0]];
    for (let i = 1; i < points.length - 1; i += 1) {
        const [p, v, q] = [points[i - 1], points[i], points[i + 1]];
        const r = Math.min(reach, room(i - 1), room(i));
        const to = (w) => [(w[0] - v[0]) / length(v, w), (w[1] - v[1]) / length(v, w)];
        const [u, w] = [to(p), to(q)];
        for (let k = 0; k <= 24; k += 1) {
            const t = (k / 24) * (Math.PI / 2);
            const a = r * (1 - Math.max(0, Math.sin(t)) ** (2 / POWER));
            const b = r * (1 - Math.max(0, Math.cos(t)) ** (2 / POWER));
            out.push([v[0] + u[0] * a + w[0] * b, v[1] + u[1] * a + w[1] * b]);
        }
    }
    out.push(points.at(-1));
    return `M${out.map(([x, y]) => `${+x.toFixed(2)} ${+y.toFixed(2)}`).join('L')}`;
}

// Схема, а не обводка карты: верны стороны и порядок, координаты придуманы по сетке.
// Правила как у схем метро: 90° и 45°, параллельные линии через 6, одинаковые зазоры.
// Где известно, откуда что отходит, рисуем первые минуты от ворот, иначе — сами маршруты.
function wayMap(m, paints, say, label) {
    const path = (d, r) => (/[AZ]/.test(d) ? d : squircle(d, r));
    const anchor = (x) => (x.end ? ' text-anchor="end"' : x.mid ? ' text-anchor="middle"' : '');
    const parts = [
        ...m.areas.map((a) => `<path class="${a.kind}" d="${path(a.d)}${a.tail || ''}"/>`),
        ...(m.roads || []).map((d) => `<path class="road" d="${path(d)}"/>`),
        m.round ? `<circle class="road" cx="${m.round[0]}" cy="${m.round[1]}" r="${m.round[2]}"/>` : '',
        ...(m.rails || []).map((d) => `<path class="rail" d="${d}"/><path class="ties" d="${d}"/>`),
        ...m.lines.map((x) => `<path class="line" d="${path(x.d, x.r)}" stroke="${paints[x.line].on}"/>${x.arrow ? `<path d="M${x.arrow[0] - 8} ${x.arrow[1] + 8}l8 -8l8 8" class="line" stroke="${paints[x.line].on}"/>` : ''}`),
        ...(m.dots || []).map(([x, y]) => `<circle class="dot" cx="${x}" cy="${y}" r="3.5"/>`),
        ...m.stops.map(([x, y, w, h]) => `<rect class="stop" x="${x}" y="${y}" width="${w}" height="${h}" rx="${Math.min(w, h) / 2}"/>`),
        `<circle class="gate" cx="${m.gate[0]}" cy="${m.gate[1]}" r="10"/>`,
        ...m.badges.map((b) => { const [x, w] = [say(b.at[0]), say(b.width)].map(Number); return `<rect x="${x}" y="${b.at[1]}" width="${w}" height="18" rx="6" fill="${paints[b.line].on}"/><text x="${x + w / 2}" y="${b.at[1] + 13}" text-anchor="middle" class="badge">${say(b.text)}</text>`; }),
        ...m.labels.map((x) => `<text x="${x.at[0]}" y="${x.at[1]}"${anchor(x)}${x.soft ? ' class="soft"' : ''}>${say(x.text)}</text>`),
    ];
    return `<svg class="home-map" viewBox="${m.box.join(' ')}" role="img" aria-label="${label}">
			${parts.filter(Boolean).join('\n\t\t\t')}
		</svg>`;
}

// Значки транспорта лежат файлами в build/transport: чтобы сменить рисунок, достаточно заменить .svg.
// Берём только контур, цвет даёт линия: стили и градиенты из файла попали бы на всю страницу.
const icons = {};
const icon = (mode) => (icons[mode] ||= `<svg aria-hidden="true" viewBox="19 47 110 110" fill-rule="evenodd">${[...readFileSync(new URL(`./transport/${mode}.svg`, import.meta.url), 'utf8').matchAll(/<path[^>]* d="([^"]+)"/g)].map((m) => `<path d="${m[1]}"/>`).join('')}</svg>`);

// year — год самого фестиваля: данные старше него — под заголовком подпись, что это прошлый год
export function homeCard(home, look, l, year = home.year) {
    const t = W[l];
    const say = (x) => esc(String(x !== null && typeof x === 'object' ? x[l] : x));
    const paints = stageColors(look ? look.palette : [], home.lines.length);
    const row = (left, right) => `<div><span>${left}</span><span>${right}</span></div>`;
    const rows = home.lines.map((x, i) => `<li style="--line: ${paints[i].on}">${icon(x.mode)}
				<div class="home-to"><b>${say(x.to)}</b><b>${say(x.price)}</b></div>
				${row(say(x.by), `<b>${say(x.hours)}</b>`)}
				${x.from || x.last ? row(say(x.from), x.last ? `${say(home.lastDay)} ${say(x.last)}` : '') : ''}
			</li>`).join('\n\t\t\t');
    return card(t.title, `${home.year < year ? `<p>${t.old}</p>
		` : ''}${wayMap(home.map, paints, say, t.map)}
		<ul class="home-lines">
			${rows}
		</ul>`, 'page-fact home-card');
}
