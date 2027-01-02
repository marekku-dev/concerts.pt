#!/usr/bin/env node
/*
 * Помощник регулярной проверки: выдаёт короткие списки, чтобы не читать
 * файлы с данными целиком.
 *
 *   node tools/check.js due [дней]   концерты ближайших дней (по умолчанию 28)
 *   node tools/check.js week         что уже есть и чего не хватает, для большой проверки
 *   node tools/check.js new          имена, которые искать не надо: на сайте, отклонены, уже предложены
 *   node tools/check.js show "Muse"  полная запись концерта или фестиваля
 *   node tools/check.js validate     ошибки в данных; запускать перед каждым коммитом
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const DATA = path.join(ROOT, 'data');
const json = (f) => JSON.parse(fs.readFileSync(path.join(DATA, f), 'utf8'));
const today = new Date().toISOString().slice(0, 10);
const plus = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);

const venues = json('venues.json');
const facts = json('facts.json');
const live = json('live.json');
const timetables = json('timetables.json');
const lists = { PT: json('concerts.json'), ES: json('concerts-es.json') };
const isFest = (x) => x.type === 'festival';
const name = (x) => x.name || x.artist;
const dates = (x) => (isFest(x) ? x.concerts.flatMap((c) => c.dates) : x.dates).slice().sort();
const last = (x) => dates(x).pop();
const place = (x) => [x.city || (venues[x.venue] || {}).city, (venues[x.venue] || {}).name].filter(Boolean).join(', ');
const span = (x) => { const d = [...new Set(dates(x))]; return d.length > 2 ? `${d[0]}…${d[d.length - 1]}` : d.join(' и '); };
const upcoming = (c) => lists[c].filter((x) => last(x) >= today);

function due(days) {
    // Назавтра после концерта нужна новая сборка: страница станет страницей прошедшего
    const happened = lists.PT.filter((x) => !isFest(x) && facts.artists[x.artist] && last(x) < today && last(x) >= plus(-7)
        && x.artist.split(', ').some((n) => !((live[n] || {}).portugal || []).some((v) => v.date === last(x))));
    if (happened.length) console.log(`# Уже прошли: дописать приезд (live.json, portugal) и опубликовать\n${happened.map((x) => `${span(x)} ${name(x)} | ${place(x)}`).join('\n')}\n\n# Ближайшие`);
    const till = plus(days);
    // Часы по сценам ищем и показываем за неделю до фестиваля. Опубликованные потом меняются.
    const fests = lists.PT.filter((x) => isFest(x) && last(x) >= today && dates(x)[0] <= plus(7)
        && Date.parse(last(x)) - Date.parse(dates(x)[0]) < 7 * 864e5); // Cooljazz — отдельные вечера, сцены ему не нужны
    const say = (title, arr) => { if (arr.length) console.log(`# ${title}\n${arr.map((x) => `${span(x)} ${name(x)} | ${(timetables[name(x)] || x).source || x.link}`).join('\n')}\n`); };
    say('Фестивали без расписания по сценам (timetables.json): не выложили ли', fests.filter((x) => !timetables[name(x)]));
    say('Фестивали с расписанием: сверить, не изменилось ли', fests.filter((x) => timetables[name(x)]));
    for (const c of ['PT', 'ES']) for (const x of upcoming(c).filter((e) => dates(e)[0] <= till)) {
        console.log([c, span(x), name(x), place(x), x.price || x.pricing || 'цены нет', x.link].join(' | '));
        if (x.ticketNote) console.log(`   ticketNote от ${x.ticketNote.checked}: ${x.ticketNote.en}`);
    }
}

function week() {
    for (const c of ['PT', 'ES']) {
        console.log(`\n# ${c}: уже на сайте`);
        for (const x of upcoming(c)) console.log(`${span(x)} ${name(x)} (${x.city || (venues[x.venue] || {}).city || '?'}) ${x.price || x.pricing || '—'}`);
    }
    console.log('\n# Афиши португальских фестивалей (сверить с официальными сайтами)');
    for (const x of upcoming('PT').filter(isFest)) {
        console.log(`${name(x)}: ${x.link}`);
        for (const a of x.concerts) console.log(`   ${a.dates.join(', ')}: ${a.artist}${(a.support || []).length ? '; ' + a.support.join(', ') : ''}`);
    }
    const pt = upcoming('PT').filter((x) => !isFest(x));
    const soon = pt.filter((x) => dates(x)[0] <= plus(92));
    const say = (title, arr) => console.log(`\n# ${title}\n${arr.map((x) => `${dates(x)[0]} ${name(x)} | ${x.link}`).join('\n') || 'всё заполнено'}`);
    say('Нет времени начала (ближайшие 3 месяца)', soon.filter((x) => !x.info || !x.info.start));
    say('Есть время, но нет ожидаемого конца', soon.filter((x) => x.info && x.info.start && !(x.info.expected || {}).end));
    say('Нет живого видео (live.json)', pt.filter((x) => x.artist && x.artist.split(', ').some((n) => !(live[n] || {}).video)));
    say('Нет истории приездов (live.json)', pt.filter((x) => facts.artists[x.artist] && x.artist.split(', ').some((n) => !(live[n] || {}).portugal)));
    say('Нет цены', pt.filter((x) => !x.price));
    const here = new Set(upcoming('PT').flatMap((x) => (isFest(x) ? x.concerts.flatMap((a) => [a.artist, ...(a.support || [])]) : x.artist.split(', '))));
    const trips = upcoming('ES').filter((x) => !isFest(x) && !here.has(x.artist));
    const stops = (x) => [x.venue, ...(x.venues || [])].filter(Boolean);
    say('Нет «как добраться» (venues.json)', [...upcoming('PT'), ...trips].filter((x) => stops(x).some((v) => !venues[v].getThere)));
    say('Испания, «worth the trip»: нет площадки, поэтому нет и страницы', trips.filter((x) => !x.venue && !x.venues));
    say('Испания, «worth the trip»: нет цены, факта или истории приездов', trips.filter((x) => !x.price || !facts.artists[x.artist] || !live[x.artist]));
    const looks = json('looks.json');
    say('Нет обложки (looks.json), сказать Марку', [...upcoming('PT'), ...upcoming('ES')].filter((x) => !looks[name(x)] && !(isFest(x) ? false : x.artist.split(', ').some((n) => looks[n]))));
    say('Нет факта, поэтому нет и страницы', pt.filter((x) => !facts.artists[x.artist]));
}

function known() {
    const doc = fs.readFileSync(path.join(ROOT, 'docs/check.md'), 'utf8');
    for (const c of ['PT', 'ES']) console.log(`# ${c}, на сайте\n${[...new Set(upcoming(c).map((x) => `${name(x)} (${x.city || (venues[x.venue] || {}).city || '?'})`))].join(', ')}`);
    console.log('\n# Не предлагать');
    for (const l of doc.split('\n')) if (/^\*\*(Марк отказался|Видел и пока)/.test(l)) console.log(l);
    console.log('\n# Уже предложены Марку, повторно не писать');
    for (const [n, x] of Object.entries(json('seen.json'))) console.log(`${x.on} ${n}: ${x.what}`);
}

function show(q) {
    for (const c of ['PT', 'ES']) for (const x of upcoming(c)) {
        if (name(x).toLowerCase().includes(q.toLowerCase())) console.log(c, JSON.stringify(x, null, 2));
    }
}

function validate() {
    const errors = [];
    const time = /^([01]\d|2[0-3]):[0-5]\d$/;
    const day = (d) => /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(d)) && new Date(d).toISOString().slice(0, 10) === d;
    for (const c of ['PT', 'ES']) {
        const seen = new Set();
        let prev = '';
        for (const x of lists[c]) {
            const id = `${c} ${name(x)} ${dates(x)[0]}`;
            const bad = (m) => errors.push(`${id}: ${m}`);
            if (!name(x)) bad('нет имени');
            if (!dates(x).length || !dates(x).every(day)) bad('неверная дата');
            if (last(x) >= today && dates(x)[0] < prev) bad('нарушен порядок дат');
            prev = dates(x)[0];
            if (seen.has(`${name(x)}|${prev}`)) bad('дубль');
            seen.add(`${name(x)}|${prev}`);
            if (last(x) < today) continue; // архив не проверяем
            if (!/^https?:\/\//.test(x.link || '')) bad('нет ссылки');
            if (x.announced && !day(x.announced)) bad('неверная дата announced');
            if (x.venue && !venues[x.venue]) bad(`нет площадки ${x.venue}`);
            for (const v of x.venues || []) if (!venues[v]) bad(`нет площадки ${v}`);
            if (!place(x)) bad('нет города');
            const i = x.info || {};
            for (const k of [x.venues, i.starts]) if (k && k.length !== x.dates.length) bad('venues и starts: по одному на каждую дату');
            for (const t of [i.doors, i.start, ...(i.starts || []), (i.expected || {}).set, (i.expected || {}).end]) if (t && !time.test(t)) bad(`неверное время ${t}`);
            if (isFest(x)) {
                const all = x.concerts.map((a) => a.dates[0]);
                if (all.some((d, k) => k && d < all[k - 1])) bad('дни фестиваля не по порядку');
                for (const a of x.concerts) {
                    const acts = [...a.artist.split(', '), ...(a.support || [])];
                    const twice = acts.filter((n, k) => acts.indexOf(n) !== k);
                    if (twice.length) bad(`повтор в афише: ${twice.join(', ')}`);
                }
            }
            if ((x.soldOut || []).some((d) => !x.dates.includes(d))) bad('soldOut: нет такой даты');
            if (x.soldOut && x.soldOut.length === x.dates.length) bad('распродано всё: поставь price Sold out');
            if (x.sale && !x.sale.stages && !/^\d{4}-\d\d-\d\dT\d\d:\d\d[+-]\d\d:\d\d$/.test(x.sale.on || '')) bad('sale.on: нужен вид 2027-02-05T10:00+00:00');
            if (x.sale && x.sale.stages && x.sale.stages.some((s) => !s.to || !s.tile || !s.button)) bad('sale.stages: нужны to, tile и button');
            if (x.ticketNote && (!x.ticketNote.en || !x.ticketNote.pt)) bad('ticketNote неполный');
        }
    }
    for (const [n, f] of Object.entries(facts.artists)) if (!f.en || !f.pt) errors.push(`facts ${n}: нужны en и pt`);
    for (const [n, a] of Object.entries(live)) {
        const visits = a.portugal || [];
        if (visits.some((v, k) => !day(v.date) || !v.place || !v.city || (k && v.date < visits[k - 1].date))) errors.push(`live ${n}: приезды с ошибкой или не по порядку`);
        if (visits.some((v) => v.date > a.checked)) errors.push(`live ${n}: будущий концерт среди прошлых`);
        if (a.video && (!/^[\w-]{11}$/.test(a.video.id) || !a.video.title)) errors.push(`live ${n}: видео неполное`);
    }
    // Стили: без них артист не попадёт в «Similar artists»
    const styles = json('styles.json');
    for (const c of ['PT', 'ES']) {
        const acts = new Set(upcoming(c).flatMap((x) => (isFest(x) ? x.concerts.map((a) => a.artist.replace(/^.*?: /, '')) : [x.artist])).flatMap((s) => s.split(', ')));
        for (const n of acts) if (!(styles[n] || []).length) console.log(`Не ошибка: у ${n} нет стилей (styles.json), он не попадёт в «Similar artists»`);
    }
    for (const [n, t] of Object.entries(styles)) if (t.length > 4) errors.push(`styles ${n}: не больше четырёх стилей`);
    // Расписания фестивалей
    const mins = (t) => { const [h, m] = t.split(':').map(Number); return (h < 8 ? h + 24 : h) * 60 + m; };
    for (const [n, t] of Object.entries(timetables)) {
        const bad = (m) => errors.push(`timetables ${n}: ${m}`);
        const fest = lists.PT.find((x) => isFest(x) && name(x) === n);
        if (!fest) { bad('нет такого фестиваля в concerts.json'); continue; }
        if (!/^https?:\/\//.test(t.source || '')) bad('нет ссылки source');
        if (!(t.days || []).length) { bad('нет дней'); continue; }
        t.days.forEach((d, k) => {
            if (!day(d.date) || (k && d.date <= t.days[k - 1].date)) bad(`неверный день ${d.date}`);
            if (!d.stages.length) bad(`${d.date}: нет сцен`);
            for (const s of d.stages) {
                if (!s.name || !s.sets.length) bad(`${d.date}: пустая сцена ${s.name}`);
                s.sets.forEach(([a, b, who], i) => {
                    const at = `${d.date}, ${s.name}, ${who}`;
                    if (!time.test(a) || !time.test(b) || !who) bad(`${at}: неверная запись`);
                    else if (mins(b) <= mins(a)) bad(`${at}: конец раньше начала`);
                    else if (i && mins(a) < mins(s.sets[i - 1][1])) bad(`${at}: накладывается на предыдущего`);
                });
            }
            // Имена могут отличаться написанием, поэтому только предупреждаем
            const plays = d.stages.flatMap((s) => s.sets.map((x) => x[2].toLowerCase())).join(' | ');
            const lost = fest.concerts.filter((c) => c.dates.includes(d.date)).flatMap((c) => [...c.artist.split(', '), ...(c.support || [])]).filter((a) => !plays.includes(a.toLowerCase()));
            if (lost.length) console.log(`Проверь ${n}, ${d.date}: в афише есть, в расписании нет: ${lost.join(', ')}`);
        });
    }
    for (const [n, x] of Object.entries(json('seen.json'))) if (!day(x.on) || !x.what) errors.push(`seen ${n}: нужны on и what`);
    if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
    console.log(`Данные в порядке: PT ${lists.PT.length}, ES ${lists.ES.length}`);
}

const [cmd, arg] = process.argv.slice(2);
if (cmd === 'due') due(Number(arg) || 28);
else if (cmd === 'week') week();
else if (cmd === 'new') known();
else if (cmd === 'show' && arg) show(arg);
else if (cmd === 'validate') validate();
else { console.error('Команды: due [дней] | new | week | show "имя" | validate'); process.exit(1); }
