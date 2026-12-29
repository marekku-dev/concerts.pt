// «Добавить в календарь»: ссылка для Google и файл .ics для Apple и Outlook
import { SITE, write } from './config.mjs';
import { T } from './strings.mjs';
import { stamp } from './events.mjs';
import { clock, esc, url } from './util.mjs';

const compact = (iso) => iso.replace(/-/g, '');
const utc = (ms) => new Date(ms).toISOString().replace(/[-:]|\.000/g, '');
const nextDay = (iso) => new Date(Date.parse(iso) + 864e5).toISOString().slice(0, 10);

// Один вечер: от дверей до конца. Конец неизвестен — три часа от начала.
// Время неизвестно, фестиваль или несколько дней — событие на весь день.
function slots(e) {
    const { doors, start, expected = {} } = e.info;
    if (e.fest) return [{ allDay: true, from: e.dates[0], to: nextDay(e.last), city: e.city }];
    return e.stops.flatMap((s) => s.dates.map((d) => {
        const place = { city: s.city, hall: e.venue || (s.guide && s.guide.name) };
        if (!start) return { allDay: true, from: d, to: nextDay(d), ...place };
        const begin = Date.parse(stamp(d, doors || start));
        let end = expected.end ? Date.parse(stamp(d, expected.end)) : Date.parse(stamp(d, start)) + 3 * 36e5;
        if (end <= begin) end += 864e5; // закончится после полуночи
        return { from: begin, to: end, ...place };
    }));
}

const dates = (s) => (s.allDay ? [compact(s.from), compact(s.to)] : [utc(s.from), utc(s.to)]);
const where = (e, s) => [s.hall || e.venue, s.city, 'Portugal'].filter(Boolean).join(', ');

export function calendar(e, l) {
    const page = SITE + url(l, e.slug[l]);
    const { doors, start } = e.info;
    const details = [doors && `${T[l].doors}: ${clock(doors, l)}`, start && `${T[l].start}: ${clock(start, l)}`, page].filter(Boolean);
    const all = slots(e);

    // В .ics запятые, точки с запятой и переносы экранируются, длинные строки складываются
    const text = (v) => v.replace(/([\\;,])/g, '\\$1').replace(/\n/g, '\\n');
    const fold = (line) => {
        const out = [''];
        for (const ch of line) {
            if (Buffer.byteLength(out[out.length - 1] + ch) > 73) out.push(' ');
            out[out.length - 1] += ch;
        }
        return out.join('\r\n');
    };
    const file = `${url(l, e.slug[l])}concert.ics`;
    write(file, ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//concerts.pt//EN', ...all.flatMap((s) => {
        const [from, to] = dates(s);
        const type = s.allDay ? ';VALUE=DATE' : '';
        return ['BEGIN:VEVENT', `UID:${e.slug.en}-${from}@concerts.pt`, `DTSTAMP:${utc(Math.floor(Date.now() / 864e5) * 864e5)}`, `DTSTART${type}:${from}`, `DTEND${type}:${to}`,
            `SUMMARY:${text(e.name)}`, `LOCATION:${text(where(e, s))}`, `DESCRIPTION:${text(details.join('\n'))}`, `URL:${page}`, 'END:VEVENT'];
    }), 'END:VCALENDAR', ''].map(fold).join('\r\n'));

    // Ссылка Google умеет только одно событие
    const google = all.length === 1 ? `https://calendar.google.com/calendar/render?${new URLSearchParams({
        action: 'TEMPLATE', text: e.name, dates: dates(all[0]).join('/'), details: details.join('\n'), location: where(e, all[0]),
    })}` : '';
    return `<p class="page-calendar">${T[l].calendar} ${google ? `<a href="${esc(google)}" target="_blank" rel="noopener">Google</a>, ` : ''}<a href="${file}">Apple, Outlook</a></p>`;
}
