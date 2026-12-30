// «I'm going». Выбор хранит браузер: на странице концерта нажатая кнопка, на главной
// обратный отсчёт. Адрес для письма накануне уходит на сервер (netlify/functions/going.mjs),
// здесь остаётся только ключ, чтобы письмо можно было отменить.
import { load, save } from './store.js';
import { LANG, UI } from './ui.js';

const API = '/.netlify/functions/going';
const now = new Date();
const today = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
const daysTo = (date) => Math.round((Date.parse(date) - Date.parse(today)) / 864e5);
// Письма уходят накануне в 17:00 UTC, позже просить поздно
const inTime = (date) => Date.now() < Date.parse(`${date}T00:00:00Z`) - 7.25 * 36e5;

const all = () => Object.fromEntries(Object.entries(load('going') || {}).filter(([, x]) => (x.last || x.date) >= today));
const put = (id, value) => {
    const list = all();
    if (value) list[id] = value; else delete list[id];
    save('going', list);
};
const call = (method, body) => fetch(API, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
    .then((res) => { if (!res.ok) throw new Error(res.status); return res.json(); });

// Главная: «You're going» над списком
const first = document.querySelector('.fresh') || document.getElementById('concerts');
const mine = Object.values(all()).sort((a, b) => a.date.localeCompare(b.date));
if (!document.querySelector('.page-back') && first && mine.length) {
    const card = document.createElement('section');
    card.className = 'month-group going-home';
    card.innerHTML = `<h2 class="month-heading">${UI.yours}</h2>`;
    mine.forEach((x) => {
        const n = Math.max(0, daysTo(x.date));
        const row = document.createElement('a');
        row.className = 'concert-row';
        row.href = x.url[LANG];
        row.append(...[x.name, n > 1 ? UI.inDays(n) : n ? UI.tomorrow : UI.today].map((text) => Object.assign(document.createElement('span'), { textContent: text })));
        card.append(row);
    });
    first.before(card);
}

// Страница концерта
const button = document.querySelector('[data-going]');
if (button) {
    const { id, name, url, nights, last } = JSON.parse(button.dataset.going);
    const card = document.querySelector('.going-card');
    const form = card.querySelector('form');
    const message = card.querySelector('.subscribe-message');
    const radios = [...card.querySelectorAll('[name=night]')];
    const left = nights.filter((d) => d >= today);
    radios.filter((r) => !left.includes(r.value)).forEach((r) => r.closest('label').remove());

    const draw = () => {
        const x = all()[id];
        button.setAttribute('aria-pressed', String(Boolean(x)));
        radios.forEach((r) => { r.checked = Boolean(x) && r.value === x.date; });
        const ask = Boolean(x) && inTime(x.date);
        form.hidden = !ask || Boolean(x.key);
        const text = form.previousElementSibling;
        text.hidden = form.hidden;
        message.textContent = x && x.key ? UI.mailSet : '';
        message.classList.toggle('success', Boolean(x && x.key));
        card.hidden = !x || (!ask && !x.key && left.length < 2);
    };
    // Письмо уже попросили, а планы изменились: отменяем на сервере
    const cancel = (key) => { if (key) call('DELETE', { key }).catch(() => {}); };

    button.addEventListener('click', () => {
        const x = all()[id];
        if (x) cancel(x.key);
        put(id, x ? null : { name, url, date: left[0], last });
        draw();
    });
    radios.forEach((r) => r.addEventListener('change', () => {
        const x = all()[id];
        cancel(x.key);
        put(id, { name, url, date: r.value, last });
        draw();
    }));
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const input = form.querySelector('input');
        const send = form.querySelector('button');
        const email = input.value.trim();
        if (!email || !input.checkValidity()) { message.textContent = UI.badEmail; input.focus(); return; }
        const { date } = all()[id] || { date: left[0] };
        send.disabled = true;
        message.textContent = UI.saving;
        try {
            const { key } = await call('POST', { email, id, date, lang: LANG });
            put(id, { name, url, date, last, key });
            form.reset();
            draw();
        } catch { message.textContent = UI.fail; }
        send.disabled = false;
    });

    if (left.length) { button.hidden = false; draw(); }
}
