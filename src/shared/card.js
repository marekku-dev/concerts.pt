// Карточка концерта и фестиваля в списках: одна и та же на главной (браузер)
// и на страницах городов, площадок и Испании (сборка).
import { MONTHS, exactDates, festivalPrice, formatDates, inCity, parts, placeName, priceText } from './format.js';
import { BIG_TOUR } from './tours.js';

export const CARD = {
    en: { more: 'more', since: 'since', tickets: 'Tickets', soldOut: 'sold out' },
    pt: { more: 'mais', since: 'desde', tickets: 'Bilhetes', soldOut: 'esgotado' },
};

// Ссылка на страницу концерта, видна в раскрытой карточке
const moreHTML = (item, l) => (item.page
    ? `<p class="detail more"><a href="${item.page}" class="more-link" aria-label="${CARD[l].more}: ${item.name || item.artist}">${CARD[l].more}</a></p>`
    : '');

// На собранных страницах имя — настоящая ссылка: для поисковиков и без JavaScript.
// Обычный клик по ней раскрывает карточку (src/js/cards.js).
const nameHTML = (item) => (item.nameLink && item.page ? `<a href="${item.page}">${item.name || item.artist}</a>` : item.name || item.artist);

// Лейбл «since YYYY» показываем, только если последний концерт
// был более 10 лет назад
function lastInPtLabelHTML(year, l) {
    if (!year) return '';
    const currentYear = new Date().getFullYear();
    if (currentYear - year <= 10) return '';
    return `<span class="last-in-pt since">${CARD[l].since} ${year}</span>`;
}

// Город. extraCls — доп. классы (напр. 'detail', чтобы скрывать до раскрытия).
// Ссылка на карту есть на странице концерта, в списках её нет.
const cityHTML = (l, city, extraCls = '') => (city ? `<p class="concert-city${extraCls ? ' ' + extraCls : ''}">${placeName(city, l)}</p>` : '');

// Все города ведут на одну страницу: тогда «more» один, под списком, а не в каждой строке
const samePage = (stops) => stops && stops.length > 1 && stops.every((s) => s.page && s.page === stops[0].page);

// Города тура в раскрытой карточке: город, дата и «more» слева, цена справа
function stopsHTML(stops, artist, l) {
    const one = samePage(stops);
    return stops.map(s => `
                    <div class="concert-row tour-stop detail">
                        <div class="tour-stop-place">${cityHTML(l, s.city)}<span>${exactDates(s.dates, l)}</span>${s.page && !one ? `<a href="${s.page}" class="more-link" aria-label="${CARD[l].more}: ${artist} ${inCity(s.city, l)}">${CARD[l].more}</a>` : ''}</div>
                        <a href="${s.link}" target="_blank" class="price-wrapper ticket-link">
                            <span class="price">${priceText(s.price, l) || CARD[l].tickets}</span>
                            <img src="/img/ticket.svg" alt="Ticket" class="ticket-icon">
                        </a>
                    </div>`).join('');
}

// Даты города в сетке: «Apr 2, 4», «Mar 31, Apr 1», по-португальски «2, 4 abr».
// Распроданные вечера зачёркнуты каждый отдельно.
function nightsHTML(stop, l) {
    const { soldOut = [] } = stop;
    return stop.dates.map((d, i, all) => {
        const { d: day, m } = parts(d);
        const month = MONTHS[l][m].slice(0, 3);
        const near = all[i + (l === 'en' ? -1 : 1)];
        const text = near && parts(near).m === m ? day : l === 'en' ? `${month}&nbsp;${day}` : `${day}&nbsp;${month}`;
        return soldOut.includes(d) ? `<s title="${CARD[l].soldOut}">${text}</s>` : text;
    }).join(', ');
}

// Большой тур: сетка городов. Ячейка ведёт на страницу города, распроданные приглушены и зачёркнуты
export const tourGrid = (stops, l) => `<div class="tour-grid">${stops.map((s) => `
                <a href="${s.page}" class="tour-link${s.price === 'Sold out' ? ` sold" title="${CARD[l].soldOut}` : ''}"><span>${nightsHTML(s, l)}</span> ${placeName(s.city, l).replace(/^Santa Maria/, 'S.\u00a0Maria').replace(/ (d[aeo]s?) /g, ' $1\u00a0')}</a>`).join('')}
            </div>`;
const bigTourHTML = (item, l) => `
            <div class="detail">${tourGrid(item.stops, l)}</div>`;

// Внутренняя разметка карточки. Детали всегда в DOM —
// их появление/скрытие анимируется через CSS по классу .expanded
export function cardHTML(item, l) {
    if (item.type === 'festival') {
        // Если у фестиваля есть отмеченные (featured) артисты,
        // в свёрнутом виде показываем только их, остальных скрываем
        const hasFeatured = item.concerts.some(c => c.featured);

        let concertsHTML = '';
        item.concerts.forEach(concert => {
            const formattedDate = formatDates(concert.dates, l);

            let supportHTML = '';
            if (concert.support && concert.support.length) {
                const shown = concert.support.slice(0, 4);
                supportHTML = `<p class="support detail">${shown.join(', ')}</p>`;
            }

            const lastInPtLabel = lastInPtLabelHTML(concert.lastInPortugal, l);

            // Скрываем строку только когда есть featured и этот артист не featured
            const hiddenCls = (hasFeatured && !concert.featured)
                ? ' festival-concert-collapsible' : '';


            concertsHTML += `
                <div class="festival-concert${hiddenCls}">
                    <div class="festival-concert-row">
                        <span class="artist">${concert.artist}${lastInPtLabel}</span>
                        <span class="date">${formattedDate}</span>
                    </div>
                    ${supportHTML}
                </div>
            `;
        });

        const allDates = item.concerts.flatMap(c => c.dates).sort();
        const festivalDates = formatDates(allDates, l, { range: true });
        const price = festivalPrice(item.pricing) || item.pricing || CARD[l].tickets;

        const festCityHTML = cityHTML(l, item.city, 'detail');

        return `
            <div class="festival-header concert-row">
                <div class="concert-name">
                    <h3>${nameHTML(item)}</h3>
                    ${festCityHTML}
                </div>
                <div class="concert-meta">
                    <p>${festivalDates}</p>
                    <div class="detail">
                        <a href="${item.link}" target="_blank" class="price-wrapper ticket-link">
                            <span class="price">${price}</span>
                            <img src="/img/ticket.svg" alt="Ticket" class="ticket-icon">
                        </a>
                    </div>
                </div>
            </div>
            <div class="festival-concerts">
                ${concertsHTML}
            </div>
            ${moreHTML(item, l)}
        `;
    } else {
        // Тур одной записью (Испания): города с датами по строкам, билеты и страница общие
        const concertCityHTML = item.cities
            ? item.cities.map(c => `<div class="tour-stop-place detail">${cityHTML(l, c.city)}<span>${exactDates(c.dates, l)}</span></div>`).join('')
            : cityHTML(l, item.city, 'detail');
        // У тура из нескольких записей в шапке диапазон, точные даты в строках городов
        const formattedDates = item.stops ? formatDates(item.dates, l) : exactDates(item.dates, l);

        const lastInPtLabel = lastInPtLabelHTML(item.lastInPortugal, l);


        if (item.stops) {
            const big = item.stops.length >= BIG_TOUR;
            return `
            <div class="concert-row">
                <h3>${nameHTML(item)}${big ? '<span class="last-in-pt tour-tag">tour</span>' : lastInPtLabel}</h3>
                <div class="concert-meta"><p>${formattedDates}</p></div>
            </div>
            ${big ? bigTourHTML(item, l) : stopsHTML(item.stops, item.artist, l)}
            ${!big && samePage(item.stops) ? moreHTML({ ...item, page: item.stops[0].page }, l) : ''}
        `;
        }

        return `
            <div class="concert-row">
                <div class="concert-name">
                    <h3>${nameHTML(item)}${lastInPtLabel}</h3>
                    ${concertCityHTML}
                </div>
                <div class="concert-meta">
                    <p>${formattedDates}</p>
                    <div class="detail">
                        <a href="${item.link}" target="_blank" class="price-wrapper ticket-link">
                            <span class="price">${priceText(item.price, l) || CARD[l].tickets}</span>
                            <img src="/img/ticket.svg" alt="Ticket" class="ticket-icon">
                        </a>
                    </div>
                </div>
            </div>
            ${moreHTML(item, l)}
        `;
    }
}
