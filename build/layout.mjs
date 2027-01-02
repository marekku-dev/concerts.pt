// Каркас страницы: <head>, шапка, подписка, подвал
import { typoHTML, whole } from './typograph.mjs';
import { AREAS, SITE, today, write } from './config.mjs';
import { T } from './strings.mjs';
import { jsonLd } from './events.mjs';
import { ogPage } from './og.mjs';
import { remember } from './addresses.mjs';
import { esc, url } from './util.mjs';

// Адреса для sitemap, пополняются при записи страниц
export const urls = [];

const nav = (l, home) => `<nav class="page-nav">
			${home ? '' : `<a href="${url(l)}">Portugal</a>
			`}<a href="${url(l, AREAS.lisbon.slug[l])}">${AREAS.lisbon.name[l]}</a>
			<a href="${url(l, AREAS.porto.slug[l])}">Porto</a>
			<a href="${url(l, l === 'pt' ? 'espanha' : 'spain')}">${T[l].spain}</a>
		</nav>`;

// Переключатель en/pt справа вверху ведёт на эту же страницу на другом языке
const langs = (l, alt) => `<div class="langs">${['en', 'pt'].map((x) => (x === l ? `<span aria-current="true">${x}</span>` : `<a href="${alt}" hreflang="${x}" lang="${x}" aria-label="${T[l].other}">${x}</a>`)).join('')}</div>`;

// Тема: что выбрал человек, а пока не выбирал — как в его системе. Стоит в <head>, чтобы страница не мигала
const THEME = "(()=>{let t;try{t=localStorage.getItem('theme')}catch{}document.documentElement.dataset.theme=t||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light')})()";
const theme = (l) => `<button class="theme" type="button" aria-label="${T[l].dark}"><svg class="moon" width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round" aria-hidden="true"><path d="M12.6 8.6A6 6 0 0 1 5.4 1.4a6 6 0 1 0 7.2 7.2Z"/></svg><svg class="sun" width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" aria-hidden="true"><circle cx="7" cy="7" r="2.6"/><path d="M7 .8v1.4M7 11.8v1.4M.8 7h1.4M11.8 7h1.4M2.6 2.6l1 1M10.4 10.4l1 1M2.6 11.4l1-1M10.4 3.6l1-1"/></svg></button>`;

// Переключатель городов на главной и на страницах городов. При прокрутке прилипает к верху.
// Обычные ссылки: у каждого города свой адрес
const cities = (l, city) => `<nav class="cities" aria-label="${l === 'pt' ? 'Cidade' : 'City'}">${[
    ['all', l === 'pt' ? 'Todos' : 'All', url(l)], ['lisbon', AREAS.lisbon.name[l], url(l, AREAS.lisbon.slug[l])], ['porto', AREAS.porto.name[l], url(l, AREAS.porto.slug[l])],
].map(([id, name, href]) => (id === city ? `<span aria-current="page">${name}</span>` : `<a href="${href}">${name}</a>`)).join('')}</nav>`;

export function page(l, slugs, { title, social = title, desc, socialDesc = desc, h1, act = '', crumbs = [], intro, more, tour, under, look, facts, body, events, graph: extra = [], index = true, image, picture, city }) {
    const self = url(l, slugs[l]);
    const alt = url(l === 'pt' ? 'en' : 'pt', slugs[l === 'pt' ? 'en' : 'pt']);
    if (l === 'en') remember(slugs, act, crumbs.length ? crumbs[crumbs.length - 1].href.replace(/^\/|\/$/g, '') : '');
    const home = !slugs[l]; // на главной нет «назад», а в меню нет ссылки на саму себя
    const trail = [{ name: T[l].home, href: url(l) }, ...crumbs];
    const graph = { '@context': 'https://schema.org', '@graph': [
        ...(home ? [] : [{ '@type': 'BreadcrumbList', itemListElement: [...trail, { name: h1, href: self }].map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: SITE + c.href })) }]),
        ...extra,
        ...events.filter((e) => e.last >= today).flatMap((e) => jsonLd(e, l)),
    ] };
    const html = `<!DOCTYPE HTML>
<html lang="${l === 'pt' ? 'pt-PT' : 'en'}">
<head>
	<meta charset="utf-8">
	<meta name="viewport" content="width=device-width, initial-scale=1.0">
	<link rel="preload" href="/fonts/funnel-display.woff2" as="font" type="font/woff2" crossorigin>
	<link rel="stylesheet" href="/css/site.css">
	<script>${THEME}</script>
	<title>${esc(title)}</title>
	<meta name="description" content="${esc(desc)}">${index ? '' : '\n\t<meta name="robots" content="noindex, follow">'}
	<link rel="canonical" href="${SITE}${self}">
	<link rel="alternate" hreflang="en" href="${SITE}${url('en', slugs.en)}">
	<link rel="alternate" hreflang="pt" href="${SITE}${url('pt', slugs.pt)}">
	<link rel="alternate" hreflang="x-default" href="${SITE}${url('en', slugs.en)}">
	<meta property="og:type" content="website">
	<meta property="og:site_name" content="concerts.pt">
	<meta property="og:title" content="${esc(social)}">
	<meta property="og:description" content="${esc(socialDesc)}">
	<meta property="og:url" content="${SITE}${self}">
	<meta property="og:image" content="${image || ogPage(l, slugs[l], h1, picture)}">
	<meta property="og:image:width" content="1200">
	<meta property="og:image:height" content="630">
	<meta name="twitter:card" content="summary_large_image">
	<link rel="icon" type="image/png" href="/favicon.png">
	<script type="application/ld+json">${JSON.stringify(graph).replace(/</g, '\\u003c')}</script>
	<script type="module" src="/js/cards.js"></script>
	<script type="module" src="/js/theme.js"></script>
	<script type="module" src="/js/subscribe.js"></script>
	<script defer src="/js/analytics.js"></script>
</head>

<body${home || facts ? ` class="${home ? 'home' : 'event'}"` : ''}>

<div class="wrapper">

	<nav class="page-back">
		${home ? '' : `<a href="${url(l)}"><svg width="12" height="10" viewBox="0 0 12 10" fill="none" stroke="currentColor" stroke-width="1.2" aria-hidden="true"><path d="M5 1 1 5l4 4M1 5h11"/></svg>${T[l].allConcerts}</a>
		`}<div class="page-tools">${theme(l)}${langs(l, alt)}</div>
	</nav>

	<div class="intro-card${facts ? ' page-top' : city ? ' with-cities' : ' page-intro'}${look ? ` mesh ${look.text}" style="--base: ${look.base}; --mesh: url(/img/mesh/${look.file}.webp)` : ''}">
		<h1>${esc(act ? h1.replace(act, whole(act)) : h1)}</h1>${tour ? `
		<p class="tour">${esc(tour)}</p>` : ''}${under ? `
		<p class="tour">${under}</p>` : ''}${intro ? `
		<p class="intro">${esc(intro)}</p>` : ''}${more ? `
		<p class="page-more">${more}</p>` : ''}${facts ? `
		<div class="page-facts">
		${facts}
		</div>` : ''}
	</div>${city ? `

	${cities(l, city)}` : ''}

	${body}

	<section class="subscribe">
		<div class="subscribe-copy">
			<h2>${T[l].subTitle}</h2>
			<p>${T[l].sub1}</p>
			<p>${T[l].sub2}</p>
		</div>
		<form class="subscribe-form" novalidate>
			<input type="email" name="email" class="subscribe-input" placeholder="${l === 'pt' ? 'o-seu@email.com' : 'your@email.com'}" aria-label="Email" autocomplete="email" required>
			<button type="submit" class="subscribe-button">${T[l].subBtn}</button>
			<p class="subscribe-message" role="status" aria-live="polite"></p>
		</form>
	</section>

	<footer>
		${nav(l, home)}
		<p>${T[l].support} <a href="https://patreon.com/concerts_pt" target="_blank" rel="noopener">Patreon</a></p>
	</footer>

</div>

</body>
</html>
`;
    write(`${self}index.html`, typoHTML(html, l));
    if (index) urls.push(self);
}
