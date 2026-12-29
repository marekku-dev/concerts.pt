// Главная: список концертов в Португалии
import { loadConcerts } from './data.js';
import { renderConcertList } from './list.js';

loadConcerts()
    .then(({ concerts, trips }) => renderConcertList(concerts, trips, document.getElementById('concerts')))
    .catch(error => console.error('Ошибка загрузки данных:', error));
