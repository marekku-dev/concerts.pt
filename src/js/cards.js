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
});
