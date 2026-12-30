// Концерты для писем: те же названия, даты и адреса страниц, что на сайте
import mail from '../newsletter/digest-core.js';
import { SITE, today } from './config.mjs';
import { es, pt } from './events.mjs';
import { T } from './strings.mjs';
import { clock, esc, url } from './util.mjs';
import { cityName, formatDates } from '../src/shared/format.js';

const plain = (html) => html.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');

export const mailEvents = () => pt.filter((e) => e.slug).map((e) => ({
    name: e.name, city: e.cities.join(', '), venue: e.stops.length > 1 ? '' : e.venue,
    dates: e.dates, when: formatDates(e.dates, 'en'),
    url: SITE + url('en', e.slug.en),
    headliners: e.fest ? e.concerts.map((c) => c.artist) : [],
    fact: e.fact && !e.fest ? plain(e.fact.en) : '',
    announced: e.announced, added: e.added, big: e.big, soldOut: e.price === 'Sold out',
}));

// ---- письмо накануне ---------------------------------------------------------
// Готовые письма для тех, кто нажал «I'm going»: going.json, { концерт: { дата: { en, pt } } }.
// Отправляет netlify/functions/night-before.mjs.
const W = {
    en: { tomorrow: 'Tomorrow', about: 'Times with ~ are our estimate.', before: 'Before you leave', there: 'Getting there and back', first: 'First day', bye: 'Have a great night. This was the only email about it.', more: 'Everything else about the night', all: 'See all concerts' },
    pt: { tomorrow: 'Amanhã', about: 'As horas com ~ são uma estimativa nossa.', before: 'Antes de sair', there: 'Ir e voltar', first: 'Primeiro dia', bye: 'Boa noite de concerto. Este foi o único email sobre ele.', more: 'Tudo o resto sobre a noite', all: 'Ver todos os concertos' },
};
const p = (html) => `<p style="margin:0 0 12px;">${html}</p>`;
const link = (href, text) => `<a href="${esc(href)}" style="color:#000;">${text}</a>`;

function nightMail(e, stop, date, l) {
    const t = W[l];
    const v = stop.guide || {};
    const name = e.fest ? e.key : e.name;
    const hall = e.stops.length > 1 ? v.name || '' : e.venue;
    const place = [hall, cityName(stop.city, l)].filter(Boolean).join(', ');
    const { doors, support, tip, expected = {} } = e.info;
    const start = stop.start || e.info.start;
    const at = (label, time, about) => time && `${esc(label)}: <strong>${about ? '~' : ''}${clock(time, l)}</strong>`;
    const times = e.fest ? [] : [
        at(T[l].doors, doors),
        at(support ? support.join(', ') || T[l].opener : T[l].start, start),
        support && at(e.name, expected.set, true),
        at(T[l].end, expected.end, true),
    ].filter(Boolean);
    const lineup = e.fest ? e.concerts.filter((c) => c.dates.includes(date)).flatMap((c) => [c.artist, ...(c.support || [])]) : [];
    const before = [tip && tip[l], v.rules && v.rules[l]].filter(Boolean);
    const there = [v.getThere && v.getThere[l], v.getHome && v.getHome[l]].filter(Boolean).join(' ');
    const map = v.mapLink || e.map;
    return {
        subject: `${t.tomorrow}: ${name}${hall ? `, ${hall}` : ''}`,
        html: mail.page(`${t.tomorrow}: ${name}`, [
            p(`${formatDates([date], l, { long: true })}, ${map ? link(map, esc(place)) : esc(place)}`),
            times.length && p(times.join('<br>')),
            expected.end && !e.fest && p(`<span style="color:#767676;">${t.about}</span>`),
            lineup.length && mail.label(t.first) + p(esc(lineup.join(', '))),
            before.length && mail.label(t.before) + before.map((x) => p(esc(x))).join(''),
            there && mail.label(t.there) + p(esc(there)),
            p(link(SITE + url(l, e.slug[l]), `<strong>${t.more}</strong>`)),
            p(t.bye),
        ].filter(Boolean).join('\n'), t.all, url(l)),
    };
}

export const goingMails = () => Object.fromEntries([...pt, ...es].filter((e) => e.slug && e.last >= today).map((e) => [e.slug.en,
    Object.fromEntries((e.fest ? [[e.stops[0], e.dates[0]]] : e.stops.flatMap((s) => s.dates.map((d) => [s, d])))
        .map(([s, d]) => [d, { en: nightMail(e, s, d, 'en'), pt: nightMail(e, s, d, 'pt') }]))]));
