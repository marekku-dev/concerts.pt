// Как уехать с фестиваля: своя схема линий, часы и цены. Данные приходят вместе с расписанием
// фестиваля, схема нарисована в них же. Цвета линий — из палитры обложки, вид — src/css/wayhome.css.
import { card } from './blocks.mjs';
import { stageColors } from './color.mjs';
import { esc } from './util.mjs';

const W = {
    en: { title: 'Getting home', map: 'Map of the lines home from the festival' },
    pt: { title: 'Regresso', map: 'Mapa das linhas de regresso do festival' },
};

export function homeCard(home, look, l) {
    const t = W[l];
    const say = (x) => esc(typeof x === 'string' ? x : x[l]);
    const paints = stageColors(look ? look.palette : [], home.lines.length);
    const { size: [w, h], water, park, start, labels } = home.map;
    const text = ([x, y], s, end, soft) => `<text x="${x}" y="${y}"${end ? ' text-anchor="end"' : ''}${soft ? ' class="soft"' : ''}>${s}</text>`;
    const dot = ([x, y]) => `<circle cx="${x}" cy="${y}" r="4.5"/>`;
    const map = `<svg class="home-map" viewBox="0 0 ${w} ${h}" role="img" aria-label="${t.map}">
			<path class="water" d="${water}"/>
			<rect class="park" x="${park[0]}" y="${park[1]}" width="${park[2]}" height="${park[3]}" rx="4"/>
			${home.lines.map((x, i) => `<path class="line line-${i}" d="${x.path}" stroke="${paints[i].on}"/>`).join('')}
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
