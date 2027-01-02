// Cloudflare Web Analytics: считает просмотры без cookies, поэтому работает сразу,
// не дожидаясь ответа в баннере. Только на самом сайте, локальные просмотры не считаем.
// Черновики (/draft/…) не считаем и на самом сайте.
const IS_DRAFT = /^\/(pt\/)?draft\//.test(location.pathname);
const ON_SITE = /^(www\.)?concerts\.pt$/.test(location.hostname) && !IS_DRAFT;
if (ON_SITE) {
    const s = document.createElement('script');
    s.type = 'module';
    s.src = 'https://static.cloudflareinsights.com/beacon.min.js';
    s.dataset.cfBeacon = '{"token": "4c4f789b4e464484a57571581cbc80df"}';
    document.head.appendChild(s);
}

// Google Analytics 4. До согласия ничего не загружается и cookies не ставятся.
// Выбор хранится в localStorage; поменять его можно ссылкой «Cookies» внизу.
(() => {
    const GA_ID = 'G-911YSN3KRD';
    const KEY = 'cookie-consent';
    const isPt = document.documentElement.lang.startsWith('pt');
    const text = isPt
        ? { label: 'Cookies', body: 'Podemos usar cookies do Google Analytics para perceber que concertos interessam?', more: 'Como a Google usa os dados', yes: 'Aceitar', no: 'Recusar' }
        : { label: 'Cookies', body: 'Can we use Google Analytics cookies to see which concerts people care about?', more: 'How Google uses data', yes: 'Accept', no: 'Decline' };

    let choice = null;
    try { choice = localStorage.getItem(KEY); } catch (_) { /* приватный режим */ }
    let loaded = false;

    window.dataLayer = window.dataLayer || [];
    function gtag() { window.dataLayer.push(arguments); }

    function load() {
        window[`ga-disable-${GA_ID}`] = false;
        if (loaded || !ON_SITE) return; // черновики и localhost не считаем
        loaded = true;
        gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'granted' });
        gtag('js', new Date());
        gtag('config', GA_ID);
        const s = document.createElement('script');
        s.async = true;
        s.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`;
        document.head.appendChild(s);
    }

    // Отказ после согласия: выключаем счётчик и стираем его cookies
    function stop() {
        window[`ga-disable-${GA_ID}`] = true;
        const root = location.hostname.split('.').slice(-2).join('.');
        document.cookie.split('; ').map((c) => c.split('=')[0]).filter((n) => n.startsWith('_ga')).forEach((n) => {
            for (const d of ['', `; domain=${location.hostname}`, `; domain=.${root}`]) {
                document.cookie = `${n}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/${d}`;
            }
        });
    }

    function showBanner() {
        if (document.querySelector('.cookie-banner')) return;
        const el = document.createElement('section');
        el.className = 'cookie-banner';
        el.setAttribute('aria-label', text.label);
        el.innerHTML = `
            <p>${text.body} <a href="https://policies.google.com/technologies/partner-sites" target="_blank" rel="noopener">${text.more}</a></p>
            <div class="cookie-actions">
                <button type="button" data-choice="no">${text.no}</button>
                <button type="button" data-choice="yes">${text.yes}</button>
            </div>`;
        el.addEventListener('click', (e) => {
            const picked = e.target.dataset.choice;
            if (!picked) return;
            choice = picked;
            try { localStorage.setItem(KEY, picked); } catch (_) { /* спросим в другой раз */ }
            if (picked === 'yes') load(); else stop();
            el.remove();
        });
        document.body.appendChild(el);
    }

    // Клики по билетам: какой концерт и какой продавец
    document.addEventListener('click', (e) => {
        const link = e.target.closest('.ticket-link, a.page-button');
        if (!link || !loaded || choice !== 'yes') return;
        const card = link.closest('.concert, .festival-block');
        // В карточках «Also in Spain» заголовок — город, артист в заголовке страницы
        const title = (card && !card.closest('.page-spain') && card.querySelector('h3')) || document.querySelector('h1');
        const name = title.querySelector('a') || title;
        gtag('event', 'ticket_click', {
            concert: (name.firstChild ? name.firstChild.textContent : '').replace(/\u00a0/g, ' ').replace(/’/g, "'").trim(),
            seller: new URL(link.href).hostname.replace(/^www\./, ''),
        });
    });

    const nav = document.querySelector('.page-nav');
    if (nav) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'cookie-settings';
        b.textContent = text.label;
        b.addEventListener('click', showBanner);
        nav.appendChild(b);
    }

    if (choice === 'yes') load();
    else if (choice !== 'no' && !IS_DRAFT) showBanner();
})();
