// Списки концертов. Разметка приходит готовой из сборки, здесь только поведение.

// Прошедшее убираем сразу, не дожидаясь новой публикации. Если прошло всё
// (страница старого месяца), список оставляем как есть.
const now = new Date();
const today = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
const past = (el) => el.dataset.last < today;
const rows = [...document.querySelectorAll('[data-last]')];
if (rows.some((el) => !past(el))) {
    rows.filter(past).forEach((el) => {
        const trips = el.closest('.trips');
        const month = el.closest('.month-group');
        el.remove();
        if (trips) {
            const names = [...trips.querySelectorAll('h3')].map((h) => h.textContent);
            if (names.length) trips.querySelector('.trips-names').textContent = `: ${names.join(', ')}`;
            else trips.remove();
        }
        if (month && !month.querySelector('[data-last]')) month.remove();
    });
    // Первый предстоящий концерт раскрыт всегда
    const list = document.getElementById('concerts');
    const first = list && !list.querySelector('.expanded') && list.querySelector('.concert, .festival-block');
    if (first) first.classList.add('expanded');
}

// Градиент артиста: сначала грузим картинку, потом плавно проявляем вместе
// с цветом текста. Пока её нет, карточка обычная серая.
const mesh = (card) => {
    const img = new Image();
    img.src = getComputedStyle(card).getPropertyValue('--mesh').replace(/^\s*url\(["']?|["']?\)\s*$/g, '');
    return img.decode();
};
const light = (card) => {
    if (!card.matches('.tinted')) return;
    if (!card.matches('.expanded')) { card.classList.remove('lit'); return; }
    mesh(card).then(() => {
        card.classList.add('ready');
        card.offsetWidth; // чтобы проявление началось с нуля
        card.classList.toggle('lit', card.matches('.expanded'));
    }).catch(() => {});
};
document.querySelectorAll('.tinted.expanded').forEach(light);
// Навели мышь — картинка уже грузится, к клику будет готова
document.addEventListener('pointerover', (e) => {
    const card = e.target.closest('.tinted:not(.ready)');
    if (card) mesh(card).then(() => card.classList.add('ready')).catch(() => {});
});

// Клик по карточке показывает детали, ссылки внутри (билеты, карта, «more»)
// работают как обычно.
document.addEventListener('click', (e) => {
    const card = e.target.closest('.concert, .festival-block');
    if (!card || e.target.closest('.ticket-link, .map-link, .more-link')) return;
    if (e.target.closest('h3 a')) {
        if (e.metaKey || e.ctrlKey || e.shiftKey) return; // открыть в новой вкладке
        e.preventDefault();
    }
    card.classList.toggle('expanded');
    light(card);
});
