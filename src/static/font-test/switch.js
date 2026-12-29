// Примерка шрифтов для заголовков. Только для ветки font-test, на сайт не публикуем.
(() => {
    const EXT = 'U+0100-02BA, U+1E00-1E9F';
    const FONTS = [
        { id: 'now', name: 'Как сейчас' },
        { id: 'funnel', name: 'Funnel', ext: true, size: 29, lh: 1.05, ls: '-0.02em' },
        { id: 'savate', name: 'Savate', ext: true, size: 29, lh: 1.05, ls: '-0.01em' },
        { id: 'halibut', name: 'Halibut', size: 36, lh: 1, ls: '0', ws: '-0.08em' },
        { id: 'bluu', name: 'Bluu Next', size: 29, lh: 1.05, ls: '-0.01em' },
    ];
    let css = '';
    for (const f of FONTS.slice(1)) {
        css += `@font-face{font-family:"t-${f.id}";src:url("/font-test/${f.id}.woff2") format("woff2");font-display:block}`;
        if (f.ext) css += `@font-face{font-family:"t-${f.id}";src:url("/font-test/${f.id}-ext.woff2") format("woff2");unicode-range:${EXT};font-display:block}`;
        css += `html[data-font="${f.id}"] .title h1{font:400 ${f.size}px/${f.lh} "t-${f.id}",Arial,sans-serif;letter-spacing:${f.ls};word-spacing:${f.ws || 0};text-transform:none;text-wrap:balance}
            html[data-font="${f.id}"] .title{align-items:baseline}
            html[data-font="${f.id}"] .title + .intro{margin-top:12px}`;
    }
    css += `.font-test{position:fixed;left:50%;bottom:16px;transform:translateX(-50%);z-index:99;display:flex;gap:2px;padding:4px;background:#000;border-radius:10px}
        .font-test button{border:0;background:none;color:#999;font:14px/18px Arial,sans-serif;padding:7px 10px;border-radius:7px;cursor:pointer;white-space:nowrap}
        .font-test button[aria-pressed="true"]{background:#fff;color:#000}
        @media(max-width:480px){.font-test button{font-size:12px;padding:7px}}
        @media(min-width:769px){.font-test{left:16px;top:16px;bottom:auto;transform:none;flex-direction:column}.font-test button{text-align:left}}`;
    document.head.append(Object.assign(document.createElement('style'), { textContent: css }));

    const root = document.documentElement;
    const asked = new URLSearchParams(location.search).get('font');
    let saved; try { saved = localStorage.getItem('font-test'); } catch {}
    const set = (id) => {
        root.dataset.font = id;
        try { localStorage.setItem('font-test', id); } catch {}
        document.querySelectorAll('.font-test button').forEach((b) => b.setAttribute('aria-pressed', b.value === id));
    };
    set(FONTS.some((f) => f.id === asked) ? asked : saved || 'funnel');

    addEventListener('DOMContentLoaded', () => {
        const bar = document.createElement('div');
        bar.className = 'font-test';
        for (const f of FONTS) bar.append(Object.assign(document.createElement('button'), { type: 'button', value: f.id, textContent: f.name, onclick: () => set(f.id) }));
        document.body.append(bar);
        set(root.dataset.font);
    });
    addEventListener('keydown', (e) => {
        if (e.target.matches('input, textarea') || e.metaKey || e.ctrlKey || e.altKey) return;
        const f = FONTS[e.key - 1];
        if (f) set(f.id);
    });
})();
