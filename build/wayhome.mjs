// Как уехать с фестиваля: своя схема линий, часы и цены. Данные приходят вместе с расписанием
// фестиваля, схема нарисована в них же. Цвета линий — из палитры обложки, вид — src/css/wayhome.css.
import { card } from './blocks.mjs';
import { stageColors } from './color.mjs';
import { esc } from './util.mjs';

const W = {
    en: { title: 'Getting home', map: 'Map of the lines home from the festival' },
    pt: { title: 'Regresso', map: 'Mapa das linhas de regresso do festival' },
};

// Скругление-сквиркл: угол линии заменяем дугой суперэллипса. Кривизна у неё нарастает
// от нуля, поэтому прямая переходит в поворот без заметного стыка.
const REACH = 38; // откуда от угла начинается поворот
const POWER = 2.8; // 2 — обычная окружность, больше — ближе к квадрату
function squircle(d) {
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
        const r = Math.min(REACH, room(i - 1), room(i));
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

export function homeCard(home, look, l) {
    const t = W[l];
    const say = (x) => esc(typeof x === 'string' ? x : x[l]);
    const paints = stageColors(look ? look.palette : [], home.lines.length);
    const { box, park, start, labels } = home.map;
    const text = ([x, y], s, end, soft) => `<text x="${x}" y="${y}"${end ? ' text-anchor="end"' : ''}${soft ? ' class="soft"' : ''}>${s}</text>`;
    const dot = ([x, y]) => `<circle cx="${x}" cy="${y}" r="4.5"/>`;
    const map = `<svg class="home-map" viewBox="${box.join(' ')}" role="img" aria-label="${t.map}">
			<rect class="park" x="${park[0]}" y="${park[1]}" width="${park[2]}" height="${park[3]}" rx="6"/>
			${home.lines.map((x, i) => `<path class="line line-${i}" d="${squircle(x.path)}" stroke="${paints[i].on}"/>`).join('')}
			${home.lines.map((x) => (x.board ? dot(x.board.at) + text(x.board.label, esc(x.board.name), false, true) : '') + dot(x.stop) + (x.label ? text(x.label, say(x.to), x.end) : '')).join('')}
			<rect class="start" x="${start[0]}" y="${start[1]}" width="${start[2]}" height="${start[3]}" rx="4"/>
			${labels.map((x) => text(x.at, say(x.text), false, x.soft)).join('')}
		</svg>`;
    const rows = home.lines.map((x, i) => `<li style="--line: ${paints[i].on}"><b>${say(x.to)}</b><b>${say(x.hours)}</b><span>${say(x.by)}<br>${say(x.from)}</span><span>${x.last ? `${say(home.lastDay)}<br>${say(x.last)}` : ''}</span></li>`).join('\n\t\t\t');
    const fares = home.fares.map((f) => `<li><b>${f.price}</b><span>${say(f.what)}</span></li>`).join('');
    return card(t.title, `${map}
		<p class="home-note">${say(home.from)}</p>
		<ul class="home-lines">
			${rows}
		</ul>
		<ul class="home-fares">${fares}</ul>
		<p class="home-note">${say(home.note)}</p>`, 'home-card');
}
