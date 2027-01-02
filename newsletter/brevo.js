/*
 * Brevo для функций Netlify. Создаёт только черновики: отправляет их Марк сам.
 *
 * Переменные окружения (Netlify → Environment variables):
 *   BREVO_API_KEY  — обязательно
 *   BREVO_LIST_ID  — список подписчиков, по умолчанию 2
 *   SENDER_NAME, SENDER_EMAIL — отправитель, по умолчанию Concerts in Portugal <info@concerts.pt>
 */
const fs = require('fs');
const path = require('path');

const env = (name, fallback = '') => (process.env[name] || fallback).trim();

async function api(method, route, body) {
    if (!env('BREVO_API_KEY')) throw new Error('BREVO_API_KEY missing');
    const res = await fetch(`https://api.brevo.com/v3${route}`, {
        method,
        headers: { 'api-key': env('BREVO_API_KEY'), 'Content-Type': 'application/json', Accept: 'application/json' },
        body: body && JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(`Brevo ${method} ${route.split('?')[0]}: ${res.status} ${JSON.stringify(data)}`);
    return data;
}

// Названия последних ста кампаний, в любом состоянии
const campaignNames = async () => ((await api('GET', '/emailCampaigns?limit=100&excludeHtmlContent=true')).campaigns || []).map((c) => c.name);

// Без scheduledAt кампания остаётся черновиком
const createDraft = ({ name, subject, html }) => api('POST', '/emailCampaigns', {
    name, subject, htmlContent: html,
    sender: { name: env('SENDER_NAME', 'Concerts in Portugal'), email: env('SENDER_EMAIL', 'info@concerts.pt') },
    recipients: { listIds: [Number(env('BREVO_LIST_ID', '2'))] },
});

function loadEvents() {
    const found = [process.cwd(), __dirname, path.join(__dirname, '..'), path.join(__dirname, '../..')]
        .flatMap((d) => [path.join(d, 'newsletter/events.json'), path.join(d, 'events.json')]).find((p) => fs.existsSync(p));
    if (!found) throw new Error('newsletter/events.json not found');
    return JSON.parse(fs.readFileSync(found, 'utf8'));
}

// Обёртка функции: пишет итог в лог Netlify
const run = (job) => async () => {
    try {
        const body = await job();
        console.log(body);
        return { statusCode: 200, body };
    } catch (err) {
        console.error(String(err));
        return { statusCode: 500, body: 'Failed, see the function log' };
    }
};

module.exports = { api, campaignNames, createDraft, env, loadEvents, run };
