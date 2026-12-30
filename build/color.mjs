// Цвета сцен фестиваля из палитры его обложки
const hexToRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
const toLinear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toGamma = (c) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);

function toLab(hex) {
    const [r, g, b] = hexToRgb(hex).map(toLinear);
    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
    const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
    const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}

function toRgb([L, a, b]) {
    const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
    const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
    const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
    return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s]
        .map((c) => Math.round(255 * toGamma(Math.min(1, Math.max(0, c)))));
}

const far = (x, y) => Math.hypot(...x.map((v, i) => v - y[i]));
// Чёрное имя и время должны читаться на любой сцене: слишком тёмное осветляем,
// бледное делаем сочнее. Оттенок остаётся из обложки.
function tune([L, a, b]) {
    const c = Math.hypot(a, b) || 1;
    const k = Math.max(c, 0.11) / c;
    return [Math.min(0.86, Math.max(0.68, L)), a * k, b * k];
}

// n непохожих цветов: сначала сами цвета обложки, не хватило — смеси между ними
export function stageColors(palette, n) {
    const lab = palette.map(toLab).filter(([, a, b]) => Math.hypot(a, b) > 0.03);
    const own = lab.length ? lab.map(tune) : [[0.8, 0, 0]];
    const mixes = own.flatMap((x, i) => own.slice(i + 1).map((y) => tune(x.map((v, k) => (v + y[k]) / 2))));
    const picked = [own[0]];
    const next = (list) => list.map((c) => [Math.min(...picked.map((p) => far(c, p))), c]).sort((x, y) => y[0] - x[0])[0];
    while (picked.length < n) {
        const a = next(own);
        const b = mixes.length ? next(mixes) : a;
        picked.push(a[0] > 0.09 || a[0] >= b[0] ? a[1] : b[1]);
    }
    return picked.map((c) => {
        const rgb = toRgb(c).join(' ');
        return { on: `rgb(${rgb})`, soon: `rgb(${rgb} / .3)`, past: `rgb(${rgb} / .13)` };
    });
}
