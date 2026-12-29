// Главная на двух языках из шаблона src/index.html
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, SITE, YEAR, today, write } from './config.mjs';
import { T } from './strings.mjs';
import { jsonLd, pt, trips } from './events.mjs';
import { nav, urls } from './layout.mjs';
import { formatDates, placeName } from '../src/shared/format.js';
import { ogPage } from './og.mjs';
import { esc, url } from './util.mjs';

const upcoming = pt.filter((e) => e.last >= today);

// Разметка всех предстоящих событий для Google
function graph() {
    const events = upcoming.flatMap((e) => jsonLd(e, 'en'));
    const name = `Concerts in Portugal ${YEAR}`;
    return `<script type="application/ld+json">${JSON.stringify({
        '@context': 'https://schema.org',
        '@graph': [
            { '@type': 'WebSite', name, url: `${SITE}/` },
            {
                '@type': 'ItemList', name, numberOfItems: events.length,
                itemListElement: events.map((item, i) => ({ '@type': 'ListItem', position: i + 1, item })),
            },
        ],
    }).replace(/</g, '\\u003c')}</script>`;
}

// Список для поисковиков и для тех, у кого не работает JavaScript.
// В браузере home.js заменяет его интерактивным.
const list = (l) => `<div id="concerts">
	<ul class="prerender-list">
${upcoming.map((e) => `		<li class="prerender-item">${e.slug ? `<a href="${url(l, e.slug[l])}">${esc(e.name)}</a>` : esc(e.name)}, ${esc(placeName(e.city, l))} (${formatDates(e.dates, l)})</li>`).join('\n')}
	</ul>
	</div>`;

// Замены, которые падают с ошибкой, если в шаблоне нет нужного места
const swap = (html, a, b) => {
    if (!html.includes(a)) throw new Error(`src/index.html: не найдено «${a}»`);
    return html.split(a).join(b);
};
const between = (html, a, b, text) => {
    const i = html.indexOf(a);
    const j = html.indexOf(b, i);
    if (i < 0 || j < 0) throw new Error(`src/index.html: не найдено «${a}»`);
    return html.slice(0, i) + text + html.slice(j + b.length);
};

function translate(html) {
    const title = `Concertos em Portugal ${YEAR}: Lisboa, Porto e Mais`;
    const desc = `Lista escolhida à mão dos grandes artistas internacionais em Portugal em ${YEAR}: Lisboa, Porto e mais. Datas, salas, preços e bilhetes num só sítio.`;
    html = swap(html, '<html lang="en">', '<html lang="pt-PT">');
    html = between(html, '<title>', '</title>', `<title>${title}</title>`);
    for (const k of ['name="description"', 'property="og:description"', 'name="twitter:description"']) html = between(html, `<meta ${k}`, '>', `<meta ${k} content="${desc}">`);
    for (const k of ['property="og:title"', 'name="twitter:title"']) html = between(html, `<meta ${k}`, '>', `<meta ${k} content="${title}">`);
    html = swap(html, `<link rel="canonical" href="${SITE}/">`, `<link rel="canonical" href="${SITE}/pt/">`);
    html = between(html, '<meta property="og:url"', '>', `<meta property="og:url" content="${SITE}/pt/">`);
    html = swap(html, '<h1>Concerts in Portugal</h1>', '<h1>Concertos em Portugal</h1>');
    html = between(html, '<p class="intro">', '</p>', '<p class="intro">Nos agregadores é&nbsp;fácil perder um&nbsp;grande concerto. Por isso, aqui está uma lista escolhida à&nbsp;mão dos&nbsp;grandes artistas internacionais que tocam em&nbsp;Portugal este ano, tudo num&nbsp;só&nbsp;sítio.</p>');
    html = between(html, '<div class="subscribe-copy">', '</div>', `<div class="subscribe-copy">\n\t\t\t<h2>${T.pt.subTitle}</h2>\n\t\t\t<p>${T.pt.sub1}</p>\n\t\t\t<p>${T.pt.sub2}</p>\n\t\t</div>`);
    html = swap(html, '>Subscribe</button>', `>${T.pt.subBtn}</button>`);
    html = swap(html, 'Support us on', T.pt.support);
    return between(html, '<nav class="page-nav">', '</nav>', nav('pt', '/').replace(/<a href="\/pt\/">Portugal<\/a>\s*/, ''));
}

export function homePages() {
    const template = swap(fs.readFileSync(path.join(ROOT, 'src/index.html'), 'utf8'), '<!-- SEO:JSONLD -->', graph());
    const picture = (html, l) => swap(html, `${SITE}/opengraph.png`, ogPage(l, '', l === 'pt' ? 'Concertos em Portugal' : 'Concerts in Portugal'));
    const fill = (html, l) => picture(between(html, '<!-- SEO:PRERENDER:START -->', '<!-- SEO:PRERENDER:END -->', list(l)), l);
    write('index.html', fill(template, 'en'));
    write('pt/index.html', fill(translate(template), 'pt'));
    urls.push('/pt/');

    write('data/trips.json', JSON.stringify(trips.map((e) => ({
        artist: e.name, dates: e.dates, city: e.city, price: e.price, link: e.link,
        ...(e.slug ? { page: { en: url('en', e.slug.en), pt: url('pt', e.slug.pt) } } : {}),
    }))));

    // Адреса страниц для ссылок «more»: «имя|первая дата» → адрес
    write('data/pages.json', JSON.stringify(Object.fromEntries(pt.filter((e) => e.slug)
        .map((e) => [`${e.key}|${e.dates[0]}`, { en: url('en', e.slug.en), pt: url('pt', e.slug.pt) }]))));
}
