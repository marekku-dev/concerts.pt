// Разметка карточек концерта и фестиваля в списке на главной
import { festivalPrice, formatDates, inCity, placeName, priceText } from '../shared/format.js';
import { LANG, UI } from './ui.js';

// Ссылка на страницу концерта, видна в раскрытой карточке
const moreHTML = (item) => (item.page
    ? `<p class="detail more"><a href="${item.page}" class="more-link" aria-label="${UI.more}: ${item.name || item.artist}">${UI.more}</a></p>`
    : '');
// Лейбл «since YYYY» показываем, только если последний концерт
// был более 10 лет назад
function lastInPtLabelHTML(year) {
    if (!year) return '';
    const currentYear = new Date().getFullYear();
    if (currentYear - year <= 10) return '';
    return `<span class="last-in-pt">${UI.since} ${year}</span>`;
}

// Город + (опционально) иконка-стрелка с ссылкой на Google Maps.
// extraCls — доп. классы на обёртку (напр. 'detail', чтобы скрывать до раскрытия).
// Если mapLink не задан — просто текст, без иконки и без перехода.
function cityHTML(city, mapLink, extraCls = '') {
    if (!city) return '';
    city = placeName(city, LANG);
    const cls = `concert-city${extraCls ? ' ' + extraCls : ''}`;
    if (mapLink) {
        return `<a href="${mapLink}" target="_blank" rel="noopener" class="${cls} city-link map-link">${city}<img src="/img/compass.svg" alt="Map" class="map-icon"></a>`;
    }
    return `<p class="${cls}">${city}</p>`;
}

// Города тура в раскрытой карточке: город и дата слева, цена справа
function stopsHTML(stops) {
    const rows = stops.map(s => `
                    <div class="concert-row tour-stop detail">
                        <div class="tour-stop-place">${cityHTML(s.city, s.mapLink)}<span>${formatDates(s.dates, LANG)}</span></div>
                        <a href="${s.link}" target="_blank" class="price-wrapper ticket-link">
                            <span class="price">${priceText(s.price, LANG)}</span>
                            <img src="/img/ticket.svg" alt="Ticket" class="ticket-icon">
                        </a>
                    </div>`).join('');
    const links = stops.filter(s => s.page).map(s => `<a href="${s.page}" class="more-link">${UI.more} ${inCity(s.city, LANG)}</a>`).join('');
    return rows + (links ? `<p class="detail more">${links}</p>` : '');
}

// Внутренняя разметка карточки. Детали всегда в DOM —
// их появление/скрытие анимируется через CSS по классу .expanded
export function cardHTML(item, inPtLabelHTML = () => '') {
    if (item.type === 'festival') {
        // Если у фестиваля есть отмеченные (featured) артисты,
        // в свёрнутом виде показываем только их, остальных скрываем
        const hasFeatured = item.concerts.some(c => c.featured);

        let concertsHTML = '';
        item.concerts.forEach(concert => {
            const formattedDate = formatDates(concert.dates, LANG);

            let supportHTML = '';
            if (concert.support && concert.support.length) {
                const shown = concert.support.slice(0, 4);
                supportHTML = `<p class="support detail">${shown.join(', ')}</p>`;
            }

            const lastInPtLabel = lastInPtLabelHTML(concert.lastInPortugal);

            // Скрываем строку только когда есть featured и этот артист не featured
            const hiddenCls = (hasFeatured && !concert.featured)
                ? ' festival-concert-collapsible' : '';

            // Лейбл «<date> in PT», если артист уже есть в PT
            const inPtLabel = inPtLabelHTML(concert.artist, concert.dates);

            concertsHTML += `
                <div class="festival-concert${hiddenCls}">
                    <div class="festival-concert-row">
                        <span class="artist">${concert.artist}${lastInPtLabel}${inPtLabel}</span>
                        <span class="date">${formattedDate}</span>
                    </div>
                    ${supportHTML}
                </div>
            `;
        });

        const allDates = item.concerts.flatMap(c => c.dates).sort();
        const festivalDates = formatDates(allDates, LANG, { range: true });
        const price = festivalPrice(item.pricing) || item.pricing || '';

        const festCityHTML = cityHTML(item.city, item.mapLink, 'detail');

        return `
            <div class="festival-header concert-row">
                <div class="concert-name">
                    <h3>${item.name}</h3>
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
            ${moreHTML(item)}
        `;
    } else {
        const formattedDates = formatDates(item.dates, LANG);

        const concertCityHTML = cityHTML(item.city, item.mapLink, 'detail');

        const lastInPtLabel = lastInPtLabelHTML(item.lastInPortugal);

        // Лейбл «<date> in PT» для дубля в ES
        const inPtLabel = inPtLabelHTML(item.artist, item.dates);

        if (item.stops) {
            return `
            <div class="concert-row">
                <h3>${item.artist}${lastInPtLabel}${inPtLabel}</h3>
                <div class="concert-meta"><p>${formattedDates}</p></div>
            </div>
            ${stopsHTML(item.stops)}
        `;
        }

        return `
            <div class="concert-row">
                <div class="concert-name">
                    <h3>${item.artist}${lastInPtLabel}${inPtLabel}</h3>
                    ${concertCityHTML}
                </div>
                <div class="concert-meta">
                    <p>${formattedDates}</p>
                    <div class="detail">
                        <a href="${item.link}" target="_blank" class="price-wrapper ticket-link">
                            <span class="price">${priceText(item.price, LANG)}</span>
                            <img src="/img/ticket.svg" alt="Ticket" class="ticket-icon">
                        </a>
                    </div>
                </div>
            </div>
            ${moreHTML(item)}
        `;
    }
}
