// Каждый вечер: письмо всем, кто идёт на концерт завтра и попросил написать накануне.
// Письма готовы заранее (newsletter/going.json, собирает build/mail.mjs). Концерт перенесли
// или отменили — даты в файле нет, письмо не уходит. Отправленное удаляем сразу,
// поэтому вторая попытка в 19:00 касается только тех, кому не ушло.
//
// GOING_TEST_EMAIL — проверка: на этот адрес в 17:00 приходит письмо о ближайшем концерте.
import { getStore } from '@netlify/blobs';
import brevo from '../../newsletter/brevo.js';

const day = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);

export default async () => {
    const mails = brevo.load('going.json');
    const test = brevo.env('GOING_TEST_EMAIL');
    if (test && new Date().getUTCHours() < 19) {
        const [date, mail] = Object.values(mails).flatMap((x) => Object.entries(x)).filter(([d]) => d >= day(0)).sort(([a], [b]) => a.localeCompare(b))[0];
        await brevo.sendEach([test], mail.en);
        console.log(`Test sent: ${date}, ${mail.en.subject}`);
    }

    const store = getStore({ name: 'going', consistency: 'strong' });
    const keys = (await store.list()).blobs.map((b) => b.key);
    const groups = {};
    for (let i = 0; i < keys.length; i += 25) {
        await Promise.all(keys.slice(i, i + 25).filter((k) => k.startsWith(`${day(1)}/`)).map(async (key) => {
            const x = await store.get(key, { type: 'json' });
            const id = key.split('/')[1];
            if (x) (groups[`${id}/${x.lang}`] ||= []).push({ key, email: x.email });
        }));
    }
    for (const [group, people] of Object.entries(groups)) {
        const [id, lang] = group.split('/');
        const mail = ((mails[id] || {})[day(1)] || {})[lang];
        if (!mail) { console.log(`${group}: no concert tomorrow, ${people.length} not sent`); continue; }
        try {
            await brevo.sendEach([...new Set(people.map((x) => x.email))], mail);
            await Promise.all(people.map((x) => store.delete(x.key)));
            console.log(`${group}: sent ${people.length}`);
        } catch (err) { console.error(`${group}: ${err}`); }
    }
    // Чужие адреса не храним: всё, что прошло, удаляем
    await Promise.all(keys.filter((k) => k.slice(0, 10) <= day(0)).map((k) => store.delete(k)));
};
