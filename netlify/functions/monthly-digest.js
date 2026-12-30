// 1-го числа создаёт в Brevo черновик ежемесячного письма. Расписание в netlify.toml.
// DIGEST_TEST_MONTH («ГГГГ-ММ») — месяц для проверки вручную.
const { buildDigest } = require('../../newsletter/digest-core');
const { createDraft, env, loadEvents, run } = require('../../newsletter/brevo');

exports.handler = run(async () => {
    const now = new Date();
    const digest = buildDigest(loadEvents(), env('DIGEST_TEST_MONTH', now.toISOString().slice(0, 7)), 30, now);
    if (!digest.events.length && !digest.newEvents.length) return `${digest.label}: nothing to send, no draft`;
    const { id } = await createDraft({ ...digest, name: `Concerts in Portugal — ${digest.label}` });
    return `Draft ${id}: ${digest.label}, ${digest.events.length} concerts, ${digest.newEvents.length} new`;
});
