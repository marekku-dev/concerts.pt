// Афиша фестиваля: показать весь состав и свернуть обратно
document.querySelectorAll('.poster-all').forEach((button) => {
    const more = button.textContent;
    button.addEventListener('click', () => {
        const cover = button.closest('.mesh');
        // Высота до раскрытия: до неё рисуется градиент, дальше просто цвет
        if (cover && !cover.classList.contains('grown')) cover.style.setProperty('--closed', `${cover.offsetHeight}px`);
        const open = button.closest('.poster').classList.toggle('open');
        button.setAttribute('aria-expanded', open);
        if (cover) cover.classList.toggle('grown', open);
        button.textContent = open ? button.dataset.less : more;
    });
});
