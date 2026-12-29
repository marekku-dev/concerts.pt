// Список концертов: карточки по месяцам и раскрытие
import { MONTHS, exactDates, placeName, priceText } from '../shared/format.js';
import { cardHTML } from './card.js';
import { allDates, groupTours, parseDay } from './data.js';
import { LANG, UI } from './ui.js';

const monthOf = (dates) => dates[0].slice(0, 7);

function card(item, open) {
    const el = document.createElement('div');
    el.className = item.type === 'festival' ? 'festival-block' : 'concert';
    el.classList.toggle('expanded', open);
    el.innerHTML = cardHTML(item);
    // Клик раскрывает карточку, но не мешает ссылкам внутри
    el.addEventListener('click', (e) => {
        if (!e.target.closest('.ticket-link, .map-link, .more-link')) el.classList.toggle('expanded');
    });
    return el;
}

// Свёрнутая строка в конце месяца: кто играет в Испании, а в Португалию не едет
const tripsHTML = (trips) => `
    <details class="trips">
        <summary><span class="trips-label">${UI.trip}</span><span class="trips-names">: ${trips.map(t => t.artist).join(', ')}</span></summary>
        ${trips.map(t => `<div class="page-row">
            <div class="concert-row"><h3>${t.page ? `<a href="${t.page[LANG]}">${t.artist}</a>` : t.artist}</h3><p>${exactDates(t.dates, LANG)}</p></div>
            <div class="concert-row"><p class="concert-city">${placeName(t.city, LANG)}</p><a href="${t.link}" target="_blank" rel="noopener" class="price-wrapper ticket-link"><span class="price">${priceText(t.price, LANG) || UI.tickets}</span><img src="/img/ticket.svg" alt="" class="ticket-icon"></a></div>
        </div>`).join('')}
    </details>`;

export function renderConcertList(concerts, trips, container) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    // Прошедшие на главной не показываем, они в архиве (build/pages/archive.mjs)
    const upcoming = (dates) => parseDay(dates[dates.length - 1]) >= today;
    const items = groupTours(concerts).filter(item => upcoming(allDates(item)));
    const ahead = trips.filter(t => upcoming(t.dates));

    const months = [...new Set([...items.map(allDates), ...ahead.map(t => t.dates)].map(monthOf))].sort();
    container.innerHTML = '';
    months.forEach(month => {
        const group = document.createElement('div');
        group.className = 'month-group';
        group.innerHTML = `<div class="month-heading">${MONTHS[LANG][month.slice(5) - 1]}</div>`;
        // Первый предстоящий концерт открыт сразу
        items.filter(item => monthOf(allDates(item)) === month).forEach(item => group.appendChild(card(item, item === items[0])));
        const here = ahead.filter(t => monthOf(t.dates) === month);
        if (here.length) group.insertAdjacentHTML('beforeend', tripsHTML(here));
        container.appendChild(group);
    });
}
