/*
 * Номер сборки. Перед каждой публикацией:
 *   npm run release -- "Что изменилось" "И ещё что"
 * Дописывает новую запись в начало CHANGELOG.md. Номер на единицу больше прошлого.
 * Печатает готовый заголовок коммита: «Build 12: Что изменилось».
 */
const fs = require('fs');
const path = require('path');

const FILE = path.join(__dirname, '../CHANGELOG.md');
const START = '<!-- новые сверху -->\n';
const notes = process.argv.slice(2).map((s) => s.trim()).filter(Boolean);
if (!notes.length) { console.error('Напиши, что изменилось: npm run release -- "Новый концерт: Editors"'); process.exit(1); }

const old = fs.readFileSync(FILE, 'utf8');
const [head, rest] = old.split(START);
if (rest === undefined) { console.error('CHANGELOG.md: нет строки <!-- новые сверху -->'); process.exit(1); }
const last = Number((rest.match(/^## (\d+) /m) || [])[1] || 0);
const day = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Lisbon', dateStyle: 'short', timeStyle: 'short' }).format(new Date());
fs.writeFileSync(FILE, `${head}${START}\n## ${last + 1} — ${day}\n\n${notes.map((n) => `- ${n}`).join('\n')}\n${rest}`);
console.log(`Build ${last + 1}: ${notes[0]}`);
