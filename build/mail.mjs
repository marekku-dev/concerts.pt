// Концерты для писем: те же названия, даты и адреса страниц, что на сайте
import { SITE, YEAR } from './config.mjs';
import { pt } from './events.mjs';
import { url } from './util.mjs';
import { addYear, formatDates } from '../src/shared/format.js';

const plain = (html) => html.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');

export const mailEvents = () => pt.filter((e) => e.slug).map((e) => ({
    name: e.name, city: e.cities.join(', '), venue: e.stops.length > 1 ? '' : e.venue,
    dates: e.dates, when: addYear(formatDates(e.dates, 'en'), e.year === YEAR ? '' : e.year, 'en'),
    url: SITE + url('en', e.slug.en),
    headliners: e.fest ? e.concerts.map((c) => c.artist) : [],
    fact: e.fact && !e.fest ? plain(e.fact.en) : '',
    announced: e.announced, added: e.added, big: e.big, soldOut: e.price === 'Sold out',
}));
