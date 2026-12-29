/*
 * build-pages.js — отдельные страницы под поисковые запросы.
 * Вызывается из build-seo.js при каждом деплое. Источники: concerts.json,
 * concerts-es.json, venues.json, facts.json. Страницы в git не хранятся.
 *
 *   /lisbon/ /porto/            город, только предстоящие
 *   /lisbon/march-2027/         город + месяц, если событий два и больше
 *   /bruno-mars-lisbon-2027/    артист, если о нём есть запись в facts.json
 *   /nos-alive-2027/            фестиваль, если он есть в facts.json
 *   /meo-arena/                 площадка, если у неё в venues.json есть поле page
 *   /spain/                     Испания
 *   /pt/...                     всё то же по-португальски + главная /pt/
 */
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const SITE = 'https://concerts.pt';
const YEAR = '2027';

const AREAS = {
    lisbon: { cities: ['Lisbon', 'Cascais', 'Oeiras'], slug: { en: 'lisbon', pt: 'lisboa' }, name: { en: 'Lisbon', pt: 'Lisboa' } },
    porto: { cities: ['Porto', 'Matosinhos'], slug: { en: 'porto', pt: 'porto' }, name: { en: 'Porto', pt: 'Porto' } },
};
const CITY_PT = { Lisbon: 'Lisboa', Barcelona: 'Barcelona', Sevilla: 'Sevilha', Valencia: 'Valência', 'A Coruña': 'Corunha', Mallorca: 'Maiorca', Zaragoza: 'Saragoça' };
const MONTHS = {
    en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
    pt: ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'],
};
const T = {
    en: {
        home: 'Concerts in Portugal', doors: 'Doors', start: 'Starts', opener: 'Support act', ages: (n) => `Ages ${n}+`, end: 'End', later: 'Later', checked: 'Checked on', there: 'Getting there', allAt: 'All concerts at', venues: 'By venue', tickets: 'Get tickets', soldOut: 'Sold out', date: 'Date', dates: 'Dates', place: 'Where', price: 'Price', last: 'Last time here',
        know: 'Good to know', also: 'Also around then', byMonth: 'By month', lineup: 'Line-up', past: 'This one has already happened.', spain: 'Spain', other: 'Português',
        subTitle: 'Get the monthly heads-up',
        sub1: "Once at&nbsp;the start of&nbsp;each month, get an&nbsp;email with what's playing in&nbsp;Portugal&nbsp;– plus any new shows added since. No&nbsp;spam, just the&nbsp;lineup.",
        sub2: `By subscribing you agree to&nbsp;receive it. Only your email is&nbsp;stored (via <a href="https://www.brevo.com" target="_blank" rel="noopener">Brevo</a>), it's never shared, and&nbsp;every email has a&nbsp;one-click unsubscribe.`,
        subBtn: 'Subscribe', support: 'Support us on',
    },
    pt: {
        home: 'Concertos em Portugal', doors: 'Portas', start: 'Início', opener: 'Primeira parte', ages: (n) => `Maiores de ${n} anos`, end: 'Fim', later: 'A seguir', checked: 'Verificado a', there: 'Como chegar', allAt: 'Todos os concertos:', venues: 'Por sala', tickets: 'Comprar bilhetes', soldOut: 'Esgotado', date: 'Data', dates: 'Datas', place: 'Local', price: 'Preço', last: 'Última vez cá',
        know: 'Sabia que', also: 'Também por essa altura', byMonth: 'Por mês', lineup: 'Cartaz', past: 'Este concerto já aconteceu.', spain: 'Espanha', other: 'English',
        subTitle: 'Receba o resumo do mês',
        sub1: 'No&nbsp;início de&nbsp;cada mês, um&nbsp;email em&nbsp;inglês com os&nbsp;concertos em&nbsp;Portugal e&nbsp;as&nbsp;novidades. Sem spam, só&nbsp;o&nbsp;cartaz.',
        sub2: 'Ao&nbsp;subscrever, aceita recebê-lo. Guardamos apenas o&nbsp;seu email (através da <a href="https://www.brevo.com" target="_blank" rel="noopener">Brevo</a>), nunca o&nbsp;partilhamos e&nbsp;pode cancelar com um&nbsp;clique.',
        subBtn: 'Subscrever', support: 'Apoie-nos no',
    },
};

const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const slugify = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const cityName = (c, l) => (l === 'pt' && CITY_PT[c]) || c;
const placeName = (c, l) => c.split(/( & |, )/).map((p) => (p === ' & ' ? (l === 'pt' ? ' e ' : p) : cityName(p, l))).join('');
const priceText = (p, l) => (p === 'Sold out' ? T[l].soldOut : p || '');
const D = (iso) => { const [y, m, d] = iso.split('-').map(Number); return { y, m: m - 1, d }; };
// Местное время Португалии со сдвигом, для разметки: 2027-01-10T19:30+00:00
const stamp = (iso, time) => {
    const off = new Intl.DateTimeFormat('en', { timeZone: 'Europe/Lisbon', timeZoneName: 'longOffset' })
        .formatToParts(new Date(`${iso}T12:00:00Z`)).find((p) => p.type === 'timeZoneName').value.replace('GMT', '');
    return `${iso}T${time}${off || '+00:00'}`;
};
const clock = (time, l) => {
    if (l === 'pt') return time.replace(':', 'h');
    const [h, m] = time.split(':').map(Number);
    return `${h % 12 || 12}${m ? ':' + String(m).padStart(2, '0') : ''} ${h < 12 ? 'am' : 'pm'}`;
};
// График вечера: двери, разогрев, артист, конец. Колонки пропорциональны времени.
// info.expected (set, end) — оценка по setlist.fm, выводится со знаком «~».
function timeline(e, l) {
    const { doors, start, support, expected = {} } = e.info;
    if (!start) return '';
    const min = (t) => { const [h, m] = t.split(':').map(Number); return (h < 6 ? h + 24 : h) * 60 + m; };
    const marks = [];
    if (doors) marks.push({ name: T[l].doors, at: doors });
    marks.push({ name: support ? support.join(', ') : T[l].start, at: start, main: !support });
    if (support) marks.push(expected.set ? { name: e.name, at: expected.set, about: true, main: true } : { name: e.name, text: T[l].later });
    if (expected.end) marks.push({ name: T[l].end, at: expected.end, about: true });
    if (marks.length < 2) return '';
    const cols = marks.slice(0, -1).map((m, i) => {
        const next = marks[i + 1];
        return `minmax(min-content, ${next.at ? min(next.at) - min(m.at) : 90}fr)`;
    });
    return `<ol class="timeline" style="grid-template-columns: ${cols.join(' ')} fit-content(45%)">
			${marks.map((m) => `<li${m.main && expected.end ? ' class="main"' : ''}><span>${esc(m.name)}</span> ${m.at ? (m.about ? '~' : '') + clock(m.at, l) : m.text}</li>`).join('\n\t\t\t')}
		</ol>`;
}
const cap = (s) => s[0].toUpperCase() + s.slice(1);

// Даты: короткие для списков («Mar 6» / «6 mar»), длинные для текста.
function fmt(dates, l, long) {
    const a = D(dates[0]), b = D(dates[dates.length - 1]);
    const mon = (m) => (long ? MONTHS[l][m] : MONTHS[l][m].slice(0, 3));
    const two = dates.length === 2;
    const and = l === 'pt' ? ' e ' : ' & ';
    if (l === 'pt') {
        const of = long ? ' de ' : ' ';
        if (dates.length === 1) return `${a.d}${of}${mon(a.m)}`;
        if (a.m === b.m) return `${a.d}${two ? and : '–'}${b.d}${of}${mon(a.m)}`;
        return `${a.d}${of}${mon(a.m)}${two ? and : ' – '}${b.d}${of}${mon(b.m)}`;
    }
    if (dates.length === 1) return `${mon(a.m)} ${a.d}`;
    if (a.m === b.m) return `${mon(a.m)} ${a.d}${two ? and : '–'}${b.d}`;
    return `${mon(a.m)} ${a.d}${two ? and : ' – '}${mon(b.m)} ${b.d}`;
}
const full = (dates, l) => fmt(dates, l, true) + (l === 'pt' ? ` de ${YEAR}` : `, ${YEAR}`);

// С { ldOnly: true } ничего не пишет, а возвращает разметку событий для главной.
module.exports = function buildPages({ ldOnly = false } = {}) {
    const json = (f) => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
    const venues = json('venues.json');
    const facts = json('facts.json');
    const today = new Date().toISOString().slice(0, 10);

    // --- нормализация: одна запись → одно событие ---------------------------
    function normalize(data, country) {
        return data.map((x) => {
            const fest = x.type === 'festival';
            const v = (x.venue && venues[x.venue]) || {};
            const dates = (fest ? [...new Set(x.concerts.flatMap((c) => c.dates))] : x.dates).slice().sort();
            const f = fest && country === 'PT' ? facts.festivals[x.name] : null;
            const nums = ((fest ? x.pricing : '') || '').match(/€\s*\d+/g);
            const e = {
                fest, dates, country, link: x.link, concerts: x.concerts,
                key: fest ? x.name : x.artist,
                name: f ? f.title : fest ? x.name : x.artist,
                city: x.city || v.city || '', venue: v.name ? v.name + (x.info && x.info.hall ? `, ${x.info.hall}` : '') : '', guide: v, info: x.info || {}, note: x.ticketNote || null, map: x.mapLink || v.mapLink || '',
                price: fest ? (nums ? `€${Math.min(...nums.map((n) => +n.replace(/\D/g, '')))}+` : '') : x.price || '',
                pricing: x.pricing || '',
            };
            e.last = dates[dates.length - 1];
            e.cities = e.city.split(/ & |, /);
            // «Porto & Lisbon» с двумя датами: по одной дате на город
            e.stops = e.cities.length > 1 && e.cities.length === dates.length
                ? e.cities.map((c, i) => ({ city: c, dates: [dates[i]], guide: venues[(x.venues || [])[i]] })) : [{ city: e.city, dates, guide: v }];
            if (country === 'PT') {
                if (f) e.slug = { en: `${f.slug}-${YEAR}`, pt: `${f.slug}-${YEAR}` };
                else if (!fest && facts.artists[x.artist]) {
                    e.fact = facts.artists[x.artist];
                    const where = (l) => (e.cities.length > 1 ? 'portugal' : slugify(cityName(e.city, l)));
                    e.slug = { en: `${slugify(e.name)}-${where('en')}-${YEAR}`, pt: `${slugify(e.name)}-${where('pt')}-${YEAR}` };
                }
            }
            return e;
        }).filter((e) => e.dates[0].startsWith(YEAR));
    }
    const pt = normalize(json('concerts.json'), 'PT');
    const es = normalize(json('concerts-es.json'), 'ES');
    // Событие с точки зрения города: у двухгородних остаётся только его дата
    const inArea = (area) => pt.flatMap((e) => e.stops.filter((s) => area.cities.some((c) => s.city === c))
        .map((s) => ({ ...e, city: s.city, dates: s.dates, last: s.dates[s.dates.length - 1], stops: [s] })))
        .sort((a, b) => (a.dates[0] < b.dates[0] ? -1 : a.dates[0] > b.dates[0] ? 1 : 0));

    const url = (l, slug) => `/${l === 'pt' ? 'pt/' : ''}${slug ? slug + '/' : ''}`;

    // --- JSON-LD ---------------------------------------------------------------
    function ld(e, l) {
        return e.stops.map((s) => {
            const min = (e.price.match(/\d+/) || [])[0];
            const hall = e.venue || (s.guide && s.guide.name) || '';
            const place = [hall, cityName(s.city, l)].filter(Boolean).join(', ');
            const when = full(s.dates, l);
            const lineup = e.fest ? e.concerts.map((c) => c.artist).join(', ') : '';
            const description = (e.fest
                ? (l === 'pt' ? `${e.name}, ${when}, ${place}. Cartaz: ${lineup}.` : `${e.name}, ${when}, ${place}. Line-up: ${lineup}.`)
                : (l === 'pt' ? `${e.name} ao vivo: ${place}, ${when}.` : `${e.name} live at ${place}, ${when}.`)) + (e.fact ? ` ${e.fact[l]}` : '');
            const node = {
                '@type': e.fest ? 'Festival' : 'MusicEvent', name: e.name,
                description, image: [`${SITE}/opengraph.png`], ...(e.slug ? { url: SITE + url(l, e.slug[l]) } : {}),
                startDate: s.dates[0], endDate: s.dates[s.dates.length - 1],
                eventStatus: 'https://schema.org/EventScheduled', eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
                location: { '@type': 'Place', name: hall || cityName(s.city, l), address: { '@type': 'PostalAddress', addressLocality: cityName(s.city, l), addressCountry: e.country } },
                performer: (e.fest ? e.concerts.flatMap((c) => c.artist.replace(/^.*?: /, '').split(', ')) : e.name.split(', ')).map((n) => ({ '@type': 'MusicGroup', name: n })),
                offers: { '@type': 'Offer', url: e.link, availability: `https://schema.org/${e.price === 'Sold out' ? 'SoldOut' : 'InStock'}` },
            };
            if (e.info.start && s.dates.length === 1) { node.startDate = stamp(s.dates[0], e.info.start); if (e.info.doors) node.doorTime = stamp(s.dates[0], e.info.doors); }
            if (min) Object.assign(node.offers, { price: min, priceCurrency: 'EUR' });
            return node;
        });
    }

    if (ldOnly) return pt.filter((e) => e.last >= today).flatMap((e) => ld(e, 'en'));

    // --- очистка прошлой сборки ----------------------------------------------
    for (const d of fs.readdirSync(ROOT, { withFileTypes: true })) {
        if (d.isDirectory() && (/-20\d\d$/.test(d.name) || ['lisbon', 'porto', 'spain', 'pt', ...Object.values(venues).map((v) => v.page)].includes(d.name))) {
            fs.rmSync(path.join(ROOT, d.name), { recursive: true });
        }
    }

    const urls = [];
    const areaMonthSlug = (a, l, m) => `${a.slug[l]}/${slugify(MONTHS[l][m])}-${YEAR}`;

    // --- куски разметки --------------------------------------------------------
    function row(e, l) {
        const name = e.slug ? `<a href="${url(l, e.slug[l])}">${esc(e.name)}</a>` : esc(e.name);
        const price = priceText(e.price, l);
        const city = esc(placeName(e.city, l));
        const lineup = e.fest ? `<p class="support">${e.concerts.map((c) => esc(c.artist)).join(', ')}</p>` : '';
        return `<div class="page-row${e.last < today ? ' past' : ''}">
			<div class="concert-row"><h3>${name}</h3><p class="page-date">${fmt(e.dates, l)}</p></div>
			<div class="concert-row"><p class="concert-city">${city}</p>${price ? `<a href="${esc(e.link)}" target="_blank" rel="noopener" class="price-wrapper ticket-link"><span class="price">${esc(price)}</span><img src="/ticket.svg" alt="" class="ticket-icon"></a>` : `<a href="${esc(e.link)}" target="_blank" rel="noopener" class="price-wrapper ticket-link"><span class="price">${l === 'pt' ? 'Bilhetes' : 'Tickets'}</span><img src="/ticket.svg" alt="" class="ticket-icon"></a>`}</div>
			${lineup}
		</div>`;
    }
    function monthCards(list, l) {
        const groups = new Map();
        list.forEach((e) => { const m = D(e.dates[0]).m; groups.set(m, [...(groups.get(m) || []), e]); });
        return [...groups].map(([m, g]) => `<section class="month-group">
		<h2 class="month-heading">${MONTHS[l][m]}</h2>
		${g.map((e) => row(e, l)).join('\n\t\t')}
	</section>`).join('\n\n\t');
    }
    const nav = (l, alt) => `<nav class="page-nav">
			<a href="${url(l)}">Portugal</a>
			<a href="${url(l, AREAS.lisbon.slug[l])}">${AREAS.lisbon.name[l]}</a>
			<a href="${url(l, AREAS.porto.slug[l])}">Porto</a>
			<a href="${url(l, l === 'pt' ? 'espanha' : 'spain')}">${T[l].spain}</a>
			<a href="${alt}" hreflang="${l === 'pt' ? 'en' : 'pt'}">${T[l].other}</a>
		</nav>`;

    // --- запись страницы ---------------------------------------------------------
    function page(l, slugs, { title, desc, h1, crumbs = [], intro, body, events, index = true }) {
        const self = url(l, slugs[l]);
        const alt = url(l === 'pt' ? 'en' : 'pt', slugs[l === 'pt' ? 'en' : 'pt']);
        const trail = [{ name: T[l].home, href: url(l) }, ...crumbs];
        const graph = { '@context': 'https://schema.org', '@graph': [
            { '@type': 'BreadcrumbList', itemListElement: [...trail, { name: h1, href: self }].map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: SITE + c.href })) },
            ...events.filter((e) => e.last >= today).flatMap((e) => ld(e, l)),
        ] };
        const html = `<!DOCTYPE HTML>
<html lang="${l === 'pt' ? 'pt-PT' : 'en'}">
<head>
	<meta charset="utf-8">
	<meta name="viewport" content="width=device-width, initial-scale=1.0">
	<link rel="stylesheet" href="/main.css">
	<link rel="stylesheet" href="/pages.css">
	<title>${esc(title)}</title>
	<meta name="description" content="${esc(desc)}">${index ? '' : '\n\t<meta name="robots" content="noindex, follow">'}
	<link rel="canonical" href="${SITE}${self}">
	<link rel="alternate" hreflang="en" href="${SITE}${url('en', slugs.en)}">
	<link rel="alternate" hreflang="pt" href="${SITE}${url('pt', slugs.pt)}">
	<link rel="alternate" hreflang="x-default" href="${SITE}${url('en', slugs.en)}">
	<meta property="og:type" content="website">
	<meta property="og:site_name" content="concerts.pt">
	<meta property="og:title" content="${esc(title)}">
	<meta property="og:description" content="${esc(desc)}">
	<meta property="og:url" content="${SITE}${self}">
	<meta property="og:image" content="${SITE}/opengraph.png">
	<meta name="twitter:card" content="summary_large_image">
	<link rel="icon" type="image/png" href="/favicon.png">
	<script type="application/ld+json">${JSON.stringify(graph).replace(/</g, '\\u003c')}</script>
	<script src="/script.js" defer></script>
	<script defer src="/analytics.js"></script>
</head>

<body>

<div class="wrapper">

	<div class="intro-card page-intro">
		<p class="crumbs">${trail.map((c) => `<a href="${c.href}">${esc(c.name)}</a>`).join(' / ')}</p>
		<div class="title">
			<h1>${esc(h1)}</h1>
			<p>${YEAR}</p>
		</div>
		<p class="intro">${esc(intro)}</p>
	</div>

	${body}

	<section class="subscribe">
		<div class="subscribe-copy">
			<h2>${T[l].subTitle}</h2>
			<p>${T[l].sub1}</p>
			<p>${T[l].sub2}</p>
		</div>
		<form class="subscribe-form" novalidate>
			<input type="email" name="email" class="subscribe-input" placeholder="your@email.com" aria-label="Email" autocomplete="email" required>
			<button type="submit" class="subscribe-button">${T[l].subBtn}</button>
			<p class="subscribe-message" role="status" aria-live="polite"></p>
		</form>
	</section>

	<footer>
		${nav(l, alt)}
		<p>${T[l].support} <a href="https://patreon.com/concerts_pt" target="_blank" rel="noopener">Patreon</a></p>
	</footer>

</div>

</body>
</html>
`;
        const dir = path.join(ROOT, self);
        fs.mkdirSync(dir, { recursive: true });
        fs.writeFileSync(path.join(dir, 'index.html'), html);
        if (index) urls.push(self);
    }

    const top = (list, n = 3) => list.filter((e) => e.last >= today).slice(0, 40)
        .sort((a, b) => (b.slug ? 1 : 0) - (a.slug ? 1 : 0)).slice(0, n).map((e) => e.name).join(', ');

    // Площадки со своей страницей
    const halls = Object.values(venues).filter((v) => v.page);
    const venueNav = (l, cities) => {
        const list = halls.filter((v) => cities.includes(v.city));
        return list.length ? `<section class="month-group page-links">
		<h2 class="month-heading">${T[l].venues}</h2>
		<p>${list.map((v) => `<a href="${url(l, v.page)}">${esc(v.name)}</a>`).join(' ')}</p>
	</section>` : '';
    };
    const thereCard = (v, l, link) => (v && v.getThere ? `<section class="month-group page-fact">
		<h2 class="month-heading">${T[l].there}</h2>
		<p>${esc(v.getThere[l])}${v.getHome ? ' ' + esc(v.getHome[l]) : ''}</p>${link && v.page ? `
		<p class="page-more"><a href="${url(l, v.page)}">${T[l].allAt} ${esc(v.name)}</a></p>` : ''}
	</section>` : '');

    for (const l of ['en', 'pt']) {
        const en = l === 'en';

        for (const v of halls) {
            const area = Object.values(AREAS).find((a) => a.cities.includes(v.city));
            const list = pt.flatMap((e) => e.stops.filter((s) => s.guide === v).map((s) => ({ ...e, city: s.city, dates: s.dates, last: s.dates[s.dates.length - 1], stops: [s] })))
                .filter((e) => e.last >= today).sort((a, b) => (a.dates[0] < b.dates[0] ? -1 : 1));
            page(l, { en: v.page, pt: v.page }, {
                title: en ? `${v.name} Concerts ${YEAR}: Dates, Prices and Tickets` : `Concertos ${v.name} ${YEAR}: Datas, Preços e Bilhetes`,
                desc: en ? `Major international concerts at ${v.name}, ${cityName(v.city, l)}, in ${YEAR}: ${top(list)}. Dates, prices, tickets and how to get there.`
                    : `Grandes concertos internacionais em ${YEAR}: ${v.name}, ${cityName(v.city, l)}. ${top(list)}. Datas, preços, bilhetes e como chegar.`,
                h1: v.name, crumbs: [{ name: area.name[l], href: url(l, area.slug[l]) }], intro: v.about[l],
                body: [monthCards(list, l), thereCard(v, l)].filter(Boolean).join('\n\n\t'), events: list, index: list.length > 0,
            });
        }

        // Города и месяцы
        for (const area of Object.values(AREAS)) {
            const all = inArea(area);
            const upcoming = all.filter((e) => e.last >= today);
            const name = area.name[l];
            const byMonth = new Map();
            all.forEach((e) => { const m = D(e.dates[0]).m; byMonth.set(m, [...(byMonth.get(m) || []), e]); });
            const months = [...byMonth].filter(([, g]) => g.length >= 2);
            const live = months.filter(([, g]) => g.some((e) => e.last >= today));
            const monthNav = live.length ? `<section class="month-group page-links">
		<h2 class="month-heading">${T[l].byMonth}</h2>
		<p>${live.map(([m]) => `<a href="${url(l, areaMonthSlug(area, l, m))}">${cap(MONTHS[l][m])}</a>`).join(' ')}</p>
	</section>` : '';

            page(l, area.slug, {
                title: en ? `Concerts in ${name} ${YEAR}: Dates, Prices and Tickets` : `Concertos ${name === 'Porto' ? 'no' : 'em'} ${name} ${YEAR}: Datas, Preços e Bilhetes`,
                desc: en ? `Major international artists playing ${name} in ${YEAR}: ${top(upcoming)} and more. Dates, venues, prices and ticket links.`
                    : `Grandes artistas internacionais ${name === 'Porto' ? 'no' : 'em'} ${name} em ${YEAR}: ${top(upcoming)} e mais. Datas, salas, preços e bilhetes.`,
                h1: en ? `Concerts in ${name}` : `Concertos ${name === 'Porto' ? 'no' : 'em'} ${name}`,
                intro: en ? `A hand-picked list of major international artists playing in and around ${name} this year.`
                    : `Uma lista escolhida à mão dos grandes artistas internacionais que tocam ${name === 'Porto' ? 'no Porto' : 'em Lisboa'} e arredores este ano.`,
                body: [monthCards(upcoming, l), monthNav, venueNav(l, area.cities)].filter(Boolean).join('\n\n\t'), events: upcoming,
            });

            for (const [m, g] of months) {
                const M = MONTHS[l][m];
                const inCity = `${name === 'Porto' ? 'no' : 'em'} ${name}`;
                page(l, { en: areaMonthSlug(area, 'en', m), pt: areaMonthSlug(area, 'pt', m) }, {
                    title: en ? `Concerts in ${name}, ${M} ${YEAR}` : `Concertos ${inCity} em ${M} de ${YEAR}`,
                    desc: en ? `Who's playing ${name} in ${M} ${YEAR}: ${g.map((e) => e.name).slice(0, 5).join(', ')}. Dates, prices and ticket links.`
                        : `Quem toca ${inCity} em ${M} de ${YEAR}: ${g.map((e) => e.name).slice(0, 5).join(', ')}. Datas, preços e bilhetes.`,
                    h1: en ? `${name} in ${M}` : `${name} em ${M}`,
                    crumbs: [{ name, href: url(l, area.slug[l]) }],
                    intro: en ? `Major international artists playing in and around ${name} in ${M} ${YEAR}.` : `Grandes artistas internacionais ${inCity} e arredores em ${M} de ${YEAR}.`,
                    body: monthCards(g, l), events: g, index: g.some((e) => e.last >= today),
                });
            }
        }

        // Испания
        const esUp = es.filter((e) => e.last >= today);
        page(l, { en: 'spain', pt: 'espanha' }, {
            title: en ? `Concerts in Spain ${YEAR}: Madrid, Barcelona and Beyond` : `Concertos em Espanha ${YEAR}: Madrid, Barcelona e Mais`,
            desc: en ? `Major international artists and festivals in Spain in ${YEAR}: Madrid, Barcelona, Valencia, Sevilla, Bilbao. Dates and ticket links in one place.`
                : `Grandes artistas internacionais e festivais em Espanha em ${YEAR}: Madrid, Barcelona, Valência, Sevilha, Bilbau. Datas e bilhetes num só sítio.`,
            h1: en ? 'Concerts in Spain' : 'Concertos em Espanha',
            intro: en ? 'A hand-picked list of major international artists and festivals in Spain this year.' : 'Uma lista escolhida à mão dos grandes artistas internacionais e festivais em Espanha este ano.',
            body: monthCards(esUp, l), events: esUp,
        });

        // Артисты и фестивали
        for (const e of pt.filter((x) => x.slug)) {
            const past = e.last < today;
            const place = placeName(e.city, l);
            const multi = e.stops.length > 1;
            const area = Object.values(AREAS).find((a) => a.cities.includes(e.city));
            const inn = e.city === 'Porto' ? 'no' : e.city === 'Figueira da Foz' ? 'na' : 'em';
            const where = multi ? (en ? 'Portugal' : 'Portugal') : place;
            const when = full(e.dates, l);
            const price = priceText(e.price, l);
            const sold = e.price === 'Sold out';
            const cell = (k, v) => `<div class="fact"><dt>${k}</dt><dd>${v}</dd></div>`;
            const whereHtml = (city) => { const t = esc([e.venue, cityName(city, l)].filter(Boolean).join(', ')); return e.map ? `<a href="${esc(e.map)}" target="_blank" rel="noopener">${t}</a>` : t; };
            const rows = [
                ...(multi ? e.stops.map((s) => cell(esc(cityName(s.city, l)), esc(full(s.dates, l)) + (s.guide ? `<br>${esc(s.guide.name)}` : '')))
                    : [cell(e.dates.length > 1 ? T[l].dates : T[l].date, esc(when)), cell(T[l].place, whereHtml(e.city))]),
                e.fact && e.fact[en ? 'lastEn' : 'lastPt'] ? cell(T[l].last, esc(e.fact[en ? 'lastEn' : 'lastPt'])) : '',
            ].filter(Boolean).join('\n\t\t\t');
            const evening = timeline(e, l);
            const label = `${T[l].tickets}${price ? ` <span>${esc(price)}</span>` : ''}`;
            const button = past ? '' : sold ? `<p class="page-button sold">${T[l].soldOut}</p>` : `<a class="page-button" href="${esc(e.link)}" target="_blank" rel="noopener">${label}</a>`;
            const lineup = e.fest ? `<section class="month-group">
		<h2 class="month-heading">${T[l].lineup}</h2>
		${e.concerts.map((c) => `<div class="page-row"><div class="concert-row"><h3>${esc(c.artist)}</h3><p class="page-date">${fmt(c.dates, l)}</p></div>${(c.support || []).length ? `<p class="support">${c.support.map(esc).join(', ')}</p>` : ''}</div>`).join('\n\t\t')}
	</section>` : '';
            const fact = e.fact ? `<section class="month-group page-fact">
		<h2 class="month-heading">${T[l].know}</h2>
		<p>${esc(e.fact[l])}</p>
	</section>` : '';
            const noteDay = e.note && `${fmt([e.note.checked], l, true)}`;
            const small = past ? [] : [
                e.fest && e.pricing ? `${esc(festPricing(e.pricing, l))}.` : '',
                e.note ? `${esc(e.note[l])} ${T[l].checked} ${noteDay}.` : '',
                e.info.age ? `${T[l].ages(e.info.age)}.` : '',
            ].filter(Boolean);
            const note = small.length ? `<p class="page-note">${small.join(' ')}</p>` : '';
            const t0 = Date.parse(e.dates[0]);
            const near = pt.filter((x) => x !== e && x.last >= today).sort((a, b) => Math.abs(Date.parse(a.dates[0]) - t0) - Math.abs(Date.parse(b.dates[0]) - t0)).slice(0, 4).sort((a, b) => (a.dates[0] < b.dates[0] ? -1 : 1));
            const also = `<section class="month-group">
		<h2 class="month-heading">${T[l].also}</h2>
		${near.map((x) => row(x, l)).join('\n\t\t')}
	</section>`;
            const artists = e.fest ? e.concerts.map((c) => c.artist).join(', ') : '';
            const venueEn = e.venue ? ` at ${e.venue}` : '';
            const venuePt = e.venue ? ` (${e.venue})` : '';
            const status = past ? ' ' + T[l].past : sold ? (en ? ' Tickets are sold out.' : ' Os bilhetes estão esgotados.') : '';
            page(l, e.slug, {
                title: e.fest ? (en ? `${e.name} ${YEAR}: Line-up, Dates and Tickets` : `${e.name} ${YEAR}: Cartaz, Datas e Bilhetes`)
                    : (en ? `${e.name} in ${where} ${YEAR}: ` : `${e.name} ${multi ? 'em' : inn} ${where} ${YEAR}: `) + (e.note ? e.note.title[l] : sold ? (en ? 'Sold Out, Date and Venue' : 'Bilhetes Esgotados, Data e Local') : en ? 'Date, Venue and Tickets' : 'Data, Local e Bilhetes'),
                desc: e.fest ? (en ? `${e.name}, ${when}, ${place}. Line-up so far: ${artists}. Prices and tickets.` : `${e.name}, ${when}, ${place}. Cartaz até agora: ${artists}. Preços e bilhetes.`)
                    : (en ? `${e.name} live in ${place}, ${when}${venueEn}.${sold ? ' Sold out.' : price ? ` Tickets ${price}.` : ''} Dates, venue and ticket link.`
                        : `${e.name} ${multi ? 'em' : inn} ${place}, ${when}${venuePt}.${sold ? ' Esgotado.' : price ? ` Bilhetes ${price}.` : ''} Data, local e link para bilhetes.`),
                h1: e.fest ? e.name : (en ? `${e.name} in ${where}` : `${e.name} ${multi ? 'em' : inn} ${where}`),
                crumbs: area ? [{ name: area.name[l], href: url(l, area.slug[l]) }] : [],
                intro: (e.fest ? (en ? `${e.name} runs ${when} in ${place}.` : `${e.name}: ${when}, ${place}.`)
                    : (en ? `${e.name} live in ${place}: ${when}${venueEn}.` : `${e.name} ${multi ? 'em' : inn} ${place}: ${when}${venuePt}.`)) + status,
                body: `<section class="month-group page-facts">
		<dl>
			${rows}
		</dl>
		${[evening, button, note].filter(Boolean).join('\n\t\t')}
	</section>

	${[lineup, thereCard(multi ? null : e.guide, l, true), fact, also].filter(Boolean).join('\n\n\t')}`,
                events: [e], index: true,
            });
        }
    }

    // --- португальская главная: та же index.html с переводом ------------------
    let home = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
    const swap = (a, b) => { if (!home.includes(a)) throw new Error('build-pages: в index.html не найдено: ' + a); home = home.split(a).join(b); };
    const between = (a, b, s) => { const i = home.indexOf(a), j = home.indexOf(b, i); if (i < 0 || j < 0) throw new Error('build-pages: в index.html не найдено: ' + a); home = home.slice(0, i) + s + home.slice(j + b.length); };
    const tPt = `Concertos em Portugal ${YEAR}: Lisboa, Porto e Mais`;
    const dPt = `Lista escolhida à mão dos grandes artistas internacionais em Portugal em ${YEAR}: Lisboa, Porto e mais. Datas, salas, preços e bilhetes num só sítio.`;
    swap('<html lang="en">', '<html lang="pt-PT">');
    between('<title>', '</title>', `<title>${tPt}</title>`);
    for (const k of ['name="description"', 'property="og:description"', 'name="twitter:description"']) between(`<meta ${k}`, '>', `<meta ${k} content="${dPt}">`);
    for (const k of ['property="og:title"', 'name="twitter:title"']) between(`<meta ${k}`, '>', `<meta ${k} content="${tPt}">`);
    swap('<link rel="canonical" href="https://concerts.pt/">', '<link rel="canonical" href="https://concerts.pt/pt/">');
    between('<meta property="og:url"', '>', '<meta property="og:url" content="https://concerts.pt/pt/">');
    swap('<h1>Concerts in Portugal</h1>', '<h1>Concertos em Portugal</h1>');
    between('<p class="intro">', '</p>', '<p class="intro">Nos agregadores é&nbsp;fácil perder um&nbsp;grande concerto. Por isso, aqui está uma lista escolhida à&nbsp;mão dos&nbsp;grandes artistas internacionais que tocam em&nbsp;Portugal este ano, tudo num&nbsp;só&nbsp;sítio.</p>');
    between('<div class="subscribe-copy">', '</div>', `<div class="subscribe-copy">\n\t\t\t<h2>${T.pt.subTitle}</h2>\n\t\t\t<p>${T.pt.sub1}</p>\n\t\t\t<p>${T.pt.sub2}</p>\n\t\t</div>`);
    swap('>Subscribe</button>', `>${T.pt.subBtn}</button>`);
    swap('Support us on', T.pt.support);
    between('<nav class="page-nav">', '</nav>', nav('pt', '/').replace(/<a href="\/pt\/">Portugal<\/a>\s*/, ''));
    // JSON-LD и статический список дублируют английскую версию: имена и даты те же
    between('<ul class="prerender-list">', '</ul>', `<ul class="prerender-list">\n${pt.filter((e) => e.last >= today).map((e) => `\t\t<li class="prerender-item">${e.slug ? `<a href="${url('pt', e.slug.pt)}">${esc(e.name)}</a>` : esc(e.name)}, ${esc(placeName(e.city, 'pt'))} (${fmt(e.dates, 'pt')})</li>`).join('\n')}\n\t</ul>`);
    fs.writeFileSync(path.join(ROOT, 'pt', 'index.html'), home);
    urls.push('/pt/');

    // Адреса страниц для ссылок «More» на главной: «имя|первая дата» → адрес
    const map = {};
    pt.filter((e) => e.slug).forEach((e) => { map[`${e.key}|${e.dates[0]}`] = { en: url('en', e.slug.en), pt: url('pt', e.slug.pt) }; });
    fs.writeFileSync(path.join(ROOT, 'pages.json'), JSON.stringify(map));

    return urls;
};

function festPricing(p, l) {
    return l === 'pt' ? p.replace(/(\d+) days?/g, (_, n) => `${n} dia${n === '1' ? '' : 's'}`) : p;
}
