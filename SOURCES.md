# Источники и лицензии

Кузница героев — независимый неофициальный проект. Dungeons & Dragons и D&D являются товарными знаками Wizards of the Coast. Авторы справочников и правообладатели не спонсируют проект.

## Правила и названия

- Русский перевод полных описаний — команда [DnD.su](https://next.dnd.su/). В каталоге использованы разделы [Виды](https://next.dnd.su/species/), [Классы](https://next.dnd.su/class/), [Предыстории](https://next.dnd.su/backgrounds/), [Черты](https://next.dnd.su/feats/), [Заклинания](https://next.dnd.su/spells/) и [Снаряжение](https://next.dnd.su/equipment/). Снимок на 12 декабря 2026 года. Ссылки на первоисточники приведены в карточках. Для чтения без сети тексты переформатированы, таблицы и списки адаптированы к узким экранам. Краткие памятки и локальные заметки к семи видам из 5e14 подготовлены в рамках проекта.
- Лицензия на SRD ниже относится к материалам SRD. Она не устанавливает условия распространения стороннего перевода или текстов дополнительных книг. Открытая лицензия на весь русский перевод не подтверждена.
- Открытые данные о снаряжении [5e-bits/5e-database, 2024](https://github.com/5e-bits/5e-database/tree/main/src/2024/en) использованы для числовых значений класса доспеха, минимальной Силы и цен. Цены приведены к ЗМ с поправками. Некоторые варианты снаряжения и дополнений требуют согласования с мастером.
- Сценарий создания персонажа вдохновлён [My Character Builder](https://mycharacterbuilder.com/). Дизайн, реализация и графика выполнены для этого проекта.
- Открытые правила адаптированы для расчётов и коротких русскоязычных подсказок. Параметры из дополнительных книг и материалы других авторов не включаются в лицензию SRD.

This work includes material from the System Reference Document 5.2.1 (“SRD 5.2.1”) by Wizards of the Coast LLC, available at [https://www.dndbeyond.com/srd](https://www.dndbeyond.com/srd). The SRD 5.2.1 is licensed under the Creative Commons Attribution 4.0 International License available at [https://creativecommons.org/licenses/by/4.0/](https://creativecommons.org/licenses/by/4.0/).

## Проверка расчётов 12 декабря 2026 года

- [Основные формулы](https://next.dnd.su/newbie/basics) и [создание персонажа](https://next.dnd.su/newbie/character-creation) — стоимость характеристик, модификаторы, начальные Хиты, спасброски, пассивное Восприятие, Инициатива и магия.
- [Доспехи и щиты](https://next.dnd.su/inventory/weapons-and-armor#armor-explained) — 12 типов доспехов, требования Силы, ограничения Ловкости, Помеха и условия получения бонуса щита. См. также [Мастер средних доспехов](https://next.dnd.su/feats/341-medium-armor-master/) и [Мастеровой](https://next.dnd.su/feats/311-crafter/).
- [Таблицы классов](https://next.dnd.su/class/) — сверены 20 уровней каждого из 13 классов. Дополнительно проверены ячейки и число подготовленных заклинаний у [Мистического рыцаря](https://next.dnd.su/class/fighter), [Мистического ловкача](https://next.dnd.su/class/rogue) и [Мистического воина](https://next.dnd.su/class/monk).
- Примеры сочетаний в [тестах](tests/formulas.test.js) включают [Ауру защиты паладина](https://next.dnd.su/class/paladin), [Железный разум следопыта](https://next.dnd.su/class/ranger), [Устойчивого](https://next.dnd.su/feats/348-resilient/), [книгу волшебника](https://next.dnd.su/class/wizard), [восстановление чародея](https://next.dnd.su/class/sorcerer), [Дар стойкости](https://next.dnd.su/feats/377-boon-of-fortitude/) и [Дар скорости](https://next.dnd.su/feats/381-boon-of-speed/).

Тесты для всех подклассов проверяют целостность расчётов. Для проверки конкретных правил используются отдельные примеры с известным результатом. Полнота автоматизации всех сочетаний черт, особых умений и состояний не гарантируется.

## Урон и лечение

Правила для [хитов](https://next.dnd.su/glossary/hit-points), [временных хитов](https://next.dnd.su/glossary/temporary-hit-points), [спасбросков от смерти](https://next.dnd.su/glossary/death-saving-throw) и [смерти](https://next.dnd.su/glossary/dead) сверены с сохранённым глоссарием next.dnd.su. Ограничение лечения максимумом хитов и порог мгновенной смерти проверены по [правилам D&D 2024](https://www.dndbeyond.com/sources/dnd/free-rules/playing-the-game#Healing).

## Совместимость с LongStoryShort

Названия навыков на листе, в конструкторе и справочнике соответствуют [листу Long Story Short](https://longstoryshort.app/characters/builder/) для редакции 2024 года с [переводом SRD](https://longstoryshort.app/doc/character-sheet/translations/). Для совместимости со старыми героями в файлах Кузницы используются исходные названия из каталога next.dnd.su.

| Long Story Short и Кузница | next.dnd.su | Ключ JSON LSS |
|---|---|---|
| Анализ | Расследование | `investigation` |
| Магия | Тайная магия | `arcana` |
| Уход за животными | Обращение с животными | `animal handling` |

Идентификаторы заклинаний проверены по [открытому списку SRD 2024 в LongStoryShort](https://longstoryshort.app/datasets/srd-spell-slugs-2024.json). Импорт принимает оба идентификатора Thaumaturgy из мастера создания и гримуара.

Поля листа сопоставлены с [открытой формой персонажа](https://longstoryshort.app/characters/builder/), [документацией импорта](https://longstoryshort.app/doc/developers/characters/), [схемой JSON](https://longstoryshort.app/schema/v1/character.json) и [описанием бонусов](https://longstoryshort.app/doc/character-sheet/bonuses/). Для проверки формата использован [пример файла API](https://longstoryshort.app/examples/character-api-demo.json).

Структура экспорта JSON v2 для редакции 2024 сверена с [My Character Builder](https://mycharacterbuilder.com/). Таблица [lss-cards.js](lss-cards.js) сопоставляет 349 заклинаний каталога next.dnd.su с идентификаторами карточек LongStoryShort из общедоступного справочника конструктора. Для остальных заклинаний экспортируется название. Импорт старого формата проверен на [открытых листах барда в LongStoryShort](https://longstoryshort.app/characters/elf-bard/). Формат стороннего сервиса может измениться.

## Оформление

- [Manrope](assets/manrope-LICENSE.txt) и [Lora](assets/lora-LICENSE.txt) распространяются на условиях SIL Open Font License. Использованы локальные WOFF2 из Fontsource.
- Значки из [Lucide](https://lucide.dev/) собраны в SVG-спрайт. [Лицензии Lucide и Feather](assets/lucide-LICENSE.txt).
- Иллюстрации для проекта созданы встроенным инструментом OpenAI ImageGen и сохранены в WebP. Ниже приведены запросы к генератору.

### [assets/reference.webp](assets/reference.webp)

Create a single wide horizontal 2:1 fantasy RPG sourcebook illustration sprite atlas. EXACTLY FOUR equal columns by TWO equal rows. Eight separate square full-bleed paintings touching edge to edge, no gutters, no separators, no frames, no words, no letters, no numbers, no interface elements. Each image should crop perfectly into its own square cell. All EIGHT cells have identical size. Each cell has one bold immediately readable central silhouette, placed just above center, focal point at x=53%, y=40% within each cell. The lower third of each illustration has dark shadows and atmospheric midnight blue negative space. Striking and sophisticated realistic fantasy oil-painting style with luxurious textures and expressive brushwork, dramatic contrast of warm and cool light, rich saturated jewel colors, glowing sparks of magic in the air, shadowy backgrounds. Original art.
Top row LEFT to RIGHT: 1) An old open magic book on a dark desk, gold filigree, luminous arcane violet-magenta magic emerging from its pages, wisps and sparks. 2) Burnished closed silver knight's helmet with lavish flowing scarlet crest and rich gold trim in profile, red war banner background, fiery embers. 3) Portrait of a striking adult female long pointed eared woodland elf, face in profile, long silver hair, delicate gold circlet, emerald cloak, glowing green forest sunlight. 4) A rugged brown leather adventurer backpack with buckles, rolled blanket strapped on top, small glowing turquoise potion hanging at side, lit by warm amber campfire.
Bottom row LEFT to RIGHT: 5) An elegant large gold winged medallion with a central bright ruby gem laid on folded deep wine-red velvet, gold embers. 6) A dramatic close-up of an adult mage's upturned hand, fingers casting a radiant blue-white magical lightning orb, electric cyan tendrils, against midnight blue. 7) A masked adult rogue in a midnight blue hood, determined eyes and face half concealed, silver moon and spires behind, icy blue rim lighting. 8) A feather quill in an inkwell on a curling parchment map, red wax seal, brass compass, warm golden candlelight in an old library. Strong and simple silhouette per cell. No lettering or watermarks. Exactly 4 columns and 2 rows.

### [assets/portraits.webp](assets/portraits.webp)

Create ONE square 2048x2048 game art sprite atlas composed of EXACTLY FIVE equal columns by FOUR equal rows, 20 different perfectly aligned portrait paintings. Each rectangular cell 4:5 portrait orientation, no gutters, no lines, no borders at all, no lettering or graphics. All cells fill their slot completely right to the edges and are the SAME SIZE. Each depicts one memorable high fantasy ADULT adventurer in head and shoulders close up. Highly polished and painterly realistic RPG book art with gorgeous expressive faces, richly detailed intricate garments, believable anatomy, varied 3/4 poses facing viewer, dramatic cinematic warm rim lighting, saturated colored light against atmospheric softly lit backgrounds. Eyes around upper third, hair fully inside frame, shoulders at bottom. Clearly distinct silhouettes and colors even when small. NOT anime, not cartoon, not plastic CGI.
Top row LEFT to RIGHT: 1) handsome tan human man wavy brown hair, stubble, medieval knight, amber sky; 2) a strikingly beautiful pale elven woman ranger with VERY visible long pointed ears, long blowing silver white hair, gold tiara, emerald green cloak, golden sunlit woodland; 3) mighty stocky gruff older dwarf man with huge braided fiery ginger beard, ornate metal armor, warm forge glow; 4) young adult curly brown haired cheerful male halfling in green waistcoat, countryside; 5) vivid crimson female tiefling with sweeping dark horns and glowing gold eyes, purple background.
Second row: 1) massive blue scaled dragonborn with draconic snout and swept horns, storm; 2) cheerful eccentric old gnome inventor with goggles on forehead and pale wild hair, brass; 3) muscular green orc man with tusks and black topknot, cloudy green; 4) massive bald slate grey skinned goliath man with dark blue geometric facial tattoos against cold grey landscape; 5) striking angelic aasimar woman glowing golden eyes, flowing blonde hair with brilliant halo.
Third row: 1) male wolf shifter in furs; 2) young half elf woman with chestnut hair; 3) half orc female warrior; 4) blue grey furred firbolg with bovine nose; 5) eladrin elf druid with autumn maple leaves.
Bottom row: 1) fire genasi female with blazing hair; 2) green goblin with oversized ears; 3) golden spotted leopard tabaxi catfolk in hood; 4) warforged brass and wooden automaton with glowing blue eyes; 5) ghostly pale changeling woman with featureless white eyes, white bob haircut, purple mist. No writing or UI. 5 across by 4 down.

### [assets/classes.webp](assets/classes.webp)

One square sprite atlas of EXACTLY SIXTEEN separate gorgeous high fantasy RPG paintings arranged in a precise edge-to-edge FOUR by FOUR grid, perfectly aligned four EQUAL square cells each row and column. Each scene is full bleed in its cell with NO borders gaps lines or text. Each square shows an iconic, easily identifiable different fantasy adventurer, tightly cropped dynamic waist-up portrait with face fully inside the cell, dramatic varied pose, centered composition, the objects and hands close to the face. AAA-quality painterly realistic RPG book art with warm and cool contrasting cinematic lighting, color coded atmospheric fantasy backgrounds. Expressive, extremely detailed and polished. No text. All characters adults.
First row left to right: 1) fierce muscular barbarian in furs shouting, red war paint, fire behind. 2) playful young brunette bard wearing feather in hat playing lute, amber tavern. 3) silver haired woman fighter in steel armor with red cloak in cloudy battlefield. 4) wise old wizard in a pointed hood holding luminous blue swirling magic orb.
Second row: 1) female druid antler headdress and green magic. 2) stern brown skinned male priest in white gold robes holding brilliant golden sun symbol. 3) mysterious male warlock with curled horns conjuring eldritch purple flame. 4) martial artist monk with shaved head and orange robe hands together.
Third row: 1) paladin in ornate radiant golden armor glowing golden halo of light. 2) masked hooded rogue in dark leather in moonlight. 3) male elven ranger green hood with longbow in green woods. 4) redhead female sorcerer wearing red conjuring bright fire in hands.
Fourth row: 1) jovial gnome inventor with bronze mechanical gauntlet and steampunk goggles amidst sparks of electricity. 2) Serene young woman in flowing blue robes with glowing blue third eye. 3) pale dark haired vampire nobleman with red eyes 4) ashen human with a scarred face and pale turquoise glowing eyes. No lettering. Exactly 4 columns by 4 rows, square.

### [assets/valley.webp](assets/valley.webp)

Ultra wide panoramic 3:1 landscape fantasy matte painting for the background of an elegant dark tabletop RPG website. A sublime layered alpine mountain valley at blue hour, receding saw-tooth peaks in luminous blue fog, a lone sprawling tall delicate dark medieval castle silhouette on a rocky outcrop at 69% across, its spires rise into a thin bank of glowing muted pale gold sunset and dramatic stormy clouds at the upper third, a small but clearly recognizable flying dragon silhouette in profile with spread wings against that softly luminous sky at 52% across. Tiny distant birds. Steep soaring mountains, pine trees and ancient stone ruins in shadow frame both far edges. Left third quiet and very dark. Dramatic cold deep midnight indigo and muted navy blue tones with subtle warm peach highlights on the cloud edges, painterly atmospheric perspective and delicate intricate high-end fantasy book-cover detail. Bottom half fades into shadowy almost black navy dark pine forest. Richly textured, moody, mysterious, adventurous. No people, no words, no logo, no typography, no borders. Make the panorama as wide as possible.
