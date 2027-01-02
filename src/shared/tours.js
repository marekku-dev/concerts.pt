// Даты записей и склейка туров: общее для главной и собранных страниц

// Дата концерта — местный день, а не полночь по UTC: иначе в Америке
// все даты показывались бы на день раньше.
export const parseDay = (iso) => new Date(`${iso}T00:00:00`);
export const allDates = (item) => (item.type === 'festival' ? item.concerts.flatMap(c => c.dates) : item.dates).slice().sort();

// Один тур, несколько городов: в данных это отдельные записи (у каждой своя
// страница и билеты), а в списке — одна строка с общими датами. Города видны
// в раскрытой карточке. Склеиваем записи одного артиста, если между датами
// не больше двух недель. У большого тура перерывы бывают длиннее.
// Тур, где городов столько и больше, показываем по-своему: сеткой городов
export const BIG_TOUR = 5;

export function groupTours(data) {
    const out = [];
    data.forEach(item => {
        const same = item.type !== 'festival' && out.find(o => o.type !== 'festival' && o.artist === item.artist
            && Math.abs(parseDay(item.dates[0]) - parseDay(o.dates[o.dates.length - 1])) <= (item.bigTour ? 90 : 14) * 864e5);
        if (!same) { out.push(item); return; }
        out[out.indexOf(same)] = {
            artist: item.artist, look: same.look, year: same.year, bigTour: item.bigTour,
            dates: [...same.dates, ...item.dates].sort(),
            lastInPortugal: same.lastInPortugal || item.lastInPortugal,
            stops: [...(same.stops || [same]), item],
        };
    });
    return out;
}
