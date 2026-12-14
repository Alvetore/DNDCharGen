"""Original Russian player notes and display labels for the pinned PF2e packs."""
from pathlib import Path
import re


def load_notes():
    result = {}
    for line in Path(__file__).with_suffix('.tsv').read_text(encoding='utf-8-sig').splitlines():
        key, en, name, note = line.split('\t')
        # A dash keeps an existing article from pf2-magic-guide.js.
        if (key in result or not en or not re.search('[А-Яа-яЁё]', name)
                or not note or any(token in line for token in ('<', '>', '@UUID', '[['))):
            raise ValueError(f'Invalid player entry: {key}')
        result[key] = (en, name, note)
    return result


notes = load_notes()

lores = {
    'Astrology Lore':'Астрология', 'Chitterwood Lore':'Читтервуд', 'Fey Lore':'Феи',
    'First World Lore':'Первый мир', 'Herbology Lore':'Травничество',
    'Ley Line Lore':'Силовые линии', 'Prison Lore':'Тюрьмы', 'Ravounel Lore':'Равунель',
    'Sekmin Lore':'Секмины',
}
requirements = {
    'Tiny size':'Крошечный размер',
    'You do not have the holy trait.':'Нет признака святости',
    'You have a fiendish patron deity':'Божество-покровитель из числа бесов',
    'you are not holy':'Нет святости',
    'ability to cast spells from spell slots':'Умение сотворять заклинания из ячеек',
    'any heritage except mitflit':'Любая родословная, кроме митфлита',
    'asterid nymph heritage':'Нимфа-астерида',
    'dryad nymph heritage':'Нимфа-дриада',
    'dryad or lampad nymph heritage':'Нимфа-дриада или лампада',
    'hesperid nymph heritage':'Нимфа-гесперида',
    'lampad nymph heritage':'Нимфа-лампада',
    'naiad or oceanid nymph heritage':'Нимфа-наяда или океанида',
    'fuath or haniver gremlin heritage':'Гремлин-фуат или ханивер',
    'grimple gremlin heritage':'Гремлин-гримпл',
    'grimple or haniver gremlin heritage':'Гремлин-гримпл или ханивер',
    'grimple or mitflit gremlin heritage':'Гремлин-гримпл или митфлит',
    'jinkin gremlin heritage':'Гремлин-джинкин',
    'mitflit gremlin heritage':'Гремлин-митфлит',
    'pugwampi gremlin heritage':'Гремлин-пугвампи',
    'koblak bugbear heritage':'Багбер-коблак',
    'murd bugbear heritage':'Багбер-мурд',
    'towering bugbear heritage':'Рослый багбер',
    'wikkawak bugbear heritage':'Багбер-виккавак',
    'bomber research field':'Область исследований — бомбардир',
    'chirurgeon research field':'Область исследований — хирург',
    'mutagenist research field':'Область исследований — мутагенист',
    'toxicologist research field':'Область исследований — токсиколог',
    'trickster muse':'Муза — обманщик',
    'worshipper of Zon-Kuthon':'Поклонение Зон-Кутону',
    "can't be an aberration, undead, or unholy":'Недоступно аберрациям, нежити и нечестивым',
    'Scampering Sabotage or Scurry!':'«Диверсия на бегу» или «Врассыпную!»',
    'one of Nature, Stealth, or Survival':'Природа, Скрытность или Выживание',
    'either Nature or Fey Lore':'Природа или Знание о феях',
    'Legal Lore or Religion':'Юридические знания или Религия',
    'light or medium armor':'лёгкие или средние доспехи',
}


def prerequisite(text, skills, ranks):
    match = re.fullmatch(r'(trained|expert|master|legendary) in (.+)', text)
    if not match:
        return requirements.get(text, text)
    rank = ['trained','expert','master','legendary'].index(match[1]) + 1
    subject = skills.get(match[2].lower()) or requirements[match[2]]
    return subject + ' — ' + ranks[rank].lower()


spell_fields = {
    '1 creature':'1 существо', '1 allied creature':'1 союзник',
    '1 humanoid creature':'1 гуманоид', '1 creature that has a shadow':'1 существо с тенью',
    '1 or more creatures that have shadows':'1 или несколько существ с тенями',
    'one door or similar opening':'1 дверь или похожий проём',
    '2 unattended objects, which must each be of light Bulk or less':'2 предмета без присмотра, каждый не тяжелее лёгкого',
    '1 creature of a level no greater than double the ritual\'s rank who can cast spells':'1 заклинатель не выше удвоенного ранга ритуала',
    'up to 25 Bulk of non-magical items':'Немагические предметы общей нагрузкой до 25',
    '1 room no more than 40 фт. in any dimension':'1 комната до 40 фт. в каждом измерении',
    '1 room no more than 80 фт. in any dimension':'1 комната до 80 фт. в каждом измерении',
    'up to 15 Bulk of non-magical objects that can fit in a 20-foot cube':'Немагические предметы общей нагрузкой до 15 в кубе со стороной 20 фт.',
    '1 blank sheet of parchment':'1 чистый лист пергамента',
    'a single room no larger than 25 feet by 25 feet':'1 комната размером до 25 × 25 фт.',
    'one faerie circle':'1 круг фей', '1-mile emanation':'Эманация радиусом 1 миля',
    '1 building up to 500 feet by 500 feet':'1 здание размером до 500 × 500 фт.',
    '2 creatures who you know':'2 знакомых вам существа', '1 unstable ley line':'1 нестабильная силовая линия',
    '15 miles':'15 миль', '1 month':'1 месяц', 'a year and a дн.':'Год и один день',
    'see text':'По описанию',
}

groups = dict(axe='Топоры', bow='Луки', chain='Кольчуги', cloth='Ткань', club='Дубины',
              dart='Дротики', flail='Цепы', hammer='Молоты', leather='Кожа', plate='Латы',
              spear='Копья', sword='Мечи', polearm='Древковое', crossbow='Арбалеты',
              firearm='Огнестрельное', knife='Ножи', sling='Пращи', pick='Клевцы',
              brawling='Драка', skeletal='Кость', shield='Щиты')
weapons = dict(longsword='длинный меч', morningstar='моргенштерн', claw='коготь', spear='копьё', trident='трезубец')


def item_rules(en):
    family, _, variant = en.partition(' (')
    grade = variant.rstrip(')')
    if family=='Magic Mushroom':
        return {'Повторное употребление':'Больше одного гриба за день даёт одурманенность 3 до следующей ежедневной подготовки.'}
    if family in ('Fairy Pie','Filling Porridge','Sparkling Pomegranate'):
        dc={'Apple':18,'Blackbird':20,'Meat':19,'Lesser':16,'Moderate':27,'Greater':35,'':24}[grade]
        return {'После еды':f'Воля, СЛ {dc}. При провале на 24 часа штраф предмета −1 к спасброскам от заклинаний и эффектов фей.'}
    if family=='Blast-Off Bottle':
        damage,dc={'Lesser':(2,20),'Moderate':(3,26),'Greater':(4,34)}[grade]
        return {'Эманация 5 фт.':f'{damage}к6 огнём, базовый спасбросок Рефлекса, СЛ {dc}. При провале существо также падает ничком.'}
    if family=='Megaphone Mutagen':
        distance={'Lesser':10,'Moderate':15,'Greater':20,'Major':40}[grade]
        return {'Дальность слуховых действий и заклинаний':f'+{distance} фт.',
                'Недостаток':'−2 к Стойкости, Обману, Дипломатии и Скрытности.'}
    if family=='Martial Mayhem Mutagen':
        damage={'Lesser':'1','Moderate':'1к4','Greater':'1к6','Major':'2к6'}[grade]
        return {'Ближний бой':f'Против застигнутой врасплох цели добавьте {damage} точного урона. После попадания цель застигнута врасплох для вашей следующей атаки до начала вашего следующего хода.',
                'Недостаток':'−2 к Воле, проверкам навыков от Интеллекта и попыткам Понять мотив. Неуклюжесть после промаха длится до конца вашего следующего хода.'}
    if family=='Metabolism Booster':
        return {'Длительность':'1 минута','Недостаток':'Неуклюжесть 1, ослабление 1 и утомление до полноценной трапезы длительностью от 10 минут.'}
    return {}


vehicles = {
    '1 pilot':'1 пилот', '1 pilot, 20 rowers':'1 пилот, 20 гребцов',
    'fly 10 feet (magical)':'Полёт 10 фт. (магия)', 'swim 15 feet (magical)':'Плавание 15 фт. (магия)',
    'swim 30 feet (rowed, wind)':'Плавание 30 фт. (вёсла, ветер)', 'wim 40 feet (magical)':'Плавание 40 фт. (магия)',
    'Arcana (DC 24), Sailing Lore (DC 22), or Stealth (DC 24)':'Мистицизм (СЛ 24), Мореходные знания (СЛ 22) или Скрытность (СЛ 24)',
    'Arcana (DC 29) or Sailing Lore (DC 27)':'Мистицизм (СЛ 29) или Мореходные знания (СЛ 27)',
    'Arcana (DC 30), Religion (DC 32), Occultism (DC 30), or Piloting Lore (DC 29)':'Мистицизм (СЛ 30), Религия (СЛ 32), Оккультизм (СЛ 30) или Пилотирование (СЛ 29)',
    'Sailing Lore (DC 25), Diplomacy (DC 27), or Intimidation (DC 27)':'Мореходные знания (СЛ 25), Дипломатия (СЛ 27) или Запугивание (СЛ 27)',
    'critical hits, precision':'Критические попадания, точный урон', 'object immunities':'Иммунитеты объектов',
    'Koukouvagian Figurehead':'Носовая фигура кукувагии', 'Warning Cry':'Предупреждающий крик',
    'Maneuverable':'Манёвренность', 'Extend Blockade':'Расширить блокаду', 'Hunker Down':'Укрепить оборону',
    'Burst':'Всплеск', 'Recharge':'Перезарядка', 'Vertical Travel':'Вертикальное перемещение',
    'Activate—Into the Great Beyond':'Активация — в Великое Запределье',
    'Activate—Plot Course':'Активация — проложить курс', 'Activate—Soar Above':'Активация — взмыть ввысь',
}
