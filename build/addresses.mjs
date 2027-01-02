// Адреса страниц и перенаправления. data/addresses.json помнит каждую страницу, которая
// когда-либо была на сайте. Страница пропала (концерт разделили по городам, город сменился) —
// сборка сама пишет перенаправление в dist/_redirects: на другую страницу того же артиста,
// а если её нет, на город или Испанию. Нужен другой адрес — впиши его в поле to.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, write } from './config.mjs';
import { url } from './util.mjs';

const FILE = path.join(ROOT, 'data/addresses.json');
const made = new Map(); // en-адрес → { en, pt, act, up }

// Вызывает layout.mjs для каждой страницы. act — артист или фестиваль, up — раздел, где она лежит
export const remember = (slugs, act, up) => {
    if (!slugs.en || /^(draft|festival-demo|archive)/.test(slugs.en)) return;
    made.set(slugs.en, { en: slugs.en, pt: slugs.pt, act, up });
};

export function redirects() {
    const known = JSON.parse(fs.readFileSync(FILE, 'utf8'));
    const pages = [...made.values()];
    const target = (x) => {
        const to = (x.to && made.get(x.to)) || (x.act && pages.find((p) => p.act === x.act));
        // Артиста на сайте больше нет: раздел, если он есть, иначе главная. Это не навсегда (302)
        return to ? [to, 301] : [made.get(x.up) || { en: '', pt: '' }, 302];
    };
    const gone = known.filter((x) => !made.has(x.en));
    const lines = gone.flatMap((x) => {
        const [to, code] = target(x);
        return ['en', 'pt'].map((l) => `${url(l, x[l])}* ${url(l, to[l])} ${code}`);
    });
    write('_redirects', `${lines.join('\n')}\n`);
    // Новые страницы дописывает npm run build, файл коммитим вместе с правкой. npm run dev его не трогает
    const all = [...known.map((x) => { const now = made.get(x.en); return now ? { ...now, ...(x.to && { to: x.to }) } : x; }), ...pages.filter((p) => !known.some((x) => x.en === p.en))]
        .sort((a, b) => (a.en < b.en ? -1 : 1));
    const text = `[\n${all.map((x) => `  ${JSON.stringify(x)}`).join(',\n')}\n]\n`;
    if (!process.env.NETLIFY && !process.env.DEMO && !process.env.TODAY && text !== fs.readFileSync(FILE, 'utf8')) fs.writeFileSync(FILE, text);
    return gone.length;
}
