// Плеер YouTube появляется только после нажатия, в режиме без отслеживающих cookies
document.addEventListener('click', (e) => {
    const link = e.target.closest('.video');
    if (!link || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    const frame = document.createElement('iframe');
    frame.className = 'video';
    frame.src = `https://www.youtube-nocookie.com/embed/${link.dataset.video}?autoplay=1&playsinline=1&rel=0`;
    frame.title = link.getAttribute('aria-label');
    frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    const card = link.closest('.page-video');
    link.replaceWith(frame);
    frame.focus({ preventScroll: true });
    // На широком экране карточка вырастает (src/css/pages.css), потом ставим её в середину окна
    card.classList.add('playing');
    if (matchMedia('(min-width: 769px)').matches) setTimeout(() => card.scrollIntoView({ block: 'center', behavior: 'smooth' }), 340);
});
