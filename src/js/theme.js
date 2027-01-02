// Светлая и тёмная тема. Первое значение ставит строчка в <head> (build/layout.mjs).
// Человек ни разу не нажимал — сайт следует за его системой.
const root = document.documentElement;
const button = document.querySelector('.theme');
const system = matchMedia('(prefers-color-scheme: dark)');
let last; // последняя смена: нажали дважды подряд — первая не мешает второй
const chosen = () => { try { return localStorage.getItem('theme'); } catch { return null; } };

const set = (theme) => {
    root.dataset.theme = theme;
    button.setAttribute('aria-pressed', theme === 'dark');
};
set(root.dataset.theme);

button.addEventListener('click', () => {
    const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem('theme', next); } catch { /* запомним до ухода со страницы */ }
    // Вся страница перетекает одним движением (base.css). Свои анимации карточек и надписей
    // на это время выключены: у них другая длительность, и смена шла бы рывками.
    if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) { set(next); return; }
    root.classList.add('switching');
    last = document.startViewTransition(() => set(next));
    const mine = last;
    mine.finished.finally(() => { if (mine === last) root.classList.remove('switching'); });
});

system.addEventListener('change', () => { if (!chosen()) set(system.matches ? 'dark' : 'light'); });
// Тему сменили в другой вкладке
addEventListener('storage', (e) => { if (e.key === 'theme' && e.newValue) set(e.newValue); });
