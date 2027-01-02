# 2027: критерии и концерты-кандидаты

Собрано 27 декабря 2026. Внесено на сайт в тот же день: 31 концерт и 5 фестивалей в `concerts.json`, 30 записей и 11 фестивалей в `concerts-es.json`.

Отметки проверки: **✓** — сверено с сайтом артиста, площадки, промоутера или фестиваля. Без отметки — дата из афиш и СМИ, перед публикацией открыть страницу билетов.

---

## 1. Критерии

### Что показал список 2026 года

- Португалия: 22 сольных концерта и 8 фестивалей. Испания: 32 и 8.
- Сольные артисты почти все приезжие. Исключение — Rosalía в испанском списке: местная, но мирового уровня.
- Нижняя граница по залу — LAV (Mac DeMarco), обычный уровень — Campo Pequeno и MEO Arena, верх — стадионы.
- Жанр не фильтр: рядом Bad Bunny, Sigur Rós, Iron Maiden и Einaudi. Общее у них — узнаваемое имя.

### Обязательные условия

1. **Международный артист.** Местные — только в составе фестиваля, либо если это имя мирового уровня, как Rosalía.
2. **Масштаб.** Подходит любое из трёх:
   - зал от Campo Pequeno / Coliseu / Super Bock Arena и крупнее; в Испании от Palacio Vistalegre / Sant Jordi Club;
   - хедлайнер или вторая строка крупного фестиваля;
   - клуб уровня LAV или La Riviera, если имя обычно собирает залы больше или его знают вне жанра.
3. **Подтверждено.** Есть страница билетов или анонс артиста, площадки, промоутера. Слухи и «ожидается» не берём.
4. **Сам артист.** Трибьюты, симфонические программы и «The Music of…» не берём или явно подписываем.

### Что поднимает приоритет

- Первый приезд в Португалию или перерыв от трёх лет (`lastInPortugal`). В 2026-м так было у 26 из 41 артиста с известной датой прошлого приезда.
- Единственная дата на Пиренеях.
- Прощальный тур, воссоединение, юбилей альбома.
- Известный человек в составе или песня, которую знают все, даже если не знают группу.
- Необычное место: стадион, замок, пляж, парк.

### Что отслеживать по каждой записи

| Поле | Зачем |
|---|---|
| Даты и добавленные вечера | вторые даты появляются через дни после старта продаж |
| Статус продаж | в продаже / мало / sold out; распроданное помечать, а не удалять |
| Цена от и до | формат сайта `€45...240` |
| Площадка | slug из `venues.json` |
| Официальная ссылка | конкретное событие, а не поиск Ticketmaster |
| Последний приезд в Португалию | подпись «since YYYY» |
| Есть ли дата в соседней стране | испанская карточка гаснет, если артист играет в Португалии |
| Перенос, отмена, замена площадки | проверять за месяц и за неделю |
| Дата проверки и источник | видно, что устарело |

### Как часто проверять

- **Январь–март:** раз в неделю — фестивали добирают составы.
- **Апрель–июнь:** раз в две недели, плюс расписание по дням.
- **Сентябрь–декабрь:** раз в неделю — анонсы туров и фестивалей на 2028.
- **Источники:** сайты артистов → MEO Arena, Everything is New, Live Nation → Ticketline, Blueticket, BOL, Ticketmaster.es → афиши СМИ только как подсказка.

---

## 2. Португалия: сольные

### Брать

| Дата | Артист | Где | Заметка |
|---|---|---|---|
| 10 янв | Muse ✓ | MEO Arena, Лиссабон | |
| 21 янв | Bullet For My Valentine + Pendulum | Campo Pequeno, Лиссабон | |
| 11 мар | Royal Blood ✓ | Coliseu, Лиссабон | |
| 20 мар | Mastodon ✓ | Sala Tejo, MEO Arena | |
| 26 мар | Damien Rice ✓ | Coliseu, Лиссабон | sold out |
| 5 и 6 апр | Simple Minds + Level 42 ✓ | Super Bock Arena, Порту / Campo Pequeno, Лиссабон | |
| 6 апр | Thirty Seconds to Mars ✓ | MEO Arena | в один вечер с Simple Minds |
| 13 апр | Megadeth | Campo Pequeno, Лиссабон | прощальный тур; дата подтверждена на Ticketline |
| 15 апр | Sabaton ✓ | MEO Arena | |
| 27 и 28 мая | U2 + Wolf Alice ✓ | Estádio da Luz | оба вечера sold out |
| 15 июн | Patti Smith ✓ | Coliseu, Лиссабон | sold out |
| 16 июн | Simply Red ✓ | MEO Arena | |
| 18 июн | Karol G | Estádio da Luz | |
| 28 июн | Toto + Todd Rundgren | Jardins do Marquês, Оэйраш | |
| 30 июн | Jennifer Lopez ✓ | Estádio José Alvalade | €95–140 |
| 1 и 2 июл | James Blunt | Campo Pequeno / Lamego | |
| 4 июл | Motionless In White + гости ✓ | MEO Arena | |
| 18 июл | Alex Warren | Figueira da Foz | |
| 22 июл | Don Omar ✓ | MEO Arena | |
| 14 и 15 авг | Bruno Mars ✓ | Estádio do Restelo | sold out |
| 8, 9 и 10 сен | Nick Cave + Colin Greenwood ✓ | Coliseu, Лиссабон | все sold out; Гринвуд из Radiohead |
| 18 сен | The Cardigans | ROCK&DÃO, Визеу | «Lovefool» |
| 21 сен | The Flaming Lips | LAV, Лиссабон | €40–45 |
| 10 окт | The Teskey Brothers ✓ | Campo Pequeno | |
| 11 окт | Epica | Campo Pequeno | |
| 22 окт | Meshuggah + Periphery | Campo Pequeno | |
| 6 ноя | Mika | Campo Pequeno | €40–145 |
| 7 ноя | Till Lindemann | Campo Pequeno | вокалист Rammstein |
| 20 ноя | Dream Theater | Campo Pequeno | |
| 24 и 26 ноя | Tindersticks | Coliseu, Лиссабон / Порту | |
| 26 ноя | Within Temptation ✓ | MEO Arena | €40–50 |
| 30 ноя | Heilung | Campo Pequeno | |

### Не берём (решено 27 декабря 2026)

- **Масштаб подходит, аудитория уже:** Aitana (6 фев, sold out), Jorge Drexler (13 мар), Luísa Sonza (17 апр ✓), Pablo Alborán (14 мая), Luan Santana (26 июн), Morat (30 июн), Morad (1 и 2 окт ✓), Il Volo (28 окт, Порту).
- **Имя интереснее зала:** Panda Bear & Sonic Boom (31 янв), Nouvelle Vague (10–14 фев, пять городов), Saint Etienne (21 мар), Beth Hart (25 мар), Snarky Puppy (31 мар и 1 апр), Passenger (1 апр ✓), Jake Bugg (4 апр ✓), Philip Glass Ensemble (9 апр), Rodrigo y Gabriela (11 и 12 мая), The Brian Jonestown Massacre (30 мая), Ibrahim Maalouf (4 июн), Steve Hackett (30 и 31 окт).
- **The World of Hans Zimmer** (17 мая ✓, MEO Arena): это оркестровое шоу, а не «Hans Zimmer Live» 2026 года. Подписать или не брать.

---

## 3. Португалия: фестивали

### Те, что были на сайте в 2026

| Фестиваль | 2027 | Состав |
|---|---|---|
| Primavera Sound Porto | 10–13 июн; день €80, пасс €190 | **10:** Fontaines D.C., Lola Young, Tinashe, Dinosaur Jr. **11:** Hayley Williams, beabadoobee, Kim Petras, ANOHNI. **12:** FKA twigs, The Chemical Brothers, Metronomy, CHVRCHES, Wilco. **13:** Josh Baker, Cloonee |
| NOS Alive | 8–10 июл ✓; день €89, 2 дня €178, 3 дня €210 | **8:** The Strokes, Jungle, The Neighbourhood, Beirut, Paris Paloma. **9:** Faith No More, The xx, Placebo, Leon Bridges. **10:** Tame Impala, sombr, Myles Smith, Kehlani, James Blake |
| Ageas Cooljazz | июль, по концертам | **15:** Jack Johnson. **17:** John Legend. **24:** alt-J. **27:** Gregory Porter. **28:** Feist |
| Vodafone Paredes de Coura | 18–21 авг ✓; пасс €140 | Pavement, Foals, Hot Chip, Yung Lean, Courtney Barnett, Angine de Poitrine ✓; по дням ещё не разбит |
| MEO Kalorama | 26–28 авг ✓ | имён пока нет |
| Vilar de Mouros | даты не объявлены | — |
| MIMO Guimarães | не подтверждён | на сайте фестиваля Португалии в планах нет |
| Rock in Rio Lisboa | **не проводится** | следующий 17, 18, 24, 25 июня 2028 ✓ |

### Похожие, стоит добавить

| Фестиваль | 2027 | Почему |
|---|---|---|
| MEO Marés, Матозиньюш | 16–18 июл; день €60, пасс €120 | Rod Stewart (16), Meghan Trainor и Ne-Yo (17) |
| The Away From Home, Figueira da Foz | 23–24 июл; пасс €130 | фестиваль Louis Tomlinson; Rag'n'Bone Man, Oliver Heldens |
| Afro Nation, Портиман | 9–11 июн | Davido, Rema, Fally Ipupa, Omah Lay |
| NEOPOP, Виана-ду-Каштелу | 5–7 авг | Richie Hawtin, Dixon, Dax J |
| FMM Sines | 16–24 июл ✓ | состава нет, следить весной |
| SonicBlast, Каминья | 12–14 авг; пасс €100 | Fu Manchu, Uncle Acid, John Garcia; нишевый |
| Coala, Кашкайш | 29–30 мая | Zeca Pagodinho, Alcione; бразильский |
| Festival MED, Лоле | 24–27 июн | состава нет |
| Boom | 18–25 июл | sold out |

**Под вопросом:** Sudoeste (возвращение в 2027 не подтверждено), Evil Live, North Music Festival.

**Что устарело в `festivals-watchlist.md`:** Afro Nation переехал с июля на 9–11 июня; Sumol Summer Fest теперь в Синтре, 2–3 июля; Lisb-On — 25–26 июня.

---

## 4. Испания: сольные

| Дата | Артист | Где |
|---|---|---|
| 19–20, 23–24 янв | Muse ✓ | Movistar Arena, Мадрид / Roig Arena, Валенсия |
| 22, 23 янв | Bullet For My Valentine | Vistalegre, Мадрид / Sant Jordi Club, Барселона |
| 31 янв | aespa | Palau Sant Jordi, Барселона |
| 9, 10 мар | The Warning | Vistalegre, Мадрид / Sant Jordi Club, Барселона |
| 18, 20, 23 мар | Manowar | Мадрид / Бадалона / Валенсия |
| 31 мар | Tash Sultana | Movistar Arena, Мадрид |
| 7 апр | Simple Minds | Movistar Arena, Мадрид |
| 8, 9 апр | Thirty Seconds to Mars ✓ | Movistar Arena, Мадрид / Roig Arena, Валенсия |
| 10, 12 апр | Megadeth + Black Label Society + Testament | Бадалона / Мадрид |
| 29 апр, 2, 5, 8 мая | Scorpions | Барселона / Ла-Корунья / Бильбао / Мадрид |
| 1, 2, 5, 6 мая | Olivia Rodrigo | Palau Sant Jordi, Барселона |
| 7 мая | Hilary Duff | Movistar Arena, Мадрид |
| 13, 15, 17 мая | U2 ✓ | Estadi Olímpic, Барселона; 13 и 15 sold out |
| 22, 24 мая | U2 ✓ | La Cartuja, Севилья; 22 sold out |
| 23 мая | Fall Out Boy | Movistar Arena, Мадрид |
| 27, 28 мая | Gracie Abrams | Palau Sant Jordi, Барселона |
| 3–4, 11–13, 24–27 июн | Karol G | Барселона / Севилья / Мадрид |
| 13 июн | Calvin Harris | Mallorca Live, Майорка (день закрытия, отдельный билет) |
| 20, 21 июн | Queens of the Stone Age | Icónica, Севилья / Roig Arena, Валенсия |
| 6, 8 июл | Alice Cooper (Марбелья ✓) | Мурсия / Starlite, Марбелья |
| 9 июл | Lynyrd Skynyrd | Poble Espanyol, Барселона |
| 10, 11 июл | Oasis ✓ | Estadi Olímpic, Барселона; sold out |
| 12 июл | Jack Johnson | Барселона |
| 15 июл | Don Omar | Metropolitano, Мадрид; один источник |
| 27 июл | Ronnie Wood ✓ | Starlite, Марбелья |
| 30, 31 июл, 2 авг | Harry Styles | Metropolitano, Мадрид |
| 8, 10, 11 авг | Bruno Mars ✓ | Estadi Olímpic, Барселона |
| 13, 14, 20–22 сен | Nick Cave ✓ | L'Auditori, Барселона / Palau de les Arts, Валенсия; sold out |
| 10 окт | Epica | Vistalegre, Мадрид |
| 8 ноя | Mika | Vistalegre, Мадрид |

**Не берём (решено 27 декабря 2026), латиноамериканская сцена:** TINI (22–24 и 26–28 янв), Luis Fonsi (4 июл), Camilo (7 и 8 июл), Maluma (12 и 14 июл; одна афиша даёт и 13), Marc Anthony (3–22 июл, восемь городов).

**Пока убраны с сайта:** Meshuggah (21 окт) и Dream Theater (21 ноя) в Мадриде — на сайтах групп дат не видно.

**Не вносить:** Eros Ramazzotti 30 апр в Мадриде — городская афиша esmadrid.com теперь указывает 28 апреля 2028. Jungle 26 окт, Pitbull 5 ноя, Bryan Adams 10 ноя и Tokio Hotel 23 ноя в Мадриде. Madrid Secreto даёт их как 2027 год, но это те же числа, что у нас в списке 2026. Jean-Michel Jarre 27 окт из той же афиши тоже под сомнением.

---

## 5. Испания: фестивали

### Те, что были на сайте в 2026

| Фестиваль | 2027 | Состав |
|---|---|---|
| Primavera Sound Barcelona | 2–6 июн | **2:** Underworld, CHVRCHES. **3:** Fontaines D.C., Massive Attack, Turnstile, Robyn. **4:** Phoebe Bridgers, FKA twigs, The Chemical Brothers. **5:** Doechii, Hayley Williams, Skrillex, King Gizzard. **6:** Richie Hawtin × Four Tet × Dixon |
| O Son do Camiño, Сантьяго | 17–19 июн; пасс от €79 | Robbie Williams, Queens of the Stone Age, Morat, Nicky Jam, Becky G; без дней |
| Resurrection, Вивейро | 30 июн – 3 июл | Mötley Crüe, Evanescence, Parkway Drive, Lorna Shore, Helloween |
| Barcelona Rock Fest | 1–4 июл | Mötley Crüe (3 июл), Alice Cooper, Saxon, Tom Morello, Kreator |
| Mad Cool, Мадрид | 7–10 июл; день €99, 3 дня €230 без среды | **7:** Faith No More, Placebo, IDLES, Kneecap. **8:** Tame Impala, RAYE, sombr. **9:** ENHYPEN, The Neighbourhood, Jungle, Alex Warren. **10:** The Strokes, The xx, Jack Johnson |
| Cruïlla, Барселона | 7–10 июл ✓; день €55–67, пасс €130 | **7:** Daniel Caesar, Tom Misch. **8:** Kneecap. **9:** Jorge Drexler, Ezra Collective. **10:** Jungle, Hot Chip, Beirut |
| Bilbao BBK Live | 8–10 июл; день €79 | **8:** The xx, Bonobo, Jack Johnson, Lykke Li. **9:** Teddy Swims, alt-J, Armin van Buuren, Two Door Cinema Club. **10:** Pixies, The War on Drugs, Of Monsters and Men |
| Starlite, Марбелья | 26 июн – 14 авг ✓ | The Waterboys (30 июн), Alice Cooper (8 июл), Ronnie Wood (27 июл) |

### Похожие, стоит добавить

| Фестиваль | 2027 | Почему |
|---|---|---|
| Azkena Rock, Витория | 17–19 июн | Patti Smith, Marilyn Manson, Slash, Wilco, Bad Religion |
| Sónar, Барселона | 17–19 июн ✓; пасс €160 | Carl Cox, Bonobo, Peggy Gou, Jessie Ware |
| Mallorca Live | 11–13 июн ✓ | Calvin Harris, Kygo, Foals |
| Icónica, Севилья | май–июль | Queens of the Stone Age (20 июн) |
| Rock Imperium, Картахена | 1–4 июл | Marilyn Manson, Evanescence, Bruce Dickinson, Helloween |
| FIB, Беникасим | 15–17 июл | John Newman, DMA'S, Vitalic |
| Leyendas del Rock, Вильена | 11–14 авг | Saxon, Mercyful Fate, Skillet |
| Noches del Botánico, Мадрид | июнь–июль | состав не проверен |

---

## 6. Источники

**Официальные:** [muse.mu](https://www.muse.mu/tour) · [u2.com](https://www.u2.com/tours/) · [brunomars.com](https://www.brunomars.com/tour) · [oasisinet.com](https://oasisinet.com/) · [MEO Arena](https://arena.meo.pt/agenda) · [Everything is New](https://everythingisnew.pt/) · [NOS Alive](https://nosalive.com/) · [Paredes de Coura](https://www.vodafoneparedesdecoura.com/) · [Kalorama](https://meokalorama.pt/) · [Rock in Rio](https://www.rockinriolisboa.pt/) · [FMM Sines](https://www.fmmsines.pt/) · [Cruïlla](https://www.cruillabarcelona.cat/en/tickets/) · [Starlite](https://starlitefestival.com/en/marbella/programacion) · [Sónar](https://sonar.es/en) · [Mallorca Live](https://www.mallorcalivefestival.com/en/) · [Live Nation ES](https://www.livenation.es/event/thirty-seconds-to-mars-madrid-tickets-edp1665614)

**Афиши и СМИ:** [Flux Media, концерты](https://fluxmedia.pt/concertos-portugal-2027-agenda-festivais/) · [Flux Media, фестивали](https://fluxmedia.pt/festivais-portugal-2027-datas-cartazes/) · [Lisbohemian](https://lisbohemian.com/concerts-lisbon-2027/) · [festivaisdeverao.pt](https://festivaisdeverao.pt/) · [Madrid Secreto](https://madridsecreto.co/conciertos-2027-madrid-entradas/) · [conciertos2027.com](https://conciertos2027.com/conciertos-barcelona-2027/) · [El Pirata](https://elpirata.com/conciertos-de-rock-y-metal-en-espana-en-2027-giras-y-fechas-confirmadas/) · [Exprime Viajes](https://exprimeviajes.com/conciertos-eventos-espana-2027/) · [Time Out Barcelona](https://www.timeout.es/barcelona/es/musica/los-conciertos-de-la-temporada) · [Mad Cool](https://www.themetalcircus.com/festivales/mad-cool/) · [Primavera Sound](https://www.lahiguera.net/musicalia/noticias/31717.html) · [BBK Live](https://www.dodmagazine.es/bilbao-bbk-live-2027-cartel-por-dias/) · [O Son do Camiño](https://www.dodmagazine.es/primeras-confirmaciones-o-son-do-camino-2027/) · [ModoFestival](https://modofestival.es/en/june-2027-festivals-weekend-by-weekend-saturday-12-brings-together-eight/)
