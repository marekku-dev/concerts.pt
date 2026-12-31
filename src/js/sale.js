// Продажа ещё впереди: показываем то, что верно сейчас. Разметка: build/sale.mjs.
// Страница может быть открыта долго, поэтому проверяем раз в полминуты.
function update() {
    const now = Date.now();
    document.querySelectorAll('[data-from], [data-to]').forEach((el) => {
        const before = el.dataset.from && now < Date.parse(el.dataset.from);
        const after = el.dataset.to && now >= Date.parse(el.dataset.to);
        if (el.matches('.steps li')) {
            el.classList.toggle('past', Boolean(after));
            el.classList.toggle('now', !before && !after);
        } else el.hidden = Boolean(before || after);
    });
}
update();
setInterval(update, 30000);
