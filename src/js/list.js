// Список концертов одной страны: карточки по месяцам, раскрытие, прошедшие
import { MONTHS } from '../shared/format.js';
import { cardHTML } from './card.js';
import { allDates, groupTours, parseDay } from './data.js';
import { LANG, UI } from './ui.js';

/*
 * data        записи страны
 * container   куда рисовать
 * past        { slot, load }: место для кнопки «Show past concerts» и загрузка архива
 * inPtLabel   подпись «Jan 10 in PT», нужна только испанскому списку
 * onLayout    вызывается, когда высота списка изменилась
 */
export function renderConcertList(data, container, { past, inPtLabel, onLayout = () => {} }) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const first = (item) => parseDay(allDates(item)[0]);
    const last = (item) => parseDay(allDates(item).pop());
    const isPast = (item) => last(item) < today;

    let items = groupTours(data);
    let showPast = false;
    let archived = false;

    // Раскрытые карточки. Первый предстоящий концерт открыт сразу.
    const expanded = new Set(items.filter(item => !isPast(item)).slice(0, 1));

    const button = document.createElement('button');
    button.className = 'toggle-past';
    button.textContent = UI.show;
    button.addEventListener('click', async () => {
        if (!archived) {
            button.disabled = true;
            try {
                items = [...groupTours(await past.load()), ...items];
                archived = true;
            } catch (err) {
                console.error('Не загрузился архив:', err);
                return;
            } finally {
                button.disabled = false;
            }
        }
        showPast = !showPast;
        button.textContent = showPast ? UI.hide : UI.show;
        render();
        onLayout();
    });
    past.slot.appendChild(button);

    function card(item) {
        const el = document.createElement('div');
        el.className = item.type === 'festival' ? 'festival-block' : 'concert';
        el.classList.toggle('past', isPast(item));
        el.classList.toggle('expanded', expanded.has(item));
        el.innerHTML = cardHTML(item, inPtLabel);
        // Клик раскрывает карточку, но не мешает ссылкам внутри
        el.addEventListener('click', (e) => {
            if (e.target.closest('.ticket-link, .map-link, .more-link')) return;
            const open = !expanded.has(item);
            expanded[open ? 'add' : 'delete'](item);
            // Меняем класс на той же карточке, иначе не сработает анимация
            el.classList.toggle('expanded', open);
            onLayout();
            setTimeout(onLayout, 280); // и ещё раз, когда анимация закончится
        });
        return el;
    }

    function monthGroup(date) {
        const group = document.createElement('div');
        group.className = 'month-group';
        const heading = document.createElement('div');
        heading.className = 'month-heading';
        heading.textContent = MONTHS[LANG][date.getMonth()];
        group.appendChild(heading);
        container.appendChild(group);
        return group;
    }

    function render() {
        container.innerHTML = '';
        let month = null;
        let group = null;
        let divided = false;

        items.forEach(item => {
            if (isPast(item) && !showPast) return;

            // Линия между прошедшими и предстоящими; месяц после неё начинается заново
            if (showPast && !divided && !isPast(item)) {
                container.insertAdjacentHTML('beforeend', '<div class="today-divider"><div class="today-line"></div></div>');
                divided = true;
                month = null;
            }

            // Год входит в ключ: март 2026-го и март 2027-го — разные карточки
            const start = first(item);
            const key = `${start.getFullYear()}-${start.getMonth()}`;
            if (key !== month) {
                group = monthGroup(start);
                month = key;
            }
            group.appendChild(card(item));
        });
    }

    render();
}
