# Воскресная проверка

Файлы с данными не читай целиком, для этого есть `tools/check.js`:

| Команда | Что даёт |
|---|---|
| `node tools/check.js due` | концерты ближайших 28 дней: дата, цена, ссылка |
| `node tools/check.js new` | имена, которые не надо искать: на сайте, отклонены, уже предложены |
| `node tools/check.js week` | всё, что уже на сайте, афиши фестивалей и список пробелов |
| `node tools/check.js show "Muse"` | полная запись |
| `node tools/check.js styles` | какие стили уже есть и у кого |
| `node tools/check.js validate` | ошибки в данных, запускать перед коммитом |

Остальные правки вноси скриптом на Python или Node, который меняет только нужную запись: отступ 2 пробела, кириллица и диакритика как есть.

**Страницы setlist.fm не открываем и не читаем никаким способом:** их условия запрещают автоматический сбор. Сетлисты и приезды берём только через их API, это делает сам сайт.

**Живой сайт concerts.pt не открываем, ни до публикации, ни после:** такие заходы попадают в статистику посещений. Результат смотрим в собранной папке `dist/` или на localhost.

Не больше 40 веб-запросов. Начни с `node tools/check.js week`.

1. **Новые концерты** за неделю (`node tools/check.js new`, спорные записывай в `data/seen.json`) в Португалии и Испании по критериям из `docs/criteria.md`. Отдельно Порту: Super Bock Arena, Coliseu Porto Ageas, Casa da Música, Estádio do Dragão. Если тур заезжает и в Лиссабон, и в Порту, добавляй оба города.
2. **Фестивали.** Афиши португальских фестивалей держи полными: все артисты, а не только крупные имена.
   - Португалия: Primavera Sound Porto, NOS Alive, Ageas Cooljazz, MEO Marés, Vodafone Paredes de Coura (ждём разбивку по дням), MEO Kalorama 26–28.08.2027 (ждём первые имена), Vilar de Mouros (ждём даты), MIMO Guimarães и Sudoeste (ждём подтверждения), Afro Nation, FMM Sines. Rock in Rio Lisboa в 2027 нет, следующий в июне 2028.
   - Испания: Primavera Sound Barcelona, Mallorca Live, O Son do Camiño, Azkena Rock, Sónar, Starlite Marbella, Resurrection Fest, Barcelona Rock Fest, Mad Cool, Cruïlla, Bilbao BBK Live.
   - Маленькие и региональные фестивали тоже: там бывают большие имена вне Лиссабона (Editors в Повуа-ди-Варзин, The Cardigans в Визеу, Louis Tomlinson в Фигейре). Полный список с афишами: `https://fluxmedia.pt/festivais-portugal-2027-datas-cartazes/`, концерты вне Лиссабона: `https://fluxmedia.pt/concertos-portugal-2027-agenda-festivais/`. Имя подтверди на сайте фестиваля или билетов. Афиши ещё не вышли, следим: Extramuralhas (Лейрия), Gouveia Art Rock, Festival MED (Лоле), FMM Sines, Festival do Crato, Expofacic, Feira de São Mateus (Визеу), Super Bock em Stock, Semibreve, Misty Fest, MEO Monte Verde.
   - Где афиша: у Primavera на `/en/porto` (адрес `/en/porto/lineup` показывает Барселону), у NOS Alive на `/primeiro-dia/`, `/segundo-dia/`, `/terceiro-dia/`, у MEO Marés на `/cartaz/`, у Cooljazz на `/cartaz.html`, но картинками.
3. **Концерты ближайших 8 недель:** отмены, переносы, sold out, цены, вторые даты.
4. **Пробелы** из конца списка `week`: время, разогрев, возраст, продолжительность, цены, факты.
5. Dream Theater (21.11.2027) и Meshuggah (21.10.2027) в Мадриде убраны, пока даты не видны на официальных страницах. Не появился ли у Avenged Sevenfold концерт в Португалии: их ищут на сайте.

Критерии и источники — `docs/criteria.md`, формат записей и проверка перед коммитом — `docs/data.md`.
