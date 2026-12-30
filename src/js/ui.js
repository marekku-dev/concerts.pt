// Язык страницы и подписи: /pt/ — португальский, остальное — английский
export const LANG = document.documentElement.lang.startsWith('pt') ? 'pt' : 'en';

const TEXT = {
    en: {
        isNew: 'new',
        badEmail: 'Please enter a valid email address.', sending: 'Subscribing…', done: "You're in. We'll be in touch.", fail: 'Something went wrong. Please try again.',
    },
    pt: {
        isNew: 'novo',
        badEmail: 'Introduza um email válido.', sending: 'A subscrever…', done: 'Está feito. Até breve.', fail: 'Algo correu mal. Tente novamente.',
    },
};
export const UI = TEXT[LANG];
