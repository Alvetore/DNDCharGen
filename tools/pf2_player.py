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


def magic_equipment(group, en, description, spell_ranks):
    """Return activation, usage note and (rank, spells) rows. None means a reference only."""
    if group not in ('Посохи','Жезлы','Свитки','Гримуары','Катализаторы'):
        return None
    refs = list(dict.fromkeys(re.findall(r'@UUID\[Compendium\.pf2e\.spells-srd\.Item\.([^]]+)\]', description)))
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
        match = re.search(r'\(\D*(\d+)', en)
        if en == 'Wand of Choking Mist (4th-Rank)':
            # The prose describes mist, but the pack links Cinder Swarm. Show both for review.
            rows = [(4,[]),(None,['Mist','Cinder Swarm'])]
        else:
            if len(refs) != (0 if en.startswith('Magic Wand (') else 1):
                raise ValueError(f'Unexpected wand spells: {en} {refs}')
            rank = int(match[1]) if match else 4 if en == 'Wand of Tormented Slumber' else spell_ranks[refs[0]]
            rows = [(rank,refs)]
        return ('Раз в день · возможна перегрузка',
                'Держите жезл в руке. Заклинание должно быть в вашем списке. Используйте обычные действия, свою атаку и СЛ заклинаний.\n'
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
