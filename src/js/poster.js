// Афиша фестиваля: показать весь состав и свернуть обратно
// Движение такое же, как у карточек на главной (--open в cards.css), чуть дольше: путь больше
const MOVE = { duration: 420, easing: 'cubic-bezier(0.3, 0, 0.1, 1)' };
const calm = matchMedia('(prefers-reduced-motion: reduce)');

document.querySelectorAll('.poster-all').forEach((button) => {
    const more = button.textContent;
    const poster = button.closest('.poster');
    const cover = button.closest('.mesh');
    const days = [...poster.querySelectorAll('p')].filter((p) => p.querySelector('.poster-more'));
    let moving = false;

    const set = (open) => {
        poster.classList.toggle('open', open);
        if (cover) cover.classList.toggle('grown', open);
    };
    const heights = () => days.map((p) => p.offsetHeight);

    button.addEventListener('click', async () => {
        if (moving) return;
        const open = !poster.classList.contains('open');
        // Высота до раскрытия: до неё рисуется градиент, дальше просто цвет
        if (cover && open) cover.style.setProperty('--closed', `${cover.offsetHeight}px`);
        button.setAttribute('aria-expanded', open);
        button.textContent = open ? button.dataset.less : more;
        if (calm.matches || !days[0].animate) return set(open);

        moving = true;
        const from = heights();
        set(open);
        const to = heights();
        // Пока сворачивается, имена остаются на месте и гаснут
        if (!open) set(true);
        const fade = open ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 1 }, { opacity: 0 }];
        const runs = days.flatMap((p, i) => {
            p.style.overflow = 'hidden';
            return [
                p.animate([{ height: `${from[i]}px` }, { height: `${to[i]}px` }], { ...MOVE, fill: 'both' }),
                p.querySelector('.poster-more').animate(fade, { duration: open ? MOVE.duration : 220, easing: 'ease-out', fill: 'both' }),
            ];
        });
        await Promise.all(runs.map((run) => run.finished)).catch(() => {});
        set(open);
        runs.forEach((run) => run.cancel());
        days.forEach((p) => { p.style.overflow = ''; });
        moving = false;
    });
});
