import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
export const DIST = path.join(ROOT, 'dist');
export const SITE = 'https://concerts.pt';

// «Добавить в календарь» (build/calendar.mjs) готово, но скрыто, пока нет дизайна
export const SHOW_CALENDAR = false;

// Города, у которых есть своя страница, и пригороды, которые в неё входят
export const AREAS = {
    lisbon: { cities: ['Lisbon', 'Cascais', 'Oeiras'], slug: { en: 'lisbon', pt: 'lisboa' }, name: { en: 'Lisbon', pt: 'Lisboa' } },
    porto: { cities: ['Porto', 'Matosinhos'], slug: { en: 'porto', pt: 'porto' }, name: { en: 'Porto', pt: 'Porto' } },
};

// TODAY=2027-01-11 npm run build — посмотреть сайт таким, каким он будет в этот день
export const today = process.env.TODAY || new Date().toISOString().slice(0, 10);

// Текущий год. Концерты других лет пишем с годом: «Jan 10, 2028», месяц «January 2028»
export const YEAR = today.slice(0, 4);

export const readJSON = (file) => JSON.parse(fs.readFileSync(path.join(ROOT, 'data', file), 'utf8'));

// Запись файла в готовый сайт, папки создаются сами
export function write(file, text) {
    const to = path.join(DIST, file);
    fs.mkdirSync(path.dirname(to), { recursive: true });
    fs.writeFileSync(to, text);
}
