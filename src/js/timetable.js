// Расписание фестиваля: дни, «сейчас» и раскрытие всех сцен.
// Время всегда португальское, даже если телефон живёт в другом поясе.
const clock = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Lisbon', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
const HOUR = 60;
// День фестиваля длится до восьми утра: 01:30 субботы — ещё пятница, минута 1530
function festivalNow() {
    const at = Date.now();
    const read = (ms) => Object.fromEntries(clock.formatToParts(ms).map((p) => [p.type, p.value]));
    let t = read(at);
    const night = Number(t.hour) < 8;
    const minute = (Number(t.hour) + (night ? 24 : 0)) * HOUR + Number(t.minute);
    if (night) t = read(at - 12 * 36e5);
    return { date: `${t.year}-${t.month}-${t.day}`, minute };
}

document.querySelectorAll('.timetable').forEach((card) => {
    const days = [...card.querySelectorAll('.tt-day')];
    const buttons = [...card.querySelectorAll('[data-day]')];
    const all = card.querySelector('.tt-all');
    const heading = card.querySelector('.month-heading');
    const phone = matchMedia('(max-width: 768px)');
    let picked; // день, который выбрал человек; пока не выбрал, показываем сегодняшний

    const current = () => {
        const { date } = festivalNow();
        return days.find((d) => d.dataset.date === (picked || date)) || days[0];
    };

    // Одно длинное слово уже колонки: уменьшаем только его
    const fit = () => {
        current().querySelectorAll('li').forEach((li) => {
            const name = li.firstElementChild;
            name.style.fontSize = '';
            if (li.clientWidth < 40) return; // колонка спрятана или ещё выезжает
            for (let f = parseFloat(getComputedStyle(name).fontSize); name.scrollWidth > name.clientWidth && f > 9; f -= 0.5) name.style.fontSize = `${f - 0.5}px`;
        });
    };

    // Время лежит поверх последней колонки: имя, на которое оно попало, опускаем под него,
    // а если в карточке нет места, прячем время
    const part = () => {
        const day = current();
        const names = [...day.querySelectorAll('li')].filter((li) => li.clientWidth >= 40).map((li) => li.firstElementChild);
        const labels = [...day.querySelectorAll('.tt-hours span:not([hidden]), .tt-now:not([hidden]) b')];
        names.forEach((n) => { n.style.marginTop = ''; });
        labels.forEach((t) => { t.style.visibility = ''; });
        const range = document.createRange();
        labels.forEach((t) => {
            const r = t.getBoundingClientRect();
            names.forEach((n) => {
                range.selectNodeContents(n);
                const hit = [...range.getClientRects()].some((x) => x.right > r.left - 2 && x.left < r.right && x.bottom > r.top + 1 && x.top < r.bottom - 1);
                if (!hit) return;
                const li = n.parentElement;
                n.style.marginTop = `${Math.ceil(r.bottom - n.getBoundingClientRect().top)}px`;
                if (li.scrollHeight <= li.clientHeight) return;
                n.style.marginTop = '';
                if (t.matches('.tt-hours span')) t.style.visibility = 'hidden';
            });
        });
    };

    const draw = () => {
        const { date, minute } = festivalNow();
        const day = current();
        const from = Number(day.dataset.from);
        const to = Number(day.dataset.to);
        const isToday = day.dataset.date === date;
        const live = isToday && minute >= from && minute < to;

        days.forEach((d) => { d.hidden = d !== day; });
        buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.day === day.dataset.date)));

        let playing = 0;
        day.querySelectorAll('li').forEach((li) => {
            const a = Number(li.dataset.a);
            const b = Number(li.dataset.b);
            const on = live && a <= minute && minute < b;
            if (on) playing += 1;
            li.classList.toggle('live', on);
            li.classList.toggle('gone', b <= minute && isToday || day.dataset.date < date);
        });
        heading.textContent = playing ? card.dataset.on : card.dataset.title;

        const line = day.querySelector('.tt-now');
        line.hidden = !live;
        line.style.setProperty('--a', minute);
        line.firstElementChild.textContent = `${String(Math.floor(minute / HOUR) % 24).padStart(2, '0')}:${String(minute % HOUR).padStart(2, '0')}`;
        day.querySelectorAll('.tt-hours span').forEach((h) => {
            const at = Number(h.dataset.at);
            h.hidden = live && at - minute < 24 && minute - at < 12; // не под меткой
        });

        all.hidden = Number(day.dataset.stages) <= (phone.matches ? 5 : 4);
    };
    const redraw = () => { draw(); fit(); part(); };

    const expand = (open) => {
        card.classList.toggle('expanded', open);
        all.setAttribute('aria-expanded', String(open));
        all.textContent = open ? all.dataset.less : all.dataset.all;
    };

    buttons.forEach((b) => b.addEventListener('click', () => { picked = b.dataset.day; redraw(); }));
    all.addEventListener('click', () => expand(!card.matches('.expanded')));
    // Свёрнутое расписание раскрывается и по клику в любом месте
    days.forEach((d) => {
        const body = d.querySelector('.tt-scroll');
        body.addEventListener('click', () => { if (!all.hidden && !card.matches('.expanded')) expand(true); });
        // Имена сцен едут вбок вместе с колонками
        body.addEventListener('scroll', () => { d.querySelector('.tt-heads').scrollLeft = body.scrollLeft; }, { passive: true });
    });

    // Колонки доехали до новой ширины — подгоняем имена заново
    days.forEach((d) => d.addEventListener('transitionend', (e) => { if (e.target.matches('.tt-grid')) { fit(); part(); } }));
    addEventListener('resize', redraw);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) redraw(); });
    setInterval(redraw, 30000);
    redraw();
});
