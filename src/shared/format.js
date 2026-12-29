// Общие правила для сборки (Node) и для главной в браузере:
// как писать даты, города и цены на двух языках.

export const MONTHS = {
    en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
    pt: ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'],
};

const CITY_PT = {
    Lisbon: 'Lisboa', Sevilla: 'Sevilha', Valencia: 'Valência', 'A Coruña': 'Corunha', Mallorca: 'Maiorca', Zaragoza: 'Saragoça',
};

export const cityName = (city, l) => (l === 'pt' && CITY_PT[city]) || city;

// «Porto & Lisbon» → «Porto e Lisboa»
export const placeName = (cities, l) => cities.split(/( & |, )/)
    .map((p) => (p === ' & ' ? (l === 'pt' ? ' e ' : p) : cityName(p, l))).join('');

// «в Лиссабоне»: in Lisbon, em Lisboa, no Porto
export const inCity = (city, l) => `${l === 'pt' ? (city === 'Porto' ? 'no' : 'em') : 'in'} ${cityName(city, l)}`;

const SOLD_OUT = { en: 'Sold out', pt: 'Esgotado' };
export const priceText = (price, l) => (price === 'Sold out' ? SOLD_OUT[l] : price || '');

// Цена фестиваля одним числом: самый дешёвый билет, «€89+»
export function festivalPrice(pricing) {
    const nums = (pricing || '').match(/€\s*\d+/g);
    return nums ? `€${Math.min(...nums.map((n) => +n.replace(/\D/g, '')))}+` : '';
}

// Разбираем дату по частям, без часовых поясов: день концерта всегда местный
export const parts = (iso) => { const [y, m, d] = iso.split('-').map(Number); return { y, m: m - 1, d }; };

// Короткие даты для списков («Mar 6», «6 mar»), с long — для текста («March 6»).
// range — диапазон даже для двух дней, как у фестивалей: «Jul 1–2».
export function formatDates(dates, l, { long = false, range = false } = {}) {
    const a = parts(dates[0]);
    const b = parts(dates[dates.length - 1]);
    const mon = (m) => (long ? MONTHS[l][m] : MONTHS[l][m].slice(0, 3));
    const and = dates.length === 2 && !range ? (l === 'pt' ? ' e ' : ' & ') : '';
    const one = dates[0] === dates[dates.length - 1];
    if (l === 'pt') {
        const of = long ? ' de ' : ' ';
        if (one) return `${a.d}${of}${mon(a.m)}`;
        if (a.m === b.m) return `${a.d}${and || '–'}${b.d}${of}${mon(a.m)}`;
        return `${a.d}${of}${mon(a.m)}${and || ' – '}${b.d}${of}${mon(b.m)}`;
    }
    if (one) return `${mon(a.m)} ${a.d}`;
    if (a.m === b.m) return `${mon(a.m)} ${a.d}${and || '–'}${b.d}`;
    return `${mon(a.m)} ${a.d}${and || ' – '}${mon(b.m)} ${b.d}`;
}

// То же, но дни с перерывами пишем все («May 13, 15, 17»): по ним планируют поездку
export function exactDates(dates, l) {
    const gaps = dates.some((d, i) => i && Date.parse(d) - Date.parse(dates[i - 1]) > 864e5);
    if (dates.length < 3 || !gaps || parts(dates[0]).m !== parts(dates[dates.length - 1]).m) return formatDates(dates, l);
    return formatDates([dates[0]], l).replace(/\d+/, dates.map((d) => parts(d).d).join(', '));
}
