// Светлая и тёмная тема. Первое значение ставит строчка в <head> (build/layout.mjs).
// Человек ни разу не нажимал — сайт следует за его системой.
const root = document.documentElement;
const button = document.querySelector('.theme');
const system = matchMedia('(prefers-color-scheme: dark)');
const chosen = () => { try { return localStorage.getItem('theme'); } catch { return null; } };

const set = (theme) => {
    root.dataset.theme = theme;
    button.setAttribute('aria-pressed', theme === 'dark');
};
set(root.dataset.theme);

button.addEventListener('click', () => {
    const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem('theme', next); } catch { /* запомним до ухода со страницы */ }
    // Плавно, если браузер умеет
    if (document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) document.startViewTransition(() => set(next));
    else set(next);
});

system.addEventListener('change', () => { if (!chosen()) set(system.matches ? 'dark' : 'light'); });
// Тему сменили в другой вкладке
addEventListener('storage', (e) => { if (e.key === 'theme' && e.newValue) set(e.newValue); });
