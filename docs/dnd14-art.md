# Графика D&D 5e14

Иллюстрации для редакции 2014 года подготовлены в режиме генерации с нуля через встроенный инструмент `image_gen`. Каждый из пяти запросов ниже создаёт отдельное непрозрачное изображение. Для приложения файлы закодированы в WebP с помощью FFmpeg и libwebp. Эмблема и символы школ нарисованы в SVG отдельно.

| Файл | Размер в пикселях | Использование |
| --- | --- | --- |
| [Панорама](../assets/dnd14-dragon.webp) | 1983 × 793 | Выбор системы, фон, шапка листа |
| [Женские портреты](../assets/dnd14-female.webp) | 1254 × 1254 | Девять рас, сетка 3 × 3 |
| [Мужские портреты](../assets/dnd14-male.webp) | 1254 × 1254 | Девять рас, сетка 3 × 3 |
| [Классы](../assets/dnd14-classes.webp) | 1448 × 1086 | Двенадцать классов, сетка 4 × 3 |
| [Справочник](../assets/dnd14-reference.webp) | 1774 × 887 | Восемь разделов, сетка 4 × 2 |
| [Эмблема](../assets/dnd14-mark.svg) | Вектор | Логотип в заголовке |
| [Школы магии](../assets/dnd14-schools.svg) | Вектор | Восемь знаков школ |

В каждой сетке ячейки идут слева направо и сверху вниз. Портреты следуют порядку `races14`, классы — `classes14`, обложки — номерам разделов в `dnd-14-book.js`. На экране порядок разделов может отличаться. Отображение и кадрирование задаёт [dnd-14.css](../dnd-14.css). Соответствие ячеек проверяется в [тестах иллюстраций](../tests/dnd-14-art.test.js).

## Панорама

```text
Use case: stylized-concept. A single panoramic illustrated landscape for the background and game selection banner of a Russian high fantasy tabletop companion. Wide aspect ratio about 2.5:1. Beautiful vintage high fantasy roleplaying sourcebook art, richly detailed naturalistic pen and ink hatching with luminous layered watercolor and opaque gouache on toned parchment, strong expressions, dark shadow, deep teal, warm brass and burnt umber. Moody hand painted atmospheric fantasy book cover. Cold mist over an immense flooded mountain valley at dawn, a broken stone bridge, ruins and a tall medieval citadel on the distant left mountain, the sky and craggy ridges warm with peach firelight, foreground black pines, two tiny pilgrims on foot with spears and capes. A large dramatically silhouetted sinewy dark russet copper dragon, long thin tail curling down, one large pair of batlike wings spread wide and slightly raised, three-quarter side view in flight from right to left. Make the dragon the striking picturesque focal point of this illustration. Compose with the entire dragon in the right half of the image, its distinctive horned head near x=70%, y=40% and wings soaring in front of pale golden mist. The left third can be fairly dark, quiet desaturated teal. Painterly, adventurous, contemplative, tactile real art-paper illustration, refined fine brushwork, strong silhouettes. Full bleed illustration. No borders, frames, titles, letters, graphics, interface, typography, logos or signatures.
```

## assets/dnd14-female.webp

```text
Use case: illustration-story
Asset type: fantasy roleplaying character portrait sprite atlas for a character sheet.
Generate one strictly SQUARE image. The canvas is a perfect 3 by 3 grid of NINE equal square paintings. Every cell contains one different ADULT WOMAN adventurer. Each painting touches its neighbors exactly at 1/3 and 2/3 of the width and height. Full bleed to the edges, hard transitions between scenes, zero gutters, zero grid lines, no borders or frames, no circles. No text, letters, labels, numbers, watermarks or signatures anywhere.
All nine are original characters. Each is an individual head and shoulders portrait, closely framed at the SAME scale. Center each face at the exact center of its square (eyes just above halfway down the square) to fit a future circular crop, with the entire head and chin inside and enough room for pointed ears or horns. Vary expression, age, ethnicity and slight head turn. Moody atmospheric painted backgrounds distinct to each square. No overlap between cells.
FOLLOW THIS EXACT ORDER, left to right:
TOP ROW: 1. Dwarf woman, brawny and mature, square face, thick copper braids with brass cuffs, knitted brows, chain mail, amber forge glow. 2. High elf woman, very long pointed ears, silver-white hair, ivory skin, jade eyes and fine golden diadem, distant calm, deep teal woodland. 3. Halfling woman, freckled round adult face, dark brown curls, broad mischievous smile, green traveler cloak and ochre hills.
MIDDLE ROW: 4. Human woman knight of African appearance, rich dark brown skin, natural tightly coiled black hair, dignified steady gaze, steel gorget and wine-red mantle against a gray storm sky. 5. Female dragonborn, fully reptilian face, burnished turquoise scales, elegant fin-like crest, angular dragon snout, amber slit eyes, brass collar, smoky gold background. 6. Gnome woman, mature clever face with a prominent nose, large pointed ears, unruly pale ginger hair, brass goggles up on forehead, sly grin, dark turquoise workshop.
BOTTOM ROW: 7. Half-elf woman, subtle short pointed ears, warm olive complexion, glossy black hair half tied back, pensive brown eyes, blue silk scarf, pale mountain haze. 8. Half-orc woman, muscular jaw, moss green skin, pronounced lower tusks, shaved sides and dark braided crest, confident defiant stare, russet leather armor, autumn sky. 9. Tiefling woman, deep crimson skin, compact curved black ram horns, glowing golden eyes, flowing midnight hair, purple robes against cold moonlit mist.
Style: classic vintage high fantasy roleplaying sourcebook art. Rich naturalistic pen and ink hatching with luminous layered watercolor and opaque gouache on toned parchment. Strong expressions, dark shadow, deep teal, warm brass and burnt umber. Painterly, readable distinct silhouettes even at thumbnail scale, textured hand-painted finish. Avoid anime, flat vector icons, modern fashion, photography and 3D rendering.
```

## assets/dnd14-male.webp

```text
Use case: illustration-story
Asset type: fantasy roleplaying character portrait sprite atlas for a character sheet.
Generate one strictly SQUARE image. The canvas is a perfect 3 by 3 grid of NINE equal square paintings. Every cell contains one different ADULT MAN adventurer. Each painting touches its neighbors exactly at 1/3 and 2/3 of the width and height. Full bleed to the edges, hard transitions between scenes, zero gutters, zero grid lines, no borders or frames, no circles. No text, letters, labels, numbers, watermarks or signatures anywhere.
All nine are original characters. Each is an individual head and shoulders portrait, closely framed at the SAME scale. Center each face at the exact center of its square (eyes just above halfway down the square) to fit a future circular crop, with the entire head and chin inside and enough room for pointed ears or horns. Vary expression, age, ethnicity and slight head turn. Moody atmospheric painted backgrounds distinct to each square. No overlap between cells.
FOLLOW THIS EXACT ORDER, left to right:
TOP ROW: 1. Dwarf man, broad weathered face with heavy brows, full braided iron-grey beard threaded with brass rings, burgundy cowl, resolute gaze, amber torchlight. 2. Wood elf man, very long pointed ears, high angular cheekbones, copper brown skin, flowing dark auburn hair, gold eyes, calm alert gaze, moss green cloak in blue-green forest. 3. Halfling man, round mature face with laugh lines, curly sandy hair and long sideburns, cheeky smile, crimson scarf against hazy orchards.
MIDDLE ROW: 4. Human man, seasoned veteran of East Asian appearance, black hair tied back, trimmed moustache and goatee, stoic expression, polished steel armor with teal mantle against a golden sunrise. 5. Male dragonborn, fully reptilian face, deep copper-red scales, thick horns swept backward, broad dragon snout, bright turquoise slit eyes, dark metal collar, teal storm sky. 6. Gnome man, elderly inventor with large pointed ears, bulbous nose, wildly windswept white hair, round brass spectacles, delighted grin and indigo coat, shadowy workshop.
BOTTOM ROW: 7. Half-elf man, subtle short pointed ears, tawny brown skin, glossy dark curls, light stubble, wry smile, mustard cloak and misty green hills. 8. Half-orc man, broad powerful square jaw, olive green skin, large pronounced lower tusks, black mohawk and a pale scar on one cheek, stern glare, fur mantle against sunset haze. 9. Tiefling man, rich indigo skin, compact curved black ram horns, swept-back platinum hair, small chin beard, luminous amber eyes, red and gold brocade against smoky firelight.
Style: classic vintage high fantasy roleplaying sourcebook art. Rich naturalistic pen and ink hatching with luminous layered watercolor and opaque gouache on toned parchment. Strong expressions, dark shadow, deep teal, warm brass and burnt umber. Painterly, readable distinct silhouettes even at thumbnail scale, textured hand-painted finish. Avoid anime, flat vector icons, modern fashion, photography and 3D rendering.
```

## Классы

```text
Use case: stylized-concept. A single landscape 4:3 atlas, exactly 4 columns by 3 rows. Twelve finished, edge-to-edge independent square paintings tightly tiled, absolutely no spacing, dividers, grid lines, outlines or margins. All twelve must be the same size. Hard cuts between paintings at x=25%, 50%, 75% and y=33.33%, 66.67%. This will be sliced into twelve separate equal square portraits.
Art direction across all twelve: richly detailed classic vintage high-fantasy tabletop roleplaying sourcebook art. Fine naturalistic dark pen-and-ink hatching, luminous layered watercolor and bold opaque gouache highlights on toned parchment. Deep teal shadows, warm brass and burnt umber, dramatic directional light, distinct silhouettes and complex atmospheric backgrounds. Hand-painted, tactile, heroic and adventurous. Strongly expressive, diverse adult original characters in different poses, centered waist-up in each square with face and signature equipment well inside the square. Each tile has its own colored background covering the entire square. No overlap between tiles. Each portrait reads clearly even at thumbnail size.
Exact order within each row, from left to right:
TOP ROW of 4 squares: 1. Barbarian, roaring athletic green half-orc man in wolf furs, tusks, giant battered battle-axe, stormy peaks. 2. Bard, exuberant dark-haired elven woman playing an ornately carved lute, plum sleeves, gold tavern light. 3. Fighter, steely dark-skinned woman with tight braids, scar, practical dark steel breastplate and a longsword held in a ready guard, crimson banner. 4. Wizard, elderly white-bearded man, pointed blue hat, open glowing spellbook and curling blue magic in a library.
MIDDLE ROW of 4 squares: 5. Druid, mature red-haired woman in moss and leafy antler headdress, carved twisted oak staff, green woodland. 6. Cleric, gray-braided bearded dwarf man in white and gold vestments over chain mail raising a radiant golden sun medallion. 7. Warlock, crimson-skinned horned tiefling woman in black velvet, uncanny green fire hovering over her palm, misty midnight ruins. 8. Monk, adult shaved-headed East Asian man in saffron robes, wrapped fists in a striking martial arts pose, hazy mountains.
BOTTOM ROW of 4 squares: 9. Paladin, imposing golden dragonborn knight with reptilian snout in radiant polished full plate, white cloak, shield with radiant gold star. 10. Rogue, slim adult dark elf woman in a black hood, silver hair, two curved daggers, moonlit alley. 11. Ranger, weathered auburn-bearded human man with forest-green hood and quiver, drawing a longbow in a pine forest. 12. Sorcerer, brown-skinned woman with flowing hair and bronze scales sparkling across her cheek, bare hands casting brilliant fiery orange magic against a dark turquoise sky.
No text or letters anywhere, no numbers, no labels, no signatures, no logos, no frame. No shared continuous scene. Exactly twelve square tiles, four across, three down, no gutters.
```

## Справочник

```text
Use case: illustration-story
Asset type: one full-bleed texture atlas for a fantasy roleplaying reference library, exactly 2:1 landscape, ideally 2048 × 1024 px.
Composition is essential. Exactly four equal columns by two equal rows of independent square illustrations. Hard scene cuts at 25%, 50%, 75% of canvas width and at 50% of canvas height. Paint edge to edge, adjacent squares touch, no seams drawn, no gutters, no outlines, no frames and no margins. A separate scene, setting and large central silhouette inside EACH square. Keep motifs away from tile edges so each image can be cut out independently and read at thumbnail scale.
Top row, strictly left to right:
1. An open spellbook in three-quarter view with illuminated parchment pages emitting a curl of bright turquoise magic against a dark background.
2. A single majestic falcon facing forward, wings fully spread in flight against a bright atmospheric sky.
3. Rich leather adventurer’s backpack with a rolled parchment tucked in beside a single glowing brass lantern, dark shadowy backdrop.
4. Embossed medieval heater shield, a sword crossed with a wooden wizard’s staff behind it, dramatic weathered steel and brass.
Bottom row, strictly left to right:
5. Two close-up facing profiles together, one adult elf woman with a prominent pointed ear and one bearded dwarf man. Distinct dark and light profiles.
6. A solitary cloaked traveler seen from behind in bold silhouette on a winding road leading to a medieval village, amber sunset.
7. A single heraldic dragon-head crest embroidered in warm gold on a rippling deep teal cloth banner, readable in profile.
8. Close view of a round wooden archery target, one feathered arrow lodged precisely in the bullseye and pointing toward the viewer at an angle.
Art direction across all eight: classic vintage high fantasy roleplaying sourcebook art. Rich naturalistic pen and ink hatching with luminous layered watercolor and opaque gouache on toned parchment. Deep teal shadows, warm brass and burnt umber, tactile brushwork, contrasting atmospheric backgrounds, readable silhouettes. Real illustrated scenes, no flat vector icons, no glossy 3D rendering. No text, letters, writing, numbers, labels, logos or watermarks anywhere, including on the book, shield and banner. No objects crossing between squares.
```
