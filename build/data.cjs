/*
 * Артисты и фестивали: по файлу на каждого в data/artists/ и data/festivals/.
 * Имя файла неважно, важно поле name: оно такое же, как artist или name в concerts.json.
 * Отсюда данные берут сборка, tools/check.js и tools/new.js.
 */
const fs = require('fs');
const path = require('path');

const DATA = path.join(__dirname, '../data');
const slugify = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

function folder(dir) {
    const all = {};
    for (const f of fs.readdirSync(path.join(DATA, dir)).filter((x) => x.endsWith('.json')).sort()) {
        let x;
        try { x = JSON.parse(fs.readFileSync(path.join(DATA, dir, f), 'utf8')); } catch (e) { throw new Error(`data/${dir}/${f}: ${e.message}`); }
        if (!x.name) throw new Error(`data/${dir}/${f}: нет name`);
        if (all[x.name]) throw new Error(`data/${dir}/${f}: ${x.name} уже есть в другом файле`);
        all[x.name] = x;
    }
    return all;
}

// Короткие списки и объекты пишем в одну строку, остальное — с отступом в 2 пробела
function pretty(x, pad = '') {
    const flat = JSON.stringify(x, null, 1).replace(/\n\s*/g, ' ').replace(/^\[ | \]$/g, (s) => s.trim()).replace(/\[ /g, '[').replace(/ \]/g, ']');
    const deep = x && typeof x === 'object' && Object.values(x).some((v) => v && typeof v === 'object');
    if (!x || typeof x !== 'object' || (pad && !deep && flat.length < 110)) return flat;
    const inner = `${pad}  `;
    const rows = Array.isArray(x) ? x.map((v) => inner + pretty(v, inner)) : Object.entries(x).map(([k, v]) => `${inner}${JSON.stringify(k)}: ${pretty(v, inner)}`);
    const [a, b] = Array.isArray(x) ? '[]' : '{}';
    return rows.length ? `${a}\n${rows.join(',\n')}\n${pad}${b}` : a + b;
}

module.exports = { DATA, folder, pretty, slugify };
