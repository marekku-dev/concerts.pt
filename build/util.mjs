import { AREAS, YEAR } from './config.mjs';
import { formatDates } from '../src/shared/format.js';

export const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const slugify = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export const cap = (s) => s[0].toUpperCase() + s.slice(1);

// Адрес страницы: url('pt', 'lisboa') → /pt/lisboa/
export const url = (l, slug) => `/${l === 'pt' ? 'pt/' : ''}${slug ? slug + '/' : ''}`;

export const areaOf = (city) => Object.values(AREAS).find((a) => a.cities.includes(city));

// «March 11, 2027», «11 de março de 2027»
export const fullDates = (dates, l) => formatDates(dates, l, { long: true }) + (l === 'pt' ? ` de ${YEAR}` : `, ${YEAR}`);

// 19:30 → 7:30 pm, 19h30
export const clock = (time, l) => {
    if (l === 'pt') return time.replace(':', 'h');
    const [h, m] = time.split(':').map(Number);
    return `${h % 12 || 12}${m ? ':' + String(m).padStart(2, '0') : ''} ${h < 12 ? 'am' : 'pm'}`;
};
