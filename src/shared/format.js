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

// Предлог перед городом по-португальски: no Porto, na Figueira da Foz, em Lisboa
const PREP = { 'A Coruña': 'na', Porto: 'no', Montijo: 'no', 'Figueira da Foz': 'na', 'Póvoa de Varzim': 'na' };
export const prepPt = (city) => PREP[city] || 'em';

// «в Лиссабоне»: in Lisbon, em Lisboa, no Porto
export const inCity = (city, l) => `${l === 'pt' ? prepPt(city) : 'in'} ${cityName(city, l)}`;

const SOLD_OUT = { en: 'Sold out', pt: 'Esgotado' };
export const priceText = (price, l) => (price === 'Sold out' ? SOLD_OUT[l] : price || '');

// «Jan 10, 2028», «10 jan 2028»: год пишем, только если он не текущий
export const addYear = (text, year, l) => (year ? `${text}${l === 'pt' ? '' : ','} ${year}` : text);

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

// То же, но дни с перерывами пишем все («May 13, 15, 17», «Jul 30, 31, Aug 2»):
// по ним планируют поездку. С long последний день через «и»: «May 1, 2, 5 & 6».
export function exactDates(dates, l, { long = false } = {}) {
    const gaps = dates.some((d, i) => i && Date.parse(d) - Date.parse(dates[i - 1]) > 864e5);
    if (dates.length < 3 || !gaps) return formatDates(dates, l, { long });
    const months = [...new Set(dates.map((d) => d.slice(0, 7)))].map((ym) => {
        const days = dates.filter((d) => d.startsWith(ym)).map((d) => parts(d).d).join(', ');
        return formatDates([`${ym}-01`], l, { long }).replace(/\d+/, days);
    }).join(', ');
    return months.replace(/, (?!.*, )/, l === 'pt' ? ' e ' : ' & ');
}
