// Главная: список концертов Португалии и Испании с переключателем PT/ES
import { loadArchive, loadConcerts, portugalDate, rememberPortugal } from './data.js';
import { renderConcertList } from './list.js';
import { UI } from './ui.js';

// Подпись «Jan 10 in PT» у артиста в испанском списке
function inPtLabelHTML(artist, dates) {
    const date = portugalDate(artist, dates);
    return date ? `<span class="last-in-pt in-pt-label">${date} ${UI.inPt}</span>` : '';
}

function start({ pt, es }) {
    const root = document.getElementById('concerts');
    rememberPortugal(pt);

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

    renderConcertList(pt, panePt, {
        onLayout: onPtLayout,
        past: { slot: pastSlotPt, load: () => loadArchive().then(a => a.pt) },
    });
    renderConcertList(es, paneEs, {
        onLayout: onEsLayout,
        inPtLabel: inPtLabelHTML,
        past: { slot: pastSlotEs, load: () => loadArchive().then(a => { rememberPortugal(a.pt); return a.es; }) },
    });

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
}

loadConcerts().then(start).catch(error => console.error('Ошибка загрузки данных:', error));
