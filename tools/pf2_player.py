"""Original Russian player notes and display labels for the pinned PF2e packs."""
from pathlib import Path
from collections import Counter
import re


# The pinned packs mark these exact records as legacy. The individual AoN
# pages list a separate legacy entry and identify the current printing.
reviewed_remasters = {
    'db/eUv2L0CLidxtA3sh': ('Dormant Eruption', 'Pathfinder Dark Archive (Remastered)', 57, 'Feats.aspx?ID=8412', {
        'Требования': 'Ваши ПЗ снизились до 0 из-за врага с признаком «огонь» или вражеского умения с этим признаком.',
    }),
    'db/UA3iZTAZrugKClKE': ('Shatter Space', 'Pathfinder Dark Archive (Remastered)', 28, 'Feats.aspx?ID=8342', {
        'Параметры': 'Аура радиусом до 20 фт. · до начала вашего следующего хода',
        'Урон': 'В начале своего хода в ауре или при входе в неё в свой ход существо получает 1к6 рубящего урона за ранг заговора. Базовый Рефлекс против СЛ заклинаний. При критическом провале существо также падает ничком.',
    }),
    'db/MUwIeDV0pBtqeU3p': ('Walk on the Wind', 'Pathfinder Dark Archive (Remastered)', 57, 'Feats.aspx?ID=8415', {
        'Требования': 'Ваши ПЗ снизились до 0 из-за врага с признаком «воздух» или вражеского умения с этим признаком.',
    }),
    'db/TXXrkkFfNSWgHrn5': ('Chronocognizance', 'Pathfinder Dark Archive (Remastered)', 184, 'Feats.aspx?ID=8481', {
        'Требования': 'Посвящение мага времени · Внимание на ранге мастера',
        'Остановка времени': 'Если вы легенда в Мистицизме, Природе, Оккультизме или Религии, вы видите происходящее, когда наблюдаемое существо получает эффект «Заморозки времени» или сходного умения. Действовать в это время вы не можете.',
    }),
    'db/emh9kvqSJtxTX8He': ('Buckle Armor', 'Pathfinder Treasure Vault (Remastered)', 10, 'Armor.aspx?ID=18', {
        'Хранилище': 'Можно носить наборы инструментов с общей Нагрузкой до 3 вместо 2. Приспособление встроено навсегда. Заменить его или добавить второе нельзя.',
    }),
    'db/q11aZe8Gc09QkP0y': ('Purloining Cloak', 'Pathfinder Treasure Vault (Remastered)', 196, 'Equipment.aspx?ID=2401', {
        'Параметры': 'Внимание +30 · Воля +30 · ИНТ, МДР и ХАР +5',
        'Чувства': 'Точное зрение и неточный слух в пределах 30 фт.',
        'Навыки': 'Общество, Воровство и Знание преступного мира +31',
        'Речь': 'Всеобщий и ещё два языка',
        'Активации': 'За ◆ плащ оценивает видимые ценности без учёта скрытых свойств. За ◆◆ накладывает на вас «Иллюзорную маскировку» 2-го ранга. Облик он может выбрать сам. Обе активации требуют концентрации.',
    }),
    'ac/kKbXAP5Vk6iYC98b': ('Dromaeosaur', 'Pathfinder Player Core', 209, 'AnimalCompanions.aspx?ID=75', {
        'Чувства': 'Сумеречное зрение · неточное обоняние 30 фт.',
        'Базовые атаки': 'Челюсти 1к8 · колющий, точное. Коготь 1к6 · рубящий, быстрое, точное.',
    }),
}


campaign_traits = {
    'reincarnated': ('Реинкарнация', 'Для героев с опытом прошлой жизни. Согласуйте с ведущим выбор вместо черты народа.'),
    'aftermath': ('Последствия', 'Сначала переживите указанное событие. Обсудите с ведущим получение черты или переобучение.'),
    'deviant': ('Девиантные способности', 'Ведущий определяет доступ к отклонению и его классификацию. При применении учитывайте риск отдачи.'),
    'pervasive-magic': ('Повсеместная магия', 'Нужны правила повсеместной магии. Используйте традицию своего магического признака.'),
    'mythic': ('Мифическое развитие', 'Для мифического героя. Выбирайте при мифическом развитии с учётом призвания и предназначения.'),
}
awakenings = {}
for line in Path(__file__).with_name('pf2_awakenings.tsv').read_text(encoding='utf8').splitlines():
    name, first, second = line.split('\t')
    if name in awakenings or any(not re.search('[а-яё]', v, re.I) or re.search(r'[<>@]|\[\[', v) for v in (first, second)):
        raise ValueError(f'Invalid awakening: {name}')
    awakenings[name] = first, second


def campaign_fields(en, s):
    trait, = campaign_traits.keys() & set(s['traits']['value'])
    label, access = campaign_traits[trait]
    fields = {'Развитие': label, 'Получение': access}
    if en == 'Glass Skin':
        if 'death of the medusa Alethsia' not in s['description']['value']:
            raise ValueError('Check Glass Skin prerequisite')
        fields['Требования'] = 'Вы присутствовали при гибели медузы Алетсии и унаследовали её магию стекла.'
    if trait == 'deviant':
        if en in ('Awakened Power', 'Greater Awakened Power'):
            fields['Повторный выбор'] = 'Каждый раз выберите другую девиантную способность не выше ' + str(s['level']['value']) + '-го уровня и одно из её пробуждений.'
        else:
            fields['Пробуждение I'], fields['Пробуждение II'] = awakenings[en]
    return fields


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

effect_groups = ('Яды','Западни')
save_names = {'fortitude':'Стойкость','reflex':'Рефлекс','will':'Воля'}
degrees = ['Критический успех','Успех','Провал','Критический провал']

def load_outcomes():
    result = {}
    for line in Path(__file__).with_name('pf2_outcomes.tsv').read_text(encoding='utf-8-sig').splitlines():
        en, label, interval, effect = line.split('\t')
        if not effect or re.search(r'[a-zA-Z<>@\[\]]',label+interval+effect):
            raise ValueError(f'Invalid item outcome: {en}')
        result.setdefault(en,[]).append((label,interval,effect))
    return result

outcomes = load_outcomes()

def affliction_time(description,label):
    if label not in description:return None
    pattern = label+r'</strong> (\d+|\[\[/r 1d6\]\]) (round|minute|hour|day|week)s?\b'
    match = re.search(pattern,description)
    if not match:raise ValueError(f'Unknown affliction time: {label}')
    units = {'round':'раунд','minute':'мин.','hour':'ч.','day':'дн.','week':'нед.'}
    amount,unit = match.groups()
    if unit=='round' and amount!='1':return amount+' '+('раунда' if amount in ('2','3','4') else 'раундов')
    return amount.replace('[[/r 1d6]]','1к6')+' '+units[unit]

def save_effects(en,group,description,traits):
    """Keep the main check separate from any secondary saves in the effect."""
    data = outcomes.get(en,[])
    fields, kinds, table = {}, [], []
    _,has_save,body = description.partition('Saving Throw</strong>')
    check = re.search(r'@Check\[(fortitude|will|reflex)\|([^\]]+)\]',body if has_save else description)
    saves = []
    if check:
        save = save_names[check[1]]
        saves.append(save)
        dc = re.search(r'\bdc:(\d+)',check[2])[1]
        fields['Спасбросок'] = save+' СЛ '+dc
        # Spider Mold carries a basic flag but only lists affliction stages, with no damage.
        if not has_save and 'basic' in check[2].split('|'):kinds.append('Базовый спасбросок')
    elif en=='Setup Snare':
        saves = ['Рефлекс','Воля']
        fields['Спасбросок'] = 'Рефлекс или Воля · СЛ не указана'
    if group=='Яды':
        use = equipment_use(group,en,description)
        if use:fields['Применение']=use
    if has_save:
        stages = re.findall(r'<strong>Stage (\d+)</strong>',body)
        if en=='Unending Itch' and 'Stages 1–5' in body:stages=list('12345')
        if not check or not stages or [label for label,_,_ in data]!=stages or not all(t for _,t,_ in data):
            raise ValueError(f'Check stages for {en}')
        # A roll may have multiple components, even with identical dice (e.g. Nethershade).
        for raw,(label,_,effect) in zip(re.split(r'<strong>Stage \d+</strong>',body)[1:],data):
            rolls=Counter(re.findall(r'(\d+d\d+)(?=\[)',raw.partition('</p>')[0]))
            if rolls-Counter(re.findall(r'\d+d\d+',effect.replace('к','d'))):
                raise ValueError(f'Missing damage roll: {en}, stage {label}')
        kinds.append('По стадиям')
        delay = affliction_time(body,'Onset')
        limit = affliction_time(body,'Maximum Duration')
        if delay:
            fields['Отсрочка']=delay
            kinds.append('С отсрочкой')
        if limit:fields['Предел длительности']=limit
        if 'virulent' in traits:kinds.append('Вирулентные')
        intervals = {t for _,t,_ in data}
        same = len(intervals)==1 and '—' not in intervals
        if same:fields['Интервал']=data[0][1]
        table.append(('Стадия' if same else 'Стадия · срок')+'\tЭффект')
        for label,interval,effect in data:
            if not same:label+=' · '+interval
            table.append(label+'\t'+effect)
        if '—' in intervals:table.append('Прочерк означает, что срок стадии в источнике не указан.')
    elif data:
        labels = [label for label,_,_ in data]
        if not check or labels not in (degrees,degrees[1:]) or any(t for _,t,_ in data):
            raise ValueError(f'Check degrees of success for {en}')
        kinds.append('По степеням успеха')
        table.append('Исход\tЭффект')
        table.extend(label+'\t'+value for label,_,value in data)
    if not kinds:kinds.append('Другие эффекты')
    return fields,{'itemSave':saves or ['Не указан'],'itemEffect':kinds},table

# Condition mentions without a conditionitems reference in the original packs.
effect_links = {
    'Necrobinding Serum':['friendly','helpful'], 'Creeping Death':['controlled'],
    'Dream Pollen Snare':['friendly','helpful'], 'Dust Pods':['blinded','dazzled'],
    'Thunder Snare':['deafened'], 'Torrent Snare':['prone'],
    'Clown Monarch':['stand'], 'Dancing Lamentation':['step'],
    'Daylight Vapor':['counteract'], "Achaekek's Kiss":['counteract'],
    'Setup Snare':['clumsy'], 'Spirit Snare':['immobilized'],
    'Mirror-Ball Snare':['dazzled'], 'Expulsion Snare':['prone'],
    'Mocking Mirror Snare':['confused'], 'Wet Shock Snare':['stunned'],
    **dict.fromkeys(('Scarlet Mist','Breath of the Mantis God','Toadskin Salve','Bleeding Spines Snare',
                     'Rending Snare','Detonating Gears Snare','Static Snare','Boom Snare','Acid Spitter',
                     'Irritating Thorn Snare','Freezing Embrace Snare','Rusting Snare',
                     'Burning Badger Guts Snare','Shrapnel Snare'),['persistent']),
}

# In the action packs "passive" is also used for activities without a
# fixed encounter cost. Prefer the stated time, then the mode of play.
action_times = {name: time for time, names in {
    '1 мин.': ['Call Companion', 'Call Follower', 'Impromptu Investment', 'Pursue a Lead', 'Rally',
               "Escape Mum's Embrace"],
    '5 мин.': ['Entertain the Fishers'],
    '10 мин.': ['Enter Seat Of Power', 'Enter Runewell', 'Settle Emotions', 'Royal Grace',
                'Bond with Spirit', 'Cleanse Soul Path', 'Affix a Talisman', 'Compose Missive',
                'Take a Breather', 'Invoke Shrine Blessing'],
    '1 день': ['Administer', 'Build Connections', 'Check the Walls', 'Guild Investigation',
              'Host Event', 'Influence Guild', 'Issue Challenge', 'Organize Labor', 'Seek the Hidden Forge'],
    '1 неделя': ['Learn Name'],
    'Сутки': ['Long-Term Rest'],
    'По предмету': ['Invest an Item'],
    'По ситуации': ['Nudging Whisper', 'Convince Mengkare'],
    'Исследование гексов': ['Map the Area', 'Reconnoiter', 'Travel'],
    'Раунд влияния': ['Discover', 'Influence'],
    'Во сне': ['Dream Research'],
    '◆ / ◆◆': ['Elemental Blast', 'Trace Rune'],
    '◆ / ◆◆ / ◆◆◆': ['Act Together', 'Drive'],
    '◆ / Свободное': ['Shift Immanence', 'Devise a Stratagem'],
}.items() for name in names}


def action_time(name, cost, traits):
    if name in action_times:
        return action_times[name]
    if cost != 'Пассивное':
        return cost
    if 'exploration' in traits:
        return 'Исследование'
    if 'downtime' in traits:
        return 'Свободное время'
    return cost


# Frequencies given only in the pack text, or varying with the hero's level.
def action_frequency(name):
    if name.startswith('Seasonal Boon ('):
        return '1 / сезон'
    return {
        'Anadi Venom': 'По уровню в день', 'Mythic Echo': '1 / игровую встречу',
        'Activate Resonant Reflection': '1 / день на отражение',
        'Relentless Assault': '1 / день', 'Scrappy Defiance': '1 / день',
        'Spellstrike': 'До перезарядки', 'Dream Research': '1 / 12 ч.',
        'Exhale Poison': '1 / час', 'Fey Luck': 'Однократно', 'Invoke Eiseth': '1 / раунд',
        "Little Ripple's Blessing": 'Однократно', 'Mental Ward': 'Однократно',
        'Perception Filter': '1 / день', "Shootist's Draw": '1 / раунд', 'Soul Ward': 'Однократно',
    }.get(name)


def animal_profile(system):
    # The printed stat block includes modifiers missing or different in the
    # automation rules. Read by name because the order varies between entries.
    text=' '.join(re.sub('<[^>]+>', ' ',system['description']['value']).split())
    stats={k.lower():int(v.replace('–','-').replace('−','-')) for k,v in
           re.findall(r'\b(Str|Dex|Con|Int|Wis|Cha) ([+–−-]?\d+)',text)}
    assert len(stats)==6,stats
    hp=re.search(r'\b(?:Hit Points|HP) (\d+)',text)
    skill=re.search(r'\bSkill (\w+)',text)
    trained=[skill[1].lower()] if skill and skill[1]!='none' else []
    if not skill:
        trained=[r['path'].split('.')[2] for r in system['rules']
                 if re.fullmatch(r'system\.skills\.\w+\.rank',r.get('path',''))]
    # Ulgrem-Lurann's swim speed is encoded as a numeric string in this pack.
    speeds={r['selector']:int(r['value']) for r in system['rules']
            if r['key']=='BaseSpeed' and not r.get('predicate') and str(r.get('value')).isdigit()}
    return int(hp[1]) if hp else system['hp'],stats,trained,speeds


# Browsing categories for the flat part of the familiar pack. The two
# subfolders already identify patron gifts and specific familiars.
familiar_groups = {name: group for group, names in {
    'Передвижение': [
        "Amphibious", "Animated", "Burrower", "Climber",
        "Fast Movement", "Flier", "Gills", "Jet",
        "Levitator", "Shadow Step",
    ],
    'Чувства и общение': [
        "Darkvision", "Echolocation", "Kinspeech", "Luminous",
        "Scent", "Share Senses", "Soul Sight", "Speech",
        "Touch Telepathy", "Tremorsense", "Wavesense",
    ],
    'Помощь и навыки': [
        "Accompanist", "Ambassador", "Erudite", "Grasping Tendrils",
        "Independent", "Manual Dexterity", "Partner in Crime", "Second Opinion",
        "Skilled", "Snoop", "Threat Display",
    ],
    'Защита и лечение': [
        "Damage Avoidance", "Darkeater", "Focused Rejuvenation", "Greater Resistance",
        "Lifelink", "Major Resistance", "Medic", "Purify Air",
        "Radiant", "Resistance", "Restorative Familiar", "Tough",
    ],
    'Облик и природа': [
        "Absorb Familiar", "Construct", "Dragon", "Elemental",
        "Elemental Familiar (Air)", "Elemental Familiar (Earth)", "Elemental Familiar (Fire)", "Elemental Familiar (Metal)",
        "Elemental Familiar (Water)", "Elemental Familiar (Wood)", "Fungus", "Mask Freeze",
        "Master's Form", "Plant", "Plant Form", "Play Dead",
        "Tattoo Transformation", "Versatile Form",
    ],
    'Алхимия и предметы': [
        "Alchemical Gut", "Extra Alchemy", "Extra Vial", "Item Delivery",
        "Lab Assistant", "Poison Reservoir", "Toolbearer", "Valet",
    ],
    'Магия': [
        "Augury", "Cantrip Connection", "Familiar Focus", "Innate Surge",
        "Kindling", "Lightning Armillary", "Lightning Needles", "Path of the Tempest",
        "Recall Familiar", "Spell Battery", "Spell Delivery", "Spellcasting",
        "Spirit Touch", "Synchronize Spirit", "Verdant Burst",
    ],
}.items() for name in names}

# Some activations and limits appear only in the pack's description.
familiar_costs = {
    'Absorb Familiar':'1 мин.', 'Tattoo Transformation':'1 мин.',
    'Ambassador':'Реакция', 'Erudite':'Реакция', 'Lend a Hand':'Реакция',
    'Lifelink':'Реакция', 'Partner in Crime':'Реакция', 'Second Opinion':'Реакция', 'Snoop':'Реакция',
    'Extra Vial':'◆', 'Luminous':'◆', "Master's Form":'◆', 'Medic':'◆',
    'Plant Form':'◆', 'Shadow Step':'◆', 'Share Senses':'◆',
    'Kindling':'Свободное действие', 'Recall Familiar':'◆◆◆', 'Restorative Familiar':'◆◆',
    'Item Delivery':'По команде', 'Spell Delivery':'По команде', 'Valet':'По команде',
    'Pot of Tea':'10 мин.', 'Versatile Form':'10 мин.', 'Darkeater':'10 мин. в полумраке или тьме',
    'Extra Alchemy':'Ежедневная подготовка', 'Seal-Bearer':'Ежедневная подготовка',
    'Focused Rejuvenation':'Восстановление фокуса', 'Verdant Burst':'При гибели',
    'Augury':'Заклинание', 'Invisibility':'Заклинание', 'Innate Surge':'По заклинанию',
    'Spellcasting':'По заклинанию', 'Poison Reservoir':'Взаимодействие',
    'Alchemical Gut':'Взаимодействие', 'Lab Assistant':'Быстрая алхимия',
    'Jet':'Прыжок', 'Play Dead':'Спрятаться', 'Independent':'Без команды',
}
familiar_frequency = {
    'Augury':'1 / день', 'Extra Vial':'1 / день', 'Innate Surge':'1 / день', 'Kindling':'1 / день',
    'Medic':'1 / день', 'Pot of Tea':'1 / день', 'Recall Familiar':'1 / день',
    'Restorative Familiar':'1 / день', 'Spellcasting':'1 / день', 'Versatile Form':'1 / день',
    'Invisibility':'1 / час', 'Synchronize Spirit':'1 / раунд',
}
familiar_links = {
    'Construct':['Tough'], 'Elemental':['Resistance'], 'Greater Resistance':['Resistance'],
    'Major Resistance':['Resistance'], 'Item Delivery':['Manual Dexterity'],
    'Lab Assistant':['Manual Dexterity'], 'Toolbearer':['Manual Dexterity'],
    'Kinspeech':['Speech'], "Master's Form":['Manual Dexterity','Speech'],
    'Second Opinion':['Skilled'], 'Versatile Form':['Construct'], 'Plant Form':['Plant'],
    'Spirit Touch':['Spell Delivery'], 'Touch Telepathy':['Speech'], 'Seal-Bearer':['Kindling'],
    'Heads Will Roll':['Flier'],
}

lores = {
    'Astrology Lore':'Астрология', 'Chitterwood Lore':'Читтервуд', 'Fey Lore':'Феи',
    'First World Lore':'Первый мир', 'Herbology Lore':'Травничество',
    'Ley Line Lore':'Силовые линии', 'Prison Lore':'Тюрьмы', 'Ravounel Lore':'Равунель',
    'Sekmin Lore':'Секмины',
    'Abyssal Lore':'Бездна', 'Accounting Lore':'Бухгалтерия', 'Acupuncture Lore':'Иглоукалывание',
    'Alchemical Lore':'Алхимия', 'Alcohol Lore':'Спиртные напитки', 'Alkenstar Lore':'Алкенстар',
    'Ancient Osirion Lore':'Древний Осирион', 'Architecture Lore':'Архитектура', 'Art Lore':'Искусство',
    'Boneyard Lore':'Могильник', 'Circus Lore':'Цирк', 'Curse Lore':'Проклятия',
    'Demon Lore':'Демоны', 'Desert Lore':'Пустыни', 'Dragon Lore':'Драконы',
    'Dreamlands Lore':'Земли грёз', 'Engineering Lore':'Инженерия', 'Farming Lore':'Земледелие',
    'Fireworks Lore':'Фейерверки', 'Fleshforged Lore':'Кованые из плоти', 'Forest Lore':'Леса',
    'Games Lore':'Игры', 'Gem Lore':'Драгоценные камни', 'Genealogy Lore':'Генеалогия',
    'Genie Lore':'Гении', 'Gladatorial Lore':'Гладиаторы', 'Guild Lore':'Гильдии',
    'Hell Lore':'Ад', 'Herbalism Lore':'Травничество', 'Hunting Lore':'Охота',
    'Kobold Lore':'Кобольды', 'Labor Lore':'Тяжёлый труд', 'Legal Lore':'Право',
    'Magical Terrain Lore':'Магическая местность', 'Mercantile Lore':'Торговля', 'Music Lore':'Музыка',
    'Ocean Lore':'Океаны', 'Orc Lore':'Орки', 'Plant Lore':'Растения',
    'Sailing Lore':'Мореплавание', 'Scouting Lore':'Разведка', 'Scribing Lore':'Письменность',
    'Spirit Lore':'Духи', 'Swamp Lore':'Болота', 'Tea Lore':'Чай', 'Theater Lore':'Театр',
    'Undead Lore':'Нежить', 'Underworld Lore':'Преступный мир', 'Warfare Lore':'Военное дело',
    'Weather Lore':'Погода',
}

# The pack sometimes states the choice only in the article. Keep alternatives
# separate from trainedSkills.lore, whose entries are granted together.
planes=['План Воздуха','План Земли','План Огня','План Металла','План Воды','План Дерева']
lore_options={
    'Able Carter':['Грейдирдж','Мехитар','Илед'],
    'Anti-Thrune Saboteur':['Челия','Инженерия'],
    'Bookish Providence':['Академия'], 'Brevic Outcast':['Политика'],
    'Concordance Researcher':planes, 'Concordance Scout':planes,
    'Elementally Infused':planes, 'Planar Migrant':planes,
    'Conservator':['Бухгалтерия','Преступный мир'],
    'Ex-Con Token Guard':['Право','Преступный мир'],
    'Faction Opportunist':['Гильдии','Геральдика','Торговля'],
    'Gold Falls Regular':['Кулинария','Вулканы'],
    'Grizzled Muckrucker':['Тяжёлый труд','Преступный мир'],
    'Guest of Sedeq Lodge':['Гении','Саренрэй'],
    'Hammered by Fate':['Дэймоны','Демоны','Дьяволы'],
    'Harbor Guard Moonlighter':['Мореплавание','Охота'],
    'Junk Collector':['Инженерия','Горное дело'],
    'Keys to Destiny':['Искусство','Инженерия','Земледелие','Травничество','Тяжёлый труд','Торговля','Письменность','Театр','Война'],
    'Remittance Agent':['Тяжёлый труд','Наёмники'],
    'Reputation Seeker':['Темноземье','Пустыни','Джунгли'],
    'Runaway Noble':['Генеалогия','Геральдика'],
    'Sally Guard Neophyte':['Охота','Конюшни'],
    'Savior of Air':['Стихийные владыки',*planes],
    'Sleepless Suns Star':['Гладиаторы','Генеалогия'],
    'Weaver':['Плетение корзин','Гобелены','Текстиль'],
}
lore_count={'Concordance Researcher':4,'Reborn Soul':2,'Fated Rival':2,'Time Traveler':3}
custom_lore={
    'Animal Wrangler','Anti-Magical','Arcane Revolutionary','Banished Celestial','Borderlands Pioneer',
    'Child of the Polis','Combat Chaplain','Crown of Chaos','Disciple of the Gear','Eclipseborn',
    'Eidolon Contact','Energy Scarred','Fated Rival','Favored','Fightbreaker','Foreign Aid','Free Spirit',
    'Friend of a Friend','Friend of Greensteeples','Godless Graycloak','Gossip','Haunted Citizen',
    'Inlander','Junker','Nexian Mystic','Night Watch','Out-Of-Towner','Pathfinder Recruiter',
    'Post Guard of All Trades','Reborn Soul','Runner','Saloon Entertainer','Sandswept Survivor',
    'Self-Made','Sponsored by a Village','Street Preacher','Tapestry Refugee','Time Traveler',
    'Undertaker','Wandering Preacher',
}
brevic_houses={
    'garess':('Гаресс','crafting','Архитектура'), 'lebeda':('Лебеда','society','Торговля'),
    'lodovka':('Лодовка','athletics','Рыболовство'), 'medvyed':('Медвед','survival','Охота'),
    'orlovsky':('Орловский','diplomacy','Бревой'), 'surtova':('Суртова','deception','Политика'),
}
skill_lore={
    'Child Of Notoriety':{'diplomacy':'Генеалогия','intimidation':'Преступный мир'},
    'Brevic Noble':{skill:lore for _,skill,lore in brevic_houses.values()},
}
feat_prefix='Compendium.pf2e.feats-srd.Item.'

def background_rules(en,s,skills):
    """Resolve the same grants for the index and builder, never union alternatives."""
    fixed=[item['uuid'] for item in s['items'].values()]
    choices=[]
    pairs={}
    options=[]
    rules=s.get('rules',[])
    for r in rules:
        if r['key']!='ChoiceSet' or not isinstance(r.get('choices'),list):continue
        values=[x.get('value') for x in r['choices'] if isinstance(x,dict)]
        if not values:continue
        if all(isinstance(v,dict) and v.get('skill',v.get('slug')) in skills and 'feat' in v for v in values):
            pairs={v.get('skill',v.get('slug')):v['feat'] for v in values}
            choices=list(pairs)
        elif en=='Brevic Noble' or all(isinstance(v,str) and v in skills for v in values):
            branches={v:brevic_houses[v][1] if en=='Brevic Noble' else v for v in values}
            choices=list(branches.values())
            prefix=r.get('rollOption','')+':'
            for grant in rules:
                if grant['key']!='GrantItem' or not grant['uuid'].startswith(feat_prefix):continue
                for value,skill in branches.items():
                    if grant.get('predicate')==[prefix+value]:pairs[skill]=grant['uuid']
        elif all(isinstance(v,str) and v.startswith(feat_prefix) for v in values):
            options=values
    for r in rules:
        if r['key']=='GrantItem' and not r.get('predicate') and r['uuid'].startswith(feat_prefix):
            fixed.append(r['uuid'])
    if en=='Aeronaut':fixed.append(feat_prefix+'Assurance')
    if en=='Hermean Heritor':options,fixed=fixed,[]
    if en=='Banished Celestial':choices=[k for k in skills if k not in ('lore','perception')]
    return list(dict.fromkeys(fixed)),choices,pairs,options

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


def spell_damage(name, system):
    damage = system['damage']
    if name == 'Shadow Illusion':
        # The prose explicitly replaces Illusory Creature's damage with 3d8.
        assert damage['0']['formula'] == '2d8' and 'deals 3d8 damage' in system['description']['value']
        return {'0': {**damage['0'], 'formula': '3d8'}}
    return damage

spell_costs = {
    'Anointed Ground':'Масла на 3 зм',
    'Raise Dead':'Самоцветы на 200 зм × уровень цели (минимум 1)',
    'Seize Soul':'Предмет стоимостью не менее 100 зм × уровень цели',
    'Pyroclastic Truth':'Флакон лавы из действующего вулкана',
    'The Everfull Moon':'Лунная пыль или лунный камень на 100 зм × ранг заклинания',
    'Mind Games':'Фокус — игровая фишка за 3 зм',
    'Call of the Quenching':'Раковина с Плана Воды стоимостью 1 000 зм × ранг заклинания',
    'Under Sunless Skies':'Обсидиан и солнечный камень из Тёмных земель по 25 000 зм',
    'Veil of Broken Reality':'Миля шёлка паука грёз с эссенцией Мальстрёма',
    # Ritual materials and base prices, before heightening.
    'Animate Object':'Редкие масла по таблице создания существ',
    'Antimagic Artifice':'Реагенты и масла на 4 500 зм',
    'Arcane Weaving':'Редкие шелка на 20 зм × ранг ритуала',
    'Asmodean Wager':'Пергамент, чернила и ценная вещь стоимостью от 50 зм от каждого спорщика',
    'Aspirational State':'Тотемы, связанные с поставленной целью',
    'Astral Projection':'По самоцвету за каждую цель стоимостью 5 зм × её уровень (минимум 1)',
    'Atone':'Редкие благовония и подношения · 20 зм × уровень цели',
    'Awaken Animal':'Травы на 1/5 стоимости по таблице создания существ',
    'Awaken Object':'Толчёные самоцветы и пряности на 250 зм',
    'Bacchanalia':'Роскошная трапеза с дорогим алкоголем для всех участников ритуала (225 зм)',
    'Bathe in Blood':'Алхимические травы и компоненты на 1 000 зм × уровень цели',
    'Beckon the Blasphemous Brethren':'Редкие благовония и подношения на 20 зм',
    'Binding Circle':'Материалы для круга · 2 зм × ранг ритуала × уровень цели',
    'Blunt the Final Blade':'Порошок рассветного серебра и редкая могильная земля на 10 000 зм',
    'Bonding Meal':'10 зм',
    'Borrow Time':'Колокольчики, песочные и водяные часы на 1 000 зм',
    'Bountiful Oasis':'3 капли пресной воды из естественного озера в пределах 1 000 миль от места ритуала',
    'Butterfly Bender':'Алкоголь на 20 зм × ранг ритуала',
    'Call Spirit':'Редкие свечи и благовония на 50 зм',
    'Clone':'Редкие лабораторные принадлежности и реагенты на 100 зм × уровень цели (минимум 1)',
    'Cloudborne Haven':'Кварцевая копия замкового камня здания за 4 500 зм',
    'Collective Memories':'Редкие благовония на 300 зм',
    'Commune':'Редкие благовония на 150 зм',
    "Concealment's Curtain":'Украшенное зеркало от 100 зм, круглые плоды по размеру и числу глаз цели и столько же безупречных серебряных игл от 1 зм каждая',
    'Confound the Eye and Confuse the Mind':'Костюмы, реквизит, реагенты и ткань · 10 зм × уровень цели',
    'Consecrate':'Редкие благовония и подношения · 20 зм × ранг ритуала',
    'Construct Mindscape':'Ценная глина, дерево или другие материалы для моделирования на 20 зм × ранг ритуала',
    'Contact Friends':'Благовония на 50 зм',
    'Corpse Communion':'Редкие специи и приправы на 50 зм × ранг ритуала',
    'Create Demiplane':'Драгоценные материалы на 800 зм',
    'Create Faerie Circle':'Музыкальные инструменты, редкие грибы и диковинки на 1 000 зм',
    'Create Mycoguardian':'Споры паразитического гриба',
    'Create Skinstitch':'Редкие масла на 480 зм',
    'Create Undead':'Чёрный оникс по таблице создания существ',
    'Curse of True Form':'Частица тела цели, травы Первого мира на 50 зм × уровень цели и сердце существа нужного вида',
    'Destroy Mindscape':'Якоря ментального мира',
    'Divine Keystone':'Святая вода, серебряный порошок и очищенный мел на 200 зм',
    'Drain Planar Connection':'6 наборов редких трав по 50 зм каждый',
    'Dread Ambience':'Свечи, особые соли и редкие травы на 80 зм',
    'Elemental Sentinel':'Драгоценные металлы, редкие благовония и травы на 15 зм × ранг ритуала',
    'Elemental Servitor':'Редкие предметы и подношения на 2 зм × ранг ритуала × уровень цели. Возможны дополнительные условия',
    'Embodied Font':'Магические предметы общей стоимостью от 2 000 зм',
    'Empower Ley Line':'Магические фокусы на 50 зм × ранг ритуала × уровень цели',
    'Entreat Thunderbird':'Редкие благовония и подношения на 300 зм',
    'Establish Nexus':'Магические фокусы на 100 зм × ранг ритуала × уровень узла',
    'Extract Brain':'Точные хирургические инструменты, редкие консервирующие соли и жидкости на 100 зм',
    'Faerie Circle Hop':'Диковинки и сладости на 500 зм',
    'Fantastic Facade':'Мистическая краска, искусно сделанные вуали и измельчённые минералы на 20 000 зм',
    'Feast of Supplication':'25 зм',
    'Festive Finery':'Кристаллы, украшения, еда и напитки на 15 зм',
    'Fey Abeyance':'Редкие масла и колокольчики из холодного железа на сумму от 5 зм',
    'Fey Sidekick':'Редкости и дары · 2 × ранг ритуала × уровень цели',
    'Form of the Sandpoint Devil':'Вулканические породы и самоцветы на 1 500 зм, крылья летучей мыши, лошадиные копыта и хотя бы одна ящерица',
    'Fortifying Brew':'Качественные ингредиенты и оборудование для варки на 25 зм',
    'Freedom':'Ценные масла и связанные с целью предметы на 100 зм × ранг ритуала × уровень цели',
    'Garden of Death':'Вода с каплями крови основного заклинателя и дюжина смертельных токсинов. Всего 50 зм',
    'Gathering Call':'Редкие масла и измельчённые минералы на 5 000 зм',
    'Glance of the Divine':'От каждого заклинателя — подношение большой личной ценности',
    'Gnaw at the Moon':'Лунные пряники и редкий чай на 100 зм',
    "Guardian's Aegis":'Редкие масла на 10 зм × уровень основного заклинателя',
    'Halt Death':'Песочные часы с чёрным песком стоимостью от 10 000 зм',
    'Harrowing':'Редкие пигменты и чернила на 20 зм × уровень цели',
    'Haven in the Ether':'Стройматериалы на 25 000 зм',
    'Heartbond':'Обрядовые напитки и парные кольца или другие памятные знаки на 20 зм за каждого помощника',
    'Ideal Mimicry':'Материалы для изготовления куклы минимум на 50 зм × уровень цели, а также прядь волос, обрезки ногтей или флакон крови цели',
    'Imprisonment':'Реагенты для создания магической тюрьмы на 800 зм × уровень цели',
    'Inveigle':'Редкие масла на 10 зм × уровень цели',
    'Labyrinthine Prison':'Качественная бумага и чернила на 25 зм × уровень цели',
    "Last Night's Vigil":'Редкие ароматические палочки на 10 зм',
    "Loyalty's Ward":'Талисманы, начертанные редкими чернилами, на 500 зм',
    'Lucky Month':'Любимая еда или напиток и носимый знак личной или семейной ценности. Всего 10 зм',
    'Mind Swap':'Два украшенных самоцветами зеркала общей стоимостью 50 зм × наибольший уровень среди целей',
    'Mindscape Door':'Благовония и схемы для сосредоточения. За каждую цель 1 зм × её уровень (минимум 1)',
    'Mindscape Shift':'Схемы для сосредоточения и благовония на 28 зм',
    'Mosquito Blight':'Янтарь и редкие благовония на 750 зм',
    "Mother's Blessing":'Не менее 1 галлона чистой речной воды',
    'Mystic Carriage':'Игрушечная карета, фигурки лошадей, редкие благовония и перья на 50 зм',
    'Oblivious Expulsion':'Благовония на 150 зм',
    "Ocean's Roar":'Одна или несколько лодок либо кораблей общей стоимостью 10 000 зм',
    'Open the Wall of Ghosts':'Рисовые зёрна и благовония на 60 зм',
    'Peer Into the Past':'Предметы с места событий · 50 зм × ранг ритуала × уровень основного заклинателя',
    'Perfection of Essence':'Особая пища, травы и минералы на 45 000 зм',
    'Phantasmal Custodians':'Редкие масла, соли и травы на 15 зм',
    'Phantom Ship':'Жемчуг или другие самоцветы на 50 зм',
    'Planar Displacement':'Редкие благовония, драгоценные металлы и очищенный мел на 500 зм',
    'Planar Servitor':'Редкие благовония и дары · 2 зм × ранг ритуала × уровень цели. Возможны дополнительные расходы.',
    'Portrait of Spite':'Художественные материалы минимум на 100 зм × уровень цели и не менее пинты крови цели',
    'Power of the Beasts':'Кости, зубы или когти зверей на 150 зм',
    'Primal Call':'Материалы для круга фей · 1 зм × ранг ритуала × уровень цели',
    'Purify Soul Path':'Редкие благовония и подношения на 10 зм × ваш уровень',
    'Purify Tanglebriar':'Редкие благовония и подношения на 2 000 зм',
    'Raga of Remembrance':'Керамика, благовония и пигменты на 100 000 зм',
    'Raise Runelord':'Самоцветы на 1 500 зм и останки или значимые вещи покойного рунного владыки',
    'Ransack the Night':'Благословлённая соль, цитрусовые и редкие специи на 25 зм × ранг ритуала',
    'Ravenous Reanimation':'Сокровища из клада дракона-цели на 50 000 зм',
    'Recall Past Life':'Особое вино и символические травы на 100 зм',
    'Regale the Lost Ones':'Оплата актёров оперы, их питание, грим, костюмы, благовония, подношения алкоголя, табака и еды заблудшим. Всего 2 зм × ранг ритуала × уровень поселения',
    'Reincarnate':'Редкие травы на 25 зм × уровень цели (минимум 1)',
    'Release the Ego to Restore the Soul':'Благовония и духи · 20 зм × ранг ритуала',
    'Resolute Obliteration':'Драгоценные металлы для круга · 10 зм × ранг ритуала',
    'Rest Eternal':'Редкие масла для помазания тела на 25 зм × уровень цели (минимум 1)',
    'Resurrect':'Самоцветы · 75 зм × уровень цели на 5-м ранге',
    'Retreat Among the Rains':'Не менее 5 капель воды из природного источника на лице основного заклинателя',
    'Rite of Cleansing Flame':'Редкие благовония на 300 зм и 1 очко мифа от основного заклинателя',
    'Rite of Repatriation':'Редкие благовония, подношения или пожертвования законным владельцам на 5 зм × уровень цели (минимум 1 зм)',
    'Rolling Boulders':'Драгоценный камень за 50 зм',
    'Rune Trap':'Пигменты и масла · 5 зм × ранг вложенного заклинания',
    'Sculpt Appearance':'Редкая глина и пигменты · 20 зм × ранг ритуала',
    'Seed of Mercy':'Сильнодействующее лекарство за 200 зм',
    'Separation':'Защитные эмблемы на 5 000 зм',
    'Shadow Double':'Небольшая личная вещь, значимая для копируемого существа, а также редкие масла, минералы и пигменты на 300 зм',
    'Sky Signs':'Линзы и мелкий минеральный порошок на 300 зм',
    'Sleepless Season':'Аметистовая подвеска стоимостью от 75 зм',
    'Split Shadow':'Дорогая существу вещь или капля его крови, а также украшенное серебряное зеркало за 7 000 зм',
    'Sprawling Tunnels':'Качественные чернила на 50 зм',
    'Still Life Storage':'Подготовленный холст и краски · 10 зм × наибольший уровень цели',
    'Summerland Spell':'Измельчённые в пыль драгоценные камни на 1 000 зм',
    'Supreme Connection':'Редкие духи на 250 зм',
    'Sweep and Soap':'Фрукты, орехи и напитки на 5 зм',
    'Sweetest Solstice':'Кунжутная паста, сахар, рисовые шарики, пищевой краситель, кастрюли и утварь на 2 зм × ранг ритуала × уровень поселения',
    'Tattoo Whispers':'Чернила и серебряные иглы для татуировок на 20 зм за каждого помощника',
    'Teleportation Circle':'Редкие благовония, драгоценные металлы и очищенный мел на 500 зм',
    'Terminate Bloodline':'Образец ткани тела цели и принадлежащие ей ценности на 100 зм × ранг ритуала × уровень цели',
    'The Unseeing Blade Master':'Редкие благовония на 1 500 зм',
    "The World's a Stage":'Костюмы и сцена, вмещающая всех участников ритуала',
    'Transmigrate':'Перья цапли, благовония и специально подготовленная древесина сакаки',
    'Unbearable Cacophony':'Ценные кристаллы и камертоны на 300 зм',
    'Uncouple Memory':'Хирургические принадлежности на 400 зм',
    'Unfettered Mark':'Редкие чернила и иглы на 100 зм × ранг ритуала × уровень цели',
    'Unsealing of Secrets':'Качественные чернила, перья и бумага на 150 зм',
    'Unseen Heralds':'Редкие масла, соли и травы на 15 зм',
    'Vital Singularity':'Толчёные рубины на 2 000 зм',
    'Ward Domain':'Редкие благовония, масла и порошок серебра на 150 зм',
    'Waters of Prediction':'Редкие благовония и травы на 300 зм',
    'Wild Allegiance':'Корм для животных на 150 зм',
    "Winter's Breath":'15 зм',
    'Wish':'Мелкий пепел, магические пигменты и самоцвет огранки «маркиз» на 100 000 зм',
}

# The original spell articles include the area and range but omit the target.
# Use the structured source for ordinary targets and the spell text for modes.
base_targets = {
    '1 creature':'1 существо', 'you or 1 ally':'Вы или 1 союзник', '1 ally':'1 союзник',
    '1 or 2 creatures':'1 или 2 существа', '1 ally and 1 enemy':'1 союзник и 1 враг',
    '1 object (cook, lift, or tidy only)':'1 предмет при готовке, подъёме или уборке',
    '1 object':'1 предмет', '1 creature or object':'1 существо или предмет',
    '1 dying creature':'1 существо при смерти',
    '1 unattended object of light Bulk or less':'1 предмет без присмотра с лёгкой или меньшей нагрузкой',
    '1 creature that is undead or otherwise has void healing':'1 нежить или другое существо с исцелением пустотой',
    '1 living creature':'1 живое существо', 'the triggering creature':'Существо, вызвавшее реакцию',
    'enemies in the area':'Враги в области', 'you and allies in the area':'Вы и союзники в области',
    '1 cubic foot':'Объём 1 куб. фут', '1 item or spell effect':'1 предмет или эффект заклинания',
    '1 falling creature':'1 падающее существо',
    '1 creature or unattended object':'1 существо или предмет без присмотра',
    '1 willing creature':'1 согласное существо',
    '1 object no more than 10 feet by 10 feet by 10 feet':'1 предмет размером до 10 × 10 × 10 фт.',
    '1 lock, or a door or container with a latch':'1 замок, дверь или контейнер с защёлкой',
    'non-magical object of light Bulk or less':'Немагический предмет с лёгкой или меньшей нагрузкой',
    '1 willing creature that is your companion':'1 согласный спутник',
    '1 weapon that is unattended or wielded by a willing creature':'1 оружие без присмотра или в руках согласного существа',
    'the triggering foe':'Враг, вызвавший реакцию',
    '1 spell effect or unattended magic item':'1 эффект заклинания или магический предмет без присмотра',
}
target_modes = {
    'Heal':'◆ или ◆◆ — 1 согласное живое существо или 1 нежить. ◆◆◆ — все живые существа и нежить в эманации 30 фт.',
    'Harm':'◆ или ◆◆ — 1 живое существо или 1 согласная нежить. ◆◆◆ — все живые существа и нежить в эманации 30 фт.',
    'Concordant Choir':'◆ — 1 враг. ◆◆ — все существа во взрыве 10 фт. ◆◆◆ — все существа в эманации 30 фт.',
    'Force Barrage':'По 1 видимому существу на снаряд. Несколько снарядов можно направить в одну цель.',
    'Infuse Vitality':'По 1 согласному существу за каждое действие, от 1 до 3',
    'Grease':'4 смежные клетки или 1 предмет с нагрузкой не более 1',
    'Fear':'1 существо, с 3-го ранга до 5 существ',
}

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
# These preferred attacks do not have a single equipment entry.
divine_attacks={'fist':'Кулак','claw':'Коготь','jaws':'Челюсти','fangs':'Клыки',
                'nails':'Ногти','alchemical-bomb':'Алхимическая бомба','shuriken-drone':'Дрон-сюрикен'}

# These rosters are in prose rather than a Pantheon Members list.
pantheons={
    'Demon Bringers':['Adanye','Chohar','Kazutal','Torag'],
    "Gravelady's Guard":['Pharasma','Arazni','Gorum'],
    'Keepers of the Hearth':['Kazutal','Milani','Iomedae'],
    "Sorrow's Sword":['Ragathiel','Vildeis','Gorum','Iomedae'],  # Arazni varies by community.
    'The Curtain Call':['Arshea','Bolka','Findeladlara','Nocticula','Shelyn'],
    'The Endless Road':['Desna','Gozreh','Gruhastha'],
    'The Freeing Flame':['Lubaiko','Cayden Cailean','Milani'],
    'Insight of Ego Triumphant':[],  # No individual deities.
}


def pantheon_members(en, text):
    if en in pantheons:return pantheons[en]
    roster=re.search(r'Pantheon Members</strong>\s*(.*?)</p>',text)[1]
    roster=re.sub(r'@UUID\[Compendium\.pf2e\.deities\.Item\.([^\]]+)\]',r'\1',roster)
    return [member.removesuffix(' Zuzaristan') for member in roster.split(', ')]


def sanctification(rule):
    if not rule:return ''
    choice=' или '.join({'holy':'святое','unholy':'нечестивое'}[k] for k in rule['what'])
    return {'can':'Можно выбрать','must':'Обязательно'}[rule['modal']]+' '+choice


charms = ('Талисманы','Фулу')
consumables = ('Зелья','Эликсиры','Масла','Мутагены',*charms)
supply_groups = ('Гаджеты','Расходники')
treasure_types = {'gem':'Драгоценный камень','art-object':'Художественная ценность',
                  'coin':'Монета',None:'Художественная ценность'}

# These nine entries have no item text. Cross-reference only the people or
# items whose own source entries mention them, without granting NPC powers.
artifact_owners = {
    "Alisendra's Fan":'Alisendra', "Augsten's Cudgel":'Augsten',
    "Dazerien's Thumbscrew":'Dazerien', "Irrokcis's Medallion":'Irrokcis',
    "Jinnivere's Riding Crop":'Jinnivere', "Raudltz's Telescope":'Raudltz',
    "Ryhasphinea's Hourglass":'Ryhasphinea',
}
artifact_sets = (
    ('The Eye of the Slumberer','Amulet of the Slumberer'),
    ('Deck of Harrowed Tales','The Lens of the Outreaching Eye'),
    ('Orb Shard','Flawed Orb of Gold Dragonkind','Orb of Dragonkind'),
    ('Sphere of Annihilation','Talisman of the Sphere'),
    ('Cube of Nex','Lesser Cube of Nex'),
    ('Cursed Immaculate Instrument','Immaculate Instrument'),
    ('Flame of The Radiant Spark','Radiant Spark'),
    ("Cayden's Tankard",'Tankard owned by Cayden Cailean'),
    ('Soulheart','Soulheart (Greater)','Soulheart (Major)','Soulheart (Pure)','Soulheart (Angelic)'),
    ('Vile Remnant','Whispering Remnant'),
)
harrow_suits = {'Str':'Молоты · СИЛ','Dex':'Ключи · ЛОВ','Con':'Щиты · ТЕЛ',
                'Int':'Книги · ИНТ','Wis':'Звёзды · МДР','Cha':'Короны · ХАР'}


def equipment_frequency(description,activation=r'<strong>Activat(?:e|ion)\b'):
    # A single frequency on a card with multiple activations isn't a global limit.
    if len(re.findall(activation,description))!=1:return None
    frequencies=re.findall(r'<strong>Frequency</strong>\s*([^<;]+)',description)
    if len(frequencies)!=1:return None
    return {
        'once per day':'Раз в день','once per hour':'Раз в час','one per hour':'Раз в час',
        'once per round':'Раз в раунд','once per turn':'Раз в ход','once per minute':'Раз в минуту',
        'once per 10 minutes':'Раз в 10 минут','once every 10 minutes':'Раз в 10 минут',
        'once every 30 minutes':'Раз в 30 минут','once per week':'Раз в неделю','once per month':'Раз в месяц',
        'twice per day':'Дважды в день','three times per day':'Трижды в день',
        'once per day for each spell':'Раз в день на каждое заклинание',
        'once per day per bead':'Раз в день на каждую бусину',
        'any number of times per day':'Без ограничения в день','once every 20 years':'Раз в 20 лет',
    }.get(frequencies[0].strip().lower())


def artifact_fields(en,description):
    fields={}
    suit=re.search(r'<strong>Suit</strong> \w+ \((\w+)\)',description)
    if suit:
        fields['Масть']=harrow_suits[suit[1]]
        scaling=re.search(r'(?:rank|level) of (?:this|the) spell is (?:one-)?half your level,? rounded down(?: \(minimum (\d+))?',description)
        if scaling:
            floor=', минимум '+scaling[1] if scaling[1] else ''
            fields['Ранг заклинания']='Половина уровня с округлением вниз'+floor
    freq=equipment_frequency(description,r'\bActivate\b')
    if freq:fields['Частота']=freq
    if en=='Primordial Flame':fields['Повышение']='Указаны начальные ранги. При доступе к более высоким рангам берите половину уровня с округлением вверх.'
    return fields
dragon_set = ('Dragonclaw Scutcheon','Dragonscale Cameo','Dragontooth Trophy')

# Show the precise restriction on the card. Broad filter values can overlap.
mounts = {
    'affixed-to-armor-or-a-weapon':('Броня или оружие','Броня','Оружие'),
    'affixed-to-metal-armor-or-a-weapon':('Металлическая броня или оружие','Броня','Оружие'),
    'affixed-to-non-metal-armor-or-a-weapon':('Неметаллическая броня или оружие','Броня','Оружие'),
    'affixed-to-armor':('Броня','Броня'),
    'affixed-to-a-shield':('Щит','Щит'),
    'affixed-to-weapon':('Оружие','Оружие'),
    'affixed-to-a-shield-or-weapon':('Щит или оружие','Щит','Оружие'),
    'affixed-to-armor-shield-or-weapon':('Броня, щит или оружие','Броня','Щит','Оружие'),
    'affixed-to-a-ranged-weapon':('Дистанционное оружие','Оружие'),
    'affixed-to-melee-weapon':('Оружие ближнего боя','Оружие'),
    'affixed-to-a-slashing-weapon':('Рубящее оружие','Оружие'),
    'affixed-to-a-thrown-weapon':('Метательное оружие','Оружие'),
    'affixed-to-firearm':('Огнестрельное оружие','Оружие'),
    'affixed-to-crossbow-or-firearm':('Арбалет или огнестрельное оружие','Оружие'),
    'affixed-to-a-two-handed-firearm-or-crossbow':('Двуручное огнестрельное оружие или арбалет','Оружие'),
    'affixed-to-a-one-handed-firearm-or-hand-crossbow':('Одноручное огнестрельное оружие или ручной арбалет','Оружие'),
    'affixed-to-firearm-with-the-kickback-trait':('Огнестрельное оружие с отдачей','Оружие'),
    'affixed-to-firearm-with-a-reload-of-1':('Огнестрельное оружие с перезарядкой 1','Оружие'),
    'affixed-to-headgear':('Головной убор','Головной убор'),
    'affixed-to-unarmored-defense-item':('Предмет защиты без брони','Одежда'),
    'affixed-to-a-magical-staff':('Магический посох','Посох'),
    'affixed-to-an-innovation':('Инновация','Инновация'),
    'affixed-to-a-creature':('Существо','Существо'),
    'affixed-to-wall':('Стена внутри помещения','Строение'),
    'affixed-to-load-bearing-wall-or-pillar':('Несущая стена или опора','Строение'),
    'affixed-to-an-object-or-structure':('Объект или строение','Объект','Строение'),
    'affixed-to-the-ground':('Земля','Земля'),
    'affixed-to-ground-in-10-foot-radius':('Земля · круг радиусом 10 футов','Земля'),
    'held-in-one-hand':('В одной руке',),
    'held-in-two-hands':('В двух руках',),
}

# Some legacy entries record how the paper is held before affixing, or have
# a usage tag unrelated to the target in the item text.
mount_overrides = {
    'Apotropaic Fulu':('Над входом','Строение'),
    'Demolition Fulu':('Объект','Объект'),
    'Discord Fulu':('Существо','Существо'),
    'Fulu of Fire Suppression':('Стена','Строение'),
    'Fulu of Flood Suppression':('Стена','Строение'),
    'Ghost Delivery Fulu':('Место доставки','Объект'),
    'Ghostbane Fulu':('Оружие','Оружие'),
    'Magical Lock Fulu':('Дверь, окно или контейнер','Объект','Строение'),
    'Restful Sleep Fulu':('Существо','Существо'),
    'Spirit-Sealing Fulu':('Нежить','Существо'),
    'Tracking Fulu':('Существо или предмет','Существо','Объект'),
    'Dragonbone Arrowhead':('Оружие ближнего боя или метательное дистанционное','Оружие'),
    'Iron Equalizer':('Оружие','Оружие'),
    'Lion Claw':('Броня по описанию, оружие по метке набора','Броня'),
    'Whisper Briolette':('Броня или одежда при отсутствии брони','Броня','Одежда'),
}


def charm_mount(en,usage):
    family=en.partition(' (')[0]
    return mount_overrides.get(family) or mounts[usage]


def container_capacity(en,bulk):
    family,_,variant=en.partition(' (')
    # Box variant metadata repeats the first capacity. Other containers hold
    # a number of objects or have multiple independent compartments.
    if family in ('Box of Unspoiling',"Smuggler's Sack"):
        index=('Type I','Type II','Type III','Type IV','Type V').index(variant.rstrip(')'))
        if family=='Box of Unspoiling':return (25,50,100,150)[index]
        return '5 + '+str((1,5,10,25,50)[index])
    if family=='Retrieval Belt':
        return {1:'1 предмет',3:'3 предмета',10:'10 предметов'}[bulk['capacity']]+' · до 1 каждый'
    return {
        "Alchemist's Haversack":'50 + 2', "Bomber's Saddle":'До 6 бомб',
        "Gunner's Bandolier":'До 4 предметов', 'Immaculate Holsters':'2 отделения',
        'Lucky Draw Bandolier':'Колода Предвестий','Saddlebags':'2 × 3',
        'Thousand-Blade Thesis':5, "Pathfinder's Pouch":'1 в магическом отделении',
    }.get(family,bulk['capacity'] or None)


# The source links many conditions but often only mentions these rules in prose.
gear_rules = {
    'Water Purifier':['counteract'], 'Replacement Filter':['counteract'],
    'Animal Blind':['cover'], 'Portable Animal Blind':['cover'], 'Deployable Cover':['cover'],
    "Battle Medic's Baton":['medicine'], 'Cornucopia of Plenty':['temp-hp'],
    'Bedroll of Deep Slumber':['temp-hp'], 'Wheelbarrow':['encumbered','stride'],
    "Hoax-Hunter's Kit":['recall'], 'Watch of Lost Ages':['recall'], 'Jug of Fond Remembrance':['recall'],
    'Fan Buckler':['raise'], 'Stone of Weight':['bulk','encumbered'],
    'Catch Pole':['grapple'], 'Giant Catch Pole':['grapple'], 'Superior Catch Pole':['grapple'],
    "Lawbringer's Lasso":['grapple'], 'Vine Baton':['initiative'],
    'Dragonclaw Scutcheon':['raise'], 'Rebound Fulu':['block'],
    'Reverberating Stone':['block'], 'Ensnaring Disk':['block'], 'Shockguard Coil':['block'],
    'Spiral Labyrinth':['block'], 'Reflecting Shard':['raise','counteract'],
    'Dispelling Sliver':['counteract'], 'Flame Navette':['counteract'],
    'Fulu of Fire Suppression':['counteract'], 'Fulu of Flood Suppression':['counteract'],
    'Eye of Apprehension':['initiative'], 'Vanishing Coin':['initiative'],
    'Mortalis Coin':['dying'], 'Copper Penny':['stand'], 'Look-Me-Not':['feint'],
    "Viper's Fang":['reactive'], 'Ghost Dust':['step','stride'], 'Feather Step Stone':['step','stride'],
    'Golden Breath Fulu':['persistent','temp-hp'], 'Poracha Fulu':['persistent'],
    'Deadweight Mutagen':['encumbered'], 'Cognitive Mutagen':['bulk','encumbered'],
    'Prey Mutagen':['step'], 'Juggernaut Mutagen':['temp-hp'], 'Sanguine Mutagen':['persistent'],
    'Quicksilver Mutagen':['save'], 'Stone Body Mutagen':['stride'],
    'Bottled Screams':['persistent'], 'Panacea Fruit':['counteract'],
    'Ablative Shield Plating':['temp-hp','block'], 'Ablative Armor Plating':['temp-hp'],
    'Pyrefeather Token':['dying'],
    'Twig of Knowledge and Memory':['recall'], "Dr. Ushernacht's Astonishing Ink":['recall'],
    'Krasovnatype':['recall'], 'Demon Bone Tiles':['block','persistent'],
    'Spirit Bulb':['sustain'], 'Elemental Fragment':['sustain'], 'Elemental Gem':['sustain'],
    'Sphere of Annihilation':['sustain'],
    'The Peacock':['talent5160','initiative'], 'The Survivor':['talent5140','dying'],
    'The Paladin':['talent5212','block'], 'The Tangled Briar':['tough'],
    'The Vision':['recall'], 'The Locksmith':['counteract'], 'The Theater':['counteract'],
    'The Whispering Reeds':['recall'], 'Soulheart':['temp-hp'],
}


def consumable_healing(en, damage, description):
    """Immediate healing per dose only. Conditional and ongoing effects stay in the note."""
    family = en.partition(' (')[0]
    if family in ('Elixir of Rejuvenation', 'Sun Orchid Elixir'):
        return 'Все ПЗ'
    if family in ('Healing Potion', 'Elixir of Life', 'Oil of Unlife', "Saints' Balm"):
        target = {'Healing Potion':' · жизненность', 'Elixir of Life':' · живым', 'Oil of Unlife':' · пустота'}
        return damage['formula'].replace('d','к')+' ПЗ'+target.get(family,'')
    if family=='Life Shot' or en in ('Cindergrass Poultice','Resurrection Tea','Wine of the Blood','Panacea Fruit','Invigorating Soap'):
        formula = re.search(r'@Damage\[\(?(\d+(?:d\d+)?(?:\+\d+)?)\)?\[healing\]', description)[1]
        return formula.replace('d','к')+' ПЗ'+(' и до 10 дополнительно' if en=='Cindergrass Poultice' else '')


def consumable_use(group, en, description):
    # Several consumables in the potion pack are not drinks. Some have a
    # second activation whose cost must not replace the first one.
    special = {
        "Lady's Blessing Oil": 'При Первой помощи',
        "Lover's Ink": 'Письменный набор · проявление за 3 Взаимодействия',
        'Holy Steam Ball Refill': 'Наполнение · 5 мин.',
        'Grasping Tree': 'Силок · при входе в клетку',
        'Oil (1 pint)': 'Топливо для фонаря',
        'Skinstitch Salve': '1 действие или свободное действие',
        'Fu Water': '1 действие · на выбор',
        'Capsaicin Tonic': 'Выдох · 1 действие',
    }
    if en in special:
        return special[en]
    plain = re.sub(r'<[^>]+>', ' ', description)
    if group in charms:
        if en in ('Detect Anathema Fulu','Poracha Fulu'):return 'Автоматически'
        if en=="Viper's Fang":return 'Реакция или свободное действие с «Ответным ударом»'
        if en=='Drop of Convergent Waters':return 'Удар · стоимость не указана'
    m = re.search(r'\bActivat(?:e|ion)\s+(1 minute|[AaFfRr123])\b', plain)
    if not m:
        if group=='Фулу':return 'После прикрепления'
        if group in ('Талисманы','Мутагены'):raise ValueError(f'Missing activation: {en}')
        # Do not infer the drinking time from the cost of a breath or reaction.
        return 'Нанести масло' if group == 'Масла' else 'Выпить'
    cost = {'a':'1 действие', '1':'1 действие', '2':'2 действия', '3':'3 действия',
            'f':'Свободное действие','r':'Реакция','1 minute':'1 минута'}[m[1].lower()]
    if 'Tea Ceremony' in plain:
        cost += ' или 10 минут на церемонию'
    return cost


protection_groups = ('Броня','Щиты','Татуировки')
armor_categories = {'unarmored':'Без доспеха','light-barding':'Лёгкая для компаньона',
                    'heavy-barding':'Тяжёлая для компаньона'}

# Hardness and HP each have a separate increase and cap.
reinforcing = {
    1:('Minor',3,8,44,64), 2:('Lesser',3,10,52,80), 3:('Moderate',3,13,64,104),
    4:('Greater',5,15,80,120), 5:('Major',5,17,84,136), 6:('Supreme',7,20,108,160)
}
shield_totals = {'Worldscale Shield':(9,60), 'Forge Warden':(8,72), 'Vambrace of Gorum':(20,160),
                 'Imposing Shield':(6,36), "Silkspinner's Shield":(10,60)}


def shield_stats(en,s):
    hardness,hp=s['hardness'],s['hp']['max']
    grade=2 if en=='Forge Warden' else s['runes'].get('reinforcing')
    if en in shield_totals:
        hardness,hp=shield_totals[en]
        note='Прочность взята из описания щита. В числовых полях набора другие значения.'
    else:
        note=None
        if grade:
            _,dh,hmax,dp,pmax=reinforcing[grade]
            hardness=min(hardness+dh,hmax)
            hp=min(hp+dp,pmax)
            if en.startswith('Energized Shield') and grade>1:
                note='Учтена руна этого варианта. В тексте набора повторяются показатели младшего щита.'
    return hardness,hp,grade,note


# These descriptions explicitly list a different grade from the stored item.
# Rod of Razors only emulates the bonuses and has no actual weapon runes.
weapon_grades = {
    'Dreamcrusher': (1,0), 'Dazzling Shortbow': (1,1), 'Chain of Command': (1,1),
    'Preordained Spear': (1,1), "Dragon's Tongue (Greater)": (2,2),
    'Rod of Razors': (2,2), 'Mirrorblade': (2,2), 'Twisting Whip (Greater)': (2,2),
    'Petrification Cannon': (2,2), 'Singing Shortbow (Greater)': (3,2),
    "Dragon's Tongue (Major)": (3,3),
}
weapon_properties = {
    'ghostTouch':'Ghost Touch', 'spellStoring':'Spell Reservoir', 'disrupting':'Vitalizing',
    'speed':'Quickstrike', 'dancing':'Animated',
}
def weapon_runes(potency,striking,properties):
    if 0 < potency <= 3:yield f'Weapon Potency (+{potency})'
    if striking:yield ('Striking','Striking (Greater)','Striking (Major)')[striking-1]
    for prop in properties.values() if isinstance(properties,dict) else properties:
        if not prop:continue
        base=prop.removeprefix('greater')
        base=base[0].lower()+base[1:]
        name=weapon_properties.get(base,base.capitalize())
        yield name+(' (Greater)' if prop.startswith('greater') else '')

def weapon_profile(en,s):
    runes=s['runes']
    potency,striking=weapon_grades.get(en,(runes['potency'],runes['striking']))
    damage=s['damage']
    # Striking sets the total dice. Ankylostar already stores all three.
    count=max(damage['dice'],1+striking)
    if s['category']=='unarmed':
        roll=('1 кость','2 кости','3 кости','4 кости')[count-1]+' безоружной атаки'
    else:
        roll=weapon_roll(count,damage['die'],damage['damageType'])
    fields={'Урон':roll}
    if potency:fields['Бонус атаки']=f'+{potency}'
    if en in weapon_grades:fields['Уточнение']='Значения по описанию предмета. В таблице источника указана другая степень усиления.'
    if en=='Rod of Razors':fields['Уточнение']='Эффект равен усилению +2 и отличной разящей руне. Сам предмет немагический.'
    if alt:=s.get('meleeUsage'):
        d=alt['damage']
        fields['Второй профиль']=groups[alt['group']]+' · '+weapon_roll(count,d['die'],d['type'])
    if ongoing:=damage.get('persistent'):
        if ongoing['type']!='bleed':raise ValueError(en)
        fields['Продолжительный урон']=f"{ongoing['number']}к{ongoing['faces']} кровотечением"
    names=[] if en=='Rod of Razors' else list(weapon_runes(potency,striking,runes['property']))
    return fields,names

def weapon_roll(count,die,kind):
    types={'piercing':'колющий','bludgeoning':'дробящий','slashing':'рубящий','acid':'кислотой',
           'electricity':'электричеством','cold':'холодом','fire':'огнём','poison':'ядом',
           'sonic':'звуком','spirit':'духовный','force':'силовой','mental':'ментальный',
           'void':'пустотой','vitality':'жизненностью','bleed':'кровотечением'}
    return str(count)+die.replace('d','к')+' '+types[kind]

ammo_groups=('Боеприпасы','Бомбы')
ammo_spells={'Disintegration Bolt':(6,'Disintegrate'),'Stone Bullet':(6,'Petrify'),
             'Fairy Bullet':(2,'Revealing Light'),'Silencing Ammunition':(2,'Silence'),
             'Silencing Shot':(4,'Silence')}
ammo_links={
    'Freezing Ammunition':['slowed'],'Freeze Ammunition':['prone'],
    'Life Shot':['health'],'Spider Satchel':['fascinated'],'Scouting Arrow':['seek'],
    'Inflammation Flask':['firstaid'],'Antler Arrow':['immobilized'],
    'Ghost Ammunition':['hidden','concealed'],'Shatterpoint Ammunition':['damage-order'],
    'Spellstrike Ammunition':['cast','damage-order'],'Stone Bullet':['petrified'],
    'Sanguine Ammunition':['cast'],'Conduit Shot':['cast','area'],'Spell Echo Shot':['cast','area'],
    'Blightburn Bomb':['affliction'],
}
blightburn_stages="""Стадия · срок	Эффект
1 · день	Истощение 1
2 · день	Истощение 1 и Тошнота 1
3 · неделя	Истощение 2 и Тошнота 2
4 · месяц	Истощение 3 и Тошнота 3
5 · год	Истощение увеличивается на 1"""

def ammo_stock(s):
    """The bag counts price bundles. Uses belong to a single item, not the bundle."""
    count=s['price'].get('per',1)
    charges=s['uses']['max']
    if count>1:
        return f'Одна запись в рюкзаке — набор из {count} шт. Цена указана за набор. Каждая единица расходуется отдельно, остаток внутри набора отмечайте вручную.'
    if charges>1:
        return f'У одного предмета {charges} зарядов. Счётчик рюкзака показывает количество предметов. Оставшиеся заряды отмечайте в заметках героя.'
    if not s['price']['value']:
        return 'Одна единица запаса на запись в рюкзаке. В справочнике цена не указана. Уточните стоимость у ведущего.'
    raise ValueError('Missing individual item note')

def bomb_profile(en,s):
    family=en.partition(' (')[0]
    d=s['damage']
    kind=d['damageType']
    bonus=s['bonus']['value']
    fields={}
    types=[]
    # Do not promote a splash or persistent roll to immediate damage.
    if d['dice']:
        fields['Урон']=weapon_roll(d['dice'],d['die'] or '',kind)
        types.append(kind)
    if family=='Bottled Sunlight':
        fire=next(r for r in s['rules'] if r.get('damageType')=='fire')
        fields['Урон']+=' + '+weapon_roll(fire['diceNumber'],fire['dieSize'],'fire')
        types.append('fire')
    if splash:=s['splashDamage']['value']:
        fields['Брызги']=weapon_roll(splash,'',kind)
        types.append(kind)
    if p:=d.get('persistent'):
        fields['Продолжительный урон']=weapon_roll(p['number'],'d'+str(p['faces']) if p['faces'] else '',p['type'])
        types.append(p['type'])
    if en=='Blightburn Bomb (Greater)':
        bonus=3
        fields['Уточнение']='Бонус +3 взят из описания. В числовом поле источника стоит +2.'
    if bonus:fields['Бонус атаки']=f'+{bonus}'
    return fields,list(dict.fromkeys(types))

def ammo_effects(en,group,s,description):
    family=en.partition(' (')[0]
    fields,extra,lines={}, {}, []
    kinds=[]
    checks=re.findall(r'@Check\[(fortitude|will|reflex)\|([^\]]+)\]',description)
    saves=list(dict.fromkeys(save_names[save] for save,_ in checks))
    if any('basic' in params.split('|') for _,params in checks):kinds.append('Базовый спасбросок')
    if group=='Бомбы':
        fields,types=bomb_profile(en,s)
        extra['itemDamage']=types
        if len(checks)==1:
            dc=re.search(r'\bdc:(\d+)',checks[0][1])[1]
            fields['Спасбросок']=saves[0]+' СЛ '+dc
        if 'Брызги' in fields:kinds.append('Брызги')
        if 'Продолжительный урон' in fields or family in ('Silversoul Bomb','Lodestone Bomb'):
            kinds.append('Продолжительный урон')
        if not types:kinds.append('Без урона')
        if family=='Blightburn Bomb':
            kinds.append('Недуг')
            lines.append(blightburn_stages)
    else:
        traits=s['traits']['value']
        if 'magical' in traits:kinds.append('Магические')
        if 'alchemical' in traits:kinds.append('Алхимические')
        if family=='Life Shot':kinds.append('Лечение')
        if en in ammo_spells:kinds.append('С заклинанием')
        if family in ('Transposition Ammunition','Dimension Shot','Juxtaposition Ammunition'):kinds.append('Телепортация')
        if 'persistent' in description.lower() and en!='Extinguishing Ball':kinds.append('Продолжительный урон')
        if family=='Elemental Ammunition':kinds.append('Брызги')
        if family=='Spellstrike Ammunition':
            kinds.append('Вмещает заклинание')
            if en.endswith('(Type IX)'):
                fields['Уточнение']='Вид 9 — номер варианта. В описании источника предел заклинания указан как 10-й ранг.'
        if s['price'].get('per',1)>1:kinds.append('В наборах')
        if s['uses']['max']>1:kinds.append('Несколько зарядов')
    activation=equipment_use(group,en,description)
    if en=='Sky Serpent Bolt':activation='1 или 2 действия'
    if family=='Bottled Sunlight':activation='1 действие, затем Удар'
    if activation:fields['Применение']=activation
    extra['itemSave']=saves or ['Не указан']
    extra['itemEffect']=kinds or ['Другие эффекты']
    return fields,extra,lines

def weapon_trait(slug,label):
    names={'critical-fusion':'Критическое слияние','evil':'Зло','good':'Добро','chaotic':'Хаотичный'}
    return re.sub(r'\bd(?=\d)', 'к', names.get(slug,label))

weapon_actions={'trip':'Trip','ranged-trip':'Trip','shove':'Shove','grapple':'Grapple','disarm':'Disarm'}

# Short reminders for ordinary level 0–1 items share the same PF2e traits.
# Named powers and exceptions have their own notes in pf2_player.tsv.
weapon_traits={
    'agile':'Штраф за вторую атаку в свой ход −4, за следующие −8.',
    'finesse':'Ловкость может заменить Силу в броске ближней атаки. Урон по-прежнему зависит от Силы, если умение не говорит иного.',
    'parry':'При обученном владении или выше одно действие даёт бонус обстоятельств +1 к КБ до начала вашего следующего хода.',
    'backswing':'После промаха получите бонус обстоятельств +1 к следующей атаке этим предметом в тот же ход.',
    'sweep':'Бонус обстоятельств +1 к атаке, если в этот ход этим предметом уже атаковали другую цель.',
    'forceful':'За каждую кость урона второй Удар этим предметом в свой ход получает бонус обстоятельств +1 к урону, последующие +2.',
    'propulsive':'К урону прибавляется половина положительного модификатора Силы с округлением вниз. Отрицательный учитывается целиком.',
    'backstabber':'По застигнутой врасплох цели добавьте 1 точного урона. С руной мощи +3 добавьте 2.',
    'nonlethal':'При снижении ПЗ до нуля цель обычно остаётся без сознания без состояния «При смерти».',
    'concussive':'Для сопротивления и иммунитета сравните колющий и дробящий типы и выберите менее выгодный для цели.',
    'twin':'Если в этот ход уже атаковали вторым парным предметом того же вида, добавьте по 1 единице урона за каждую кость оружия.',
    'reach':'Для персонажа с обычной досягаемостью 5 футов этот Удар получает досягаемость 10 футов.',
    'modular':'Тип физического урона можно изменить действием «Взаимодействовать».',
    'combination':'У двух профилей разные группы и признаки. Штраф за последовательные атаки у них общий.',
    'versatile-p':'Можно заменить основной тип урона на колющий. Количество и размер костей сохраняются.',
    'versatile-b':'Можно заменить основной тип урона на дробящий. Количество и размер костей сохраняются.',
    'versatile-s':'Можно заменить основной тип урона на рубящий. Количество и размер костей сохраняются.',
    'thrown':'Бросок дистанционной атаки зависит от Ловкости, а к урону добавляется модификатор Силы.',
    'attached-to-shield':'Руны атаки учитываются отдельно от бонуса щита к КБ. Сам Удар не даёт бонуса действия «Поднять щит».',
}
def basic_weapon_note(s,actions):
    traits=s['traits']['value']
    parts=[]
    for t in traits:
        trait,_,size=t.rpartition('-d')
        if trait=='deadly':
            parts.append(f'При критическом успехе после удвоения урона добавьте 1к{size}. Отличная разящая руна даёт 2 такие кости, превосходная — 3.')
        if trait=='fatal':
            parts.append(f'При критическом успехе замените основные кости на к{size}. После удвоения добавьте ещё 1к{size}.')
        if trait=='two-hand':
            parts.append(f'Двуручный вариант заменяет основную кость на к{size}. Разящая руна увеличивает число костей того же размера.')
    for action in actions:
        parts.append(f'«{action}» требует проверки Атлетики и учитывается при подсчёте атак в свой ход.')
    for k,note in weapon_traits.items():
        if k in traits or k=='thrown' and any(t.startswith('thrown-') for t in traits):parts.append(note)
    if not parts:
        if s['group']=='crossbow':
            return 'При доступе к критической специализации этой группы цель получает 1к8 продолжительного урона кровотечением. Бонус предмета к атаке добавляется к кровотечению.'
        if s['group'] in ('firearm','sling'):
            return 'При доступе к критической специализации этой группы цель проверяет Стойкость против СЛ класса. При провале она получает Ошеломление 1.'
        raise ValueError(f'Missing trait note for {traits}')
    return ' '.join(parts[:2])

def armor_runes(runes):
    if runes['potency'] and runes['potency']<=3:  # +4 on an artifact need not be a mythic rune
        yield f"Armor Potency (+{runes['potency']})"
    if runes['resilient']:
        yield {1:'Resilient',2:'Resilient (Greater)',3:'Resilient (Major)'}[runes['resilient']]
    for prop in runes['property']:
        if prop=='glamered':continue  # no separate card in this source pack
        name=prop.removeprefix('greater').capitalize()
        if prop.endswith('Resistant'):name='Energy-Resistant'
        yield name+(' (Greater)' if prop.startswith('greater') else '')


# The pack stores runes as equipment. Some older entries only say "held in
# one hand", and "applied to shield" also covers non-rune adjustments.
rune_usage = {
    'etched-onto-armor':('Броня','Броня'),
    'etched-onto-med-heavy-armor':('Броня','Средняя или тяжёлая броня'),
    'etched-onto-heavy-armor':('Броня','Тяжёлая броня'),
    'etched-onto-light-armor':('Броня','Лёгкая броня'),
    'etched-onto-lm-nonmetal-armor':('Броня','Лёгкая или средняя неметаллическая броня'),
    'etched-onto-metal-armor':('Броня','Металлическая броня'),
    'etched-onto-medium-heavy-metal-armor':('Броня','Средняя или тяжёлая металлическая броня'),
    'etched-onto-a-shield':('Щит','Щит'),
    'applied-to-shield':('Щит','Щит'),
    'etched-onto-a-weapon':('Оружие','Оружие'),
    'etched-onto-weapon-wo-unholy-rune':('Оружие','Оружие'),
    'etched-onto-weapon-wo-holy-rune':('Оружие','Оружие'),
    'etched-onto-melee-weapon':('Оружие','Оружие ближнего боя'),
    'etched-onto-melee-weapon-monk':('Оружие','Оружие монаха ближнего боя'),
    'etched-onto-thrown-weapon':('Оружие','Метательное оружие'),
    'etched-onto-clan-dagger':('Оружие','Клановый кинжал'),
    'etched-onto-bludgeoning-weapon':('Оружие','Дробящее оружие'),
    'etched-onto-piercing-or-slashing-weapon':('Оружие','Колющее или рубящее оружие'),
    'etched-onto-piercing-or-slashing-melee-weapon':('Оружие','Колющее или рубящее оружие ближнего боя'),
    'etched-onto-slashing-melee-weapon':('Оружие','Рубящее оружие ближнего боя'),
    'applied-to-dueling-cape-or-shield':(['Щит','Одежда'],'Дуэльный плащ или щит'),
    'applied-to-any-visible-article-of-clothing':('Одежда','Видимая часть одежды'),
    'applied-to-footwear':('Одежда','Обувь'),
    'applied-to-boots-cape-cloak-or-umbrella':('Одежда','Сапоги, накидка, плащ или зонт'),
    'applied-to-belt-cape-cloak-or-scarf':('Одежда','Пояс, накидка, плащ или шарф'),
    'each-rune-applied-to-a-separate-item-that-has-pockets':('Одежда','Две разные вещи с карманами'),
    'applied-to-a-basket-bag-or-other-container':('Контейнер','Корзина, сумка или другой контейнер'),
    'applied-to-a-wind-powered-vehicle':('Транспорт','Транспорт на силе ветра'),
    'applied-to-any-item-of-light-or-negligible-bulk':('Лёгкие вещи','Предмет лёгкой или ничтожной нагрузки'),
}
rune_overrides = {
    'Kin-Warding':'etched-onto-clan-dagger', 'Bloodbane':'etched-onto-clan-dagger',
    'Sinister Knight':'etched-onto-armor', 'Rock-Braced':'etched-onto-armor',
    'Serrating':'etched-onto-slashing-melee-weapon',
}
rune_slots = {'Armor Potency':'defense','Weapon Potency':'potency','Striking':'striking','Resilient':'resilient'}


def rune_data(en,usage):
    family=en.partition(' (')[0]
    if usage=='held-in-one-hand':usage=rune_overrides.get(family)
    if usage=='applied-to-shield' and family not in ('Catching','Spell Bastion','Retaliation'):return
    if usage not in rune_usage:return
    targets,label=rune_usage[usage]
    if en=='Called (Lastwall)':family=en
    if family.startswith('Mythic '):family=family[7:]
    data={'runeTarget':targets,'runeFamily':family}
    if family in rune_slots:
        # Use the saved character grade, independent of price or sort order.
        grade=4 if en.startswith('Mythic ') else {
            '':1,' (+1)':1,' (+2)':2,' (+3)':3,' (Greater)':2,' (Major)':3
        }[en[len(family):]]
        data.update(runeSlot=rune_slots[family],runeGrade=grade)
    if family in rune_slots or family=='Reinforcing Rune':kind='Основная'
    elif family=='Adamantine Echo':kind='Реликвия'
    elif targets in ('Оружие','Броня'):kind='Свойство'
    else:kind='Вспомогательная'
    fields={'Нанесение':label,'Вид руны':kind}
    if family=="Dragon's Breath":fields['Предел ранга']=int(en.split(' (')[1][0])
    if family in ('Spell Reservoir','Spell Bastion'):fields['Предел ранга']=3
    return fields,data


def equipment_spells(en,description,refs):
    # One activation can name multiple spells, while other links are just
    # comparisons. Keep unranked references separate from the rank filter.
    if not refs:return []
    family=en.partition(' (')[0]
    if family=="Lion's Pelt":return [(1,refs),(3,refs)]
    if family=='Tradecraft Tattoo':return [(4,refs),(5,refs)]
    if en=='Anchoring (Greater)':return [(4,refs),(8,refs)]
    if en=='Celestial Peach (Rejuvenation)':return [(7,refs)]
    if en=='The Mountain Man':return [(2,refs),(4,refs)]
    if en=='Briar':
        return [(n,['Oaken Resilience']) for n in (2,4,6,8)]+[(None,['Breath of Life'])]
    if family=='Anima Robe':
        return [(4,['Illusory Disguise']),(7,['Illusory Disguise']),(8,['Illusory Creature'])]
    if en=="Sorshen's Sinuous Guisarme":return [(10,refs)]
    if en=='Blackaxe':return [(6,refs)]
    if en=='The Whispering Reeds':
        return [(2,['Paranoia']),(3,['Fear']),(4,['Phantasmal Killer']),(5,['Wave of Despair'])]
    if family=='Faith Tattoo':
        return [(int(re.search(r'(\d+)(?:st|rd|th)-rank',description)[1]),refs)]
    # A destruction condition can reference a spell without granting it.
    activation=description.partition('<strong>Destruction')[0]
    ranks={name:int(rank) for rank,name in re.findall(
        r'(\d+)(?:st|nd|rd|th)[- ]rank\s+@UUID\[Compendium\.pf2e\.spells-srd\.Item\.([^]]+)\]',activation)}
    if en=='Message Mail':ranks['Message']=3
    if en=='Shadow Shroud':ranks['Darkness']=4
    if en=="Kizidhar's Shield":ranks['Heal']=4
    if en=='Viridian Crown':
        ranks.update(dict.fromkeys(['Cleanse Affliction','Detect Poison','Heal','Light'],10))
        ranks.update(dict.fromkeys(['Field of Life','Moment of Renewal','Tree of Seasons'],9))
    if en=='Oculus of Abaddon':ranks['Scrying']=7
    if en=='Ovinrbaane':ranks.update(dict.fromkeys(['Unfettered Movement','Dispel Magic','Subconscious Suggestion'],8))
    if en=='Serithtial':ranks['Ring of Truth']=9
    if en=='Starfaring Cloak':ranks.update({'Sleep':4,'Teleport':10})
    if en=="Sorshen's Scintillating Garment":ranks['Dizzying Colors']=10
    if en=='The Deck of Destiny':ranks['Phantasmal Killer']=10
    if en=='Horn of Rust':ranks.update({'Divine Lance':0,'Noxious Vapors':1,'Shatter':2,'Stinking Cloud':3})
    return spell_rows(refs,ranks)


def spell_rows(refs,ranks):
    rows={}
    for name in refs:rows.setdefault(ranks.get(name),[]).append(name)
    return sorted(rows.items(),key=lambda row:row[0] if row[0] is not None else 11)


placements = {
    'held-in-one-hand':'В одной руке', 'held-in-two-hands':'В двух руках',
    'implanted':'Приращение','wornanklets':'На щиколотках','wornarmbands':'На плечах',
    'wornbelt':'Пояс','wornbracers':'Наручи','worncirclet':'Обруч','worncloak':'Плащ',
    'wornclothing':'Одежда','wornheadwear':'Головной убор','wornnecklace':'Ожерелье',
    'wornamulet':'Амулет','worncollar':'Ошейник','wornbackpack':'Рюкзак',
    'wornfootwear':'Обувь','sewn-into-clothing':'Вшивается в одежду',
    'wornsaddle':'Седло','wornhorseshoes':'Подковы','worneyeglasses':'Очки','wornepaulet':'Эполет',
    'held-in-one-or-two-hands':'В одной или двух руках','carried':'При себе','bonded':'Связь с владельцем',
    'held-in-one-hand-or-free-standing':'В руке или на опоре',
    'affixed-or-held-in-one-hand':'Закрепляется или в руке',
    'worn-and-attached-to-two-weapons':'На теле и на двух предметах оружия',
    'held-in-1-hand-hung-on-a-cord-or-attached-to-clothing':'В руке, на шнурке или на одежде',
    'touched':'Касание', 'worn':'На теле', 'worngarment':'Одежда', 'wornshoes':'Обувь',
    'wornbracelet':'Браслет', 'worneyepiece':'На глазах', 'wornmask':'Маска',
    'worngloves':'Перчатки', 'wornring':'Кольцо', 'worn-under-armor':'Под бронёй',
    'affixed-to-armor':'На броне', 'applied-to-armor':'На броне',
    'affixed-to-armor-or-travelers-clothing':'На броне или дорожной одежде',
    'affixed-to-medium-heavy-metal-armor':'На средней или тяжёлой металлической броне',
    'affixed-to-a-shield':'На щите', 'affixed-to-weapon':'На оружии',
    'affixed-to-melee-weapon':'На оружии ближнего боя',
    'affixed-to-a-metal-weapon':'На металлическом оружии',
    'attached-to-firearm':'На огнестрельном оружии', 'other':None,
}

supply_activations = {
    'Ablative Armor Plating':'Крепление · 10 минут', 'Ablative Shield Plating':'Крепление · 10 минут',
    'Impact Foam Chassis':'Автоматически при падении от 10 футов',
    'Body Recovery Kit':'1 час', 'Blood Pack Squib':'1 действие или реакция',
    'Clockwork Rejuvenator':'После завода · 1 или 2 действия',
    "Golden Liberator's Feather":'Свободное действие или 1 действие',
    'Cantrip Deck':'По времени сотворения заговора',
    'Demon Bone Tiles':'+1 действие к сотворению', 'Irritating Seedpod':'+1 действие к сотворению',
    'Black Ash':'При сотворении заклинания', 'Force Tiles':'При сотворении заклинания',
    'Drowsy Sun Eye Drops':'При Поиске', 'Yarrow-Root Bandage':'При Первой помощи',
    'Artevil Suspension':'При Лечении яда', 'Curled Cure Gel':'При Лечении ран',
    'Pyronite':'1 или 2 действия', 'Void Fragment':'1 действие, затем 1 или 2 действия',
    'Exuviae Powder':'1 действие, затем реакция', 'Thrice-Fried Mudwings':'1 действие, затем реакция',
}


def equipment_use(group,en,description):
    # Do not mistake actions mentioned inside an effect for an activation.
    if en in ('Sun Sight','Unifying Emblem (Sklar-Quah)'):return '1–3 действия'
    if en=='Fungal Armor':return 'Реакция или 1 действие'
    family=en.partition(' (')[0]
    if group=='Предметы':
        if en=='Furnace of Endings (Lesser)':return '1 действие'
        if en=="Beekeeper's Smoker":return '2 действия, затем 1 действие'
        if en=="Vagabond's Teapot":return '1 действие или 10 минут'
        if family in ('Animal Blind',"Warpriest's Cascade"):return '1 минута'
        if family in ('Deployable Cover','Mechanical Torch','Marbles','Electrocable'):return '1 действие'
        if en=='Folding Ladder':return '2 действия'
        if en=='Air Bladder':return 'Свободное действие или 1 действие'
        if family=='Anylength Rope':return '1 или 2 действия'
        if en=='Cindergrass Cloak':return 'Реакция'
        if en=='Lantern Implement':return 'Свободное действие'
        if en.startswith("Taljjae's Mask (") and 'innate spell' in description:return 'По времени сотворения'
        if family in ('Furnace of Endings','Ring of the Ram','Midday Lantern'):return '1–3 действия'
        if family=='Horned Hand Rests' or en in ('Fleshgem (Earthspeaker)','Dirt Sea in a Jar','Wayfinder of Rescue'):return '1 или 2 действия'
        if en=='Tengu Feather Fan':return 'По времени сотворения'
        if en=='Aeon Stone (Lavender and Green Ellipsoid)':return 'Реакция'
        if en=='Schematic Scanner':return '3 действия или 10 минут'
        if en in ('Morphing Weapon','Nostalgic Pot','Duty of the Oathsworn','The Timeless Bond'):return '1 действие'
        if en=='Light Writer':return '20 минут'
        if en=='Right of Retribution':return 'Реакция'
        if en=='Demilich Eye Gem':return 'По времени сотворения'
        if en=='Pact of the Agonized Destroyer':return '2 действия'
        if en=='Spindle Key':return '10 минут, затем 2 действия'
        if en.startswith('Wondrous Figurine') or en=='Horn of the Sun Aurochs':return '2 действия'
        if family=='Essence Forge':return '1 минута, 2 часа или 1 действие'
        if en=="Winder's Ring":return 'Половина времени завода или 1 действие'
        if en=='Witch Token':return 'По времени сотворения'
        if en=='Armor Latches':return '3 действия для снятия'
        if en in ('Burnished Plating','Twining Chains'):return 'Реакция'
    if group in supply_groups and family in supply_activations:return supply_activations[family]
    if group=='Артефакты':
        if en=='Jahan Waystone':return '1 минута'
        if en=='Serithtial':return 'По времени сотворения заклинания'
        if en=='Worldforge':return 'Во время простоя'
        if en=="Spear of the Destroyer's Flame":return '1 минута или 1 час'
        if len(re.findall(r'<strong>Activat(?:e|ion)',description))!=1:return None
    if group in protection_groups and description.count('<strong>Activate')!=1:return None
    labels={'a':'1 действие','1':'1 действие','2':'2 действия','3':'3 действия',
            'f':'Свободное действие','r':'Реакция'}
    if group in supply_groups or group in wear_groups or group in ('Артефакты','Руны','Предметы'):
        labels.update({'1 minute':'1 минута','one minute':'1 минута','10 minutes':'10 минут',
                       '1 hour':'1 час','8 hours':'8 часов'})
    duration=r'(\w+ (?:minutes?|hours?))'
    if group=='Предметы':
        labels.update({'5 minutes':'5 минут','cast a spell':'По времени сотворения'})
        duration=r'(?:Interact )?\(?(Cast a Spell|\w+ (?:minutes?|hours?))'
    times=re.findall(r'<strong>Activat(?:e|ion)[^<]*</strong>\s*(?:<span class="action-glyph">([^<]+)</span>|'+duration+')',description)
    if group=='Предметы' and len(times)!=description.count('<strong>Activat'):return None
    costs=[labels.get((glyph or time).lower()) for glyph,time in times]
    if costs and all(costs):
        labels=list(dict.fromkeys(costs))
        if group in wear_groups or group in ('Руны','Предметы'):labels[1:]=[v.lower() for v in labels[1:]]
        return ' или '.join(labels)


def consumable_spells(en, description, refs):
    # Only force a preview rank if the item specifies it. A reference can
    # describe a comparison, a ritual, or an effect the item protects against.
    if en in dragon_set:
        return [(8,['Dragon Breath'])]
    if en=="Voyager's Pack":
        return [(7,['Interplanar Teleport','Teleport'])]
    if not refs:
        return []
    match = re.search(r'(\d+)(?:st|nd|rd|th)-rank\s+@UUID\[Compendium\.pf2e\.spells-srd\.Item\.([^]]+)\]', description)
    if match:
        return [(int(match[1]),[match[2]])]
    # In these two descriptions the rank appears after the original link.
    if en in ('Bloodhammer Reserve Black Label','Shrinking Potion (Greater)'):
        return [(4,refs)]
    return [(None,refs)]


wear_groups=('Наивысшие предметы','Фокусирующие предметы','Приращения')


def gear_placement(usage):
    # Keep the more specific restrictions on consumables and talismans.
    if usage.startswith('applied-'):return 'Нанесение на предмет'
    if usage.startswith(('attached-','affixed-to-')):return 'Крепление'
    return placements[usage] or 'Другое'


def worn_magic(group,en,description,refs):
    if group=='Фокусирующие предметы':
        cost='1 действие' if en=='Corruption Cassock' else 'Свободное действие'
        note='Нужен собственный запас фокуса. За день все фокусирующие предметы вместе дают не более 1 дополнительного очка. Оно не входит в запас и не занимает место в нём.'
        if en!='Phantom Piano':note+=' Неиспользованное очко исчезает в конце этого хода.'
    elif group=='Наивысшие предметы':
        cost=equipment_use(group,en,description)
        note='При первом инвестировании этой вещи за 24 часа увеличьте модификатор на 1 или до +4, смотря что больше. Бонус действует до конца инвестирования. Если уже инвестирован другой наивысший предмет, получите только остальные свойства.'
        if en in ('Crown of Intellect','Artificer Spectacles'):note+=' При первом выборе запишите дополнительные навыки и языки. При повторном инвестировании они сохраняются.'
        if en=='Genius Diadem':note='Обладает свойствами короны интеллекта. '+note
    else:
        return ('1 действие' if en=='Bioluminescent Stripes' else equipment_use(group,en,description),
                'После приживления приращение занимает одно место в дневном лимите инвестирования постоянно. Отдельно повредить его нельзя. При добавлении в рюкзак лимит героя не меняется.',[])
    # Keep variable ranks and effects with no stated rank as references.
    specific={
        "Archivist's Gaze":[(3,['Translate']),(None,['See the Unseen'])],
        'Draconal Mask':[(None,['Truesight'])],
        'Gate Attenuator (Major)':[(8,refs)],
        'Jaws of the Grogrisant':[(6,refs)],
        'Razmiri Mask (Porcelain)':[(8,['Sunburst']),(10,['Manifestation']),(None,['Cleanse Affliction'])],
        'Sacred Valkyrie Helm':[(9,['Weapon Storm']),(None,['Interplanar Teleport'])],
    }
    if en in specific:return cost,note,specific[en]
    return cost,note,equipment_spells(en,description,refs)


def spellheart_fields(en,description):
    # Checks later in the description can belong to a secondary effect.
    intro=description.split('<li>',1)[0]
    attack=re.search(r'spell attack (?:modifier|roll)[^+.]*\+(\d+)',intro,re.I)
    dc=re.search(r'\bDC[^.\d]*(\d+)',intro)
    result={}
    if attack:result['Атака заклинанием']='+'+attack[1]
    if dc:result['СЛ заклинаний']=dc[1]
    if 'once per day' in description.lower():
        result['Частота']='Каждая активация с заклинанием, кроме заговора, доступна раз в день.'
    if en in ('Cheery Chime (Greater)','Cheery Chime (Major)','Cerebral Barbell (Major)'):
        spell='Железный дождь' if en.startswith('Cerebral') else 'Приступ смеха'
        result['Частота']=f'Для заклинания «{spell}» частота не указана. Уточните у ведущего.'+(
            ' Остальные заклинания, кроме заговора, доступны по разу в день.' if 'once per day' in description.lower() else '')
    if en.startswith('Perfect Droplet ('):
        result['Частота']='Раз в день выберите «Водяную сферу» или «Ноги-ласты».'+(
            ' Для другого заклинания, кроме заговора, есть отдельное применение раз в день.' if '(Major)' in en else '')
    return result


def spellheart_spells(en,description,spell_ranks):
    # Only Cast a Spell activations grant spells. Comparisons and triggered
    # effects in the armor/weapon paragraphs stay in related links.
    rows={}
    for activation in description.split('<strong>Activate</strong>')[1:]:
        names=re.findall(r'@UUID\[Compendium\.pf2e\.spells-srd\.Item\.([^]]+)\]',activation)
        if not names:
            # Two heightened castings are plain text in the pack.
            names=[name for name in ('Lightning Lasso','Blistering Invective') if name.lower() in activation.lower()]
        match=re.search(r'(\d+)(?:st|nd|rd|th)[- ]rank',activation)
        if not names:raise ValueError(f'Missing spellheart activation: {en}')
        for name in names:
            base=spell_ranks[name]
            rank=int(match[1]) if match else base
            if rank<base or rank>10 or (not base and rank):
                raise ValueError(f'Invalid spellheart rank: {en} {name} {rank}')
            rows.setdefault(rank,[]).append(name)
    if 0 not in rows:raise ValueError(f'Missing spellheart cantrip: {en}')
    return sorted(rows.items())


held_alternatives={
    'held-in-one-or-two-hands':['held-in-one-hand','held-in-two-hands'],
    'held-in-one-hand-or-free-standing':['held-in-one-hand'],
    'affixed-or-held-in-one-hand':['held-in-one-hand'],
}

gear_frequencies={
    'Ka Stone':'В день по числу классовых черт Живого монолита',
    'Broken Tusk Pendant (Greater)':'Реакция раз в час, подчинение раз в день',
    'Ring of Observation (Moderate)':'Дозор и невидимость по разу в день',
    'Ring of Observation (Greater)':'Дозор и невидимость по разу в день',
    'Ring of Torag':'Гашение раз в раунд, защита раз в день',
    'Hosteling Statuette':'Превращение в фигурку раз в день',
    'Aether Appendage':'Бестелесность предмета раз в день',
    "Stalwart's Ring":'При ежедневной подготовке',
    'Sun Wheel':'После блока перерыв 10 минут, после ответного пламени до утра',
    'Blast Foot':'Прыжок раз в 10 минут, конус раз в день',
    'Blast Foot (Greater)':'Прыжок раз в минуту, конус раз в день',
    "Pathfinder's Mentor":'Проводник раз в день',
    'Shifter Prosthesis':'Смена формы раз в минуту',
    'Detector Stone':'Радиус раз в минуту, ауры раз в час',
    "Winder's Ring":'Шпион раз в день',
    'Miniaturization Module':'Уменьшение раз в день, побег раз в час',
    'Frog Chair':'Прыжки раз в час, язык раз в минуту',
    'Passage Charm':'Тьма дважды в день, стена раз в день',
    'Witch Token':'Раз в день',
    'Spider Chair':'Подтягивание раз в минуту, паутина раз в час',
    "Herald's Ring":'Каждый эффект раз в день, при критическом провале реакция сохраняется',
    'Storm Chair':'Полёт раз в час, молнии раз в день',
    'Toshigami Blossom':'Путь раз в день, цветы раз в час, лепестки раз в минуту',
    'Curious Teardrop':'Заклинание раз в день',
    'Ring Of Recalcitrant Wishes':'После отказа повтор через сутки',
    'Pocket Gala':'Зал раз в день',
    'Kraken Figurehead':'Щупальца раз в час',
    'Ice Forge':'Развёртывание через 4 часа после сворачивания, Созидание раз в день',
    'Old Tillimaquin':'Раз в месяц для каждого',
    'Vial of the Immortal Wellspring':'Спасение раз в 10 минут, исцеление раз в день',
    **dict.fromkeys(('Lantern of Empty Light',"Dragon's Eye Charm",'Kindler Cameo','Bag of Cats',
                     'Pocket Watch of Stethelos','Satchel of Numberless Seeds','Eye of the Mantis',
                     'Resonant Guitar','Sandalwood Fan','Singing Stone','Horrific Effigy',
                     'Snare of Speed','Elysian Clairglass','Root Boots','Carrion Cask',
                     "Dream Hunter's Lodge",'Pact of the Herald and Host'),'Каждый эффект раз в день'),
    'Silver Snake Cane':'Сыворотка раз в день', 'Twilight Lantern':'Луч раз в день',
    "Admirer's Bouquet":'Вдох раз в минуту, передача раз в час',
    'Bottle of Infinite Dust':'Конус раз в час, буря раз в день',
    'Fossil Fragment':'Раз в день', 'Fossil Fragment (Eurypterid Paddle)':'Раз в неделю',
    'Fossil Fragment (Brontosaurus Phalange)':'Четыре раза в месяц',
    'Hallajin Key':'Возврат раз в день', 'Nostalgic Pot':'Раз в день',
    'Bleachguard Doll':'Заклинание и оживление по разу в день',
    'Horrid Figurine':'Дважды в день на оба эффекта вместе',
    'Anointed Waterskin':'Один эффект до следующего рассвета',
    'Cresset of Grisly Interrogation':'Сохранение раз в день, допрос трижды в день с интервалом в час',
    'Crimson Fulcrum Lens':'Особый Удар раз в день', 'Emerald Fulcrum Lens':'Исцеление раз в день',
    'Ochre Fulcrum Lens':'Волна отчаяния раз в день','Ebon Fulcrum Lens':'Каждый эффект раз в день за искру',
    'Duty of the Oathsworn':'Точный урон раз в день', 'Gourd Home':'Уменьшение раз в день',
    "Injigo's Loving Embrace":'Сеть раз в день, сны раз в неделю',
    "Librarian's Baton":'Настройка раз в месяц, поиск раз в час',
    'Shard of the Third Seal':'Завеса и левитация по разу в день',
    'Starless Scope':'Усиление раз в день, опознание раз в час',
    'The Hollow Star':'Убийца и призыв по разу в день',
    'Clockwork Songbird':'Пузырь и сигнал по разу в день',
    'Compass of Transpositional Awareness':'Определение раз в минуту, увеличение дистанции раз в день',
    'Galvanic Mortal Coil':'Ложная жизнь раз в час, разговор раз в день',
    'Dawnflower Beads':'Жизненное свечение раз в день', 'Fortune Cord':'Превращение раз в день',
    'Lacquered Waist Drum':'Каждый эффект раз в час', 'Sparkshade Parasol':'Защита раз в 10 минут',
    'Nosoi Charm':'Послание и чувство жизни по разу в день','Nosoi Charm (Greater)':'Послание раз в день',
    'Palette of Masterstrokes':'Созидание раз в день, краски раз в час',
    "Sack of Hydra's Teeth":'Один зуб раз в час, пригоршня раз в день',
    'Splendid Floodlight':'Включение раз в час', 'The Timeless Bond':'Жизненная сила раз в день, ускорение дракона раз в неделю',
    'Cauthooj Bagpipes':'Фуга раз в час', 'Ivory Baton':'Подчинение раз в день, указание раз в раунд',
    "Mocker's Swazzle":'Ответ раз в час, насмешка раз в день',
    'Spiral Chimes':'Выявление раз в день', "Faydhaan's Dallah":'Превращение кофе раз в день',
    'Paradigm Cube':'Шесть раз в день, каждый цвет один раз',
    'Rhyton of the Radiant Ifrit':'Приказ раз в день',
    'Busine of Divine Reinforcements':'Сигнал раз в минуту, призыв раз в день',
    'Guiding Star Orb':'Телепортация раз в день','Whistle of Calling':'Вызов раз в день',
    'Cauldron of Nightmares':'Кошмар раз в день, копия раз в неделю',
    'Spindle Key':'Вскрытие замка раз в час','Witchwyrd Beacon':'Привязка места раз в день',
    'Pact of the Agonized Destroyer':'Крик раз в день','Tornado Trompo':'Смерч раз в день',
    'Drum of Upheaval':'Табун раз в минуту, землетрясение раз в день',
    'Planar Ribbon':'Обмен местами раз в раунд','Rod of Cancellation':'Перезарядка 2к6 часов',
    "Beekeeper's Smoker":'Выпуск дыма раз в минуту',
    "Conductor's Instrument":'Раз в день', 'Pyrite Rat':'Раз в день',
    'Successor Doll':'Каждая реакция раз в день',
    "Lady's Chalice":'Раз в день на оба эффекта вместе',
    "Vagabond's Teapot":'Эликсир раз в день',
    'Marvelous Calliope':'Очарование раз в час',
    'Memory Guitar':'Восстановление памяти раз в месяц',
    'Anglerfish Lantern (Submersible)':'Свет раз в час, батисфера раз в день',
    'Astrolabe of the Falling Stars':'Звездопад раз в день',
    "Warcaller's Chime of Destruction":'Раз в день', "Warcaller's Chime of Blasting":'Раз в день',
    "Warcaller's Chime of Resistance":'Раз в неделю', "Warcaller's Chime of Restoration":'Раз в неделю',
    "Warcaller's Chime of Refuge":'До 5 разных целей в день', "Warcaller's Chime of Dread":'Раз в день',
}

gear_actions={
    'Camouflage Suit':['Hide','Sneak'], "Emperor's Peak Quartz Bracelet":['Sense Direction','Subsist'],
    'Broken Tusk Pendant':['Command an Animal'], 'Gate Attenuator':['Channel Elements'],
    "Magical Medal (Gorilla's Might)":['Climb','Force Open','High Jump','Long Jump'],
    'Golden Greaves':['Trip','Shove','Reposition'], "Hunter's Arrowhead":['Hunt Prey'],
    "Medic's Armband (Greater)":['Administer First Aid','Treat Wounds'],
    'Talisman Cord':['Affix a Talisman'], "Sailor's Collar":['Swim'],
    'Motivating Treat Bag':['Aid','Command an Animal'], 'Lazybones Pendant':['Follow the Expert','Aid'],
    'Brooch of Inspiration':['Recall Knowledge'], 'Miniaturization Module':['Escape'],
    'Uzunjati Storytelling Amulet':['Request','Make an Impression'], 'Essence Forge':['Craft'],
    'Self-Emptying Pocket':['Gather Information','Create a Diversion'], 'Steadyfoot Tassel':['Balance','Trip'],
    'Rappelling Kit':['Climb'], 'Hand-Hewed Face':['Impersonate'], "Dream Hunter's Lodge":['Recall Knowledge'],
    "Zarothrask's Contract":['Disarm','Grapple'], 'Kraken Figurehead':['Swim'], 'Sandcastle':['Climb'],
    'Stormshard':['Demoralize'], 'Draconic Verge':['Demoralize'],
    'Encompassing Lockpick':['Pick a Lock','Disable a Device'],
    "Jann's Prism":['Seek'], 'Starless Scope':['Identify Magic','Recall Knowledge'],
    'Exploration Lens (Detecting)':['Detect Magic','Identify Magic'],
    'Exploration Lens (Investigating)':['Investigate','Recall Knowledge'],
    'Exploration Lens (Searching)':['Search'],
    'Needle of Undeath':['Make an Impression','Request'],
    'Standard of the Primeval Howl':['Demoralize'], 'Fortune Cord':['Earn Income'],
    'Core Bugle':['Stand'], "Jabali's Dice":['Earn Income'], 'Nosoi Charm':['Request'],
    'Violet Ray':['Administer First Aid','Treat Disease','Treat Poison','Treat Wounds'],
    'Memory Palace':['Recall Knowledge'], 'Undead Compendium':['Recall Knowledge'],
    'Book of Lost Days':['Recall Knowledge'], 'Unfathomable Stargazer':['Sense Direction'],
    'Spindle Key':['Pick a Lock'], 'Mountain to the Sky':['Climb'],
    'Animal Call':['Command an Animal','Demoralize'], 'Field Guide':['Subsist'],
    "Hoax-Hunter's Kit":['Track'], 'Corpse Compass':['Track'],
    "Codebreaker's Parchment":['Decipher Writing','Identify Magic'],
    'Standard Book of Translation':['Gather Information','Make an Impression'],
    'Advanced Book of Translation':['Gather Information','Make an Impression'],
    'Keymaking Tools':['Pick a Lock'], 'Shrieking Key':['Pick a Lock'],
    "Thieves' Tools":['Pick a Lock','Disable a Device'],
    'Vine Baton':['Hustle'], 'Wind At Your Back':['Hustle'],
    'Portable Ram':['Force Open'], 'Rope of Climbing':['Climb'],
    'Sextant of the Night':['Sense Direction'], 'Successor Doll':['Request','Coerce'],
    'Feather of Unfounded Bravado':['Demoralize','Make an Impression'],
    'Flask of Fellowship':['Make an Impression'], 'Writ of Authenticity':['Request'],
}

gear_equipment={
    'Essence Charm':[f'Essence Forge ({grade})' for grade in ('Lesser','Moderate','Greater')],
    'Essence Forge':['Essence Charm'],
    'Basic Companion Chair':["Traveling Companion's Chair"], "Traveling Companion's Chair":['Basic Companion Chair'],
    "Commander's Signet":["General's Signet"], "General's Signet":["Commander's Signet"],
    'Heartstone':["Skarja's Heartstone"], "Skarja's Heartstone":['Heartstone'],
    'Ring of Truth':['Ring of Lies'], 'Ring of Ravenousness':['Ring of Sustenance'],
    'Sluggish Bracelet':['Bracelet of Dashing'], 'Enhanced Hearing Aids':['Magical Hearing Aid'],
    'Bloodhound Olfactory Stimulators':['Olfactory Stimulators'], "Pathfinder's Mentor":['Wayfinder'],
    'Magical Prosthetic Eye':['Spyglass Eye','Falconsight Eye','Eye of the Unseen',"Gossip's Eye"],
    'Immovable Arm':['Immovable Rod'], 'Shifter Prosthesis':['Prosthesis'],
    'Clockwork Recorder':['Spare Wax Cylinder'], 'Spare Wax Cylinder':['Clockwork Recorder'],
    'Starless Scope':['Starless Scope Lens'], 'Starless Scope Lens':['Starless Scope'],
    'Exploration Lens':["Lantern (Bull's Eye)",'Wayfinder'],
    'Fulcrum Lattice':[color+' Fulcrum Lens' for color in ('Ebon','Crimson','Ochre','Emerald')],
    'Ghost Lantern':['Ghost Touch'],
    'Animal Blind':['Portable Animal Blind'], 'Portable Animal Blind':['Animal Blind'],
    'Water Purifier':[f'Replacement Filter (Level {n})' for n in (1,5,10)],
    'Replacement Filter':['Water Purifier'],
    'Harrow Mat':['Harrow Deck (Common)','Harrow Carrying Case'],
    'Harrow Carrying Case':['Harrow Deck (Common)','Harrow Deck (Simple)','Harrow Mat'],
    'Harrow Deck':['Harrow Mat'], 'Clockwork Dial':['Pocket Watch'], 'Pocket Watch':['Clockwork Dial'],
    'Holy Steam Ball':['Holy Steam Ball Refill'], "Pathfinder's Coin":['Wayfinder'],
    'Fan Buckler':['Buckler'], 'Corpse Compass':['Compass'], 'Pathfinder Chronicle':['Scholarly Journal'],
    'Phistophilus Fiddle':['Musical Instrument (Virtuoso handheld)'],
    'Evercursed Crystal':['Everlight Crystal'],
}

weapon_pairs = [
    ('Grounding Spike','Polarizing Mace'),
    ('Rime Foil','Shattered Plan'),
    ('Blood-Drinker','Fleshrender'),
]
weapon_partner = {a:b for pair in weapon_pairs for a,b in (pair,pair[::-1])}
energy_runes = ['Corrosive','Flaming','Frost','Shock']
variable_runes = {
    "Reaper's Crescent":['Ghost Touch','Fearsome','Wounding'],
    'Four-Ways Dogslicer':['Flaming','Frost','Shock'],
    'Blade of Four Energies':energy_runes,
    'Blade of Four Energies (Greater)':[r+' (Greater)' for r in energy_runes],
}

weapon_afflictions={
    'Alghollthu Lash':"""Стадия	Проклятие
1	Раунд без проявлений
2	Истощение 1 на раунд
3	Истощение 2 до снятия проклятия. За каждый час без влаги значение растёт на 1""",
    'Dezullon Fountain':"""Стадия	Состояния
1	Цель застигнута врасплох
2	Цель застигнута врасплох, Неуклюжесть 1
3	Цель застигнута врасплох, Неуклюжесть 2 и Замешательство""",
    'Lionfish Spear':"""Стадия	Эффект
1	3к6 ядом и Тошнота 1 на раунд
2	5к6 ядом и Тошнота 2 на раунд
3	Паралич на 2к4 часа""",
    'Black Scorpion Stingmace':"""Стадия	Эффект
1	2к12 ядом и Неуклюжесть 2
2	3к12 ядом, Неуклюжесть 2 и Замедление 1
3	4к12 ядом, Неуклюжесть 4 и Замедление 2""",
}

gear_tables={
    'Erraticannon':"""1к8	Тип урона
1	Кислота
2	Холод
3	Электричество
4	Огонь
5	Звук
6	Дробящий
7	Колющий
8	Рубящий""",
    'Pistol of Wonder':"""1к100	Эффект
1–2	Призыв животного · Рядом с вами появляется гиппогриф. Только вы можете на нём ездить
3	На месяц цель обретает металлический блеск и механическое звучание
4–5	Планарный якорь
6	Переписать память · Цель забывает о вас. Поддерживать заклинание нельзя
7–13	Появляется флажок «Бах!». Эффект блокирует следующий Удар, пока вы не уберёте флажок действием «Взаимодействовать»
14–16	Вас отбрасывает на 30 футов от цели. При столкновении урон от падения за пройденное расстояние получают вы и задетое существо
17–19	Цель отбрасывает на 30 футов от вас. При столкновении такой же урон от падения получают цель и задетое существо
20	Неделю вам не нужны еда и вода
21–25	Токсичное облако
26–30	Героизм · На вас
31	Единство с растениями · Вы становитесь деревянным надгробием среднего размера со своим именем и сегодняшней датой. Первый раунд эффект не отменить
32	Маска ужаса · Все видят более грозную версию цели
33–35	Удача. Для первого Удара этим предметом по цели до конца следующего хода бросьте атаку дважды и выберите лучший результат
36–37	Цветной покров · На вас на 1к10 раундов
38–47	Водяной толчок
48–50	Смещение · Вы оказываетесь вплотную к цели с противоположной стороны или в ближайшем свободном месте
51	Дезинтеграция
52	Появляется ворох потрёпанных игральных карт
53–54	На час все существа вне яркого света скрыты от цели тенями
55–57	Обычные растения в пределах 30 футов от цели обращаются в пепел
58	Форма динозавра · В облике трицератопса вам доступен Удар этим предметом
59	Все ваши боеприпасы, кроме артефактов, рассыпаются в прах
60–69	Ускорение на вас на минуту. Дополнительное действие доступно только для перезарядки или Удара этим предметом
70–71	Ускорение на цели на минуту. Дополнительное действие только для Шага или Перемещения
72–79	Видение смерти
80–81	На обычной одежде цели появляются дыры. Игровых штрафов нет
82–85	Проклятие изгнанника
86	Предмет исчезает до следующей доступной активации и возвращается к вам
87–91	Туман · Вместо тумана клубы песка и пыли
92–96	Горная устойчивость · Цель игнорирует ваше сопротивление, а её атаки не сокращают срок эффекта
97–99	Неудержимый танец · Длится 3 раунда даже при провале или критическом провале
100	Бросьте ещё дважды. Примените результаты по очереди, игнорируя новые сотни""",
    'Armored Skirt':"""Доспех	Изменения
Кираса, кольчужная рубаха, кольчуга, чешуйчатый доспех	КБ +1, предел Ловкости −1, штраф к проверкам сильнее на 1, требуемая Сила +2. Категория на ступень тяжелее
Полулаты и латы	КБ −1, предел Ловкости +1, штраф к проверкам слабее на 1, требуемая Сила −2. Категория прежняя""",
    'Motivating Treat Bag':"""Лакомство	Условие и эффект
Ободряющее	Когда спутник проверяет навык по вашей команде, можно Помочь без подготовки
Награда	При критическом успехе проверки навыка или броска атаки дайте спутнику 1к6+6 временных ПЗ до конца вашего следующего хода
Успокаивающее	При спасброске от тошноты уменьшите её на 2. При спаде испуга в конце хода уменьшите его на 2 вместо 1. При чистой проверке для прекращения продолжительного урона снизьте СЛ на 2""",
    'Golden Rod Memento':"""Золотые ветви	Результат
5	Безделушки за ваш уровень × 25 зм или критический успех Искупления
3–4	Брошь за 10 зм или успех Искупления
1–2	Значок не снимается, слабость 5 к дробящему урону
0	Крампус появляется рядом и знает о ваших проступках""",
    'Shield Augmentation':"""Выбор	Признаки
Один из двух	Замах или Силовое
Два из шести	Разоружение, Несмертельное, Толчок, Метательное 10 футов, Опрокидывание, Универсальное (рубящий)""",
    'Essence Forge':"""Этап	Правило
Подготовка	Жизнь — Природа или Религия. Материя — Мистицизм или Природа. Разум — Мистицизм или Оккультизм. Дух — Оккультизм или Религия
Выбор	Брелок сущности либо предмет по известной формуле вплоть до уровня кузницы. Нужно достаточно сущности на всю цену
Создание	Без утомления. За 2 часа проверьте Ремесло и начислите очки по правилам очков победы. Можно Поддерживать до 8 часов с новой проверкой каждый раз
Завершение	Вы утомлены. Оставшаяся сущность исчезает
0 очков или меньше	Бесполезная немагическая копия уровня 0
1–3 очка	Вещь распадается после активации или через сутки, смотря что раньше
4–5 очков	Обычный предмет
6 очков и больше	Выберите одно улучшение. Ещё одно применение ежедневного эффекта, +1 к СЛ или модификатору Удара активации, +1 предмета к инициативе при инвестировании либо продажа за 60% цены""",
    'Brain Cylinder':"""Показатель	Значение
Чувства	Внимание +15, точное зрение и неточный слух в 30 футах
Разум	Интеллект +2, Мудрость +2, Харизма +2
Защита	КБ 21, ПЗ 68, Стойкость +10, Рефлекс +8, Воля +15
Иммунитеты	Кровотечение, болезнь, эффекты смерти, паралич, яд
Слабости	Дробящий и звуковой урон по 7
Сопротивления	Огонь, колющий и рубящий урон по 7""",
    'Deck of illusions':"""1к34	Иллюзия
1	Железный голем
2	Кентавр
3	Высшая тень
4	Земляной мефит
5	Холмовой великан
6	Студенистый куб
7	Пикси
8	Древесный страж
9	Демон глабрезу
10	Химера
11	Варг
12	Тролль
13	Йети
14	Гарпия
15	Гидра
16	Сфинкс
17	Красный дракон
18	Гиенодон
19	Багбир
20	Эттин
21	Облачный великан
22	Гигантский богомол
23	Мамонт
24	Тираннозавр
25	Лич
26	Королева дриад
27	Гигантский скорпион
28	Тролль
29	Ледяной великан
30	Кабан
31	Медуза
32	Листовой леший
33	Активировавший колоду
34	Его величайший страх""",
    'Hallajin Key':"""Время	Заряды	Эффект
Реакция	1	Цели в 60 футах сопротивление 10 против вызвавшего реакцию электрического или ментального урона
1 действие	1	В 30 футах 3к8 ментального урона, простая Воля СЛ 24. На уровнях 9–10 урон 4к8, СЛ 27
Ещё 1 действие	+1	Удвойте урон или замените цель конусом 15 футов. Перерыв между такими атаками 1к4 раунда
10 минут	5	Союзники в 60 футах получают пользу суток отдыха и заново проходят ежедневную подготовку
1 минута	2	Раз в день перенесите ключ и всех живых существ в 60 футах в усадьбу учёных в Ардисе""",
    "Jann's Prism":"""Цвет	Сопротивление 5
Красный	Огонь
Оранжевый	Кислота
Жёлтый	Электричество
Зелёный	Яд
Синий	Звук
Индиго	Ментальный урон
Фиолетовый	Силовой урон""",
    "Jabali's Dice":"""2к6	Защита джабали
2–5	Горная устойчивость на вас
6–9	Хватка земли. У вас и союзников иммунитет
10–11	Стена из камня. Край стены оттесняет задетых существ
12	Окаменеть со СЛ 31 на ближайшего подходящего врага. Если цели нет, результат 10–11""",
    'Splendid Floodlight':"""Фильтр	Что видно в свете
Красный	+2 предмета к навыкам Харизмы
Жёлтый	Видны невидимые существа и предметы, духи кажутся материальными
Зелёный	Изысканные наряды и причёски
Синий	Нежить выглядит живой, живые выглядят как нежить""",
    'Cube of Force':"""Грань	Срок	Действие стен
1	30 минут	Противодействие газу и ветру с +20
2	10 минут	Задерживают неживую материю. Неживым существам нужна Воля СЛ 30. Живые проходят со своими вещами
3	10 минут	Живым существам нужна Воля СЛ 30. При провале действие движения потрачено
4	5 минут	Противодействие магическим эффектам с +20. Волшебные предметы и их эффекты проходят
5	1 минута	Полная преграда по правилам «Стены силы»
6	Сразу	Снять барьер одним Взаимодействием""",
    'Paradigm Cube':"""1к6	Цвет и бонус союзникам	За очко мифа
1	Красный · +2 к Запугиванию для Принуждения	Мифическое владение спасбросками против ментальных эффектов и эффектов недееспособности
2	Оранжевый · яркий свет, +2 к Исполнению, ещё 3 временных ПЗ при Ярости	Мифическое владение Вниманием и Дипломатией для впечатления и просьбы
3	Жёлтый · тусклый свет, +2 к Запугиванию для Деморализации	У врагов замедление 1, пока они испуганы
4	Зелёный · текст подсвечен, +2 к Знаниям для действия «Вспомнить информацию»	Мифическое владение против иллюзий и замешательства
5	Синий · тусклый свет, +2 к Вниманию для действия «Понять мотив»	Провал атаки, спасброска или навыка даёт врагу одурманенность 1 до конца его следующего хода, критический провал 2
6	Индиго · тьма 6-го ранга, +2 к Скрытности для действия «Спрятаться»	Мифическое владение спасбросками от страха, проклятий и зрительных эффектов""",
    'Water Purifier':"""Фильтр	Ранг	Модификатор
Уровень 1	1	+5
Уровень 5	5	+9
Уровень 10	10	+17""",
    'Hongbao of Many Things':"""Записка	Находка
1	3к4 пищащие хлопушки
2	Вышитый кожаный доспех
3	Мазь с эффектом малого зелья исцеления
4	Мягкий заяц в красной одежде
5	50 футов шёлковой верёвки
6	Бутылка змеиного вина
7	Деревянная повозка
8	Музыкальный инструмент из бараньего рога
9	Складной посох
10	Яйцо с драгоценными камнями
11	Нефритовая фигурка льва-стража
12	6 булочек со свининой в качестве пайков""",
}

# Condensed outcomes from the equipment and rollable-tables packs.
gear_rolls={
    'Madcap Top':"""1к20	Результат
1	Вы оглушены на 1 раунд, затем в замешательстве на 1 раунд.
2	«Замедление» на цель.
3	«Уменьшение» на вас на сутки.
4	«Иллюзорная маскировка» 3-го ранга придаёт вам вид цели.
5	Рядом с вами появляется сладкая статуя цели.
6	Вас и цель подбрасывает на 30 футов и обездвиживает. В начале вашего следующего хода вы оба падаете.
7	«Чтение разума» цели. Волчок вслух сообщает узнанное.
8	«Приступ смеха» на цель.
9	Из волчка 10 минут бьёт фонтан вина.
10	«Смещение» переносит вас через Ад.
11	«Невидимость» на вас.
12	Четыре скелета поют минуту. Вам и союзникам +1 состояния к атакам, Вниманию, спасброскам и навыкам.
13	Волчок бросает в вас медную монету.
14	«Замешательство» на цель.
15	Телепортация меняет вас и цель местами.
16	«Изгнание» на цель. На её родном плане вместо этого «Паралич».
17	Вас на сутки покрывает радужная краска.
18	«Токсичное облако» с центром на цели.
19	Случайный бесхозный предмет в пределах 60 футов на отросших лапах ходит за вами до перезарядки волчка.
20	Повторите бросок. Цель тоже запускает волчок.""",
    'Rod of Wonder':"""1к100	Результат
1–3	На цели на сутки вырастают листья.
4–8	«Тьма».
9	«Призыв животного» 5-го ранга призывает гигантского жука-оленя.
10–13	600 бабочек заполняют взрыв радиусом 20 футов на 2 раунда. Внутри существа ослеплены.
14–15	На всё оружие цели действует эффект руны оживления.
16–25	«Удар молнии».
26–29	В 60-футовом конусе вырастает трава. Уже растущая трава растёт в 10 раз быстрее.
30	Цель навсегда становится синей, зелёной или фиолетовой.
31	«Призыв животного» 6-го ранга призывает слона.
32–34	На 1 раунд в радиусе 60 футов от вас начинается ливень.
35–38	«Зловонное облако».
39	«Призыв животного» 1-го ранга призывает бесполезную мышь.
40–42	«Яркий узор» на 1 раунд.
43–44	«Зеркальный образ» на вас.
45–46	«Порыв ветра».
47–48	Ближайший к цели бесхозный неживой предмет до 30 кубических футов становится эфирным бессрочно.
49–53	«Замедление».
54	Вы навсегда становитесь синим, зелёным или фиолетовым.
55–59	«Облик зверька» на вас на 1к4 раунда.
60–61	Выпадает 1к4 × 10 камней по серебряной монете каждый. Все в 15-футовом конусе получают 1 колющего урона.
62	«Сон» во взрыве радиусом 100 футов.
63–72	«Огненный шар».
73–77	«Чтение разума».
78–80	Бросьте ещё раз. Цель считает вас причиной нового эффекта.
81–84	«Увеличение».
85–87	Нектар покрывает цель. Она получает неуклюжесть 1 на 1 раунд.
88–92	«Фейское сияние».
93–97	«Невидимость» на вас.
98–100	«Уменьшение» на вас на сутки.""",
}


def material_table(description):
    table=' '.join(re.sub('<[^>]+>',' ',description).split()).partition('Hardness HP BT')[2]
    if not table:return ''
    types={'Thin Items':'Тонкое изделие','Items':'Изделие','Structure':'Строение','Structures':'Строение'}
    grades={'Low':'низкое','Standard':'стандартное','High':'высокое'}
    rows=['Прочность изделий','Вид и качество\tТв.\tПЗ\tПП']
    for kind,grade,hardness,hp,bt in re.findall(r'(Thin Items|Items|Structures?)|(Low|Standard|High)-grade (\d+) (\d+) (\d+)',table):
        if kind:current=types[kind]
        else:rows.append('\t'.join([current+' · '+grades[grade],hardness,hp,bt]))
    rows.append('Твёрдость (Тв.) уменьшает урон. ПП — порог поломки в ПЗ.')
    return '\n'.join(rows)


ikon_placements={
    'Bands of Imprisonment':['На щиколотках','Наручи','Обруч'],
    'Pelt of the Beast':['Плащ','Пояс'],
    "Victor's Wreath":['Головной убор','Пояс'],
}

implement_actions={'Amulet':"Amulet's Abeyance",'Bell':'Ring Bell','Chalice':'Drink from the Chalice',
                   'Mirror':"Mirror's Reflection",'Wand':'Fling Magic'}


prostheses={'Prosthesis','Magical Prosthetic Eye','Extendable Tail','Aether Appendage','Spring Heel',
            'Spyglass Eye','Blast Foot','Falconsight Eye','Shifter Prosthesis','Verdant Branch',
            'Eye of the Unseen',"Gossip's Eye",'Immovable Arm','Thrasher Tail'}

# Spell names are stable, unlike the order of references within the source text.
elements=['Воздух','Земля','Огонь','Металл','Вода','Дерево']
energy_choices={'Acid Grip':'1 · Кислота','Fireball':'2 · Огонь','Howling Blizzard':'3 · Холод','Lightning Bolt':'4 · Электричество'}
gear_spell_choices={
    'Blade of Four Energies':energy_choices,
    'Blade of Four Energies (Greater)':energy_choices,
    "Jian of Life's Duality":{'Harm':'3 тёмных','Heal':'3 светлых'},
    'Spark Dancer':{'Fireball':'Огонь','Lightning Bolt':'Электричество'},
    'Gate Attenuator':dict(zip(['Gust of Wind','Pummeling Rubble','Dehydrate','Thunderstrike',
                                'Snowball','Flourishing Flora'],elements)),
    'Gate Attenuator (Greater)':dict(zip(['Pressure Zone','Sand Form','Flames of Ego','Impaling Spike',
                                          'Freezing Rain','Entwined Roots'],elements)),
    "Branch Attendant's Mask":{'Read Aura':'Носители каскада','Root Reading':'Изумрудные ветви',
        'Deep Breath':'Писцы дождя','Electric Arc':'Маги бури и солнца','Prestidigitation':'Узунджати'},
}

def gear_data(en,traits,usage,description,rules):
    family=en.partition(' (')[0]
    kinds=[label for tag,label in (
        ('invested','Инвестируемые'),('precious','Драгоценные материалы'),('structure','Строения'),
        ('contract','Контракты'),('cursed','Проклятые'),('companion','Для спутников'),
        ('clockwork','Часовые механизмы'),('alchemical','Алхимические')) if tag in traits]
    if set(traits).intersection(('magical','divine','arcane','primal','occult')):kinds.append('Магические')
    fields={}
    extra={'itemKind':kinds}
    if usage in ('held-in-one-hand','held-in-two-hands') or usage in held_alternatives:
        kinds.append('В руках')
        if usage in held_alternatives:
            extra['placement']=[placements[k] for k in (usage,*held_alternatives[usage])]
    if re.fullmatch('worn[a-z]+',usage):kinds.append('С местом ношения')
    if en in ikon_placements:
        extra['placement']=ikon_placements[en]
        fields['Размещение']=' / '.join(extra['placement'])
    if family=='Aeon Stone':
        kinds.append('Камни эонов')
        fields['Размещение']='Вокруг головы или в компасе'
    if 'Wayfinder' in en:kinds.append('Путеводные компасы')
    if family=='Fossil Fragment':kinds.append('Фрагменты окаменелостей')
    if 'Lantern' in family.split():kinds.append('Фонари')
    if en.endswith(' Fulcrum Lens'):kinds.append('Опорные линзы')
    if re.search(r'\b(Rings?|Signet)\b',family) or en in ("Bort's Blessing","Merchant's Guile"):kinds.append('Кольца и печатки')
    if family in prostheses:kinds.append('Протезы')
    if family in ('Wheelchair','Chair of Inventions') or family.endswith(' Chair'):kinds.append('Кресла')
    if usage=='attached-to-ships-bow':kinds.append('Носовые фигуры')
    if family.endswith('Hag Eye') or family=="Sweet Hag's Eye":kinds.append('Глаза карг')
    if family=='Magical Medal':kinds.append('Магические медали')
    if family=='Bravery Baldric':
        kinds.append('Перевязи храбрости')
        fields['Запас зарядов']='До 2, при инвестировании 0'
    if en=='Red Thread Knot':fields['Узлы']='6'
    if en=='Strand of the Seven Births':fields['Подвески']='7'
    if en=='Hallajin Key':fields['Начальные заряды']='10'
    if en=='Ebon Fulcrum Lens':fields['Искры']='3'
    if en=='Tallowheart Mass':fields['Порции']='3'
    freq=gear_frequencies.get(en) or gear_frequencies.get(family) or equipment_frequency(description)
    if family=='Wardrobe Stone' and 'Scouting Eye' in description:freq='Зоркий глаз раз в день'
    if en=='Chalice Implement':freq='Раз в раунд'
    if en=='Cindergrass Cloak':freq='Раз в час'
    if en=="Stag's Helm":freq='Раз в день, у последователей Эрастила раз в час'
    if family in ('Instinct Crown',"Hongrui's Gratitude","Stage Magician's Cloak"):freq='Каждый эффект раз в день'
    if en=='Boots of the Blight':freq='Каждый эффект раз в час'
    if en=='Anima Robe':freq='Каждая иллюзия 7-го ранга раз в день'
    if family=="Taljjae's Mask" and 'innate spell' in description:freq='Раз в день на каждое заклинание'
    if usage=='affixed-or-held-in-one-hand':
        kinds.append('Знамёна')
        radii={r['radius'] for r in rules if r['key']=='Aura'}
        if len(radii)==1:fields['Аура']=str(radii.pop())+' фт.'
    if en.startswith('Wondrous Figurine'):
        kinds.append('Чудесные фигурки')
        freq={'Wondrous Figurine (Onyx Dog)':'Раз в неделю','Wondrous Figurine (Obsidian Steed)':'Раз в неделю',
              'Wondrous Figurine (Marble Elephant)':'Четыре раза в месяц'}.get(en,'Раз в день')
    if family=='Holy Prayer Beads':freq='Раз в день на каждое заклинание'
    if family in ('Crystal Ball','Tattletale Orb'):freq='Ясновидение раз в час, видение дважды в день'
    if en in ('Wayfinder of Rescue','Aeon Stone (Lavender and Green Ellipsoid)'):freq='Раз в день'
    if en in gear_rolls:freq='Перезарядка 1к4 часа'
    if en=='Tengu Feather Fan':freq='Раз в день, заговоры без ограничения'
    if freq:fields['Частота']=freq
    return fields,extra


def gear_spells(en,description,refs,spell_ranks,level):
    # Rituals stay in related links. A comparison or crafting requirement
    # should never acquire a castable rank just because it mentions a spell.
    if en=='Rod of Wonder':
        names=['Darkness','Lightning Bolt','Stinking Cloud','Gust of Wind','Slow','Fireball','Mind Reading','Enlarge','Faerie Fire']
        spells=dict(spell_rows(names,{n:spell_ranks[n] for n in names}))
        for n in (1,5,6):spells.setdefault(n,[]).append('Summon Animal')
        return sorted(spells.items())+[(None,['Vibrant Pattern','Mirror Image','Pest Form','Sleep','Invisibility','Shrink'])]
    family=en.partition(' (')[0]
    if family=='True Name Amulet':return [((level+1)//2,['Invoke True Name'])]
    if en=="Druid's Crown":return [(2,refs)]
    if en=='Locket of Sealed Nightmares':return [(9,refs)]
    if en=='Telekinetic Converters':return [(0,['Telekinetic Projectile']),(5,['Telekinetic Haul','Telekinetic Maneuver'])]
    if en=='Cloak of the False Foe':return [(3,refs),(5,refs)]
    if en=='Bloodstride Boots':return [(None,['Translocate'])]
    if en=='Crown of the Master (Greater)':return [(0,['Figment']),(6,['Dominate'])]
    if en=='Madcap Top':refs=refs+['Paralyze']
    if en=="Crooner's Cravat":refs=refs+['Enthrall']
    if en=='Deck of illusions':return [(None,['Illusory Creature'])]
    if en=='Bleachguard Doll':return [(3,['Light','Prestidigitation']),(None,refs)]
    if en=='Satchel of Numberless Seeds':return [(2,['Protector Tree'])]
    if en=='Shard of the Third Seal':return [(3,refs)]
    if en=='The Hollow Star':return spell_rows(refs,{'Phantasmal Killer':4})
    if en=='Clockwork Songbird':return spell_rows(refs,{'Peaceful Bubble':4,'Alarm':3})
    if family=='Fan of Soothing Winds':
        return [(n,refs) for n in ((2,3,4) if en==family else (4,5,6))]
    if en=='Palette of Masterstrokes':return spell_rows(refs,{'Creation':5,'Dizzying Colors':4})
    if en=="Sack of Hydra's Teeth":return spell_rows(refs,{'Phantasmal Minion':1,'Rouse Skeletons':5})
    if en=='Sandalwood Fan':return spell_rows(refs,{n:spell_ranks[n] for n in refs if n!='Interplanar Teleport'})
    if family=='Ivory Baton':return [(6 if en==family else 9,refs)]
    if en=='Singing Stone':return [(5,['Speak with Stones']),(None,refs)]
    if en=='Paradigm Cube':return [(6,['Darkness'])]
    if en=='Elysian Clairglass':refs=refs+['Clairaudience','Clairvoyance']
    if en=='Pact of the Herald and Host':return [(1,['Fear'])]
    refs=[name for name in refs if name in spell_ranks]
    if not refs:return []
    if family=='Gate Attenuator':return [(1 if en==family else 5,refs)]
    if en in ("Branch Attendant's Mask","Magical Medal (Griffon's Heart)","Hunter's Brooch",
              "Amulet of the Hellcat","Sun Wheel","Soulspeaker","Empathic Cords"):return [(0,refs)]
    if en=="Pathfinder's Mentor":return [(0,['Know the Way']),(3,["Wanderer's Guide"])]
    if en=='Ring of Observation (Greater)':return [(2,refs),(4,refs)]
    if en=='Toshigami Blossom':return spell_rows(refs,spell_ranks)+[(6,["Nature's Pathway"])]
    if en in ('Ring of Minor Arcana',"Merchant's Guile"):return [(1,refs)]
    if en=='Ring of Bestial Friendship':return [(4,refs)]
    if en=='Curious Teardrop':return spell_rows(refs,{'Curse of Lost Time':3,'Elemental Form':7,'Ferrous Form':8})
    if en in ('Key to the Stomach','Ice Forge'):return [(5,refs)]
    if en in ('Ghastly Cauldron','Spider Chair'):return [(4,refs)]
    if en=='Vial of the Immortal Wellspring':return [(9,refs)]
    if en=='Dragon Pearl (Draconic Codex)':return [(8,refs)]
    if family=='Symbol of Conflict':return [({'Symbol of Conflict':1,'Symbol of Conflict (Greater)':4,'Symbol of Conflict (Major)':6}[en],refs)]
    if family=='Holy Prayer Beads':return [(1 if en==family else 4,refs)]
    if en=='Collar of Inconspicuousness':return [(2,refs),(4,refs)]
    if en=='Anima Robe':return [(3,['Illusory Disguise']),(7,refs)]
    if family=='Dawnlight':
        rank={'Dawnlight':1,'Dawnlight (Greater)':3,'Dawnlight (Major)':5}[en]
        return spell_rows(refs,{'Light':rank,'Vitality Lash':rank,'Holy Light':4,'Vital Beacon':4})
    if family=='Bullhook':return [(5 if en.endswith('(Greater)') else 1,refs)]
    if en.endswith(' Scroll Case of Simplicity'):return [(1,refs)]
    if en=="Warcaller's Chime of Blasting":return [(3,refs)]
    if en=='Whispering Wire (Greater)':return [(3,refs)]
    if family in ("Osteomancer's Pouch",'Sunflower Censer','Anchor of Aquatic Exploration','Anointed Waterskin',
                  'Dreadsmoke Thurible','Mindsponge','Fan of Falling Words','Galvanic Mortal Coil',
                  'Voice From The Grave','Eye of the Mantis','Fiendish Teleportation','Ochre Fulcrum Lens','Quill of Passage',
                  "Jabali's Dice",'Nosoi Charm',"Mocker's Swazzle","Sun Herald's Stylus",'Horrific Effigy',
                  'Cauldron of Nightmares','Elysian Clairglass','Drum of Upheaval',
                  'Thresholds of Truth','Purifying Spoon','Whispering Wire',"Conductor's Instrument",
                  "Marshal's Baton",'Wardrobe Stone','Fan of the Four Winds','Marvelous Calliope',
                  "Stargazer's Spyglass","Warcaller's Chime of Destruction","Warcaller's Chime of Refuge"):
        return spell_rows(refs,spell_ranks)
    ranks={}
    if family in ('Ring of Sigils',"Maestro's Instrument","Ventriloquist's Ring",'Pendant of the Occult',
                  "Charlatan's Gloves","Mage's Hat",'Demon Mask','Skeleton Key','Clandestine Cloak',
                  'Cloak of Illusions',"Messenger's Ring",'Ring of Lies','Winged Sandals',"Charlatan's Cape",
                  'Ring of Maniacal Devices','Daredevil Boots','Dread Blindfold','Whisper of the First Lie',
                  'Hand of the Mage','Cloak of Elvenkind','Phylactery of Faithfulness','Shining Wayfinder',
                  'Hummingbird Wayfinder','Elemental Wayfinder','Primeval Mistletoe','Crystal Ball','Aeon Stone','Malefic Mirror',
                  'Cultist Cowl','Raven Band','Mask of the Mantis','Crown of the Companion','Cloak of Social Graces',
                  'Crown of the Master','Energy Robe of Cold','Cape of Grand Entrances','Crown of the Kobold King',
                  'Helm of the Tides','Robe of Stone',"Crooner's Cravat",'Crushing Bough Bracers','Guardian Aluum Charm',
                  "Miogimo's Mask",'Amaranthine Visage','Phantom Shroud','Cape of the Open Sky',"Zuhra's Gloves",
                  'Ka Stone','Broken Tusk Pendant','Gamtu Hat','Lazybones Pendant','Blast Foot','Majordomo Torc',
                  'Ring of Observation','Eye of the Unseen','Aluum Charm','Dinosaur Boots','Passage Charm',
                  "Amulet of Kinship's Strength",'Storm Chair','Cryolite Eye','Veiled Figurehead',
                  'Bravery Baldric','Sigil of the First Clan','Handkerchief of Disagreeable Disguise'):
        for name in refs:
            if family=='Crystal Ball' and name not in ('Clairvoyance','Scrying'):continue
            if en=='Aeon Stone (Pearlescent Pyramid)' or name in ('Water Breathing','Field of Life'):continue
            ranks[name]=spell_ranks[name]
    activation=description.partition('<strong>Craft Requirements')[0]
    for rank,name in re.findall(r'(\d+)(?:st|nd|rd|th)[- ]rank\s+@UUID\[Compendium\.pf2e\.spells-srd\.Item\.([^]]+)\]',activation):
        if name in refs:ranks[name]=int(rank)
    if en=="Mage's Hat (Greater)":ranks.update({'Summon Animal':4,'Summon Elemental':4})
    if en=='Wayfinder of Rescue':ranks['Heal']=1
    if en=='Wayfinder':ranks['Light']=1
    if en=='Ring of Spell Turning':ranks['Spell Turning']=8
    if en=='Cultist Cowl (Major)':ranks['Crisis of Faith']=7
    if en=='Razmiri Mask (Gold)':ranks['Sunburst']=8
    if en=="Watcher's Armband":ranks['Ring of Truth']=3
    if en=='Soulfeeding Mask':ranks['Duplicate Foe']=spell_ranks['Duplicate Foe']
    return spell_rows(refs,ranks)


# Only activations and effects with a known rank belong in the rank filter.
# A comparison, crafting requirement or character-dependent rank stays a reference.
weapon_powers={
    'Searing Blade':(7,['Ignition']), 'Searing Blade (Greater)':(9,['Ignition']),
    'Worldringer':(1,['Summon Lesser Servitor','Command']), 'Soulpiercer':(5,['Phantom Pain']),
    'Dragon Handwraps':(7,['Breathe Fire']), 'Pistol Wand':(1,['Enfeeble']),
    'Bloodknuckles':(3,['Disguise Magic']), "Infiltrator's Accessory":(3,['Disguise Magic']),
    'Monarch':(4,['Dream Message']), 'Azarim':(2,['Illusory Disguise']),
    'Aerekostes':(3,['Bane','Bless','Heroism','Protection','Resist Energy','Spiritual Armament']),
    "Habu's Cudgel":(1,['Fear']), 'Sunken Pistol':(3,['Water Breathing']),
    "Devil's Trident":(3,['Quench','Paralyze']), 'Sonic Tuning Mace':(4,['Noise Blast']),
    'Spellender':(4,['Dispel Magic']), 'Vine of Roses':(3,['Holy Light']),
    'Whip of Compliance':(4,['Suggestion']), "Lion's Call":(5,['Locate']),
    'Rat-Catcher Trident':(5,['Control Water']), 'Rime Foil':(5,['Phantom Prison']),
    "Tiger's Claw":(4,['Vision of Death']), 'Trident of the Azarketis':(5,['Hydraulic Torrent']),
    'Blink Blade':(4,['Translocate']), 'Dragonfire Halfbow':(5,['Fireball']),
    'Fearcutter':(5,['Crisis of Faith']), "Gravedigger's Call":(5,['Rouse Skeletons']),
    'Scarlet Queen':(5,['Dispel Magic']), 'Bloodstride Blade':(4,['Translocate']),
    'Blade of Four Energies':(5,list(energy_choices)),
    'Blade of Four Energies (Greater)':(7,list(energy_choices)),
    "Jian of Life's Duality":(5,['Harm','Heal']), 'Spark Dancer':(7,['Fireball','Lightning Bolt']),
    'Sonic Tuning Mace (Greater)':(6,['Noise Blast']),
    'Trident of the Azarketis (Greater)':(6,['Hydraulic Torrent']),
    "Castrovel's Beacon":(6,['Vibrant Pattern']), 'Deepdread Claw':(4,['Darkness']),
    "General's Word":(1,['Bullhorn']), 'Heavenly Rolling Flames':(3,['Haste']),
    "Songbird's Brush":(7,['Prismatic Spray']), 'Storm Flash':(6,['Lightning Bolt']),
    'Talonstrike Blade (Greater)':(5,['Planar Tether']),
    'Worldringer (Greater)':(5,['Summon Lesser Servitor','Command']),
    'Blade of the Black Sovereign':(8,['Electric Arc']), 'Crimson Bluff':(2,['Blur']),
    'Radiant Lance':(7,['Holy Light']), 'Soulcutter':(7,['Weapon Storm']),
    'Rowan Rifle':(5,["Nature's Pathway"]),
    "Belimarius's Invidious Halberd":(9,['Detonate Magic','Rewrite Memory','Never Mind']),
    'Final Rest':(7,['Sunburst']), "Life's Last Breath":(9,['Paralyze']),
    'Storm Flash (Greater)':(8,['Lightning Bolt']), 'Piereta':(9,['Field of Life']),
    'Sky Hammer':(6,['Fireball']), 'Axe of the Dwarven Lords':(10,['Summon Elemental']),
}

def magic_equipment(group, en, description, spell_ranks, level):
    """Return activation, usage note and (rank, spells) rows. None means a reference only."""
    if group=='Боеприпасы' and en in ammo_spells:
        rank,spell=ammo_spells[en]
        return None,'',[(rank,[spell])]
    if group=='Оружие':
        if en in weapon_powers:return None,'',[weapon_powers[en]]
        if en=='Jax':return None,'',[(3,['Heroism']),(6,['Dominate'])]
        if en=='Animate Dreamer':return None,'',[(5,['Telekinetic Hand']),(7,['Possession'])]
        if en=='Golden Blade of Mzali':return None,'',[(4,['Light']),(7,['Blindness','Elemental Form'])]
        if en=='Pistol of Wonder':
            # The table casts at the minimum rank unless the row specifies an override.
            spells=['Summon Animal','Planar Tether','Rewrite Memory','Toxic Cloud','Heroism',
                    'One with Plants','Mask of Terror','Cloak of Colors','Hydraulic Push','Translocate',
                    'Disintegrate','Dinosaur Form','Vision of Death',"Outcast's Curse",'Mist',
                    'Mountain Resilience','Uncontrollable Dance']
            ranks={n:spell_ranks[n] for n in spells}
            ranks.update({'Summon Animal':3,'Rewrite Memory':6,'Hydraulic Push':4,'Mist':4})
            return None,'',spell_rows(spells,ranks)
        return None
    if group=='Сердца заклинаний':
        return ('По времени сотворения',
                'Прикрепите сердце по правилам талисмана. На одной вещи может быть одно сердце или один талисман. Сердце сохраняется после активации. Для заговора можно выбрать свою СЛ или атаку заклинанием, если она выше указанной у сердца.',
                spellheart_spells(en,description,spell_ranks))
    if group not in ('Предметы','Посохи','Жезлы','Свитки','Гримуары','Катализаторы','Контейнеры','Артефакты','Руны',*wear_groups,*consumables,*protection_groups,*supply_groups):
        return None
    refs = list(dict.fromkeys(re.findall(r'@UUID\[Compendium\.pf2e\.spells-srd\.Item\.([^]]+)\]', description)))
    if group=='Предметы':
        return equipment_use(group,en,description),'',gear_spells(en,description,refs,spell_ranks,level)
    if group in wear_groups:return worn_magic(group,en,description,refs)
    if group=='Руны':
        # A spell compared to the effect or required for crafting gives no
        # castable rank. For an actual unheightened cast use its base rank.
        if en=='Misleading':refs=['Mislead']
        spells=equipment_spells(en,description,refs)
        if en in ('Anchoring','Earthbinding','Flickering','Flurrying','Misleading','Nightmare','Soaring','Size-Changing'):
            spells=[(spell_ranks[refs[0]],refs)]
        if en=='Presentable (Greater)':spells=[(4,['Suggestion']),(None,['Prestidigitation'])]
        if en=='Preserving (Greater)':spells=[(1,refs)]
        return equipment_use(group,en,description),'',spells
    if group in (*protection_groups,*supply_groups,'Артефакты'):
        spells=[name for name in refs if name in spell_ranks]
        if en=='Orb of Dragonkind':return None,'',[(10,['Dominate'])]
        if en=='Flame of The Radiant Spark':return None,'',[(6,['Raise Dead'])]
        return equipment_use(group,en,description),'',equipment_spells(en,description,spells)
    if group in consumables or group=='Контейнеры':
        note=''
        if en in dragon_set:
            note='Комплект дракона\nЕсли эмблема, камея и трофей связаны с одним видом дракона и все три прикреплены, активация любого из них позволяет один раз до конца следующего хода сотворить «Драконье дыхание» 8-го ранга без очка фокуса. Базовый Рефлекс СЛ 35. Для повтора замените потраченный талисман.'
        if group=='Контейнеры':
            activation={
                "Alchemist's Haversack":'1 действие · раз в день',"Bomber's Saddle":'1 или 2 действия',
                "Gunner's Bandolier":'1 или 3 действия','Immaculate Holsters':'3 действия · раз в день',
                'Lucky Draw Bandolier':'1 действие','Misdirecting Haversack':'1 минута или 1 действие',
                "Pathfinder's Pouch":'1 действие','Planar Tunnel':'3 действия',
                'Retrieval Belt':'1 действие или свободное действие',"Smuggler's Sack":'1 действие',
                'Thousand-Blade Thesis':'1 действие · раз в день',"Voyager's Pack":'10 минут'
            }.get(en.partition(' (')[0])
        else:
            activation=consumable_use(group,en,description)
        return activation, note, consumable_spells(en,description,refs)
    if group == 'Посохи':
        rows, disputed = [], []
        for line in re.findall(r'<li\b[^>]*>(.*?)</li>', description, re.S):
            heading = re.search(r'<strong>(Cantrips?|\d+(?:st|nd|rd|th))</strong>', line)[1]
            rank = 0 if heading.startswith('Cantrip') else int(heading[:-2])
            # Three links to Darkvision/Plant Form in spell lists point at familiar abilities.
            spells = re.findall(r'@UUID\[Compendium\.pf2e\.(?:spells-srd|familiar-abilities)\.Item\.([^]]+)\]', line)
            if not spells:
                raise ValueError(f'Empty spell row: {en} {heading}')
            valid = []
            for name in spells:
                if spell_ranks[name] > rank:
                    if (name,rank) not in [('Illusory Scene',4),('Concordant Choir',0)]:
                        raise ValueError(f'Invalid rank: {en} {name} {rank}')
                    disputed.append(name)
                else:
                    valid.append(name)
            if valid:
                rows.append((rank,valid))
        if not rows:
            raise ValueError(f'Missing staff list: {en}')
        if disputed:
            rows.append((None,disputed))
        return ('Заряды по рангу · заговоры бесплатно',
                'При ежедневной подготовке выберите один посох. Число начальных зарядов равно высшему доступному вам рангу заклинаний. Для подготовки хотя бы одно заклинание посоха должно быть в вашем списке.\n'
                'Держа посох, творите заклинания из своего списка на доступных вам рангах, используя собственные атаку и СЛ. Подготовленный заклинатель при подготовке может потратить одну ячейку на дополнительные заряды по её рангу. Спонтанный может при сотворении потратить ячейку нужного ранга или выше и один заряд.', rows)
    if group == 'Жезлы':
        family=en.partition(' (')[0]
        match = re.search(r'\(\D*(\d+)', en)
        if en == 'Wand of Choking Mist (4th-Rank)':
            # The prose describes mist, but the pack links Cinder Swarm. Show both for review.
            rows = [(4,[]),(None,['Mist','Cinder Swarm'])]
        else:
            custom=family in ('Magic Wand','Cyrusian Wand','Wand of Continuation','Wand of Hybrid Form',
                              'Wand of Legerdemain','Wand of Mercy','Wand of Reaching','Wand of Widening')
            expected=0 if custom else 3 if family=='Wand of Purification' else 1
            if len(refs)!=expected:
                raise ValueError(f'Unexpected wand spells: {en} {refs}')
            rank = int(match[1]) if match else 4 if en == 'Wand of Tormented Slumber' else spell_ranks[refs[0]]
            rows = [(rank,refs)]
        slow=family in ('Wand of Continuation','Wand of Hybrid Form','Wand of Mercy','Wand of Reaching','Wand of Widening')
        use='Добавьте 1 действие к сотворению. Используйте свою атаку и СЛ заклинаний.' if slow else 'Используйте обычные действия, свою атаку и СЛ заклинаний.'
        return (('+1 действие · ' if slow else '')+'Раз в день · возможна перегрузка',
                'Держите жезл в руке. Заклинание должно быть в вашем списке. '+use+'\n'
                'Перегрузка позволяет сотворить заклинание повторно. Затем пройдите чистую проверку СЛ 10. При успехе жезл сломан, при провале уничтожен. Новая перегрузка до следующей ежедневной подготовки уничтожит его без сотворения заклинания.', rows)
    if group == 'Свитки':
        rank = int(re.search(r'\d+', en)[0])
        return ('Одноразовый · одна рука',
                'Материальные затраты уже оплачены при создании свитка. Если заклинанию нужен особый предмет для сосредоточения, он по-прежнему требуется.', [(rank,[])])
    if group == 'Гримуары':
        return ('При ежедневной подготовке',
                'Обычно за день можно использовать один гримуар, и только один заклинатель может подготовиться по нему. Учитывайте требования конкретного эффекта к ячейке и подготовке заклинания.',
                [(None,refs)] if refs else [])
    if group == 'Катализаторы':
        use = 'При сотворении'
        if re.search(r'add (?:1|one) action', description):
            use = '+1 действие к сотворению'
        elif en in ('Deathless Light','Steadfast Sentinel'):
            use = '1 действие'
        elif en == 'Toothwort Extract':
            return 'Свободное действие', 'Расходуемая алхимическая примесь.', []
        elif en == 'Shadow Ash':
            use = 'Заклинание или ритуал'
            refs = ['Summon Undead','Create Undead']
        return use, 'Катализатор расходуется при применении. Он меняет эффект заклинания, которое вы творите сами.', [(None,refs)]


mutagen_drawbacks = {
    'Applereed Mutagen':'−1 к КБ и −2 к Рефлексу.',
    'Apricot of Bestial Might':'Неуклюжесть 1. Для слухового или языкового действия пройдите чистую проверку СЛ 5, иначе действие теряется.',
    'Bendy-Arm Mutagen':'−1 к Атлетике, Скрытности, Воровству и атакам. −1 за каждую кость урона оружия и безоружных атак.',
    'Bestial Mutagen':'−2 к Рефлексу, Акробатике и Скрытности.',
    'Cognitive Mutagen':'−2 к атакам оружием и без оружия, Атлетике и Акробатике. Порог перегрузки ниже на 2, максимальная нагрузка ниже на 4.',
    'Deadweight Mutagen':'Вы перегружены. До конца действия мутагена снять это состояние нельзя.',
    'Drakeheart Mutagen':'−1 к Воле, Рефлексу и проверкам навыков для действия «Вспомнить информацию».',
    'Energy Mutagen':'Слабость 5 к каждому из трёх оставшихся типов энергии.',
    'Fury Cocktail':'−1 к КБ и −2 к Рефлексу.',
    'Hydra Mutagen':'Неуклюжесть 1 на 10 минут.',
    'Ichthyosis Mutagen':'−2 к Рефлексу на минуту. В следующие 24 часа выслеживающие вас получают бонус обстоятельства +4.',
    'Juggernaut Mutagen':'−2 к Воле, Вниманию и инициативе.',
    'Prey Mutagen':'Дальность обнаружения вас нюхом и чувством вибрации удваивается. Животные и звери получают бонус обстоятельства +2 к атакам по вам.',
    'Quicksilver Mutagen':'−2 к Стойкости. Получите урон, равный удвоенному уровню. Потерянные так ПЗ нельзя восстановить до окончания эффекта.',
    'Sanguine Mutagen':'Каждый раз при получении колющего или рубящего урона вы также получаете 1к6 урона от кровотечения.',
    'Serene Mutagen':'−1 к атакам и СЛ атакующих заклинаний. −1 за каждую кость урона оружия, безоружных атак и заклинаний.',
    'Silvertongue Mutagen':'Штраф предмета −2 к Мистицизму, Ремеслу, Знаниям, Оккультизму и Обществу. Выберите один обученный навык и временно утратьте обучение. Провалы «Вспомнить информацию» становятся критическими провалами.',
    'Stone Body Mutagen':'−2 к Рефлексу. Все Скорости снижаются на 10 футов, минимум до 5 футов.',
}


def item_rules(en):
    family, _, variant = en.partition(' (')
    grade = variant.rstrip(')')
    if family in mutagen_drawbacks:
        return {'Недостаток':mutagen_drawbacks[family]}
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
        crit=' При критическом попадании цель также получает неуклюжесть 1 до начала вашего следующего хода.' if grade=='Major' else ''
        return {'Ближний бой':f'Против застигнутой врасплох цели добавьте {damage} точного урона. После попадания цель застигнута врасплох для вашей следующей атаки до начала вашего следующего хода.'+crit,
                'Недостаток':'−2 к Воле, проверкам навыков от Интеллекта и попыткам Понять мотив. Неуклюжесть после промаха длится до конца вашего следующего хода.'}
    if family=='Metabolism Booster':
        fields={'Длительность':'1 минута','Недостаток':'Неуклюжесть 1, ослабление 1 и утомление до полноценной трапезы длительностью от 10 минут.'}
        if grade in ('Greater','Major'):
            dice=3 if grade=='Greater' else 4
            fields['Ответный урон']=f'Нанёсший вам урон безоружной атакой или оружием ближнего боя без увеличенной досягаемости получает {dice}к6 урона силой.'
        return fields
    return {}


def vehicle_checks(raw, skills):
    # Keep DCs paired with their source skills. Translated lists can reorder them.
    lore={'Driving Lore':'Знания вождения','Sailing Lore':'Мореходные знания',
          'Engineering Lore':'Инженерные знания','Piloting Lore':'Знания пилотирования',
          'Warfare Lore':'Знания военного дела'}
    checks=[]
    links=[]
    # Bone Ship's propulsion clause is covered in its note.
    raw=raw.partition(';')[0].replace('Initimidation','Intimidation')
    for skill,dc,upper in re.findall(r'([A-Z][a-z]+(?: Lore)?) \(DC *(\d+)(?: to (?:DC )?(\d+))?',raw):
        key='lore' if skill in lore else skill.lower()
        links.append(key)
        if upper:dc+=f'–{upper} по упряжке'
        checks.append(f'{lore.get(skill,skills[key])} (СЛ {dc})')
    if raw.endswith(' or Crafting'):
        # Titanic Stomper lists Crafting without a DC.
        links.append('crafting')
        checks.append('Ремесло (СЛ не указана)')
    if re.findall(r'\d+',raw)!=re.findall(r'\d+',' '.join(checks)):
        raise ValueError(f'Unrecognized vehicle check: {raw}')
    if len(checks)>2:checks=[', '.join(checks[:-1]),checks[-1]]
    return ' или '.join(checks) or 'В источнике не указано',links


def vehicle_team(raw):
    sizes={'Small':'Маленьких','Medium':'Средних','Large':'Больших','Huge':'Огромных'}
    single={'Large':'Большое','Huge':'Огромное','Gargantuan':'Исполинское'}
    choices=[]
    for n,size in re.findall(r'(\d+) (\w+) creatures?',raw):
        choices.append('1 '+single[size]+' существо' if n=='1' else n+' '+sizes[size])
    return ' или '.join(choices)


def vehicle_motion(en, raw):
    # Include alternate modes granted by actions and terrain-specific movement.
    travel={
        'Adaptable Paddleboat':['Вода','Суша'], 'Apparatus of the Octopus':['Вода','Под водой','Суша'],
        'Atakebune':['Вода'], 'Bathysphere':['Под водой'], 'Bunta':['Вода','Воздух'],
        'Flying Submersible':['Вода','Под водой','Воздух'], 'Iceboat':['Вода','Лёд'],
        'Sand Barge':['Суша','Вода'], 'Siege Barge':['Вода'], 'Siege Dragon':['Суша','Воздух'],
    }.get(en)
    speed=raw.lower().strip()
    if not travel:
        if 'burrow' in speed:travel=['Суша','Под землёй']
        elif 'fly' in speed:travel=['Воздух']
        elif en in ('Shadow Chaser','Shark Diver','Two-Person Submersible','Undersurf Boat'):travel=['Вода','Под водой']
        elif 'swim' in speed:travel=['Вода']
        else:travel=['Суша']
    if en in ('Sled','Sleigh','Armored Sleigh','Ice Breaker'):travel.append('Лёд')
    if 'pulling creature' in speed:
        mode='Скорость полёта' if 'fly' in speed else 'Скорость'
        return mode+(' самого медленного в упряжке' if 'slowest' in speed else ' тяглового существа'),travel
    special={
        'Adaptable Paddleboat':'Плавание 15 фт. (завод) · На колёсах 20 фт., плавание 5 фт.',
        'Atakebune':'Плавание 30 фт. (вёсла)', 'Bathysphere':'Погружение и подъём 20 фт. (алхимия)',
        'Firework Pogo':'Прыжок 20 фт. вперёд или 10 фт. вверх (алхимия)',
        'Flying Submersible':'Плавание или полёт 30 фт. (алхимия, завод)',
        'Ice Breaker':'Плавание 40 фт., в тяжёлых льдах 20 фт. (завод, магия)',
        'Iceboat':'По льду 50 фт., плавание 30 фт. (ветер)',
        'Combat Catamaran':'Плавание 30 фт., со спинакерами 50 фт. (ветер)',
        'Second Kiss':'Полёт 30 фт.', 'Shadow Chaser':'Плавание 40 фт. (магия)',
        'Siege Dragon':'40 фт., полёт 120 фт. (завод, магия, ветер)',
        'Siege Tower':'10 фт. (толкает команда)', 'Skimmer':'Плавание 30 фт., на крыльях 60 фт. (ветер)',
        'Velocipede':'Скорость пилота (педали, по правилам гребли)',
    }
    if en in special:return special[en],travel
    for token,label in [('speed ',''),('feet, (','feet ('),('feet','фт.'),('fly','полёт'),('swim','плавание'),
                        ('hover','парение'),('climb','карабканье'),('burrow','рытьё'),('rowed','вёсла'),
                        ('clockwork','завод'),('alchemical','алхимия'),('magical','магия'),('wind','ветер'),
                        ('electrical','электричество'),('thasteron','тастерон'),('pushed, turned','толчки и ворот'),
                        ('ignores difficult terrain','игнорирует труднопроходимую местность')]:
        speed=speed.replace(token,label)
    return speed.capitalize(),travel


vehicles = {
    '1 пилот, 4 членов экипажа':'1 пилот, 4 члена экипажа',
    '1 pilot':'1 пилот', '1 pilot, 20 rowers':'1 пилот, 20 гребцов',
    '1 (the passenger can optionally act as crew but more crew isn\'t necessary)':'1 (может помогать экипажу)',
    '3 (can hold up to 5 by stripping accommodations)':'3 (до 5 без части удобств)',
    'precision':'Точный урон', 'secret of souls':'Тайна душ',
    'critical hits, object immunities, precision':'Критические попадания, иммунитеты объектов, точный урон',
    'object immunities, critical hits, precision':'Иммунитеты объектов, критические попадания, точный урон',
    'death effects, Болезнь, object immunities, paralyzed, яд, unconscious':'Эффекты смерти, болезни, иммунитеты объектов, паралич, яд, потеря сознания',
    '9к10 bludgeoning + 5к6 negative':'9к10 дробящего + 5к6 негативного',
    '6к10 piercing':'6к10 колющего', '10к6 bludgeoning and 6к6 fire':'10к6 дробящего + 6к6 огнём',
    'critical hits, precision':'Критические попадания, точный урон', 'object immunities':'Иммунитеты объектов',
    'Koukouvagian Figurehead':'Носовая фигура кукувагии', 'Warning Cry':'Предупреждающий крик',
    'Maneuverable':'Манёвренность', 'Extend Blockade':'Расширить блокаду', 'Hunker Down':'Укрепить оборону',
    'Burst':'Всплеск', 'Recharge':'Перезарядка', 'Vertical Travel':'Вертикальное перемещение',
    'Activate—Into the Great Beyond':'Активация — в Великое Запределье',
    'Activate—Plot Course':'Активация — проложить курс', 'Activate—Soar Above':'Активация — взмыть ввысь',
}
