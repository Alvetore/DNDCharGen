"""Innate spells from the pinned player packs. A row is one independent use pool.

Multiple named spells are all granted unless choose=True. Only rules that
actually grant spells belong here, not prerequisites or spell-like effects.
"""
from functools import partial


def dragon_tables(results, byname, casters):
    """Keep the rank actually prepared by the caster, including heightened spells."""
    dragons = results['dragons'] = {}
    disciples = results['discipleDragons'] = {}
    choices = byname['heritages', 'Dragonblood']['system']['rules'][0]['choices']
    types = {row['value']['dragon']: row['value'] for row in choices}
    resist = byname['feats-srd', 'Dragon Disciple Dedication']['system']['rules'][1]['choices']
    for row in resist:
        kind = row['label'].split('.')[-1]
        slug = kind.lower()
        ref, title, _ = casters[f'{kind} Dragon (Adult, Spellcaster)']
        name = title.removeprefix('Взрослый ').split(' (')[0]
        disciples[slug] = dict(name=name[0].upper()+name[1:], ref=ref, damage=row['value'])
        if slug not in types:
            continue  # Older chromatic and metallic dragons belong to the legacy dedication.
        pools = [[], [], [], []]
        for age in ('Young', 'Adult', 'Ancient'):
            _, _, sections = casters[f'{kind} Dragon ({age}, Spellcaster)']
            book, = [c for c in sections if c['kind'] == 'Подготовленные']
            for group in book['rows']:
                rank = group['rank']
                if group.get('cantrip') or not 1 <= rank <= 4:
                    continue
                pool = pools[rank-1]
                for spell in group['spells']:
                    key = spell['key'].removeprefix('pf/')
                    magic = results['magic'][key]
                    assert not magic[4] and 0 < magic[1] <= rank, (kind, key, rank)
                    if key not in pool:
                        pool.append(key)
        assert all(pools), kind
        dragons[slug] = {**types[slug], 'spells': pools}
    assert set(dragons) == set(types) and len(dragons) == 40


def innate_rules(results, refs):
    rules = {}

    def add(pack, source, traditions, *names, choose=False, count=1, **options):
        ref = refs[pack, source][0]
        if pack == 'feats-srd':
            assert ref in results['abilities'] or ref in results['campaignFeats'], source
        for field in ('requires', 'replaces', 'doubleHeritage'):
            if field in options:
                options[field] = refs['heritages', options[field]][0]
        keys = [refs['spells-srd', name][0] for name in names]
        assert all(not results['magic'][k][4] for k in keys), source
        assert all(t in ('arcane', 'divine', 'occult', 'primal') for t in traditions.split())
        assert not choose or len(keys) >= count > 0
        assert names or type(options.get('rank')) is int
        # The order within each source is part of the save format.
        for pool in ([keys] * count if choose or not keys else [[key] for key in keys]):
            rule = dict(traditions=traditions.split(), **options)
            if pool:
                rule['spells'] = pool
                ranks = [results['magic'][k][1] for k in pool]
                assert len(set(bool(r) for r in ranks)) == 1, source
                if rule.get('die'):
                    assert len(set(pool)) == rule['die'] and count == 2, source
                if rule.get('ranks'):
                    assert all(max(ranks) <= n <= 10 for n in rule['ranks']), source
                if isinstance(rule.get('rank'), int):
                    assert 0 < max(ranks) <= rule['rank'], source
                rule.setdefault('uses', int(bool(ranks[0])))
            else:
                rule.setdefault('uses', int(bool(rule['rank'])))
            if count > 1 and not rule.get('die'):
                rule['distinct'] = True
            rules.setdefault(ref, []).append(rule)

    heritage = partial(add, 'heritages')
    origin = partial(add, 'backgrounds')
    feat = partial(add, 'feats-srd')
    # Each confirmed selection is a separate daily grant from the same deity.
    extras = {'Gendowyn':['Oaken Resilience'], 'Iomedae':['Fire Shield'],
              'Irori':['Mountain Resilience'], 'Kazutal':['Mystic Armor','Mountain Resilience'],
              'Milani':['Fire Shield','Mystic Armor'], 'Ragathiel':['Fire Shield'],
              'Sarenrae':['Wall of Fire']}
    results['benedictionSpells'] = {refs['deities',god][0]:[refs['spells-srd',s][0] for s in names]
                                   for god,names in extras.items()}
    feat('Vigilant Benediction', 'divine', 'Unfettered Movement','Cleanse Affliction',
         'Resist Energy','Spell Immunity','Status', choose=True, distinct=True, rank=4,
         upgrade=[14,5], finalUpgrade=[16,6], benediction=True)
    results['dragonArcanaSpells'] = [refs['spells-srd', spell][0] for spell in (
        'Shield', 'Sure Strike', 'Resist Energy', 'Haste', 'Spell Immunity', 'Chromatic Wall',
        'Dragon Form', 'Mask of Terror', 'Prismatic Wall', 'Overwhelming Presence')]

    def speaker(source, divine, primal, **options):
        feat(source, 'divine primal', *divine, *primal, choose=True, split=len(divine), **options)

    def constellation(source, tradition, signs):
        for label, attribute, spell, period in signs:
            assert attribute in range(6)
            assert bool(results['magic'][refs['spells-srd', spell][0]][1]) == bool(period)
            origin(source, tradition, spell, sign=label, attribute=attribute, period=period)

    # Family faith is independent of the hero's class deity. Torag is in
    # core-gods and Grundinnar is in the In Memoriam pack.
    spell_names = {v[0]: name for (pack, name), v in refs.items() if pack == 'spells-srd'}
    for god in ('Angradd', 'Bolka', 'Dranngvit', 'Droskar', 'Folgrit', 'Kols', 'Magrim', 'Torag', 'Trudd', 'Grundinnar'):
        patron = refs['deities', god][0]
        spell, = [k for k, r in results['deities'][patron]['grants'] if r == 1]
        assert results['magic'][spell][1] == 1
        heritage('Forge-Blessed Dwarf', 'divine', spell_names[spell], period='week', patron=patron,
                 legacy=god == 'Grundinnar')

    # Heritages
    heritage('Mage Automaton', 'arcane', rank=0)
    heritage('Homing Drake', 'arcane', 'Know the Way')
    heritage('Seer Elf', 'arcane', 'Detect Magic')
    heritage('Vigilant Goloma', 'arcane', 'Detect Magic')
    heritage('Talos', 'arcane', 'Detect Metal')
    heritage('Liminal Catfolk', 'occult', 'Detect Magic')
    heritage('Bright Fetchling', 'occult', 'Light', 'Shield')
    heritage('Dokkaebi Goblin', 'occult', 'Figment')
    heritage('Plane-Hopper Jotunborn', 'occult', rank=0)
    heritage('Witch Kholo', 'occult', 'Figment')
    heritage('Ghost Bull Minotaur', 'occult', 'Know the Way')
    heritage('Shadow of the Hermit', 'occult', rank=0)
    heritage('Budding Speaker Centaur', 'divine primal', note='Традиция выбирается навсегда.', rank=0)
    heritage('Rite of Invocation', 'arcane occult', rank=0)
    heritage('Fey-Touched Gnome', 'primal', note='Смена заговора раз в день после 10 минут медитации.', rank=0)
    heritage('Wellspring Gnome', 'arcane divine occult', rank=0)
    heritage('Spellhorn Kobold', 'arcane', common=True, rank=0)
    heritage('Makari Lizardfolk', 'divine', 'Divine Lance', 'Forbidding Ward', choose=True, note='Без признака «воздействие».')
    heritage('Oracular Samsaran', 'arcane divine occult', rank=0)
    heritage('Spellkeeper Shisk', 'occult primal', rank=0)
    heritage('Gandharva', 'divine', 'Summon Instrument')
    heritage('Kirakor Sprite', 'primal', 'Figment', note='Только иллюзорные звуки.')
    heritage('Mountainkeeper Tengu', 'primal divine', 'Vitality Lash')
    heritage('Ragdyan Vanara', 'divine', harmless=True, note='Без урона и прямого вреда.', rank=0)
    heritage('Fadrim', 'primal', 'Light')
    heritage('Respite of Loam and Leaf', 'primal', rank=0)
    heritage('Born of Celestial', 'divine', note='Только в форме яогуая.', rank=0)
    heritage('Born of Elements', 'primal', 'Electric Arc', 'Frostbite', 'Ignition', 'Needle Darts', 'Timber', 'Scatter Scree', 'Slashing Gust', 'Spout', choose=True, note='Только в форме яогуая.')

    # Backgrounds
    constellation('Sign Bound', 'occult', [
        ('Дрозд', 1, 'Ghost Sound', ''), ('Фонарщик', 4, 'Light', ''),
        ('Молодожёны', 5, 'Charm', 'day'), ('Мост', 2, 'Environmental Endurance', 'week'),
        ('Дочь', 5, 'Guidance', ''), ('Всадник', 0, 'Marvelous Mount', 'week'),
        ('Патриарх', 0, 'Know the Way', ''), ('Повозка', 2, 'Tailwind', 'week'),
        ('Стая', 1, 'Speak with Animals', 'week'), ('Мать', 4, 'Clear Mind', 'week'),
        ('Звездочёт', 3, 'Sure Strike', 'week'), ('Незнакомец', 5, 'Message', ''),
        ('Последователь', 3, 'Stabilize', ''),
    ])
    constellation('Zodiac Bound', 'divine', [
        ('Подземный дракон', 3, 'Ignition', ''), ('Мечница', 1, 'Gale Blast', ''),
        ('Морской дракон', 2, 'Water Breathing', 'week'), ('Ласточка', 1, 'Jump', 'day'),
        ('Бык', 0, 'Ant Haul', 'day'), ('Дракон-владыка', 5, 'Command', 'day'),
        ('Огр', 0, 'Fear', 'day'), ('Лесной дракон', 4, 'Tangle Vine', ''),
        ('Цветок', 5, 'Dizzying Colors', 'day'), ('Собака', 2, 'Clear Mind', 'week'),
        ('Небесный дракон', 3, 'Bless', 'day'), ('Лучник', 1, 'Sure Strike', 'day'),
    ])
    towns = [
        ('Илсуриан', 'Shield', 'Stabilize'),
        ('Бухта Скопы', 'Message', 'Read Aura'),
        ('Бухта Родерика', 'Forbidding Ward', 'Guidance'),
        ('Сэндпойнт', 'Haunting Hymn', 'Summon Instrument'),
        ('Черепашья Переправа', 'Daze', 'Prestidigitation'),
    ]
    origin('Local Savior', 'divine', *(spell for _, a, b in towns for spell in (a, b)),
           choose=True, towns=[name for name, _, _ in towns])
    origin('Knack for Contraptions', 'arcane', 'Live Wire')
    origin('Blight Survivor', 'primal', 'Cleanse Affliction', level=4, note='Против грибковых недугов +4 к противодействию.', rank='auto')
    origin('Astrological Augur', 'divine', 'Augury', period='week', note='Предсказание на час вперёд.')
    origin('Blessed', 'divine', 'Guidance', note='Или другой дар по решению ведущего.')
    origin('Eclipseborn', 'occult', 'Ill Omen')
    planes = {'План Воздуха': 'Gale Blast', 'План Земли': 'Scatter Scree', 'План Огня': 'Ignition',
              'План Металла': 'Needle Darts', 'План Воды': 'Spout', 'План Дерева': 'Root Reading'}
    assert set(planes) == set(results['origins'][refs['backgrounds', 'Elementally Infused'][0]]['lore'])
    origin('Elementally Infused', 'primal', *planes.values(), choose=True, planes=list(planes))
    origin('Star-Browed', 'occult', 'Revealing Light')
    origin('Harrow-Chosen', 'occult', common=True, rank=0)
    origin('Scion of Slayers', 'divine', 'Vitality Lash', intelligence=True)
    origin('Tyrant Witness', 'divine', 'Vitality Lash')

    # Feats
    feat('Arcane Sense', 'arcane', 'Detect Magic', rank='arcana')
    feat("Axuma's Awakening", 'arcane', rank=0, count=2)
    feat("Axuma's Awakening", 'arcane', rank=1)
    feat("Axuma's Awakening", 'arcane', rank=2)
    feat('Anarchic Arcana', 'divine', 'Acid Grip', 'Blur', 'Gecko Grip', 'Humanoid Form',
         'Illusory Object', 'Laughing Fit', 'Noise Blast', 'Resist Energy', 'See the Unseen',
         'Shatter', 'Shrink', 'Telekinetic Maneuver', rank=2, choose=True, count=2, die=12)
    feat('Skeletal Transformation', 'divine', 'Animal Form', rank=3, ranks=[3, 4, 5],
         note='Скелетный облик животного. Сохраняются черты скелета, не требующие рук или общения.')
    feat('Call of the Green Man', 'primal', 'Plant Form', rank=5, ranks=[5, 6], ranksAt=17)
    feat('Flower Chimera', 'primal', 'Spiritual Guardian', rank=5, ranks=[5, 7], ranksAt=17,
         note='Страж принимает облик духа природы. Поклоняться божеству не обязательно.')
    feat("Kaiju's Footfalls", 'primal', 'Enlarge', uses=2, note='Только на себя. Первое приземление после прыжка за ход может сбить соседей с ног.')
    feat('Thrown Voice', 'primal', 'Ventriloquism', doubleHeritage='Songbird Strix')
    feat('Form of the Beloved Mother', 'occult', 'Animal Form', rank=5,
         note='Только змея. За ещё одно действие можно одновременно создать «Гадюшник» 5-го ранга вокруг себя.')
    feat('Shadow Pact', 'divine', 'Creation', rank=5, uses=0,
         note='При сотворении потеряйте 1 ПЗ. Одновременно существует только один предмет. Яркий свет его разрушает.')
    feat('Azarketi Purification', 'primal', 'Cleanse Cuisine', period='tenMinutes',
         note='Только жидкости. Вместо этого коснитесь существа, чтобы дать на минуту +2 статуса к повторным спасброскам от уже действующих ядов.')
    feat('Studious Magic', 'arcane', rank=0)
    feat('Studious Adept', 'arcane', 'Humanoid Form', 'Mirror Image')
    feat('Advanced Targeting System', 'arcane', 'Sure Strike')
    feat('Form of The Sea', 'primal', 'Elemental Form', note='Только форма водного элементаля.', rank=7)
    feat('Emissary Assistance', 'primal', 'Feet to Fins', 'Water Breathing', rank=3)
    feat('Arcane Eye', 'arcane', 'See the Unseen', period='hour', onlyEnhanced=True)
    feat('Messenger', 'arcane', 'Message', enhancedNote='До пяти целей одновременно.')
    feat('Undead Hunter', 'divine', 'Vitality Lash')
    feat('Undead Hunter', 'arcane', 'Infuse Vitality', note='Только на себя.', rank=3, onlyEnhanced=True)
    feat('Astral Blink', 'arcane', 'Translocate', period='hour',
         enhancedNote='Вместо заклинания можно потратить то же применение на серию коротких перемещений.')
    feat('Axial Recall', 'arcane', 'Interplanar Teleport', period='week', note='На себя, между Осью и Вселенной.', uses=2)
    feat('Infiltration Automaton', 'arcane', 'Silence', note='Только на себя.', enhancedUses=2, enhancedRanks=[2, 4])
    feat('Arcane Camouflage', 'arcane', 'Blur', enhancedUses=2, enhancedNote='Длительность 10 минут.')
    feat('Arcane Camouflage', 'arcane', 'Invisibility', enhancedUses=2, enhancedRanks=[2, 4])
    feat('Overburn', 'arcane', 'Haste', note='Только на себя.', enhancedRanks=[7],
         enhancedNote='Обязательно включите себя в число целей.')
    for rank in (1, 2, 5, 6):
        feat('Core Attunement', 'arcane', rank=rank, lower=rank>1, base=True, onlyEnhanced=rank>2)
    feat('Sequestered Spell', 'arcane divine occult primal', rank=0)
    feat('Nodal Regeneration', 'arcane divine occult primal', 'Regenerate',
         note='На себя. Подавляется холодом. Если не холод снизил ПЗ до 0, можно сотворить реакцией.')
    feat('Grand Metamorphosis', 'arcane divine occult primal', 'Fly', evolution='wings',
         note='Только на себя. Яркий свет на 20 футов, затем ещё 20 футов тусклого света.')
    for form, spell in [('anteater', 'Grim Tendrils'), ('cat-sith', 'Pest Form'),
                        ('cursed-bluebird', 'Ill Omen'), ('dryad', 'Summon Plant or Fungus'),
                        ('faun', 'Fleet Step'), ('gremlin', 'Bane'), ('monarch', 'Spider Sting'),
                        ('unicorn', 'Heal')]:
        feat('Fey Influence', 'primal', spell, fey=form,
             **({'note': 'Только облик кошки.'} if form == 'cat-sith' else {}))
    feat('Fey Ascension', 'primal', 'Slow', fey='anteater')
    feat('Fey Ascension', 'primal', 'Pest Form', fey='cursed-bluebird', rank=4,
         note='Только синяя птица. Цель — вы или один согласный союзник.')
    feat('Fey Ascension', 'primal', 'Charm', 'Sleep', 'Triple Time', fey='faun', uses=1,
         note='Во время сотворения можно сделать Шаг или Перемещение.')
    feat('Fey Ascension', 'primal', 'Mad Monkeys', fey='gremlin')
    feat('Time Mage Dedication','arcane divine occult primal','Time Sense',sourceTradition=True)
    feat('Shadow Power','occult','Shadow Blast',rank='shadow',
         note='Рефлекс или Воля по выбору цели. Базовое испытание.')
    for rank in (1, 2, 3, 4):
        feat('Dracomancer' if rank <= 2 else 'Elite Dracomancer', 'arcane divine occult primal',
             rank=rank, dragon='kobold', requires='Dragonscaled Kobold')
    feat('Draconic Veil', 'arcane divine occult primal', 'Humanoid Form', rank=5, dragon='exemplar',
         note='Продолжительность увеличена до 1 часа.')
    feat('Form of the Dragon', 'arcane divine occult primal', 'Dragon Form', rank=8, dragon='exemplar',
         note='Облик предка. Черта драконьей крови с традицией разрешает любой вид этой традиции.')
    feat('Ascendant Blood', 'arcane divine occult primal', 'Interplanar Teleport', uses=2, period='week',
         dragon='exemplar', note='Только на план предка или оттуда во Вселенную. Планарный ключ не нужен.')
    feat('Call Draconic Ally', 'arcane divine occult primal', 'Summon Dragon', rank='auto', dragon='acolyte',
         note='Только пока вы направляете драконью сущность.')
    feat('Cloud Walk', 'arcane', 'Air Walk', period='hour', note='На себя, только для ходьбы по облакам или туману.')
    for source in ('Shape of the Dragon', 'Shape of the Cloud Dragon'):
        feat(source, 'arcane', 'Dragon Form', rank='disciple', note='Критический успех безоружного Удара в этой форме восстанавливает дыхание.')
    feat('Awakened Magic', 'primal', rank=0)
    feat('Fearsome Form', 'primal', 'Mask of Terror')
    feat('Animal Summoner', 'primal', 'Summon Animal', rank='auto')
    feat('Underwater Volcano', 'primal', 'Volcanic Eruption', note='Только на дне водоёма.')
    feat('Water Conjuration', 'primal', 'Create Water')
    feat('Aboleth Transmutation', 'arcane', 'Feet to Fins', 'Water Breathing')
    feat('Frightful Figment', 'occult', 'Figment')
    feat('Icy Influence', 'primal', 'Frostbite')
    feat('Swamp Gas Form', 'occult', 'Vapor Form', note='Только на себя.')
    feat('Leave no Trace', 'primal', 'Vanishing Tracks')
    feat('Prey Disguise', 'occult', 'Illusory Disguise', note='Только на себя.')
    feat('Mocking Invisibility', 'occult', 'Invisibility', rank=4)
    feat('Terrorize', 'primal', 'Fear', period='hour', rank=3)
    feat('Miraculous Medic', 'primal', 'Breath of Life')
    speaker('Speaker in Training', ['Bless'], ['Fleet Step'], note='Традиция выбирается навсегда.')
    speaker("Speaker's Defense", ['Share Life'], ['Entangling Flora'])
    speaker("Speaker's Defense", ['Status'], ['Environmental Endurance'])
    speaker('Merge with the Source', ['Angel Form', 'Daemon Form', 'Demon Form', 'Devil Form'],
            ['Elemental Form', 'Plant Form'], rank=7)
    feat('Mentor of Legends', 'divine', 'Heroism', note='Дополнительно временные ПЗ в размере половины уровня.')
    feat("Ceremony of Aeon's Guidance", 'divine', 'Augury', 'Calm')
    feat("Ceremony of Aeon's Shield", 'divine', 'Resist Energy', 'Share Life')
    feat('Stonegate', 'divine', 'Magic Passage', rank=7)
    feat("Heroes' Call", 'occult', 'Heroism')
    feat('Stonewalker', 'divine', 'One with Stone')
    feat('Elemental Wrath', 'primal', 'Acid Splash', note='Тип урона выберите по черте.')
    feat('Otherworldly Magic', 'arcane', rank=0)
    feat('Share Thoughts', 'occult', 'Mindlink', note='Только на эльфа или полуэльфа.')
    feat('Touch of the Sea', 'primal', 'Gale Blast', 'Spout', choose=True)
    feat('Wildborn Magic', 'primal', rank=0)
    feat('Otherworldly Acumen', 'arcane divine occult primal', common=True, rank=2,
         note='Смена заклинания за день отдыха.')
    feat('Eyes of the Sea', 'primal', 'Truesight')
    feat('Wildborn Adept', 'primal', 'Light', 'Vitality Lash', 'Tangle Vine')
    feat('Brightness Seeker', 'divine', 'Augury', note='10 минут наблюдения за знамениями.')
    feat('Sense Thoughts', 'occult', 'Mind Reading')
    feat('Auf Fadrim', 'primal', 'Telekinetic Hand', replaces='Fadrim')
    feat('Trickster Fadrim', 'primal', 'Figment', replaces='Fadrim')
    feat('Warrior Fadrim', 'primal', 'Shield', replaces='Fadrim')
    feat("Answer the First World's Call", 'primal', 'Interplanar Teleport', period='week', note='Между Первым миром и Вселенной.', uses=2)
    feat('Dramatic Magic', 'occult', common=True, rank=0)
    feat('Playful Magic', 'occult', 'Enthrall', 'Hypnotize', 'Levitate', choose=True, note='Выбор при сотворении.')
    feat('Neighborly Graces', 'occult', 'Speak with Animals', uses=0)
    feat('Neighborly Graces', 'occult', 'Speak with Plants', 'Speak with Stones', 'Speak With Water', choose=True, note='Выбор при сотворении.')
    feat('Entrancing Magic', 'occult', 'Charm', 'Command', 'Sanctuary', choose=True, note='Выбор при сотворении. Без увеличения длительности и числа целей.', rank='auto')
    feat('Overwhelming Magic', 'occult', 'Calm', 'Laughing Fit', 'Stupefy', choose=True, note='Выбор при сотворении.')
    feat('Shrouded Magic', 'occult', rank=0)
    feat("Shadow's Assault", 'occult', 'Shadow Blast')
    feat('Skirt the Light', 'occult', 'Umbral Journey')
    feat('Shadowy Disguise', 'occult', 'Illusory Disguise')
    feat('Pierce the Light', 'occult', 'Interplanar Teleport', period='week', note='На себя, между Вселенной и Миром теней.', uses=2)
    feat('Aberration Kinship', 'occult', 'Mindlink', note='Только на аберрации.')
    feat('Spew Tentacles', 'occult', 'Black Tentacles')
    feat('Captivating Curiosity', 'occult', 'Enthrall')
    feat('Violent Vines', 'primal', 'Murderous Vine', period='hour')
    feat("Ghoran's Wrath", 'primal', "Nature's Reprisal", period='hour')
    feat("Tree's Ward", 'primal', 'Protector Tree')
    feat('Flower Magic', 'arcane', 'Oaken Resilience', 'One with Plants')
    feat('First World Magic', 'primal', rank=0)
    feat('Cautious Curiosity', 'arcane occult', 'Disguise Magic', 'Silence', rank=2, note='Только на себя.')
    feat('Arboreal Conversationalist', 'primal', 'Speak with Plants', rank=4, uses=2)
    feat('Kijimuna Whistle', 'primal', 'Summon Plant or Fungus', rank=5)
    feat('Homeward Bound', 'primal', 'Interplanar Teleport', period='week', note='Между Первым миром и Вселенной.', uses=2)
    feat('First World Adept', 'primal', 'Invisibility', 'Revealing Light')
    feat('Scarlet Strands', 'primal', 'Web', rank=4)
    feat('Dokkaebi Fire', 'occult', 'Ignition')
    feat('Flames of Vision', 'occult', 'Clairvoyance', uses=2)
    feat('Whispers in the Night', 'occult', 'Darkness', 'Ventriloquism', rank=2)
    feat('Tricky Gremlin', 'occult', 'Invisibility', note='Только на себя.', rank=4, uses=2)
    feat('Walk the Gremlin Road', 'primal', 'Interplanar Teleport', period='week', note='Между Первым миром и Вселенной.', uses=2)
    feat('Fey Illusions', 'primal', 'Illusory Disguise', 'Illusory Object', choose=True, rank='everyTwo')
    feat('Call the Mob!', 'primal', 'Mad Monkeys')
    feat('Fade Away', 'occult', 'Invisibility', 'Disguise Magic', rank=2)
    feat('Unhampered Passage', 'primal', 'Unfettered Movement', note='Только на себя.')
    feat("Azaersi's Roads", 'primal', 'Interplanar Teleport', period='week', note='Между планом Земли и Материальным планом.', uses=2)
    feat('Arcane Tattoos', 'arcane', 'Shield', 'Tangle Vine', 'Daze', 'Electric Arc', 'Ghost Sound', 'Void Warp', 'Sigil', choose=True)
    feat('Dragon Spit', 'arcane', 'Acid Splash', 'Electric Arc', 'Ignition', 'Ray of Frost', choose=True)
    feat('Irriseni Ice-Witch', 'arcane', 'Wall of Ice')
    feat('Shory Aeromancer', 'arcane', 'Fly', note='Только на себя.')
    feat("Iivlar's Boundary Break", 'occult', 'Flicker')
    feat("Jotun's Transposition", 'occult', 'Interplanar Teleport', period='week', note='Только на себя. Ограничения переходов см. в черте.', uses=2)
    feat('Open Mind', 'occult', rank=0)
    feat('Empathic Calm', 'occult', 'Calm', 'Sanctuary', choose=True, rank='auto')
    feat('Unlock Secret', 'occult', rank=1)
    feat('Transcendent Realization', 'occult', lower=True, rank=3)
    feat("Ancestor's Rage", 'occult', 'Animal Form', note='Только форма псовых.', rank=5)
    feat('Impaling Bone', 'occult', 'Impaling Spike', rank=7)
    feat('Distant Cackle', 'occult', 'Ventriloquism')
    feat('Breath Like Honey', 'occult', 'Enthrall', note='30 футов, через обоняние.')
    feat("Grandmother's Wisdom", 'occult', 'Augury', uses=2)
    feat('Kitsune Spell Familiarity', 'divine', 'Daze', 'Forbidding Ward', 'Ghost Sound', choose=True, note='Выбор при ежедневной подготовке.')
    feat('Killing Stone', 'divine', 'Toxic Cloud', note='Нужна звёздная сфера.')
    feat('Kitsune Spell Expertise', 'divine', 'Confusion', 'Death Ward', 'Illusory Scene', choose=True, note='Выбор при ежедневной подготовке.', rank=5)
    feat('Fox Possession', 'divine', 'Possession')
    feat('Kitsune Spell Mysteries', 'divine', 'Bane', 'Illusory Object', 'Sanctuary', choose=True, note='Выбор при ежедневной подготовке.')
    feat('Resplendent Spellhorn', 'arcane', common=True, rank=3)
    feat('Resplendent Spellhorn', 'arcane', common=True, rank=4)
    feat('Evolved Spellhorn', 'arcane', common=True, rank=1)
    feat('Evolved Spellhorn', 'arcane', common=True, rank=2)
    feat('Flourish and Ruin', 'primal', 'Field of Life', 'Tangling Creepers')
    feat('Regrowth', 'primal', 'Regenerate')
    feat('Bark and Tendril', 'primal', 'Entangling Flora', 'Oaken Resilience')
    feat('Kodama Call', 'primal', 'Helpful Wood Spirits', uses=2)
    feat('Sash of the Wind', 'primal', 'Fly', note='Только на себя.')
    feat('Towering Growth', 'primal', 'Enlarge', note='Только на себя.', uses=2)
    feat('Bone Magic', 'occult primal', rank=0)
    feat('Bone Investiture', 'occult primal', 'Dinosaur Form', rank=5, note='Только на себя.')
    feat('Fossil Rider', 'occult primal', 'Mask of Terror', note='Только на себя.')
    feat('Primal Rampage', 'primal', 'Unfettered Movement', 'Mountain Resilience')
    feat('Mooneater', 'primal', 'Eclipse Burst')
    feat('Ancestral Form', 'primal', 'Animal Form', note='Только на себя.', rank=3)
    feat('Bone Caller', 'primal', 'Animal Messenger', 'Marvelous Mount')
    feat('River Adaptation', 'divine', 'Feet to Fins', note='Только на себя.')
    feat('Appraiser’s Eye', 'primal', 'Read Aura')
    feat('Sea Witch', 'primal', 'Aqueous Orb', 'Control Water', rank=5)
    feat("Songs of the Sea's Wrath", 'occult', 'Repulsion', 'Spellwrack')
    feat('Apprentice Sea Witch', 'primal', 'Create Water', 'Hydraulic Push', choose=True)
    feat('Pantheon Magic', 'divine', rank=0)
    feat('Into the Labyrinth', 'occult', 'Quandary')
    feat('Labyrinthine Echoes', 'occult', 'Ventriloquism', upgrade=[7, 2])
    feat('Siphon Torment', 'divine', 'Claim Curse')
    feat('Nagaji Spell Familiarity', 'occult', 'Daze', 'Detect Magic', 'Telekinetic Hand', choose=True, note='Выбор при ежедневной подготовке.')
    feat('Nagaji Spell Expertise', 'occult', 'Flicker', 'Control Water', 'Subconscious Suggestion', choose=True, note='Выбор при ежедневной подготовке.', rank=5)
    feat('Breath of Calamity', 'occult', 'Chain Lightning', rank=7)
    feat('Prismatic Scales', 'occult', 'Prismatic Armor')
    feat('Nagaji Spell Mysteries', 'occult', 'Charm', 'Fleet Step', 'Heal', choose=True, note='Выбор при ежедневной подготовке.')
    feat('Primal Guidance', 'primal', 'Guidance')
    feat('Devastating Beauty', 'primal', 'Mask of Terror')
    feat("Queen's Command", 'primal', 'Summon Fey', rank=5)
    feat('One With the Earth', 'primal', 'One with Plants', requires='Dryad Nymph', uses=2)
    feat('One With the Earth', 'primal', 'One with Stone', requires='Lampad Nymph')
    feat('Awaken the Obake', 'arcane', 'Fear', note='Нужен дух обиженной вещи.', rank=5)
    feat('Impossible Gossip', 'arcane', 'Speak with Stones', note='Разговор с подобиями существ.')
    feat('Restitch', 'arcane', 'Regenerate')
    feat('Cunning Tinker', 'arcane', 'Mending', rank='everyThree')
    feat('No Hands, No Problem', 'arcane occult', 'Telekinetic Hand')
    feat('Wheedle and Jig', 'arcane', 'Enthrall')
    feat('Greater than the Sum', 'primal', 'Enlarge', rank=6)
    feat('Rat Magic', 'primal', 'Animal Messenger')
    feat('Water to Water', 'occult', 'Translocate', uses=2)
    feat('Secrets of the Past', 'occult', 'Hypercognition')
    feat('Awakened Jewel', 'occult', note='Требуется головной самоцвет.', rank=0)
    feat('Light-Bending Jewel', 'occult', 'Invisibility', 'Translocate', choose=True, note='Требуется головной самоцвет.', rank=4)
    feat('Sheltering Jewel', 'occult', 'Vital Beacon', note='Требуется головной самоцвет.', rank=5)
    feat("The Moon Weaver's Art", 'occult', 'Illusory Object', 'Invisible Item', choose=True)
    feat('Ancestral Healer', 'occult', 'Clear Mind', 'Sound Body', choose=True, rank=4)
    feat('Spiritual Echo', 'occult', 'Spirit Sense', 'Status', 'Darkness', 'Creation', 'Blood Vendetta', choose=True, note='По фазе луны в самоцвете.', rank=4)
    feat('None Shall Know', 'occult', 'Veil of Privacy', note='Только на себя.', rank='auto')
    feat('Secret Eyes', 'occult', 'Scouting Eye')
    feat('Dig up Secrets', 'occult', 'Hypercognition')
    feat('Unrivaled Builder', 'primal', 'Creation', note='Нужно столько же материала по весу.', rank=5)
    feat('Necromantic Heir', 'divine', 'Harm', period='hour', rank=6)
    feat('Fey Cantrips', 'primal', 'Figment', 'Light')
    feat('Fey Cantrips', 'primal', 'Detect Magic', requires='Kirakor Sprite')
    feat('Fey Cantrips', 'primal', 'Prestidigitation', requires='Draxie Sprite')
    feat('Invisible Trickster', 'primal', 'Invisibility', period='hour', rank=4)
    feat('Fey Disguise', 'primal', 'Illusory Disguise', rank='everyTwo')
    feat('Fey Magic', 'primal', 'Invisibility', 'Revealing Light')
    feat("Ancestor's Transformation", 'primal', 'Aerial Form', note='Только форма птицы.', rank=5)
    feat('Rokoan Arts', 'primal', 'Speak with Animals', 'Status')
    feat('Splendid Illusion', 'primal', 'Illusory Scene', rank=6)
    feat('False Priest Form', 'primal', 'Divine Lance', 'Haunting Hymn', note='В облике лжежреца.')
    feat('Phantom Orchestra', 'primal', 'Ventriloquism', rank=2)
    feat('Phantom Orchestra', 'primal', 'Figment')
    feat("Mariner's Fire", 'primal', 'Ignition')
    feat("Storm's Lash", 'primal', 'Electric Arc')
    feat('Favor of Heaven', 'divine', 'Spirit Blast')
    feat('Trickster Tengu', 'primal', 'Aerial Form', 'Cursed Metamorphosis', choose=True, rank=7)
    feat('Monkey Spirits', 'primal', 'Mad Monkeys', rank=5)
    feat('Unfettering Prankster', 'divine', 'Unfettered Pack')
    feat('Legendary Size', 'divine', 'Enlarge', 'Shrink')
    feat('Pinch Time', 'arcane', 'Haste', note='Только на себя.')
    feat('Supernatural Charm', 'arcane', 'Charm')
    feat('Kizidhar Magic', 'arcane', 'Entangling Flora', 'One with Plants')
    feat('Springsoul', 'primal arcane', 'Tangle Vine')
    feat('Summon Wood Elemental', 'primal', 'Summon Elemental', note='Только элементаль дерева.', rank=5)
    feat('Summon Fire Elemental', 'primal', 'Summon Elemental', note='Только элементаль огня.', rank=5)
    feat('Summon Earth Elemental', 'primal', 'Summon Elemental', note='Только элементаль земли.', rank=5)
    feat('Summon Air Elemental', 'primal', 'Summon Elemental', note='Только элементаль воздуха.', rank=5)
    feat('Summon Metal Elemental', 'primal', 'Summon Elemental', note='Только элементаль металла.', rank=5)
    feat('Summon Water Elemental', 'primal', 'Summon Elemental', note='Только элементаль воды.', rank=5)
    feat('Wooden Mantle', 'primal', 'Mantle of the Unwavering Heart')
    feat('Animal Magic', 'primal', 'Animal Messenger', 'Calm', 'Speak with Animals', note='Успокоение только для животных.')
    feat("Crone's Cruelty", 'occult', 'Warp Mind')
    feat('Moon May', 'occult', 'Guidance')
    feat('Gift of the Moon', 'primal', 'Moon Frenzy', upgrade=[15, 6], note='С 17-го уровня особые временные ПЗ.')
    feat('Virga May', 'occult', 'Electric Arc')
    feat('Enthralling Allure', 'divine', 'Charm', note='Без увеличения длительности и числа целей.', rank='auto')
    feat('Night Magic', 'divine', 'Animal Form', 'Mist', note='Форма животного — только волк.')
    feat('Symphony of Blood', 'divine', 'Vampiric Exsanguination', rank=7)
    feat("Boneyard's Call", 'divine', 'Interplanar Teleport', period='week', note='Только в Могильник и обратно.', uses=2)
    feat("Catrina's Presence", 'divine', 'Calm', note='На виду должны быть свежие цветы или яркие ленты.', uses=2)
    feat('Duskwalker Magic', 'divine', 'Augury', 'Peaceful Rest')
    feat("Morrigna's Spider Affinity", 'divine', 'Animal Messenger', 'Speak with Animals', 'Gecko Grip')
    feat('Resist Ruin', 'divine', 'False Vitality', rank=5)
    feat("Shoki's Argument", 'divine', 'Vitality Lash')
    feat("Oni's Mask", 'primal', 'Illusory Disguise')
    feat('Efreeti Magic', 'arcane', 'Enlarge', 'Illusory Object', rank=2)
    feat('Inner Fire (Naari)', 'primal arcane', 'Ignition')
    feat('Agathion Magic', 'divine', 'Animal Form', 'Calm')
    feat('Asura Magic', 'divine', 'Blood Vendetta', 'Death Knell')
    feat('Garuda Magic', 'divine', 'Blur', 'See the Unseen')
    feat('Jalmeri Rakshasa Magic', 'divine', 'Dispel Magic', "Reaper's Lantern")
    feat('Qlippoth Magic', 'divine', 'Blur', 'Silence')
    feat('Rakshasa Magic', 'divine', 'Humanoid Form', 'Illusory Creature')
    feat('Velstrac Magic', 'divine', 'Telekinetic Maneuver', 'Web')
    feat('Analyze Information', 'divine', 'Hypercognition')
    feat('Arise, Ye Worthy!', 'divine', 'Breath of Life')
    feat('Devilish Wiles', 'divine', 'Charm')
    feat('Divine Declaration', 'divine', 'Divine Decree')
    feat('Offensive Analysis', 'divine', 'Sure Strike')
    feat('Tranquil Sanctuary', 'divine', 'Sanctuary')
    feat('Celestial Magic', 'divine', 'Clear Mind', 'Everlight', 'Humanoid Form', 'Revealing Light', 'Share Life', 'Sure Footing', choose=True, count=2)
    feat('Fiendish Magic', 'divine', 'Disguise Magic', 'False Vitality', 'Invisibility', 'See the Unseen', 'Shatter', 'Paranoia', choose=True, count=2, rank=2)
    feat('Methodical Magic', 'divine', 'Calm', 'Dispel Magic', 'Lock', 'Mending', 'Shape Wood', 'Translate', choose=True, count=2, rank=2)
    feat('Celestial Mercy', 'divine', 'Cleanse Affliction', rank=4, uses=2)
    feat('Extraplanar Supplication', 'divine', 'Bless', 'Bane', choose=True)
    feat('Slip Sideways', 'divine', 'Translocate', rank=5)
    feat('Truespeech', 'divine', 'Truespeech', note='Только на себя.')
    feat('Shaitan Magic', 'arcane', 'Revealing Light', 'Resist Energy')
    feat('Janni Magic', 'arcane', 'Enlarge', 'Speak with Animals')
    feat('Djinni Magic', 'arcane', 'Gust of Wind', 'Invisibility', rank=2)
    feat('Marid Magic', 'arcane', 'Hydraulic Push', 'Mist', rank=2)
    feat('Shaitan Skin', 'arcane', 'Mountain Resilience', note='Только на себя.', uses=3)
    feat('Stone Form', 'primal', 'Elemental Form', note='Только форма земляного элементаля.', rank=7)
    feat('Replicate', 'occult', 'Illusory Disguise')
    feat('Reflect Foe', 'occult', 'Duplicate Foe', upgrade=[20, 8])
    feat('Janni Hospitality', 'arcane', 'Create Food')
    feat('Janni Hospitality', 'arcane', 'Create Water', uses=2)
    feat('Suli Amir', 'arcane', 'Read Omens', 'Invisibility', rank=4)
    feat('Suli Amir', 'arcane', 'Detect Magic')
    feat('Storm Form', 'primal', 'Elemental Form', note='Только форма воздушного элементаля.', rank=7)
    feat("Dissolution's Sovereignty", 'occult', 'Duplicate Foe')
    feat('Adamantine Mantra', 'primal', 'Blessing of Defiance')
    feat('Transcend the Azimuth', 'primal', 'Cosmic Form', note='Только на себя.')
    feat('Stem the Tide', 'primal', 'Protector Tree', rank='everyTwo')
    feat("Colugo's Traversal", 'primal', 'Gentle Landing', 'Jump', choose=True, upgrade=[9, 3])
    feat('Horn and Bone Incantation', 'primal', 'Animal Form', 'Humanoid Form')
    feat("World-Protector's Hospitality", 'primal', 'Create Food', 'Cleanse Cuisine', rank=2)
    feat('Brilliant Vision', 'occult', 'See the Unseen')
    feat('Animal Soul Siblings', 'primal', 'Speak with Animals')
    feat('Plant Soul Siblings', 'primal', 'Speak with Plants')
    feat('Stone Soul Siblings', 'primal', 'Speak with Stones')
    feat('Boneyard Acquaintance', 'divine', 'Spiritual Guardian', rank=9)
    feat('I Sense Malevolence', 'occult', 'Spirit Sense', rank=6)
    feat('Lingering Echoes', 'occult', 'Talking Corpse', higherDC=True, note='Можно задать четвёртый вопрос. СЛ равна большей из СЛ класса и заклинания.')
    feat('Linguistic Revival', 'occult', 'Truespeech', note='Только на себя.')
    feat("This is What it's Like to Die", 'occult', 'Phantasmagoria')
    feat('This Time, Bring the Body', 'occult', 'Ethereal Jaunt', rank=9)
    feat('Lingering Chill', 'primal', 'Frostbite')
    feat('Glass Skin', 'primal', 'Mountain Resilience', rank=4, upgrade=[18, 6],
         note='Только на себя. Пока действует обсидиановая защита, доступна особая реакция.')
    feat('Fey Life', 'primal', 'Summon Fey', rank=7, upgrade=[18, 8], finalUpgrade=[20, 9])
    return rules
