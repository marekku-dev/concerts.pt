// Язык страницы: /pt/ — португальский, остальное — английский.
const IS_PT = document.documentElement.lang.startsWith('pt');
const LOCALE = IS_PT ? 'pt-PT' : 'en-US';
const MONTHS_PT = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const CITY_PT = { Lisbon: 'Lisboa', Sevilla: 'Sevilha', Valencia: 'Valência', 'A Coruña': 'Corunha', Mallorca: 'Maiorca' };
const UI = IS_PT
    ? { more: 'mais', since: 'desde', inPt: 'em PT', show: 'Ver concertos passados', hide: 'Esconder passados', soldOut: 'Esgotado',
        badEmail: 'Introduza um email válido.', sending: 'A subscrever…', done: 'Está feito. Até ao início do mês.', fail: 'Algo correu mal. Tente novamente.' }
    : { more: 'more', since: 'since', inPt: 'in PT', show: 'Show past concerts', hide: 'Hide past concerts', soldOut: 'Sold out',
        badEmail: 'Please enter a valid email address.', sending: 'Subscribing…', done: "You're in. See you at the start of the month.", fail: 'Something went wrong. Please try again.' };
// Дата концерта — местный день, а не полночь по UTC: иначе в Америке
// все даты показывались бы на день раньше.
const parseDay = (iso) => new Date(`${iso}T00:00:00`);
// Ссылка на страницу концерта, видна в раскрытой карточке
const moreHTML = (item) => (item.page
    ? `<p class="detail more"><a href="${item.page}" class="more-link" aria-label="${UI.more}: ${item.name || item.artist}">${UI.more}</a></p>`
    : '');
const cityLabel = (city) => (IS_PT
    ? city.split(/( & |, )/).map(p => (p === ' & ' ? ' e ' : CITY_PT[p] || p)).join('')
    : city);
const priceLabel = (price) => (price === 'Sold out' ? UI.soldOut : price);

// Португальский порядок: «6 mar», «26 e 27 mar», «30 jul – 2 ago»
function formatDatesPt(dates) {
    const a = parseDay(dates[0]);
    const b = parseDay(dates[dates.length - 1]);
    const ma = MONTHS_PT[a.getMonth()];
    const mb = MONTHS_PT[b.getMonth()];
    if (dates.length === 1) return `${a.getDate()} ${ma}`;
    const two = dates.length === 2;
    if (ma === mb) return `${a.getDate()}${two ? ' e ' : '–'}${b.getDate()} ${ma}`;
    return `${a.getDate()} ${ma}${two ? ' e ' : ' – '}${b.getDate()} ${mb}`;
}

// Функция для форматирования дат
function formatDates(dates) {
    if (IS_PT) return formatDatesPt(dates);

    if (dates.length === 1) {
        // Одна дата: "March 6"
        return parseDay(dates[0]).toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric'
        });
    }

    const firstDate = parseDay(dates[0]);
    const lastDate = parseDay(dates[dates.length - 1]);

    const firstDay = firstDate.getDate();
    const lastDay = lastDate.getDate();
    const month = firstDate.toLocaleDateString('en-US', { month: 'short' });

    // Проверяем, в одном ли месяце даты
    if (firstDate.getMonth() === lastDate.getMonth()) {
        // Один месяц: "March 26 & 27"
        if (dates.length === 2) {
            return `${month} ${firstDay} & ${lastDay}`;
        } else {
            // Больше двух дат: "March 26-28"
            return `${month} ${firstDay}-${lastDay}`;
        }
    } else {
        // Разные месяцы: "April 30 – May 1"
        const firstMonth = firstDate.toLocaleDateString('en-US', { month: 'short' });
        const lastMonth = lastDate.toLocaleDateString('en-US', { month: 'short' });
        // Больше двух дат — диапазон, чтобы не терялись средние: «Jul 30 – Aug 2»
        const sep = dates.length > 2 ? '–' : '&';
        return `${firstMonth} ${firstDay} ${sep} ${lastMonth} ${lastDay}`;
    }
}

// Лейбл «since YYYY» показываем, только если последний концерт
// был более 10 лет назад
function lastInPtLabelHTML(year) {
    if (!year) return '';
    const currentYear = new Date().getFullYear();
    if (currentYear - year <= 10) return '';
    return `<span class="last-in-pt">${UI.since} ${year}</span>`;
}

// Функция для коротких дат в фестивалях
function formatShortDate(date) {
    return parseDay(date).toLocaleDateString('en-US', {
        day: 'numeric',
        month: 'short'
    });
}

// Справочник площадок (venues.json): { slug: {name, city, mapLink} }.
// У концерта хранится только venue-slug — отсюда подтягиваются city и mapLink,
// чтобы одну и ту же ссылку на карту не вбивать руками для каждого концерта.
// Разворачивает venue-ссылки прямо в данных: проставляет item.city и
// item.mapLink из справочника. Если у item уже есть свои city/mapLink —
// они имеют приоритет (override). Итоговый city: «Город, Площадка».
function resolveVenues(data, venues = {}) {
    const apply = (item) => {
        const v = item.venue && venues[item.venue];
        if (v) {
            // Показываем только город; название площадки пока не выводим
            // (хранится в справочнике, может пригодиться позже).
            if (!item.city) item.city = v.city;
            if (!item.mapLink) item.mapLink = v.mapLink;
        }
        (item.concerts || []).forEach(apply);
    };
    data.forEach(apply);
    return data;
}

// Город + (опционально) иконка-стрелка с ссылкой на Google Maps.
// extraCls — доп. классы на обёртку (напр. 'detail', чтобы скрывать до раскрытия).
// Если mapLink не задан — просто текст, без иконки и без перехода.
function cityHTML(city, mapLink, extraCls = '') {
    if (!city) return '';
    city = cityLabel(city);
    const cls = `concert-city${extraCls ? ' ' + extraCls : ''}`;
    if (mapLink) {
        return `<a href="${mapLink}" target="_blank" rel="noopener" class="${cls} city-link map-link">${city}<img src="/compass.svg" alt="Map" class="map-icon"></a>`;
    }
    return `<p class="${cls}">${city}</p>`;
}

// Диапазон дат фестиваля — от первого до последнего концерта.
// Используем ту же логику, что и для обычных концертов (formatDates).
function festivalDateRange(festival) {
    const allDates = festival.concerts
        .flatMap(c => c.dates)
        .slice()
        .sort();
    if (!allDates.length) return '';

    const first = parseDay(allDates[0]);
    const last = parseDay(allDates[allDates.length - 1]);

    // Один день
    if (allDates[0] === allDates[allDates.length - 1]) {
        return formatDates([allDates[0]]);
    }

    // Больше двух дат всегда даёт диапазон, а не «e»
    if (IS_PT) return formatDatesPt([allDates[0], '', allDates[allDates.length - 1]]);

    const firstDay = first.getDate();
    const lastDay = last.getDate();

    // Один месяц: «Jun 11–14»
    if (first.getMonth() === last.getMonth()) {
        const month = first.toLocaleDateString('en-US', { month: 'short' });
        return `${month} ${firstDay}–${lastDay}`;
    }

    // Разные месяцы: «Jul 31 – Aug 2»
    const firstMonth = first.toLocaleDateString('en-US', { month: 'short' });
    const lastMonth = last.toLocaleDateString('en-US', { month: 'short' });
    return `${firstMonth} ${firstDay} – ${lastMonth} ${lastDay}`;
}

// Цена фестиваля: показываем стоимость билета на один день со знаком «+»
// (напр. «1 day – €75, 4 days – €180» → €75+; «1 day – €35...75» → €35+).
// Билет на один день — самый дешёвый вариант, поэтому берём минимальное
// число. Если чисел нет (напр. «Free») — возвращаем строку как есть.
function festivalPriceRange(pricing) {
    if (!pricing) return '';
    // Берём только числа из ценовых токенов вида «€35» или «€35...75»,
    // чтобы не зацепить «1 day», «4 days» и т.п.
    const nums = (pricing.match(/€\s*\d+(?:\s*\.\.\.\s*\d+)?/g) || [])
        .flatMap(tok => (tok.match(/\d+/g) || []).map(Number));
    if (!nums.length) return pricing; // «Free» и подобное
    const min = Math.min(...nums);
    return `€${min}+`;
}

// Один тур, несколько городов: в данных это отдельные записи (у каждой своя
// страница и билеты), а в списке — одна строка с общими датами. Города видны
// в раскрытой карточке. Склеиваем записи одного артиста, если между датами
// не больше двух недель.
function groupTours(data) {
    const out = [];
    data.forEach(item => {
        const same = item.type !== 'festival' && out.find(o => o.type !== 'festival' && o.artist === item.artist
            && Math.abs(parseDay(item.dates[0]) - parseDay(o.dates[o.dates.length - 1])) <= 14 * 864e5);
        if (!same) { out.push(item); return; }
        out[out.indexOf(same)] = {
            artist: item.artist,
            dates: [...same.dates, ...item.dates].sort(),
            lastInPortugal: same.lastInPortugal || item.lastInPortugal,
            stops: [...(same.stops || [same]), item],
        };
    });
    return out;
}

// Города тура в раскрытой карточке: город и дата слева, цена справа
function stopsHTML(stops) {
    const rows = stops.map(s => `
                    <div class="concert-row tour-stop detail">
                        <div class="tour-stop-place">${cityHTML(s.city, s.mapLink)}<span>${formatDates(s.dates)}</span></div>
                        <a href="${s.link}" target="_blank" class="price-wrapper ticket-link">
                            <span class="price">${priceLabel(s.price)}</span>
                            <img src="/ticket.svg" alt="Ticket" class="ticket-icon">
                        </a>
                    </div>`).join('');
    const links = stops.filter(s => s.page).map(s => {
        const inCity = IS_PT ? (s.city === 'Porto' ? 'no' : 'em') : 'in';
        return `<a href="${s.page}" class="more-link">${UI.more} ${inCity} ${cityLabel(s.city)}</a>`;
    }).join('');
    return rows + (links ? `<p class="detail more">${links}</p>` : '');
}

// Рендер одного списка концертов в указанный контейнер.
// data — массив концертов/фестивалей; container — DOM-элемент;
// ptDateMap (опционально) — Map «нормализованное имя артиста → дата его
// выступления в PT» (строкой, напр. «Mar 6»). Если артист уже играет в
// Португалии, в ES-списке рисуем рядом лейбл «Mar 6 in PT». Нужно только
// для ES-списка.
function renderConcertList(data, container, ptDateMap, onLayoutChange, pastSlot) {
        data = groupTours(data);
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        // Нормализация имени артиста для сравнения PT/ES
        const norm = (s) => (s || '').trim().toLowerCase();
        // Сравниваем в пределах одного года, чтобы прошлогодняя дата не попала в лейбл
        const ptDateFor = (artist, dates) =>
            (ptDateMap ? ptDateMap.get(`${norm(artist)}|${dates[0].slice(0, 4)}`) : undefined);
        // Лейбл «<date> in PT» в стиле .last-in-pt — для дублей в ES-списке
        function inPtLabelHTML(artist, dates) {
            const d = ptDateFor(artist, dates);
            if (!d) return '';
            return `<span class="last-in-pt in-pt-label">${d} ${UI.inPt}</span>`;
        }

        function getLastDate(item) {
            if (item.type === 'festival') {
                const allDates = item.concerts.flatMap(c => c.dates);
                return parseDay(allDates[allDates.length - 1]);
            }
            return parseDay(item.dates[item.dates.length - 1]);
        }

        // Месячные подписи в списке. Два независимых режима:
        //   MONTH_HEADINGS — простые заголовки месяцев в плоском списке,
        //     отбитые воздухом (включено). Заголовок вставляется прямо в
        //     container перед первым концертом месяца.
        //   MONTH_CARDS — каждый месяц в отдельной белой карточке-обёртке
        //     (.month-group) на сером фоне (ФИЧА НА ПАУЗЕ). Чтобы вернуть:
        //     MONTH_CARDS = true + раскомментировать CSS-блок «MONTH CARDS»
        //     в main.css + переключить .wrapper (см. фенс там) + снять
        //     стыковку intro-card / sticky-плашки.
        // MONTH_CARDS имеет приоритет: если он включён, заголовки идут
        // внутрь карточек месяца, а не плоско.
        const MONTH_HEADINGS = true;
        const MONTH_CARDS = true;

        // Дата начала — для группировки по месяцам (заголовки-разделители).
        function getStartDate(item) {
            if (item.type === 'festival') {
                const allDates = item.concerts.flatMap(c => c.dates).slice().sort();
                return parseDay(allDates[0]);
            }
            return parseDay(item.dates[0]);
        }

        // Ключ месяца «2026-3» (год+месяц) — чтобы March 2026 и March 2027
        // не схлопывались в один заголовок.
        const monthKey = (d) => `${d.getFullYear()}-${d.getMonth()}`;
        const monthLabel = (d) =>
            d.toLocaleDateString(LOCALE, { month: 'long' });

        // Простой заголовок месяца в плоском списке (без карточки-обёртки).
        function insertMonthHeading(date) {
            const heading = document.createElement('div');
            heading.className = 'month-heading';
            heading.textContent = monthLabel(date);
            container.appendChild(heading);
        }

        // Карточка месяца: обёртка с заголовком (uppercase, серый) сверху,
        // дальше в неё складываются карточки концертов этого месяца.
        // Возвращает элемент, в который рендерим карточки. (MONTH_CARDS)
        function startMonthGroup(date) {
            const group = document.createElement('div');
            group.className = 'month-group';
            const heading = document.createElement('div');
            heading.className = 'month-heading';
            heading.textContent = monthLabel(date);
            group.appendChild(heading);
            container.appendChild(group);
            return group;
        }

        // Есть ли вообще прошедшие концерты — если нет, кнопку не показываем
        const hasPast = data.some(item => getLastDate(item) < today);

        // Кнопка переключения прошедших концертов. Живёт в левой части
        // sticky-плашки (pastSlot). Текст переключается Show/Hide.
        let showPast = false;
        let toggleBtn = null;
        function syncPastLabel() {
            if (toggleBtn) toggleBtn.textContent = showPast ? UI.hide : UI.show;
        }
        if (hasPast) {
            toggleBtn = document.createElement('button');
            toggleBtn.className = 'toggle-past';
            syncPastLabel();
            toggleBtn.addEventListener('click', () => {
                showPast = !showPast;
                syncPastLabel();
                render();
                if (typeof onLayoutChange === 'function') onLayoutChange();
            });
            (pastSlot || container).appendChild(toggleBtn);
        }

        // Какие карточки раскрыты (по индексу в data)
        const expandedSet = new Set();

        // Первую показываемую карточку (первый предстоящий концерт/фестиваль)
        // открываем сразу
        const firstUpcomingIndex = data.findIndex(item => getLastDate(item) >= today);
        if (firstUpcomingIndex !== -1) {
            expandedSet.add(firstUpcomingIndex);
        }

        function insertDivider() {
            const divider = document.createElement('div');
            divider.className = 'today-divider';
            divider.innerHTML = `<div class="today-line"></div>`;
            container.appendChild(divider);
            dividerInserted = true;
        }

        let dividerInserted = false;

        function toggle(index) {
            const expanded = !expandedSet.has(index);
            if (expanded) {
                expandedSet.add(index);
            } else {
                expandedSet.delete(index);
            }

            // Обновляем только саму карточку, не пересоздавая её,
            // чтобы transition на margin и фоне отрабатывал
            const el = cardEls[index];
            if (el) {
                el.classList.toggle('expanded', expanded);
            }

            // Высота карточки меняется (transition ~0.25s), сообщаем наружу,
            // чтобы пересчитать высоту вьюпорта.
            if (typeof onLayoutChange === 'function') {
                onLayoutChange();
                // повторно после завершения CSS-анимации раскрытия
                setTimeout(onLayoutChange, 280);
            }
        }

        // Хранилище отрисованных карточек по индексу — чтобы тоггл менял
        // класс на существующем элементе (иначе transition не отрабатывает)
        const cardEls = {};

        // Внутренняя разметка карточки. Детали всегда в DOM —
        // их появление/скрытие анимируется через CSS по классу .expanded
        function buildCardInner(item) {
            if (item.type === 'festival') {
                // Если у фестиваля есть отмеченные (featured) артисты,
                // в свёрнутом виде показываем только их, остальных скрываем
                const hasFeatured = item.concerts.some(c => c.featured);

                let concertsHTML = '';
                item.concerts.forEach(concert => {
                    const formattedDate = formatDates(concert.dates);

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

                const festivalDates = festivalDateRange(item);
                const festivalPrice = festivalPriceRange(item.pricing);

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
                                    <span class="price">${festivalPrice}</span>
                                    <img src="/ticket.svg" alt="Ticket" class="ticket-icon">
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
                const formattedDates = formatDates(item.dates);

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
                                    <span class="price">${priceLabel(item.price)}</span>
                                    <img src="/ticket.svg" alt="Ticket" class="ticket-icon">
                                </a>
                            </div>
                        </div>
                    </div>
                    ${moreHTML(item)}
                `;
            }
        }

        function render() {
        container.innerHTML = '';
        dividerInserted = false;
        for (const k in cardEls) delete cardEls[k];

        // Текущий месяц и его карточка-обёртка. Сбрасываем на каждый
        // render(); на смене месяца открываем новую карточку месяца.
        // Активно только при MONTH_CARDS (см. флаг выше). Когда выключено —
        // карточки идут плоским списком прямо в container, как раньше.
        let currentMonth = null;
        let currentGroup = null;

        data.forEach((item, index) => {
            const expanded = expandedSet.has(index);
            const lastDate = getLastDate(item);
            const isPast = lastDate < today;

            // По умолчанию прошедшие концерты скрыты
            if (isPast && !showPast) {
                return;
            }

            // Разделитель «past / upcoming» показываем только когда видны прошедшие.
            // После него сбрасываем месяц, чтобы первый предстоящий снова
            // открыл свою карточку месяца.
            if (showPast && !dividerInserted && !isPast) {
                insertDivider();
                currentMonth = null;
                currentGroup = null;
            }

            // Новая подпись месяца перед первым концертом этого месяца.
            // MONTH_CARDS — карточка-обёртка; иначе MONTH_HEADINGS —
            // простой заголовок в плоском списке.
            if (MONTH_CARDS || MONTH_HEADINGS) {
                const startDate = getStartDate(item);
                const itemMonth = monthKey(startDate);
                if (itemMonth !== currentMonth) {
                    if (MONTH_CARDS) {
                        currentGroup = startMonthGroup(startDate);
                    } else {
                        insertMonthHeading(startDate);
                    }
                    currentMonth = itemMonth;
                }
            }

            const div = document.createElement('div');
            let cls = item.type === 'festival' ? 'festival-block' : 'concert';
            if (isPast) cls += ' past';
            if (expanded) cls += ' expanded';
            div.className = cls;

            div.innerHTML = buildCardInner(item);

            // Клик по карточке раскрывает детали; клик по цене — переход на билеты
            div.addEventListener('click', (e) => {
                if (e.target.closest('.ticket-link')) return;
                if (e.target.closest('.map-link')) return;
                if (e.target.closest('.more-link')) return;
                toggle(index);
            });

            cardEls[index] = div;
            (currentGroup || container).appendChild(div);
        });
        }

        render();
}

// ============================================================
// Переключатель PT/ES со слайдом.
// Грузим оба списка концертов (PT и ES) и справочник площадок,
// строим map «PT-артист → дата», чтобы в ES-списке показывать
// лейбл «<date> in PT» для артистов, уже играющих в Португалии.
// Данные ES лежат в concerts-es.json.
// ============================================================
// На страницах городов и артистов списка нет, там нужна только подписка.
if (document.getElementById('concerts')) Promise.all([
    fetch('/concerts.json').then(r => r.json()),
    fetch('/concerts-es.json').then(r => r.json()),
    fetch('/venues.json').then(r => r.json()).catch(() => ({})),
    // Собирается при деплое; локально без сборки файла нет, и ссылок «More» тоже
    fetch('/pages.json').then(r => (r.ok ? r.json() : {})).catch(() => ({})),
])
    .then(([ptData, esData, venues, pages]) => {
        ptData.forEach(item => {
            const first = (item.type === 'festival' ? item.concerts.flatMap(c => c.dates) : item.dates).slice().sort()[0];
            const page = pages[`${item.name || item.artist}|${first}`];
            if (page) item.page = page[IS_PT ? 'pt' : 'en'];
        });

        // Разворачиваем venue-ссылки в city/mapLink для обоих списков.
        resolveVenues(ptData, venues);
        resolveVenues(esData, venues);

        const root = document.getElementById('concerts');

        // Map «имя PT-артиста → дата его выступления в PT» (включая
        // участников фестивалей). Дата форматируется как в списке («Mar 6»).
        // Нужна и для подсветки серым, и для лейбла «Mar 6 in PT» в ES.
        const norm = (s) => (s || '').trim().toLowerCase();
        const ptDateMap = new Map();
        const addPt = (artist, dates) => {
            if (!artist || !dates || !dates.length) return;
            const key = `${norm(artist)}|${dates[0].slice(0, 4)}`;
            // Если артист встречается несколько раз — оставляем самую раннюю дату
            if (!ptDateMap.has(key)) ptDateMap.set(key, formatDates([dates[0]]));
        };
        ptData.forEach(item => {
            if (item.type === 'festival') {
                item.concerts.forEach(c => {
                    addPt(c.artist, c.dates);
                    // «Faith No More, The xx» — индексируем и каждого по отдельности
                    c.artist.split(', ').forEach(name => addPt(name, c.dates));
                    // Артисты из support тоже играют в PT — индексируем их по
                    // дате хедлайнера их дня, чтобы подсветка «in PT» работала
                    // и для них (напр. Nick Cave в support фестиваля).
                    (c.support || []).forEach(name => addPt(name, c.dates));
                });
            } else {
                addPt(item.artist, item.dates);
                item.artist.split(', ').forEach(name => addPt(name, item.dates));
            }
        });

        // Каркас: сегментный переключатель + два слайда (PT и ES) в «окне».
        // Скользящий индикатор (.country-toggle-thumb) ездит под активной
        // кнопкой; ширина/сдвиг задаются в JS по числу/индексу кнопок.
        root.innerHTML = `
            <div class="toggle-bar-sentinel" aria-hidden="true"></div>
            <div class="country-toggle-bar">
                <div class="past-slot">
                    <div class="past-slot-pane" data-country="pt"></div>
                    <div class="past-slot-pane" data-country="es" hidden></div>
                </div>
                <div class="country-toggle" role="tablist">
                    <span class="country-toggle-thumb" aria-hidden="true"></span>
                    <button class="country-toggle-btn active" data-country="pt" role="tab">PT</button>
                    <button class="country-toggle-btn" data-country="es" role="tab">ES</button>
                </div>
            </div>
            <div class="country-viewport">
                <div class="country-track">
                    <div class="country-pane" id="concerts-pt"></div>
                    <div class="country-pane" id="concerts-es"></div>
                </div>
            </div>
        `;

        const viewport = root.querySelector('.country-viewport');
        const track = root.querySelector('.country-track');
        const panePt = document.getElementById('concerts-pt');
        const paneEs = document.getElementById('concerts-es');
        const toggle = root.querySelector('.country-toggle');
        const thumb = root.querySelector('.country-toggle-thumb');
        const buttons = root.querySelectorAll('.country-toggle-btn');
        const pastSlotPt = root.querySelector('.past-slot-pane[data-country="pt"]');
        const pastSlotEs = root.querySelector('.past-slot-pane[data-country="es"]');

        // Тень появляется только когда плашка реально залипла у верха.
        // Sentinel стоит над плашкой; пока он виден — плашка на месте,
        // как только он ушёл за верхнюю кромку — добавляем .is-stuck.
        const bar = root.querySelector('.country-toggle-bar');
        const sentinel = root.querySelector('.toggle-bar-sentinel');
        if (bar && sentinel && 'IntersectionObserver' in window) {
            const stuckObserver = new IntersectionObserver(
                ([entry]) => bar.classList.toggle('is-stuck', !entry.isIntersecting),
                { threshold: [0] }
            );
            stuckObserver.observe(sentinel);
        }

        let activeCountry = 'pt';

        // Скользящий индикатор: ставим его под активную кнопку по её
        // фактическим offsetLeft/offsetWidth (относительно .country-toggle).
        function syncThumb() {
            const active = [...buttons].find(b => b.dataset.country === activeCountry);
            if (!active || !thumb) return;
            thumb.style.width = active.offsetWidth + 'px';
            thumb.style.transform = `translateX(${active.offsetLeft}px)`;
        }

        // Зазор между странами (должен совпадать с gap у .country-track в CSS)
        const GAP = 20;

        // Высота вьюпорта = высота активной панели. Так список не
        // наследует высоту соседней страны, и хвост более длинной
        // (неактивной) панели не торчит снизу.
        function syncHeight() {
            const activePane = activeCountry === 'es' ? paneEs : panePt;
            viewport.style.height = activePane.offsetHeight + 'px';
        }

        // Сдвиг трека под активную страну. PT — позиция 0; ES — сдвиг
        // влево на фактическую ширину одной панели + зазор. Считаем в
        // пикселях по реальной ширине панели, чтобы исключить любую
        // неоднозначность с процентами в translateX.
        function syncSlide() {
            const offset = activeCountry === 'es' ? -(panePt.offsetWidth + GAP) : 0;
            track.style.transform = `translateX(${offset}px)`;
        }

        // Колбэк раскрытия карточки пересчитывает высоту только если
        // меняли активную в данный момент страну.
        const onPtLayout = () => { if (activeCountry === 'pt') syncHeight(); };
        const onEsLayout = () => { if (activeCountry === 'es') syncHeight(); };

        renderConcertList(ptData, panePt, undefined, onPtLayout, pastSlotPt);
        renderConcertList(esData, paneEs, ptDateMap, onEsLayout, pastSlotEs);

        // «Show past concerts» в плашке принадлежит активной стране —
        // показываем слот активной, прячем неактивный.
        function syncPastSlot() {
            pastSlotPt.hidden = activeCountry !== 'pt';
            pastSlotEs.hidden = activeCountry !== 'es';
        }

        // aria-hidden на неактивной панели — и для доступности,
        // и чтобы отрубить её клики (см. CSS pointer-events).
        function syncAria() {
            panePt.setAttribute('aria-hidden', activeCountry === 'pt' ? 'false' : 'true');
            paneEs.setAttribute('aria-hidden', activeCountry === 'es' ? 'false' : 'true');
        }

        // Порядок стран — для свайпа (сосед слева/справа).
        const countries = ['pt', 'es'];

        // Единая точка смены активной страны: меняем состояние и
        // синхронизируем кнопки, сдвиг, индикатор, высоту, aria и слот
        // «show past». Используют и кнопки, и свайп.
        function setCountry(country) {
            if (country === activeCountry) return;
            if (!countries.includes(country)) return;
            activeCountry = country;
            buttons.forEach(b => b.classList.toggle('active', b.dataset.country === country));
            syncSlide();
            syncAria();
            syncPastSlot();
            syncHeight();
            syncThumb();
        }

        buttons.forEach(btn => {
            btn.addEventListener('click', () => setCountry(btn.dataset.country));
        });

        // Переключение свайпом по списку (в дополнение к кнопкам).
        // Жест считаем свайпом только если он заметно горизонтальный —
        // иначе это вертикальный скролл списка, его не трогаем. Тап по
        // карточке (раскрытие) тоже не задеваем: при малом смещении ничего
        // не делаем. preventDefault не зовём, чтобы не ломать скролл.
        const SWIPE_MIN = 45;   // мин. горизонтальный сдвиг (px) для переключения
        const SWIPE_RATIO = 1.4; // |Δx| должен превышать |Δy| во столько раз
        let touchStartX = 0;
        let touchStartY = 0;
        let touchActive = false;

        viewport.addEventListener('touchstart', (e) => {
            if (e.touches.length !== 1) { touchActive = false; return; }
            touchStartX = e.touches[0].clientX;
            touchStartY = e.touches[0].clientY;
            touchActive = true;
        }, { passive: true });

        viewport.addEventListener('touchend', (e) => {
            if (!touchActive) return;
            touchActive = false;
            const t = e.changedTouches[0];
            const dx = t.clientX - touchStartX;
            const dy = t.clientY - touchStartY;
            // Не горизонтальный или слишком короткий — не свайп.
            if (Math.abs(dx) < SWIPE_MIN) return;
            if (Math.abs(dx) < Math.abs(dy) * SWIPE_RATIO) return;
            const idx = countries.indexOf(activeCountry);
            // Палец влево (dx<0) → следующая страна; вправо → предыдущая.
            const nextIdx = dx < 0 ? idx + 1 : idx - 1;
            if (nextIdx < 0 || nextIdx >= countries.length) return;
            setCountry(countries[nextIdx]);
        }, { passive: true });

        // Стартовая высота, aria, сдвиг и индикатор. Картинки (иконки
        // билета/карты) могут догрузиться позже и изменить высоту —
        // пересчитываем по load.
        syncAria();
        syncPastSlot();
        syncHeight();
        syncSlide();
        syncThumb();
        // При ресайзе меняется ширина панели/кнопок — пересчитываем сдвиг,
        // высоту и индикатор. disable-transition на время ресайза, чтобы
        // трек и индикатор не «ехали» рывками.
        const onResize = () => {
            const prevTrack = track.style.transition;
            const prevThumb = thumb ? thumb.style.transition : '';
            track.style.transition = 'none';
            if (thumb) thumb.style.transition = 'none';
            syncSlide();
            syncHeight();
            syncThumb();
            requestAnimationFrame(() => {
                track.style.transition = prevTrack;
                if (thumb) thumb.style.transition = prevThumb;
            });
        };
        window.addEventListener('load', () => { syncHeight(); syncSlide(); syncThumb(); });
        window.addEventListener('resize', onResize);
    })
    .catch(error => console.error('Ошибка загрузки данных:', error));

// Подписка на рассылку.
// Локально (localhost) форма стучится в server.js на порту 3000.
// На проде (Netlify) — в serverless-функцию. И там, и там API-ключ Brevo
// живёт только на сервере, в браузер не попадает.
const IS_LOCAL = ['localhost', '127.0.0.1'].includes(location.hostname);
const SUBSCRIBE_ENDPOINT = IS_LOCAL
    ? 'http://localhost:3000/subscribe'
    : '/.netlify/functions/subscribe';

function initSubscribeForm() {
    const form = document.querySelector('.subscribe-form');
    if (!form) return;

    const input = form.querySelector('.subscribe-input');
    const button = form.querySelector('.subscribe-button');
    const message = form.querySelector('.subscribe-message');

    function setMessage(text, type) {
        message.textContent = text;
        message.classList.remove('success', 'error');
        if (type) message.classList.add(type);
    }

    form.addEventListener('submit', async (e) => {
        e.preventDefault();

        const email = input.value.trim();
        if (!email || !input.checkValidity()) {
            setMessage(UI.badEmail, 'error');
            input.focus();
            return;
        }

        button.disabled = true;
        setMessage(UI.sending, null);

        try {
            if (SUBSCRIBE_ENDPOINT) {
                const res = await fetch(SUBSCRIBE_ENDPOINT, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
                    body: JSON.stringify({ email })
                });
                if (!res.ok) throw new Error('Request failed');
            } else {
                // Заглушка, пока бэкенд не подключён
                await new Promise(r => setTimeout(r, 500));
            }

            form.reset();
            setMessage(UI.done, 'success');
            button.disabled = false;
        } catch (err) {
            setMessage(UI.fail, 'error');
            button.disabled = false;
        }
    });
}

// Навешиваем обработчик после готовности DOM — на случай, если скрипт
// загружен в <head> без defer или форма появляется позже.
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initSubscribeForm);
} else {
    initSubscribeForm();
}
