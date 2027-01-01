// Афиша фестиваля: показать весь состав и свернуть обратно
document.querySelectorAll('.poster-all').forEach((button) => {
    const more = button.textContent;
    button.addEventListener('click', () => {
        const open = button.closest('.poster').classList.toggle('open');
        button.setAttribute('aria-expanded', open);
        button.textContent = open ? button.dataset.less : more;
    });
});
