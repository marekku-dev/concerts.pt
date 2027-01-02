// Подписка: форма на сайте шлёт сюда { email }, отсюда контакт уходит в Brevo.
// Ключ — переменная BREVO_API_KEY в Netlify, в браузер он не попадает.
// Локально работает через npm run dev, если запустить его с BREVO_API_KEY.
const { api, env } = require('../../newsletter/brevo');

const answer = (statusCode, body) => ({ statusCode, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

exports.handler = async (event) => {
    if (event.httpMethod !== 'POST') return answer(405, { error: 'Method not allowed' });
    let email;
    try { ({ email } = JSON.parse(event.body || '{}')); } catch { return answer(400, { error: 'Invalid JSON' }); }
    if (typeof email !== 'string' || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return answer(400, { error: 'Invalid email' });
    try {
        await api('POST', '/contacts', { email, updateEnabled: true, listIds: [Number(env('BREVO_LIST_ID', '2'))] });
        return answer(200, { ok: true });
    } catch (e) {
        // Уже подписан — для человека это тоже успех
        if (e.message.includes('duplicate_parameter')) return answer(200, { ok: true });
        console.error(e.message);
        return answer(502, { error: 'Brevo request failed' });
    }
};
