// Живое видео. Плеер YouTube появляется только после нажатия, в режиме без отслеживающих cookies.
// На паузе и в конце карточка сворачивается обратно в обложку. Плеер при этом остаётся под ней,
// поэтому следующее нажатие продолжает с того же места.
const HOST = 'https://www.youtube-nocookie.com';
const PLAYING = 1;
const PAUSED = 2;
const ENDED = 0;

document.querySelectorAll('.page-video').forEach((card) => {
    const cover = card.querySelector('.video');
    let frame;
    let state;
    let timer;

    const send = (data) => frame.contentWindow.postMessage(JSON.stringify({ id: 1, channel: 'widget', ...data }), HOST);
    const command = (func) => send({ event: 'command', func, args: [] });

    const open = () => {
        clearTimeout(timer);
        if (card.matches('.playing')) return;
        card.classList.add('playing');
        frame.inert = false;
        // На широком экране карточка вырастает (src/css/pages.css), потом ставим её в середину окна
        if (matchMedia('(min-width: 769px)').matches) setTimeout(() => card.scrollIntoView({ block: 'center', behavior: 'smooth' }), 340);
    };

    // Перемотка тоже начинается с короткой паузы, поэтому сворачиваем не сразу
    const close = () => {
        clearTimeout(timer);
        timer = setTimeout(() => {
            if (document.fullscreenElement || (state !== PAUSED && state !== ENDED)) return;
            const focused = document.activeElement === frame;
            card.classList.remove('playing');
            frame.inert = true;
            if (focused) cover.focus({ preventScroll: true });
        }, 700);
    };

    const create = () => {
        frame = document.createElement('iframe');
        frame.src = `${HOST}/embed/${cover.dataset.video}?autoplay=1&playsinline=1&rel=0&enablejsapi=1&origin=${encodeURIComponent(location.origin)}`;
        frame.title = cover.getAttribute('aria-label');
        frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
        frame.referrerPolicy = 'strict-origin-when-cross-origin';
        card.prepend(frame);

        // Просим плеер сообщать о паузе: повторяем, пока он не загрузится и не ответит
        const hello = setInterval(() => send({ event: 'listening' }), 250);
        addEventListener('message', (e) => {
            if (e.source !== frame.contentWindow || e.origin !== HOST) return;
            clearInterval(hello);
            let data;
            try { data = JSON.parse(e.data); } catch { return; }
            const next = data.event === 'onStateChange' ? data.info : data.info && data.info.playerState;
            if (typeof next !== 'number' || next === state) return;
            state = next;
            if (state === PLAYING) open();
            else if (state === PAUSED || state === ENDED) close();
            else clearTimeout(timer);
        });
        document.addEventListener('fullscreenchange', () => { if (state === PAUSED || state === ENDED) close(); });
    };

    cover.addEventListener('click', (e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        if (frame) command('playVideo');
        else create();
        open();
        frame.focus({ preventScroll: true });
    });
});
