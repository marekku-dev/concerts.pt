// Язык страницы и подписи: /pt/ — португальский, остальное — английский
export const LANG = document.documentElement.lang.startsWith('pt') ? 'pt' : 'en';

const TEXT = {
    en: {
        
        badEmail: 'Please enter a valid email address.', sending: 'Subscribing…', done: "You're in. See you at the start of the month.", fail: 'Something went wrong. Please try again.',
    },
    pt: {
        
        badEmail: 'Introduza um email válido.', sending: 'A subscrever…', done: 'Está feito. Até ao início do mês.', fail: 'Algo correu mal. Tente novamente.',
    },
};
export const UI = TEXT[LANG];
