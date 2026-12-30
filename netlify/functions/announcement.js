// Каждый день ищет только что добавленные крупные концерты и создаёт в Brevo черновик
// письма. Какие концерты считаются крупными, решает поле big (build/events.mjs).
const { buildAnnouncement, findAnnouncements } = require('../../newsletter/digest-core');
const { campaignNames, createDraft, loadEvents, run } = require('../../newsletter/brevo');

exports.handler = run(async () => {
    const events = loadEvents();
    if (!findAnnouncements(events).length) return 'No big announcements';
    const list = findAnnouncements(events, await campaignNames());
    if (!list.length) return 'Drafts already exist';
    const mail = buildAnnouncement(list);
    const { id } = await createDraft(mail);
    return `Draft ${id}: ${mail.name}`;
});
