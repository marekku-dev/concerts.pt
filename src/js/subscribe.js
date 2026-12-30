import { UI } from './ui.js';

// Подписка на рассылку.
// Локально (localhost) форма стучится в newsletter/server.js на порту 3000.
// На проде (Netlify) — в serverless-функцию. И там, и там API-ключ Brevo
// живёт только на сервере, в браузер не попадает.
const IS_LOCAL = ['localhost', '127.0.0.1'].includes(location.hostname);
const SUBSCRIBE_ENDPOINT = IS_LOCAL
    ? 'http://localhost:3000/subscribe'
    : '/.netlify/functions/subscribe';

function initSubscribeForm() {
    const form = document.querySelector('.subscribe .subscribe-form');
    if (!form) return;

    const input = form.querySelector('.subscribe-input');
    const button = form.querySelector('.subscribe-button');
    const message = form.querySelector('.subscribe-message');

    function setMessage(text, type) {
        message.textContent = text;
        message.classList.remove('success', 'error');
        if (type) message.classList.add(type);
    }

    form.addEventListener('submit', async (e) => {
        e.preventDefault();

        const email = input.value.trim();
        if (!email || !input.checkValidity()) {
            setMessage(UI.badEmail, 'error');
            input.focus();
            return;
        }

        button.disabled = true;
        setMessage(UI.sending, null);

        try {
            const res = await fetch(SUBSCRIBE_ENDPOINT, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
                body: JSON.stringify({ email })
            });
            if (!res.ok) throw new Error('Request failed');

            form.reset();
            setMessage(UI.done, 'success');
            button.disabled = false;
        } catch (err) {
            setMessage(UI.fail, 'error');
            button.disabled = false;
        }
    });
}

// Модуль выполняется, когда страница уже разобрана
initSubscribeForm();
