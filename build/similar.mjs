// «Similar artists» на странице концерта и фестиваля: кто ещё в этом году похож.
// Сходство считается по полю styles в data/artists/. Первый стиль у артиста главный,
// редкий общий стиль важнее частого: два symphonic-metal ближе, чем два metal.
import { today } from './config.mjs';
import { artists, es, pt } from './events.mjs';

const styles = Object.fromEntries(Object.values(artists).filter((a) => a.styles).map((a) => [a.name, a.styles]));
const count = {};
for (const t of Object.values(styles).flat()) count[t] = (count[t] || 0) + 1;
const rare = (t) => Math.log(Object.keys(styles).length / count[t]);
const WEIGHT = [1, 0.7, 0.5, 0.4];
const MIN = 0.9; // слабее этого — уже не похожи
const names = (s) => s.replace(/^.*?: /, '').split(', ');

const closeness = (a, b) => (styles[a] || []).reduce((sum, t, i) => {
    const j = (styles[b] || []).indexOf(t);
    return j < 0 ? sum : sum + rare(t) * WEIGHT[i] * WEIGHT[j];
}, 0);

// Из афиши фестиваля берём одного артиста: он и стоит в строке, фестиваль — местом
export function similar(e, max = 4) {
    const mine = e.fest ? e.concerts.flatMap((c) => names(c.artist)) : names(e.key);
    // У фестиваля много имён: один точный двойник не должен перевесить похожего на нескольких
    const near = (n) => mine.reduce((sum, m) => sum + Math.min(closeness(m, n), e.fest ? 1 : 9), 0);
    const list = (e.country === 'ES' ? es : pt).filter((x) => x !== e && x.last >= today).flatMap((x) => (x.fest
        ? x.concerts.filter((c) => c.dates[c.dates.length - 1] >= today).flatMap((c) => names(c.artist).map((n) => ({ e: x, name: n, dates: c.dates, score: near(n) })))
        : [{ e: x, name: x.name, key: x.key, dates: x.dates, score: Math.max(...names(x.key).map(near)) }]))
        .filter((x) => x.score >= MIN && !names(x.key || x.name).some((n) => mine.includes(n)));
    const t0 = Date.parse(e.dates[0]);
    const far = (x) => Math.abs(Date.parse(x.dates[0]) - t0);
    list.sort((a, b) => b.score - a.score || far(a) - far(b));
    // Один артист — одна строка, с одного фестиваля не больше двух
    const out = [];
    for (const x of list) {
        if (out.length === max) break;
        if (out.some((y) => y.name === x.name) || (x.e.fest && out.filter((y) => y.e === x.e).length === 2)) continue;
        out.push(x);
    }
    return out.sort((a, b) => (a.dates[0] < b.dates[0] ? -1 : 1));
}
