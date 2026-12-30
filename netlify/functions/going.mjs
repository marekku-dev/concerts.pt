// «I'm going»: принимает адрес для одного письма накануне концерта и отменяет его.
// Адреса лежат в Netlify Blobs (хранилище going) под ключом дата/концерт/случайный номер.
// Ни в Brevo, ни в список рассылки они не попадают, после отправки удаляются (night-before.mjs).
import { randomUUID } from 'node:crypto';
import { getStore } from '@netlify/blobs';
import brevo from '../../newsletter/brevo.js';

const reply = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

export default async (req) => {
    let body;
    try { body = await req.json(); } catch { return reply(400, { error: 'Invalid JSON' }); }
    const store = getStore({ name: 'going', consistency: 'strong' });

    if (req.method === 'DELETE') {
        if (!/^\d{4}-\d\d-\d\d\/[a-z0-9-]+\/[0-9a-f-]{36}$/.test(body.key || '')) return reply(400, { error: 'Invalid key' });
        await store.delete(body.key);
        return reply(200, { ok: true });
    }
    if (req.method !== 'POST') return reply(405, { error: 'Method not allowed' });

    const { email, id, date, lang } = body;
    if (typeof email !== 'string' || email.length > 254 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return reply(400, { error: 'Invalid email' });
    const mails = brevo.load('going.json');
    if (!Object.hasOwn(mails, id) || !Object.hasOwn(mails[id], date)) return reply(400, { error: 'Unknown concert' });
    if (Date.now() >= Date.parse(`${date}T00:00:00Z`) - 7 * 36e5) return reply(400, { error: 'Too late' });

    const key = `${date}/${id}/${randomUUID()}`;
    await store.setJSON(key, { email: email.trim().toLowerCase(), lang: lang === 'pt' ? 'pt' : 'en' });
    return reply(200, { key });
};
