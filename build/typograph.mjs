// Типограф: проходит по тексту готовых страниц при сборке, сами данные не меняет.
// Неразрывные пробелы после коротких слов, внутри дат и чисел с единицами, перед тире; типографский апостроф.
const SHORT = {
    en: 'a|an|the|in|on|at|of|to|by|or|and|for|as|is|if|no|so|from|with|via|i|de|da|do|das|dos|del',
    pt: 'a|o|as|os|e|é|à|às|ao|aos|de|da|do|das|dos|em|no|na|nos|nas|um|uma|por|com|se|ou|que|não|até|ser|via',
};
const MONTHS = {
    en: '(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec|January|February|March|April|June|July|August|September|October|November|December)',
    pt: '(?:jan|fev|mar|abr|mai|jun|jul|ago|set|out|nov|dez)',
};
const UNITS = 'minutes?|min|metres?|metros?|minutos?|km|am|pm|euros?|years?|anos?|days?|dias?|artists|artistas|songs|cities|cidades';
const NB = '\u00a0';

const rules = Object.fromEntries(Object.keys(SHORT).map((l) => [l, [
    // Апостроф: isn't, D'Santiago, '27
    [/(?<=[\p{L}\d])(?:'|&#39;)(?=\p{L}|\s|$|[.,:;!?)”»])/gu, '’'],
    // Короткое слово держится за следующее
    [new RegExp(`(?<![\\p{L}\\p{N}’'&-])(${SHORT[l]}) (?=\\S|$)`, 'giu'), `$1${NB}`],
    // Тире не начинает строку
    [/ (?=[–—](?:\s|$))/g, NB],
    [new RegExp(`(\\d) (?=(?:${UNITS})(?![\\p{L}]))`, 'gu'), `$1${NB}`],
    // Название города целиком: «Viana do Castelo», «Póvoa de Varzim»
    [/(Viana|Póvoa|Figueira|Paredes) (?=d[aeo]\s)/g, `$1${NB}`],
    // co-wrote не рвётся после дефиса
    [/(?<!\p{L})(co-)(?=\p{L})/giu, '$1\u2060'],
    // «8–10» не рвётся после тире
    [/(\d–)(?=\d)/g, '$1\u2060'],
    // «Apr 2», «July 8–10, 2027», «2 abr»
    ...(l === 'en'
        ? [[new RegExp(`(?<![\\p{L}])(${MONTHS.en}) (?=\\d)`, 'gu'), `$1${NB}`], [/(\d,) (?=20\d\d(?!\d))/g, `$1${NB}`]]
        : [[new RegExp(`(\\d) (?=${MONTHS.pt}(?![\\p{L}]))`, 'gu'), `$1${NB}`]]),
]]));

export const typo = (text, l) => rules[l].reduce((s, [from, to]) => s.replace(from, to), text);

// Имя до двадцати знаков не разрываем: «Alex Warren / in Figueira da Foz», а не «Alex / Warren in…»
export const whole = (name) => (name.length <= 20 ? name.replace(/ /g, NB) : name);

// Только видимый текст: код, стили, разметка для Google и атрибуты остаются как есть
export const typoHTML = (html, l) => {
    const at = html.indexOf('<body');
    return at < 0 ? html : html.slice(0, at) + html.slice(at)
        .split(/(<(script|style|textarea|svg)\b[\s\S]*?<\/\2>|<[^>]+>)/g)
        // split отдаёт текст, тег и имя тега по очереди
        .map((part, i) => (i % 3 === 0 ? typo(part, l) : i % 3 === 1 ? part || '' : ''))
        .join('');
};
