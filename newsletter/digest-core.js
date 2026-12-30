/*
 * Письма concerts.pt: ежемесячная подборка и анонс громкого концерта.
 * Концерты берём из events.json, его пишет сборка сайта (build/mail.mjs).
 * Отсюда импортируют и команда npm run digest, и функции Netlify.
 */
const SITE = 'https://concerts.pt';
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const monthLabel = (month) => `${MONTHS[Number(month.slice(5)) - 1]} ${month.slice(0, 4)}`;
const daysAgo = (now, n) => new Date(now.getTime() - n * 864e5).toISOString().slice(0, 10);
const last = (e) => e.dates[e.dates.length - 1];
const and = (list) => (list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}`);

// ---- вёрстка ---------------------------------------------------------------
const FONT = 'font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:22px;color:#000;';
const label = (text) => `<p style="margin:28px 0 10px;font-size:13px;line-height:16px;letter-spacing:1px;text-transform:uppercase;color:#767676;">${esc(text)}</p>`;
const row = (e) => `<p style="margin:0 0 12px;"><a href="${esc(e.url)}" style="color:#000;font-weight:bold;">${esc(e.name)}</a><br>${esc(e.when)}, ${esc(e.city)}${e.headliners.length ? `<br><span style="color:#767676;">${esc(e.headliners.join(', '))}</span>` : ''}</p>`;
const page = (title, body, all = 'See all concerts', home = '/') => `<div style="${FONT}max-width:560px;">
<h1 style="margin:0 0 12px;font-size:26px;line-height:30px;">${esc(title)}</h1>
${body}
<p style="margin:28px 0 0;"><a href="${SITE}${home}" style="color:#000;">${all}</a></p>
</div>`;
const line = (e) => `• ${e.name} – ${e.when}, ${e.city}${e.headliners.length ? `\n  ${e.headliners.join(', ')}` : ''}\n  ${e.url}`;

// ---- раз в месяц -----------------------------------------------------------
// Концерты месяца и отдельно всё, что объявили за последние newWindowDays дней.
function buildDigest(events, month, newWindowDays = 30, now = new Date()) {
    const today = now.toISOString().slice(0, 10);
    const list = events.filter((e) => e.dates.some((d) => d.startsWith(month)) && last(e) >= (month === today.slice(0, 7) ? today : ''))
        .sort((a, b) => a.dates[0].localeCompare(b.dates[0]));
    const fresh = events.filter((e) => e.announced && e.announced >= daysAgo(now, newWindowDays) && !e.soldOut && last(e) >= today && !list.includes(e))
        .sort((a, b) => b.announced.localeCompare(a.announced));
    const name = monthLabel(month);
    const none = 'Nothing on the calendar this month.';
    return {
        label: name, events: list, newEvents: fresh,
        subject: `What's playing in Portugal – ${name}`,
        plain: [`Concerts in Portugal – ${name}`, '', ...(list.length ? list.map(line) : [none]), ...(fresh.length ? ['', 'Just announced', ...fresh.map(line)] : [])].join('\n'),
        html: page(`Concerts in Portugal, ${name}`, `${list.length ? list.map(row).join('\n') : `<p>${none}</p>`}${fresh.length ? `\n${label('Just announced')}\n${fresh.map(row).join('\n')}` : ''}`),
    };
}

// ---- громкий анонс ---------------------------------------------------------
// Крупные концерты, которые добавили сегодня или вчера и объявили не раньше двух недель
// назад. Два дня подряд — запас, если первый запуск сорвётся; от повторов защищает done:
// названия кампаний, которые уже есть в Brevo.
const PREFIX = 'Just announced: ';
function findAnnouncements(events, done = [], now = new Date()) {
    const sent = done.filter((n) => n.startsWith(PREFIX)).flatMap((n) => n.slice(PREFIX.length).split(' + '));
    return events.filter((e) => e.big && !e.soldOut && last(e) >= daysAgo(now, 0) && e.added >= daysAgo(now, 1)
        && e.announced && e.announced >= daysAgo(now, 14) && !sent.includes(e.name));
}

function buildAnnouncement(list) {
    const one = list.length === 1 && list[0];
    const title = one ? `${one.name} is coming to ${and(one.city.split(', '))}` : `Just announced: ${and(list.map((e) => e.name))}`;
    const block = (e) => `<p style="margin:0 0 12px;">${one ? '' : `<strong>${esc(e.name)}</strong><br>`}${esc(e.when)}, ${esc([e.venue, e.city].filter(Boolean).join(', '))}</p>
${e.fact ? `<p style="margin:0 0 12px;">${esc(e.fact)}</p>\n` : ''}<p style="margin:0 0 28px;"><a href="${esc(e.url)}" style="color:#000;font-weight:bold;">Tickets and everything else about the night</a></p>`;
    return {
        name: PREFIX + list.map((e) => e.name).join(' + '), subject: title,
        plain: [title, '', ...list.map((e) => [line(e), e.fact].filter(Boolean).join('\n'))].join('\n'),
        html: page(title, list.map(block).join('\n')),
    };
}

module.exports = { esc, label, page, buildDigest, findAnnouncements, buildAnnouncement };
