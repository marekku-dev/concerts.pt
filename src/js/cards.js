// Раскрытие карточек в списках: клик по карточке показывает детали,
// ссылки внутри (билеты, карта, «more») работают как обычно.
document.addEventListener('click', (e) => {
    const card = e.target.closest('.concert, .festival-block');
    if (!card || e.target.closest('.ticket-link, .map-link, .more-link')) return;
    if (e.target.closest('h3 a')) {
        if (e.metaKey || e.ctrlKey || e.shiftKey) return; // открыть в новой вкладке
        e.preventDefault();
    }
    card.classList.toggle('expanded');
});
