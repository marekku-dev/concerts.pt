// Язык страницы и подписи: /pt/ — португальский, остальное — английский
export const LANG = document.documentElement.lang.startsWith('pt') ? 'pt' : 'en';

const TEXT = {
    en: {
        isNew: 'new', yours: "You're going", today: 'today', tomorrow: 'tomorrow', inDays: (n) => `in ${n} days`, mailSet: "Done. We'll write the evening before.", saving: 'Saving…',
        badEmail: 'Please enter a valid email address.', sending: 'Subscribing…', done: "You're in. We'll be in touch.", fail: 'Something went wrong. Please try again.',
    },
    pt: {
        isNew: 'novo', yours: 'Os seus concertos', today: 'hoje', tomorrow: 'amanhã', inDays: (n) => `daqui a ${n} dias`, mailSet: 'Está feito. Escrevemos na véspera.', saving: 'A guardar…',
        badEmail: 'Introduza um email válido.', sending: 'A subscrever…', done: 'Está feito. Até breve.', fail: 'Algo correu mal. Tente novamente.',
    },
};
export const UI = TEXT[LANG];
