// Память браузера. В приватном режиме её может не быть, тогда сайт работает без неё.
export const load = (key) => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };
export const save = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* не страшно */ } };
