"""Translate only unambiguous prerequisite clauses from the pinned rules snapshot.

Groups are ANDed, alternatives within a group are ORed. A partially understood
alternative must not turn into a mandatory requirement.
"""
import re
from collections import defaultdict


# A campaign fact has to be declared by the player. Keep it separate from
# conditions inferred from the build and from unrestricted manual notes.
memberships = {
    'pathfinder': ('member of the Pathfinder Society', 'Общество Искателей'),
    'spells': ('member of the Pathfinder Society affiliated with the School of Spells', 'Искатели · школа заклинаний'),
    'scrolls': ('member of the Pathfinder Society affiliated with the School of Scrolls', 'Искатели · школа свитков'),
    'swords': ('member of the Pathfinder Society affiliated with the School of Swords', 'Искатели · школа мечей'),
    'attendant': ('member of the Magaambya of attendant rank', 'Магаамбия · служитель'),
    'conversant': ('member of the Magaambya of conversant rank', 'Магаамбия · сведущий'),
    'lastwall': ('member of the Knights of Lastwall', 'Рыцари Последнего Оплота'),
    'knight': ('member of the Knights of Lastwall of knight rank', 'Последний Оплот · звание рыцаря'),
    'armiger': ('trained by a Hellknight Order', 'Обучение у Адских Рыцарей'),
    'passed': ('passed the Hellknight Test', 'Испытание Адских Рыцарей пройдено'),
    'errant': ("you've refused to take or have failed the Hellknight Test", 'Испытание Адских Рыцарей · отказ или провал'),
    'gardeners': ('Member of the Grey Gardeners', 'Серые Садовники'),
    'mantis': ('member of the Red Mantis assassins', 'Ассасины Красного Богомола'),
    'bellflower': ('member of the Bellflower Network', 'Сеть Колокольчиков'),
    'blades': ('member of the Lion Blades', 'Львиные Клинки'),
    'lions': ('member of the Bright Lions', 'Светлые Львы'),
    'zephyr': ('member of the Zephyr Guard', 'Гвардия Зефира'),
    'wylderhearts': ('member of the Wylderhearts', 'Дикие Сердца'),
    'ulfen': ('member of the Ulfen Guard, trained in Athletics and Intimidation', 'Ульфенская Гвардия'),
    'perfection': ('member of a House of Perfection', 'Дом Совершенства'),
    'lepidstadt': ('attended the University of Lepidstadt', 'Учёба в Университете Лепидштадта'),
    'firebrands': ('second mark member of the Firebrands', 'Смутьяны · вторая метка'),
    'legion': ('member of the Pure Legion', 'Легион Чистоты'),
    'heroGod': ('hero-god accomplishment', 'Достижение бога-героя'),
}


# Match whole clauses. Alternatives within a single observation are one
# fact, while independent steps of the same prerequisite have separate dates.
event_labels = {
    'died': 'Герой уже умирал',
    'axuma': 'Воздействие Колодца Аксума',
    'vampire': 'Вампир выпил кровь героя и убил его',
    'curse': 'Герой подвергался проклятию',
    'ghoul': 'Смерть от лихорадки гуля',
    'zombie': 'После смерти героя оживили как подсушенного зомби',
    'mummy': 'После смерти тело героя мумифицировалось естественно или в ходе ритуала',
    'ghost': 'После смерти герой вернулся привидением',
    'saumen': 'Саумен кар доверился герою и посвятил его в пакт',
    'rend': 'Видел раздирание или опознал в бою существо с этим умением',
    'ferocity': 'Встретил существо, которое сражалось или нанесло урон при 0 ПЗ, либо опознал в бою существо с таким умением',
    'duel': 'Участвовал в экстрасенсорной дуэли',
    'kaStone': 'Сфинкс или живой монолит с этой чертой провёл с героем ритуал камня ка',
    'beastGun': 'На момент посвящения владел чудовищным оружием',
    'hunt': 'В честной охоте убил существо того вида, с которым связано это оружие',
    'electric': 'Видел урон электричеством от безоружного Удара или опознал в бою существо с такой атакой',
    'wereCurse': 'Герой получил проклятие оборотня',
    'gaze': 'Совершал спасбросок против окаменяющего взгляда или аналога либо опознал в бою существо с таким умением',
    'trample': 'Видел топтание или опознал в бою существо с этим умением',
    'roar': 'Стал целью действующего по области слухового умения или опознал существо с таким умением',
    'lichRitual': 'Завершил ритуал превращения в лича',
    'soulCage': 'Создал клетку души',
    'pounce': 'Видел Перемещение и Удар за одно действие или опознал в бою существо с таким умением',
    'regen': 'Отключил регенерацию существа хотя бы на раунд или опознал в бою существо с регенерацией',
    'aldoriName': 'Принял фамилию Алдори',
    'swordpact': 'Поклялся соблюдать пакт меча Алдори',
    'aldoriDuel': 'Победил в поединке на глазах у владыки меча Алдори, используя только меч',
    'forsaken': 'Нарушил пакт меча Алдори или отрёкся от него',
    'heavenTraining': 'Обучение у чемпиона Испытания Неба и Небес',
    'signifer': 'Посвящение сигнифера Адских Рыцарей · прежняя редакция',
    'circusTrick': 'Есть собственный коронный цирковой трюк',
    'guideFriend': 'Подружился с духом-проводником',
    'guideBond': 'Дух-проводник установил связь через «Узы со смертным»',
    'rivethun': 'Ведущий подтвердил статус практикующего Риветуна',
}
campaign_events = {
    'You must have a signature trick': ['circusTrick'],
    'you have befriended a spirit guide and it bonded with you using its Bond with Mortal ability.': ['guideFriend','guideBond'],
    'Rivethun Practitioner': ['rivethun'],
    "Student of Perfection Dedication, or you've trained with a champion of the Challenge of Sky and Heaven": ["heavenTraining"],
    "Hellknight Signifer Dedication": ["signifer"],
    "You have died at least once": ["died"],
    "Exposure to the Well of Axuma": ["axuma"],
    "You were a killed by a vampire drinking your blood.": ["vampire"],
    "You are cursed or have previously been cursed.": ["curse"],
    "You were killed by ghoul fever.": ["ghoul"],
    "You died and were animated as a husk zombie.": ["zombie"],
    "you are dead and were mummified (by natural or ritualistic means)": ["mummy"],
    "You died and returned as a ghost.": ["ghost"],
    "must have earned the trust of a saumen kar who initiates you into the archetype": ["saumen"],
    "you have seen a creature use Rend or have identified a creature that has Rend in combat": ["rend"],
    "you have encountered a creature who has kept fighting or dealt damage after being reduced to 0 Hit Points (such as via death throes or Ferocity) or have identified a creature with such an ability in combat": ["ferocity"],
    "you have been in a psychic duel": ["duel"],
    "a sphinx or living monolith with this feat performs a ritual with you": ["kaStone"],
    "you own a beast gun and have slain the type of creature associated with your beast gun in a fair hunt": ["beastGun", "hunt"],
    "you have seen a creature deal electricity damage with an unarmed Strike or have identified a creature capable of dealing electricity damage with an unarmed Strike in combat": ["electric"],
    "you were not afflicted with the curse of the werecreature": ["wereCurse"],
    "you were afflicted with the curse of the werecreature": ["wereCurse"],
    "you have attempted a saving throw against a creature's petrifying gaze or a similar ability or have identified a creature with such an ability in combat": ["gaze"],
    "you have seen a creature use Trample or have identified a creature with Trample in combat": ["trample"],
    "you have been targeted by a creature's auditory ability that affects an area or have identified a creature with an auditory ability that affects an area": ["roar"],
    "completed ritual to become a lich and crafted a soul cage": ["lichRitual", "soulCage"],
    "you have seen a creature use an ability that lets them Stride and Strike as a single action (such as Pounce) or have identified a creature with such an ability in combat": ["pounce"],
    "you have deactivated a creature's regeneration for at least 1 round or have identified a creature with regeneration in combat": ["regen"],
    "you have taken the last name of Aldori, sworn to the Aldori swordpact, and demonstrated skill at swordplay by winning a duel using only a sword in the presence of an Aldori swordlord.": ["aldoriName", "swordpact", "aldoriDuel"],
    "you have broken or forsaken the Aldori swordpact": ["forsaken"],
}


qualification_rules = {
    'perpetual infusions': 'infusions',
    'Fiendsbane Oath': 'fiendsbane',
    'alignment permitted by the chosen deity': 'benediction',
    'You are not immune to diseases or poisons': 'toxin',
    'draconic exemplar associated with a specific plane (such as a diabolic dragon or empyreal dragon)': 'plane',
    'you have permanent wings (such as from an ancestry or graft)': 'wings',
    'permanent unarmed claw or talon attack (such as one granted by your ancestry or a graft)': 'claws',
    "You have a long prehensile tongue or a tail. At the GM's discretion, similar flexible appendages, such as tentacles, can be used to qualify instead.": 'appendage',
    'trained in Lore about a specific terrain': 'terrain',
    "trained in Belkzen Lore, Orc Lore, Orc Pantheon Lore, or (at the GM's discretion) a related Lore skill": 'orc',
    'expert in Arcana and Crafting, or an ally with expert proficiency in those skills willing to augment you': 'grafter',
    "expert in at least one of your order's favored weapons": 'orderWeapon',
    'able to create or control undead': 'undead',
    'ability to create or control undead': 'undead',
    'ability to permanently create or control undead': 'permanentUndead',
    'Call Companion': 'undeadCall',
    'a mature animal companion or an advanced construct companion': 'united',
    'familiar or nimble or savage animal companion': 'reincarnated',
    'you have a united companion with a specialization': 'specialized',
}


def review_topic(value):
    """Hints for the player, never used to reject a choice."""
    v=value.lower()
    if v in ('healing font','harmful font'):
        return 'исцеляющий источник' if v=='healing font' else 'ранящий источник'
    if 'focus pool' in v or 'focus spell' in v:return 'фокусировку'
    if re.search(r'armor|breastplate|half plate|hellknight plate',v):return 'владение доспехами'
    if re.search(r'were killed|completed ritual|were mummified|previously been cursed|aldori|slain the type|sphinx or living monolith',v):return 'события кампании'
    if re.search(r'deity|worship|faith|religion or philosophy|follower of|holy|alignment|sanctifi|font|laws of mortality',v):
        return 'веру и обеты'
    if re.search(r'companion|familiar|eidolon|animal shape|your entity',v):return 'спутника и его способности'
    if re.search(r'member|affiliation|knight|order of|accomplishment|student of|attended|rank of',v):return 'членство и признание'
    if re.search(r'ethnicity|origin|language|you speak|from kyonin|years old|ilverani|background',v):return 'происхождение героя'
    if re.search(r'spell|cantrip|ability to cast|able to cast|can cast|ritual|lay on hands|magic|domain|bloodline|patron|ki |elemental philosophy',v):
        return 'магию героя'
    if re.search(r'unarmed attack|iruxi armaments|tongue|wings|metal or ceramic body',v):return 'особенности героя'
    if re.search(r'weapon|firearm|sword|your staff|saber|sabre|spear|dagger',v):return 'снаряжение и владения'
    if re.search(r'you (have seen|have attempted|have been|have deactivated|have encountered|have died|were|are dead|died)|exposure to|earned the trust|you.ve|returned|currently',v):
        return 'события кампании'
    if re.search(r'form|heritage|lineage|vision|scent|speed|wings|animal|were|trait|body|fangs|claw',v):
        return 'особенности героя'
    if re.search(r'trained|expert|master|legendary|lore',v):return 'навыки и владения'
    return 'особые условия черты'


def feat_rules(tables, refs, raw, skills, audit=None):
    feats = tables['abilities']
    membership_by_text = {text:key for key,(text,_) in memberships.items()}
    tables['membershipLabels'] = {key:label for key,(_,label) in memberships.items()}
    tables['eventLabels'] = event_labels
    benefits_by_order = {k:tier for _,lesser,greater in tables['hellOrders'].values()
                         for k,tier in [(lesser,'lesser'),(greater,'greater')]}
    heritages = {en.lower():key for key,(_,en,*_) in tables['heritages'].items()}
    # Keep Tian-Uae and Tian-Yae distinct, as written in the two Shory feats.
    # Each entry represents one complete clause, including its alternatives.
    profile = {
        'at least 100 years old': ['century'],
        'Tian-Dan ethnicity': ['ethnicity','tianDan'],
        'Nidalese ethnicity': ['ethnicity','nidalese'],
        'Bonuwat ethnicity': ['ethnicity','bonuwat'],
        'Garundi, Mauxi, or Tian-Uae ethnicity': ['ethnicity','garundi','mauxi','tianUae'],
        'Garundi, Mauxi, or Tian-Yae ethnicity': ['ethnicity','garundi','mauxi','tianYae'],
        'Jadwiga ethnicity': ['ethnicity','jadwiga'],
        'you are an Ilverani elf': ['elf','ilverani'],
        'dokkaebi goblin heritage or Tian Xia origin': ['homeland','tianXia',heritages['dokkaebi goblin']],
        'bakuwa lizardfolk heritage or Tian Xia origin': ['homeland','tianXia',heritages['bakuwa lizardfolk']],
        "you're from Kyonin": ['homeland','kyonin'],
        'You speak Muan': ['languages','muan'],
        'Ancient Osiriani and Sphinx languages': ['languages','ancient-osiriani','sphinx'],
        'Erutaki or Jotun language': ['eitherLanguage','erutaki','jotun'],
        'You speak at least three languages.': ['languageCount',3],
        'Bright Lion Background': ['access',refs['backgrounds','Bright Lion'][0]],
    }
    def ancestry_rule(text, level):
        words=' '.join(text.lower().split()).rstrip('.')
        if words.startswith('yaksha heritage with an edict that requires you to confront'):
            return {'heritages':[heritages['deny the firstborn pursuit'],heritages["deny the traitor's rebirth"]]}
        if words=='ardande trait, plant trait, or wood trait':return {'plant':True}
        if words=='envenom':return {'ancestry':'vishkanya'}
        if words=='swimming animal heritage, aquatic':
            return {'heritages':[heritages['swimming animal']],'aquatic':True}
        if words.startswith('any heritage except '):
            short=words.removeprefix('any heritage except ')
            choices=[key for name,key in heritages.items() if name==short or name.startswith(short+' ')]
            if len(choices)==1:return {'exceptHeritage':choices[0]}
            return
        if words=='you have a versatile heritage':return {'versatile':True}
        if words=='low-light vision' and level==1:return {'lowLight':True}
        sizes={'tiny size':['Крошечный'],'medium size':['Средний'],'medium or small size':['Средний','Небольшой']}
        if words in sizes:return {'sizes':sizes[words]}
        # A shared suffix applies only to a short option in an explicit
        # heritage list (e.g. "dryad or lampad nymph heritage").
        parts=re.split(r', (?:or )?| or ',words)
        if len(parts)>1 and ' or ' not in words:return
        suffix=parts[-1].removesuffix(' heritage').partition(' ')[2] if words.endswith(' heritage') else ''
        options=[]
        for part in parts:
            name=part.removesuffix(' heritage')
            key=heritages.get(name)
            if not key and suffix and ' ' not in part:key=heritages.get(part+' '+suffix)
            if key:options.append(['heritage',key])
            elif level>1 and (feat:=single(part.removesuffix(' skill feat'),None)) and feat[0]=='feat':
                options.append(feat)
            else:return
        if all(kind=='heritage' for kind,_ in options):return {'heritages':[key for _,key in options]}
        if any(kind=='heritage' for kind,_ in options):return {'groups':[options]}
    names = defaultdict(set)
    labels = {}
    for (pack, name), (key, label) in refs.items():
        if pack == 'feats-srd' and key in feats:
            names[name.lower()].add(key)
        if pack == 'classfeatures':
            labels[key] = name.lower()
    paths = defaultdict(dict)
    primary = {}
    for tag, entries in tables['paths'].items():
        job, _, suffix = tag.partition('-')
        for key, name, en, _, grants, *_ in entries:
            title = en.lower()
            paths[job][title] = [key, name]
            paths[job][title+' '+suffix.replace('-', ' ')] = [key, name]
            for ref,_ in grants:
                if ref in feats and feats[ref][2]=='Посвящение':
                    assert feats[ref][1]==2 and ref not in primary
                    primary[ref]=[key,name,title]
    prof = {'perception':'perception','will':'will','reflex':'reflex','fortitude':'fortitude',
            'unarmed attacks':'unarmed','light armor':'light','medium armor':'medium',
            'heavy armor':'heavy','unarmored defense':'unarmored','martial weapons':'martial',
            'all martial weapons':'martial','simple weapons':'simple'}
    ranks = ['','trained','expert','master','legendary']
    stats = 'strength dexterity constitution intelligence wisdom charisma'.split()

    # Base backgrounds and newer packs sometimes name the same Lore differently.
    lore_names = {
        'legal lore':['Право','Юридические знания'],
        'warfare lore':['Военное дело','Знания военного дела'],
        'games lore':['Игры','Игровые знания'],
        'gambling lore':['Азартные игры','Знания азартных игр'],
        'herbalism lore':['Травничество','Знания травничества'],
        'hero-god lore':['Боги-герои','Знания богов-героев'],
        'legendary beast lore':['Легендарные чудовища','Знания легендарных чудовищ'],
        'zevgavizeb lore':['Зевгавизеб','Знания Зевгавизеба'],
        'alcohol lore':['Алкоголь','Знания алкоголя'],
        'astrology lore':['Астрология','Знания астрологии'],
        'cave worm lore':['Пещерные черви','Знания пещерных червей'],
        'cooking lore':['Кулинария','Знания кулинарии'],
        'curse lore':['Проклятия','Знания проклятий'],
        'demon lore':['Демоны','Знания демонов'],
        'devil lore':['Дьяволы','Знания дьяволов'],
        'driving lore':['Вождение','Знания вождения'],
        'elven lore':['Эльфы','Знания эльфов','Эльфийские знания'],
        'engineering lore':['Инженерия','Инженерные знания'],
        'fey lore':['Феи','Знания фей','Знание о феях'],
        'hellknight lore':['Адские Рыцари','Знания Адских Рыцарей'],
        'mercantile lore':['Торговля','Коммерческие знания'],
        'sailing lore':['Мореплавание','Мореходные знания'],
        'theater lore':['Театр','Театральные знания'],
        'tian xia lore':['Тянь Ся','Знания Тянь Ся'],
        'undead lore':['Нежить','Знания нежити'],
        'underworld lore':['Преступный мир','Знания преступного мира'],
    }

    def skill(atom, minimum):
        atom = atom.removesuffix(' saves')
        if atom in skills:
            return ['skill',skills[atom],minimum]
        if atom in prof:
            return ['prof',prof[atom],minimum]
        if atom in ['lore','a lore skill','any lore skill']:
            return ['lore',minimum]
        if atom in lore_names:
            return ['namedLore',lore_names[atom],minimum]
        if atom == 'at least one skill':
            return ['any',minimum]
        if atom in ('a skill with the recall knowledge action','a recall knowledge skill','a skill used to recall knowledge'):
            return ['recall',minimum]

    def single(v, job):
        v=v.removesuffix(' skill feat')
        match = re.fullmatch(r'(\w+) \+(\d)',v)
        if match and match[1] in stats:
            return ['stat',stats.index(match[1]),int(match[2])]
        if len(names.get(v,()))==1:
            return ['feat',next(iter(names[v]))]
        if job:
            if v in paths[job]:
                return ['path',*paths[job][v]]
            for _,key,label,*_ in tables['jobs'][job]['gains']:
                if labels.get(key)==v:
                    return ['feature',key,label]

    # Only use a shared suffix when all options are known in the same list.
    def ranked(body,rank):
        if ' and ' in body and ' or ' in body:
            return
        parts=re.split(r', (?:or |and )?| or | and ',body)
        if len(parts)>1 and not (' or ' in body or ' and ' in body):return
        if parts[-1].endswith(' armor'):
            parts=[p+' armor' if p in ('light','medium','heavy') else p for p in parts]
        atoms=[skill(p,rank) for p in parts]
        if all(atoms):return [atoms] if ' or ' in body else [[a] for a in atoms]

    def feat(name):
        key=refs['feats-srd',name][0]
        assert key in feats
        return ['feat',key]

    def path(job,title):
        return ['path',*paths[job][title]]

    # Keep the canonical IDs for both the form and the rule that reads it.
    choices=tables['featureOptions']={
        'blessing':[refs['classfeatures',name] for name in ('Blessed Armament','Blessed Shield','Blessed Swiftness')],
        'epithet':[refs['classfeatures',name] for name in (
            'Born of the Bones of the Earth','Dancer in the Seasons','Of Verse Unbroken','Peerless under Heaven',
            "Plunderer of the Hive's Riches",'Restless as the Tide',"Trespasser In Death's Realm",'Whose Cry is Thunder')],
    }
    choice_names={labels[key]:[kind,key,label] for kind,items in choices.items() for key,label in items}
    for name,title in [('Warrior of Legend Dedication','Warrior of Legend'),('Seneschal Witch Dedication','Seneschal')]:
        primary[feat(name)[1]]=[*refs['classfeatures',title],name.removesuffix(' Dedication').lower()]
    # These three archetypes modify a qualifying caster's first-level feature.
    # The dedication spends the next class slot and cannot grant its own prerequisite.
    variants=tables['castingVariants']={}
    # These feats teach rituals. References to a bonus on a ritual check,
    # secondary casting or a story event do not establish primary casting.
    tables['ritualTeachers']=[feat(name)[1] for name in (
        'Awaken Others','Skeleton Commander','Witness of Earth','Craft Runewell',
        'Rites of Liberation','Ghost-Path Epiphany',"The Bitter Scholar's Promotion",
        'The Immortal Attains the Summit','Read the Land','Harrow Ritualist',
        'Harrower Dedication','Macabre Virtuoso','Ritualist Dedication','Patron Reborn',
        'Feast Planner','Siege Ritualist','Undead Creator','Thaumaturgic Ritualist')]
    magic_checks={
        'a bloodline that corresponds with a creature trait':'bloodTrait',
        'a bloodline based on a specific type of creature':'bloodType',
        'able to cast at least one necromancy spell':'necromancy',
        'necromancer initial school spell or death initial domain spell':'initialSpell',
        'ability to cast a ritual':'ritual',
    }
    for archetype,title,kind in [('Flexible Spellcaster','Flexible Spell Preparation','prepared'),
                            ('Wellspring Mage','Wellspring Magic','spontaneous'),
                            ('Elementalist','Elemental Magic','elemental')]:
        variants[feat(archetype+' Dedication')[1]]=list(refs['classfeatures',title])
        magic_checks[title.lower()]=kind

    def matching(label,n,*traits):
        # Archetype cards store the dedication in place of the trait list.
        ids=[k for k,s in raw.items() if set(traits).issubset(s['traits']['value'])]
        assert len(ids)>=n
        return ['count',ids,n,label]

    def tradition(v):
        match=re.fullmatch(r'(master|legendary) in arcana or religion, depending on your chosen tradition',v)
        if match:return ['traditionSkill','bloodrager',ranks.index(match[1])]
        match=re.fullmatch(r'bloodline (?:that|the) grants (.+) spells|(.+) patron',v)
        if match:
            choices=(match[1] or match[2]).split(' or ')
            if set(choices)<=set(('arcane','divine','occult','primal')):
                return ['tradition','sorcerer' if match[1] else 'witch',choices]
        match=re.fullmatch(r'(master|legendary) in (?:the skill associated with your (eidolon|patron)\'s tradition|arcana, nature, occultism, or religion,? depending on bloodline)',v)
        if match:
            job={'eidolon':'summoner','patron':'witch',None:'sorcerer'}[match[2]]
            return ['traditionSkill',job,ranks.index(match[1])]

    patrons={d['en'].lower():key for key,d in tables['deities'].items()}
    # Legacy alignment and the old school of necromancy are never inferred
    # from sanctification or a modern wizard curriculum.
    legacy={
        'good alignment':'good','any good alignment':'good','evil alignment':'evil','any non-evil alignment':'nonEvil',
        'you follow a good-aligned deity':'goodDeity','you worship a good-aligned deity':'goodDeity',
        'you follow a good-aligned deity or patron':'goodPatron',
        'cleric with a negative font, oracle of bones, or necromancer wizard':'necromancy',
    }
    def faith(v):
        if v=='follower of a specific religion or philosophy':return ['deity','belief']
        if v=='follower of a specific religion':return ['deity','religion']
        if v=='you follow the laws of mortality':return ['deity','mortality']
        if v=='you have a fiendish patron deity':return ['deity','fiend']
        if v=='worships pharasma or a psychopomp usher':return ['deity','usher']
        if v=='deity with a simple or unarmed attack favored weapon':return ['favored','simple']
        if v=="trained with your deity's favored weapon":return ['favored','rank',1]
        if v=="expert in your deity's favoured weapon":return ['favored','rank',2]
        if v in ('you follow a deity','worshipper of a specific deity'):return ['deity','any']
        if v=="can't have a patron deity":return ['deity','none']
        if v=='not a worshipper of walkena':return ['deity','except',patrons['walkena']]
        match=re.fullmatch(r'(?:worshipper of|you worship|deity is) (.+)',v)
        if match:
            names=match[1].split(' or ')
            if all(n in patrons for n in names):return ['deity','named',[patrons[n] for n in names]]
        if v in ('deity who grants heal divine font','worship a deity with a divine font that grants heal'):return ['deity','heal']
        if v=='deity who grants harm divine font':return ['deity','harm']
        if v=='must worship a deity that lists "holy" or "unholy" in their sanctification':return ['deity','sanctify']
        if v=="master in religion or your deity's divine skill":return ['divineSkill',3]
        if v in ('holy or unholy trait','holy or unholy'):return ['sanctified','any']
        if v=='you are not sanctified with the holy or unholy trait':return ['sanctified','none']
        if v in ('holy','unholy','you are unholy'):return ['sanctified',v.split()[-1]]
        if v in ("you aren't holy",'you are not holy','you do not have the holy trait'):return ['sanctified','notHoly']
        if v=="you aren't unholy":return ['sanctified','notUnholy']

    partners={
        'an animal companion':'animal','animal companion':'animal','a familiar':'familiar','familiar':'familiar',
        'you have a familiar':'familiar','construct companion':'construct','horse animal companion':'horse',
        'animal companion that\'s large or greater':'large','animal companion with an agile or finesse unarmed attack':'agile',
        'animal companion with a claw, fist, pincer, or talon unarmed attack':'claw',
        'animal companion with a foot, hoof, or talon unarmed attack':'foot',
        'animal companion with a jaws or fangs unarmed attack':'jaws',
        'animal companion with antlers, head, or horn unarmed attack':'horn',
        'animal companion with a tail unarmed attack':'tail',
    }
    # Legacy prerequisites still use the former names. Follow the spell
    # linked by each feat's description (including legacy Black Tentacles).
    aliases={'dancing lights':'Light','mage hand':'Telekinetic Hand','floating disk':'Carryall',
             'obscuring mist':'Mist','vampiric touch':'Vampiric Feast','cloudkill':'Toxic Cloud',
             'animate dead':'Summon Undead'}
    spell_ids={name.lower():entry[0] for (pack,name),entry in refs.items() if pack=='spells-srd'}
    spell_ids.update({name:spell_ids[target.lower()] for name,target in aliases.items()})
    def spell(name,*source):
        return ['spell',spell_ids[name],*source]

    def spell_condition(v):
        if v=='can cast 3rd rank spells':return [[['spellSlots',3]]]
        if v=='able to cast animate dead with a spell slot':return [[spell('animate dead','slot')]]
        if v=='dispel magic in your spell repertoire':return [[spell('dispel magic','repertoire')]]
        if v=='shory aeromancer or ability to cast fly':return [[feat('Shory Aeromancer'),spell('fly')]]
        if v=='ability to cast at least one polymorph spell':return [[['spellTrait',['polymorph']]]]
        if m:=re.fullmatch(r'(?:ability to cast |can cast )?at least one spell with the (darkness|vitality|air, cold, earth, fire, plant, or water) trait',v):
            return [[['spellTrait',m[1].replace('or ','').split(', ')]]]
        if m:=re.fullmatch(r'(air|earth|fire|water|wood|metal) is in your elemental philosophy',v):
            return [[['element',m[1]]]]
        if m:=re.fullmatch(r'(?:ability to cast|you can cast) (?:the )?([a-z ]+?)(?: cantrip)?',v):
            groups=[part.split(' or ') for part in m[1].split(' and ')]
            if all(n in spell_ids for group in groups for n in group):
                return [[spell(n) for n in group] for group in groups]

    equipment={
        'trained in clan daggers':('clan',1),
        'trained in sawtooth sabers':('saber',1),
        'trained in sawtooth sabres':('saber',1),
        'trained in butterfly swords':('butterfly',1),
        'trained in the weapon you chose for unconventional weaponry':('unconventional',1),
        'trained in at least one type of weapon in the bow or firearm groups':('bowGun',1),
        'trained in at least one type of one-handed firearm':('pistol',1),
        'trained in martial firearms':('martialGun',1),
        'expert in at least one weapon from the bow or crossbow weapon group':('archer',2),
        'expert with at least one type of firearm':('firearm',2),
        'trained with at least one of the following weapons: staff, bo staff, halfling sling staff, or any weapon in the spear or polearm group (referred to in this archetype as "your staff")':('staff',1),
        'expert proficiency in your staff':('staff',2),
        'expert proficiency in a spear or polearm':('polearm',2),
        'master proficiency in a weapon':('any',3),
    }
    special={
        'trained in hellknight plate':['prof','hellPlate',1],
        'trained in hellknight breastplate':['prof','hellBreast',1],
        'expert in hellknight half plate or hellknight plate':['prof','hellPlate',2],
        'initial deed that allows you to interact to draw a weapon':['class','gunslinger'],
        'eclectic sword training':feat('Tengu Weapon Familiarity'),
        'a feat granting access to all weapons with an ancestry trait (such as elf or orc)':['ancestryWeapons'],
        "you don't have an animal companion, construct companion, or other companion that functions similarly":['partner','captain'],
        'dragon companion with the mount special ability':['partner','mountDragon'],
        'dragon companion with a support benefit that includes damage':['partner','supportDragon'],
        'animal companion with wings':['partner','wings'],
        'your animal shape grants an antler, horn, or tusk unarmed attack':['shape','horn'],
        'your animal shape grants a fangs or jaws unarmed attack':['shape','jaws'],
        'your animal shape grants a claw unarmed attack':['shape','claw'],
        'your animal shape is not small':['shape','size'],
        'your animal shape has a fly speed':['shape','fly'],
        'your animal shape has a land speed only':['shape','land'],
        'your animal shape has a swim speed':['shape','swim'],
        'your entity is a demon':['entity','demon'],
        'your entity is an aberration or outer entity':['entity','outer'],
        'your entity is a fey':['entity','fey'],
    }
    bloodlines={
        'celestial':['Angelkin','Lawbringer','Musetouched','Emberkin','Idyllkin','Plumekith'],
        'fiend':['Grimspawn','Pitborn','Hellspawn','Beastbrood','Riftmarked','Shackleborn','Faultspawn'],
        'vampire':['Cel Rau','Straveika','Svetocher'],
    }
    bloodlines['maelstrom']=bloodlines['fiend']+['Proteankin']
    body_conditions={
        'you have a swim speed':['speed','swim',1],
        "you don't have a swim speed":['speed','swim',0],
        'fly speed of at least 20 feet':['speed','fly',20],
        'darkvision':['sense','darkvision'],
        'tailless alternate form':['form','tailless'],
        'fox alternate form':['form','fox'],
        'change shape with a fox alternate form':['form','fox'],
        'you have a metal or ceramic body':['body','solid'],
        'nagaji venomous spit unarmed attack':['body','spit'],
        'you possess a strike from a nagaji heritage or ancestry feat that deals poison damage':['body','spit'],
        'unarmed attack with your tail':['body','tail'],
        'unarmed attack with your tongue':['body','tongue'],
        'ability to communicate with some type of animals (such as bats or arthropods)':['body','speech'],
        'animal empathy or the ability to speak with a type of animal':['body','speech'],
        'wholeness of body':feat('Harmonize Self'),
    }
    special.update({
        'awakened mind':['ancestryFeature',*refs['ancestryfeatures','Awakened Mind']],
        'hatchling flight':feat('Winglet Flight'),
        'ability to select ancestry feats from multiple ancestries':['multiAncestry'],
        'beastkin':['heritage',heritages['beastkin']],
        'living hair':['witchAttack','hair'],
        'one or more diacritic runes':['diacritic'],
        'an implement that grants a reaction':['implementReaction'],
        'efficient alchemy':feat('Efficient Alchemy (Alchemist)'),
        "you can't already use the rage action":['noRage'],
        'living creature':['living',[feat(n+' Dedication')[1] for n in ('Vampire','Ghoul','Zombie','Mummy','Ghost')]],
        'courageous anthem':spell('courageous anthem'),
    })
    for name in ['Inner Upheaval','Touch of the Void','Shields of the Spirit']:
        special[name.lower()]=['focusSpell',refs['spells-srd',name][0]]
    aura=[k for k,s in raw.items() if {'stance','impulse'}<=set(s['traits']['value']) and
          ('kinetic aura' in s['description']['value'].lower() or k==feat('Drowning Mist')[1])]
    special['one or more stance impulses that affect your kinetic aura']=['count',aura,1,'Стойки-импульсы, меняющие кинетическую ауру']
    def parse(text,job,kind,key):
        v = ' '.join(text.lower().split()).strip('.')
        if v=="can't be an aberration, undead, or unholy":
            return [[['notAberration']],[['living',special['living creature'][1]+[feat('Lich Dedication')[1]]]],[['sanctified','notUnholy']]]
        parts=v.split(' or ')
        if all(x in choice_names for x in parts):return [[choice_names[x] for x in parts]]
        if v in ('mortal weakness','mortal weakness or personal antithesis'):
            return [[single('exploit vulnerability','thaumaturge')]]
        if v=="champion's reaction":return [[['class','champion'],feat("Champion's Reaction")]]
        if v=='blessing of the devoted':return [[single(v,'champion'),feat('Devout Blessing')]]
        if v=='advanced alchemy':
            return [[['class','alchemist'],feat('Advanced Alchemy'),feat('Herbalist Dedication'),
                     feat('Poisoner Dedication'),feat('Morning Side Dishes'),feat('Munitions Crafter')]]
        if v.startswith("champion's reaction that grants an ally resistance"):return [[['cause','resistance']]]
        if v.startswith("champion's reaction that grants extra damage"):return [[['cause','damage']]]
        if v.startswith('blessed counterstrike feat or retributive strike reaction,'):
            return [[feat('Blessed Counterstrike'),path('champion','justice')],[['cause','resistance']]]
        if v.startswith('an instinct that allows you to change your additional damage'):
            return [[['class','barbarian'],feat('Instinct Ability')],
                    [path('barbarian',name+' instinct') for name in ('dragon','decay','elemental','spirit')]]
        if v=='embodiment of balance or cleric':return [[feat('Embodiment of the Balance'),['class','cleric']]]
        if v=="bomber's field discovery, directional bombs, or expanded splash":
            return [[['bomberDiscovery'],feat('Directional Bombs'),feat('Expanded Splash')]]
        if v=='drain bonded item':return [[single('arcane bond','wizard'),feat('Spellshield')]]
        if v in body_conditions:return [[body_conditions[v]]]
        if v in ('werebear','werebat','wereboar','werecrocodile','weremoose','wererat','wereshark','weretiger','werewolf'):
            return [[['shape',v]]]
        if v in ('expert in any kind of weapon or unarmed attack','expert in any kind of weapon or unarmed attacks'):
            return [[['weapon','any',2],['prof','unarmed',2]]]
        if v=='acute scent or scent':return [[feat('Acute Scent'),['sense','scent']]]
        if v=='low-light vision or scent':return [[['sense','lowLight'],['sense','scent']]]
        if v=='quillcoat shisk or quill unarmed attack':return [[['heritage',heritages['quillcoat shisk']],['body','quill']]]
        if m:=re.fullmatch(r'(claw|fangs|jaws|tusks) unarmed attack',v):
            return [[['body','tusk' if m[1]=='tusks' else m[1]]]]
        if m:=re.fullmatch(r'iruxi armaments \((fangs|tail|claws)\)',v):
            return [[['iruxi','claw' if m[1]=='claws' else m[1]]]]
        if v.startswith('arctic elf, cavern elf, desert elf, woodland elf, or any other elf heritage based on adapting'):
            return [[['heritage',heritages[n+' elf']] for n in ('arctic','cavern','desert','woodland','aquatic')]]
        if v.startswith('cel rau, straveika, svetocher, or another lineage from a vampire'):
            return [[feat(n) for n in bloodlines['vampire']]]
        if 'another lineage feat associated with' in v and v.endswith(('celestials','fiends','fiends or the maelstrom')):
            group='celestial' if v.endswith('celestials') else 'fiend' if v.endswith('fiends') else 'maelstrom'
            return [[feat(n) for n in bloodlines[group]]]
        if v in equipment:return [[['weapon',*equipment[v]]]]
        if v in special:return [[special[v]]]
        if v=='trained in deception and at least one firearm':return [[skill('deception',1)],[['weapon','firearm',1]]]
        if atom:=faith(v):return [[atom]]
        if v in partners:return [[['partner',partners[v]]]]
        if v=='your eidolon has an unarmed attack with the shove or trip trait':return [[['partner','eidolon']]]
        if v=='you have multiple animal companions' or v=='call companion' and feats[key][3]==feats[feat('Beastmaster Dedication')[1]][3]:
            if key==feat('Lead the Pack')[1]:return [[['pack','mature']]]
            return [[['pack']]]
        if v in ('an animal companion or familiar','animal companion or familiar'):
            return [[['partner','animal'],['partner','familiar']]]
        if v=='animal companion, pet, or bonded animal':
            return [[['partner','animal'],feat('Pet'),feat('Bonded Animal')]]
        if v=='mature animal companion':
            if job in ('druid','ranger'):return [[feat('Mature Animal Companion ('+job.title()+')')]]
            return [[['partner','mature']]]
        if v=='incredible companion':
            if job in ('druid','ranger'):return [[feat('Incredible Companion ('+job.title()+')')]]
            if job=='inventor':return [[feat('Incredible Construct Companion')]]
            return [[['partner','incredible']]]
        if v=='charisma +2 or ability to cast spells from spell slots':
            return [[['stat',5,2],['spellSlots']]]
        if v in ('ability to cast spells from spell slots','able to cast spells using spell slots'):
            return [[['spellSlots']]]
        if v in ('you have a spellcasting class feature','spellcasting class feature'):
            return [[['castingFeature']]]
        if v=='you have a spellcasting class feature with the divine or primal tradition':
            return [[['castingFeature',['divine','primal']]]]
        if v=='ability to cast 6th-rank or higher spells from spell slots':return [[['spellSlots',6]]]
        if v=='master in spell attack rolls and spell dcs':return [[['spellRank',3]]]
        if v=='curriculum spells':return [[['curriculum']]]
        if v=='focus pool':return [[['focusPool']]]
        if v=='ability to cast focus spells':return [[['focusSpell']]]
        if v=='one or more domain spells':return [[['domainSpell']]]
        if v=='warden spells':return [[['focusClass','ranger']]]
        if v=='ki spells':return [[['focusClass','monk']]]
        for condition,spell in [('animal feature warden spell','Animal Feature'),('tempest surge order spell','Tempest Surge'),
                                ('dimensional assault focus spell','Dimensional Assault')]:
            if v==condition:return [[['focusSpell',refs['spells-srd',spell][0]]]]
        if v in ('ability to cast spells','able to cast spells',"you're able to cast spells"):
            return [[['casts']]]
        if v in ('ability to cast divine spells','divine spells'):return [[['casts',['divine']]]]
        if v=='wis +2 or ability to cast divine spells':return [[['stat',4,2],['casts',['divine']]]]
        if v=='budding speaker centaur heritage or the ability to cast a divine or primal spell':
            return [[['heritage',heritages['budding speaker centaur']],['casts',['divine','primal']]]]
        if v=='spell repertoire or ability to prepare spells':return [[['repertoire']]]
        if v=='spellbook':return [[['spellbook']]]
        if groups:=spell_condition(v):return groups
        if v=='at least one primal innate spell':return [[['innate',None,['primal']]]]
        if v=='at least one innate spell gained from an elf ancestry feat':return [[['innate','elf']]]
        if v=='at least one arcane or occult innate spell gained from a gnome heritage or gnome ancestry feat':
            return [[['innate','gnome',['arcane','occult']]]]
        if v=='kijimuna gnome heritage or at least one primal innate spell from a gnome heritage or feat':
            return [[['heritage',heritages['kijimuna gnome']],['innate','gnome',['primal']]]]
        if m:=re.fullmatch(r'at least one innate spell from a (kitsune|nagaji) heritage or ancestry feat',v):
            return [[['innate',m[1]]]]
        if m:=re.fullmatch(r'at least one innate spell from a (gnome|kashrishi) heritage or ancestry feat that shares a tradition with at least one of your focus spells',v):
            return [[['innate',m[1],'focus']]]
        if v in ('lay on hands','devotion spell (lay on hands)'):
            return [[['layOnHands']]]
        if v in ('dragon breath sorcerer bloodline spell','dragon wings sorcerer bloodline spell'):
            breath = v.startswith('dragon breath')
            grant = 'Breath of the Dragon (Dragon Disciple)' if breath else 'Wings of the Dragon'
            tier = 'Advanced Bloodline' if breath else 'Greater Bloodline'
            spell = 'Dragon Breath' if breath else 'Dragon Wings'
            return [[['dragonFocus',feat(grant)[1],feat(tier)[1],refs['spells-srd',spell][0]]]]
        if v.endswith(' affiliation'):
            branches=['cascade bearers','emerald boughs','rain scribes','tempest-sun mages','uzunjati']
            branch=v[:-12].replace('-scribes',' scribes')
            if branch in branches:return [[['affiliation',str(branches.index(branch))]]]
        if atom:=tradition(v):return [[atom]]
        if kind=='Архетип':
            # Some packs share "Dedication" across all options, or omit it.
            source,_,extra=v.partition(', trained in ')
            if source in ('celebrity archetype','celebrity or dandy') or source.endswith(' dedication'):
                options=re.split(r', (?:or )?| or ',source.removesuffix(' archetype'))
                atoms=[single(x.removesuffix(' dedication')+' dedication',None) for x in options]
                if all(a and feats[a[1]][2]=='Посвящение' for a in atoms) and (len(options)==1 or ' or ' in source):
                    if not extra:return [atoms]
                    if extra in skills:return [atoms,[skill(extra,1)]]
        match=re.fullmatch(r'([a-z, ]+ or [a-z]+) \+(\d)',v)
        if match:
            parts=re.split(r', (?:or )?| or ',match[1])
            if all(x in stats for x in parts):
                return [[['stat',stats.index(x),int(match[2])] for x in parts]]
        if v=='expert in at least one saving throw':
            return [[skill(s,2) for s in ('will','reflex','fortitude')]]
        if v in ('healing font','harmful font','harmful font or healing font','deity that allows clerics to have both fonts'):
            return [[['font',{'healing font':'heal','harmful font':'harm','harmful font or healing font':'any'}.get(v,'both')]]]
        if v in ('trained in at least one skill to decipher writing','master in a decipher writing skill'):
            return [[skill(s,1 if v.startswith('trained') else 3) for s in ('arcana','occultism','religion','society')]]
        if v=='trained in martial weapons and either diplomacy or intimidation':
            return [[skill('martial weapons',1)],[skill('diplomacy',1),skill('intimidation',1)]]
        if v=='trained in diplomacy as well as either arcana, nature occultism, or religion':
            return [[skill('diplomacy',1)],*ranked('arcana, nature, occultism, or religion',1)]
        if v=='legendary in thievery or master in arcana, nature, occultism, or religion':
            return [[skill('thievery',4),*ranked('arcana, nature, occultism, or religion',3)[0]]]
        if v in ('legendary in either arcana or nature and master in the other',
                 'master in either arcana or nature and expert in the other'):
            n=ranks.index(v.split()[0])
            return [[skill('arcana',n-1)],[skill('nature',n-1)],[skill('arcana',n),skill('nature',n)]]
        if v=='trained in at least one of arcana, nature, occultism, or religion and expert in at least one other':
            return [[['differentSkills',[skills[k] for k in ('arcana','nature','occultism','religion')]]]]
        if v=='animal instinct or untamed order':
            return [[path('barbarian','animal instinct'),path('druid','untamed order')]]
        if v=='armor, construct, or weapon innovation':
            return [[path('inventor',x+' innovation') for x in ('armor','construct','weapon')]]
        if v=='flame stone storm or wave order':
            return [[path('druid',x+' order') for x in ('flame','stone','storm','wave')]]
        if v=='empiricism or interrogation methodology':
            return [[path('investigator',x+' methodology') for x in ('empiricism','interrogation')]]
        if v=='your eidolon is a phantom':
            return [[path('summoner',x+' phantom eidolon') for x in ('anger','devotion')]]
        if v=='ruffian rogue':return [[path('rogue','ruffian')]]
        if v=='enigma muse' and 'thaumaturge' in (feats[key][3] or []):
            return [[path('bard','enigma'),['class','thaumaturge']]]
        if v in ('liberator cause','redeemer cause','paladin cause'):
            return [[path('champion',{'liberator cause':'liberation','redeemer cause':'redemption','paladin cause':'justice'}[v])]]
        if v in ('puppeteer fatal method','reaper fatal method'):
            return [[['method',v.split()[0]]]]
        if v=='counterspell':return [[feat('Counterspell (Prepared)'),feat('Counterspell (Spontaneous)')]]
        if v=='soulsight':return [[feat('Soulsight (Bard)'),feat('Soulsight (Sorcerer)')]]
        if v=='predictive purchase':return [[feat('Predictive Purchase (Investigator)'),feat('Predictive Purchase (Rogue)')]]
        if v=='breath of the dragon' and kind=='Народ':return [[feat('Breath of the Dragon (Dragonblood)')]]
        if v=='startling appearance':return [[feat('Startling Appearance (Vigilante)')]]
        if v=='ricochet stance':return [[feat('Ricochet Stance (Rogue)'),feat('Ricochet Stance (Fighter)')]]
        if v=='stunning fist':return [[feat('Stunning Blows')]]
        if v=='spirit familiar' and job=='animist':return [[feat('Spirit Familiar (Animist)')]]
        if v=='connections or criminal connections':return [[feat('Leverage Connections'),feat('Criminal Connections')]]
        if v=='consults the spirits':return [[feat('Consult the Spirits'),feat('Consult the Spirits (Rivethun Emissary)')]]
        if v=="champion's aura":return [[['class','champion'],feat('Champion Dedication')]]
        if v=='intercept attack':return [[['class','guardian'],feat("Guardian's Intercept")]]
        if v=='intercept attack or shield block':return [[['class','guardian'],feat("Guardian's Intercept"),feat('Shield Block')]]
        if v=='bloodline spell':return [[['class','sorcerer'],feat('Basic Bloodline Spell')]]
        if v=='initial revelation spell':return [[['class','oracle'],feat('First Revelation')]]
        if v=='any oracle mystery':return [[['class','oracle'],feat('Oracle Dedication')]]
        if v=='initial modification':return [[['class','inventor']]]
        # At these feat levels the main class already has the required dice.
        # Sneak Attacker from the rogue dedication only reaches 1d6.
        if v=='sneak attack 2d6' and feats[key][1]>=5:return [[['class','rogue']]]
        if v=='precise strike 6d6' and feats[key][1]>=17:return [[['class','swashbuckler']]]
        if v=='greater weapon specialization':return [[single(v,'fighter')]]
        if v=='exalt':return [[single('exalted reaction','champion')]]
        if v=='powerful fist or expert in unarmed attacks':
            return [[single('powerful fist','monk'),feat('Monk Dedication'),skill('unarmed attacks',2)]]
        if v in ('opening stance (fighter)','reflexive stance (monk)'):
            return [[feat('Opening Stance'),feat('Reflexive Stance')]]
        if v=='any feat with the oath trait':return [[matching('Черты с признаком «Клятва»',1,'oath')]]
        if v=='at least two other class feats from the oozemorph archetype':
            choices=[k for k,(_,_,category,tag,*_) in feats.items() if k!=key and tag==feats[key][3]
                     and category in ('Посвящение','Архетип') and not tables['archetypeRules'].get(k,{}).get('skill')]
            return [[['count',choices,2,'Черты класса из архетипа слиземорфа']]]
        if v=='any nephilim lineage feat':return [[matching('Черты линии нефилима',1,'lineage','nephilim')]]
        if v=='liturgist practice, at least one animist stance':
            return [[path('animistic','liturgist')],[matching('Стойки анимиста',1,'animist','stance')]]
        if v in ('at least one stance feat','at least two stances'):
            return [[matching('Стойки',1 if v=='at least one stance feat' else 2,'stance')]]
        if v.startswith('two of the five elemental stances (') and v.endswith(')'):
            options=re.split(r', (?:and )?',v.partition('(')[2][:-1])
            ids=[single(s,None)[1] for s in options]
            assert len(set(ids))==5 and all('stance' in feats[id][3] for id in ids)
            return [[['count',ids,2,'Стихийные стойки']]]
        # Some packs omit "in" before a single skill. Do not mistake
        # feature names like "Expert Overdrive" for a rank requirement.
        rank,_,subject=v.partition(' ')
        if rank in ranks[1:] and subject in skills:
            return [[['skill',skills[subject],ranks.index(rank)]]]
        match = re.fullmatch(r'(trained|expert|master|legendary) (?:in|at) (?:(?:either|one of) )?(.+)',v)
        if match:
            rank = ranks.index(match[1])
            body = match[2]
            if groups:=ranked(body,rank):return groups
            first,_,last=body.partition(', ')
            if (a:=skill(first,rank)) and (other:=single(last,job)):
                return [[a],[other]]
            return
        if atom:=single(v,job):
            return [[atom]]
        if ' or ' in v:
            atoms=[single(x,job) for x in re.split(r', (?:or )?| or ',v)]
            if all(atoms):
                return [atoms]

    # The second benefit of a trogloshi's Crystal Luminescence uses one
    # selection, since the first is already supplied by the heritage.
    limits = {"Witch's Armaments":3,'Additional Companion':3,"Chronomancer's Secrets":2,'Animal Senses':3, 'Greater Animal Senses':4, 'Living Weapon':5,
              'Iruxi Armaments':3,'Natural Senses':5,
              'Ceremony of the Evened Hand':2, 'Debilitating Venom':2,
              'Stronger Debilitating Venom':4, 'Fighting Horn':2, 'Fully Flighted':2}
    limits['Order Cross-Training']=len(tables['hellOrders'])-1
    repeat = {refs['feats-srd',name][0]:n for name,n in limits.items()}
    # Stamina is a variant rule. Speedrun Strats comes from the April Fools blog.
    optional = {feat(name)[1]:'stamina' for name in ('Encouraging Words','Steel Your Resolve')}
    optional[feat('Speedrun Strats')[1]]='speedrun'
    splinter=feats[feat('Spectral Dagger')[1]][3]
    artifact_feats={k for k,a in feats.items() if a[2]=='Архетип' and a[3]==splinter}
    assert len(artifact_feats)==10
    result = {}
    for key, s in raw.items():
        _, level, kind, tags, base, *_ = feats[key]
        jobs = [j for j in tags if j in tables['jobs']] if kind=='Класс' else []
        job = jobs[0] if len(jobs)==1 else None
        rule = {}
        if key in benefits_by_order:rule['orderBenefit']=benefits_by_order[key]
        if key in primary:rule['primary']=primary[key][:2]
        topics=[]
        def record(text,check,topic=''):
            if topic and topic not in topics:topics.append(topic)
            if audit is not None:audit.append([key,feats[key][0],kind,level,text,check,topic])
        if key in optional:
            rule['qualification']=optional[key]
            record('VARIANT','По варианту правил')
        if key in artifact_feats:rule['qualification']='splinter'
        if key in repeat:rule['limit']=repeat[key]
        if s.get('onlyLevel1'):
            rule['first'] = True
        conditions=s.get('prerequisites',{}).get('value',[])
        assert len(base)==len(conditions),key
        for known, condition in zip(base,conditions):
            text=condition['value']
            if known:
                record(text,'Базовое условие')
                continue
            if key in benefits_by_order:
                order=text.removeprefix('Order of the ')
                assert key in tables['hellOrders'][order][1:]
                record(text,'От обучения ордена')
                continue
            if membership:=membership_by_text.get(text):
                rule['membership']=membership
                if membership=='ulfen':
                    rule.setdefault('groups',[]).extend([[skill(name,1)] for name in ('athletics','intimidation')])
                record(text,'По отметке игрока')
                continue
            if condition_profile:=profile.get(text):
                rule['profile']=condition_profile
                record(text,'По происхождению и языкам')
                continue
            if condition_magic:=magic_checks.get(text):
                rule['magicCheck']=condition_magic
                record(text,'По источнику магии')
                continue
            if text=="You have a hand free and aren't already wielding a spectral dagger.":
                rule['onUse']='При призыве нужна свободная рука. Если уже держите спектральный кинжал, призвать ещё один нельзя.'
                record(text,'При применении')
                continue
            if text=='at least one inactive undead companion whose remains or anchor are currently in your possession.':
                rule['onUse']='При применении нужны останки или якорь хотя бы одного неактивного спутника-нежити при вас.'
                record(text,'При применении')
                continue
            # Animal packs already check the same action through their own count.
            if (condition_key:=qualification_rules.get(text)) and (condition_key!='undeadCall' or key==feat("Their Master's Call")[1]):
                rule['qualification']=condition_key
                if condition_key in ('infusions','fiendsbane','benediction'):
                    record(text,'Прежняя редакция')
                elif condition_key in ('undead','permanentUndead'):
                    if condition_key=='permanentUndead':
                        rule['onUse']='При применении нужен постоянно подконтрольный прислужник-нежить в пределах 60 футов.'
                    record(text,'По созданию или контролю нежити')
                elif condition_key=='undeadCall':
                    record(text,'По источнику действия')
                elif condition_key in ('united','reincarnated','specialized'):
                    record(text,'По спутнику мифической судьбы')
                elif condition_key in ('terrain','orc'):
                    record(text,'По теме Знания')
                elif condition_key=='grafter':
                    record(text,'По обучению героя или союзника')
                elif condition_key=='orderWeapon':
                    record(text,'По оружию ордена')
                else:
                    record(text,'По особенностям героя')
                continue
            if text in ('exactly one kinetic element','two or more kinetic elements'):
                rule['elements']=1 if text.startswith('exactly') else 2
                record(text,'По истории стихий')
                continue
            if key in tables['archetypeExtras'] and ' or ' in text and text.endswith(' Dedication'):
                job,alternative=text.split(' or ')
                assert job.lower() in feats[key][3] and feat(alternative)[1]==tables['archetypeExtras'][key][0]
                rule['groups']=[[['class',job.lower()],feat(alternative)]]
                record(text,'Класс или посвящение')
                continue
            if events:=campaign_events.get(text):
                rule['events']=events
                if 'heavenTraining' in events:
                    rule['alternative']=feat('Student of Perfection Dedication')[1]
                if text=='you were not afflicted with the curse of the werecreature':
                    rule['withoutEvent']=True
                # Both Aldori feats explicitly forbid taking the other one.
                if 'aldoriName' in events or 'forsaken' in events:
                    rule['exclusive']=feat('Swordlord Exile' if 'aldoriName' in events else 'Aldori Swordlord')[1]
                record(text,'Посвящение или обучение' if 'alternative' in rule else
                       'Посвящение прежней редакции' if 'signifer' in events else 'По событиям кампании')
                continue
            if old:=legacy.get(text.lower()):
                rule['legacyFaith']=old
                record(text,'Прежняя редакция')
                continue
            if key in primary and text.lower()==primary[key][2]:
                record(text,'Специализация основного класса')
                continue
            bonus=tables['benefits'].get(key,{})
            if (key=='talent5122' and text=='Assurance in that skill'
                    or bonus.get('resiliency') and text.lower().startswith('class granting no more hit points per level')
                    or bonus.get('mastery') and text.lower()=='trained in at least one skill and expert in at least one skill'):
                record(text,'Проверка при развитии')
                continue
            if kind=='Народ':
                ancestry=ancestry_rule(text,level)
                if ancestry:
                    if 'groups' in ancestry:rule.setdefault('groups',[]).extend(ancestry['groups'])
                    else:rule.update(ancestry)
                    record(text,'Народ и родословная')
                    continue
            groups=parse(text,job,kind,key)
            if groups and not any(a[:2]==['feat',key] for g in groups for a in g):
                record(text,'На уровне выбора')
                for group in groups:
                    if group not in rule.setdefault('groups',[]):rule['groups'].append(group)
                    if kind=='Архетип' and len(group)>1 and all(a[0]=='feat' and feats[a[1]][2]=='Посвящение' for a in group):
                        tables['archetypeRules'].setdefault(key,{}).setdefault('paths',[a[1] for a in group])
            else:
                record(text,'Вручную',review_topic(text))
        if topics:rule['manual']='Проверьте '+', '.join(topics)
        if rule:
            result[key]=rule
    expected=[*qualification_rules.values(),'terrain','fiendsbane',*optional.values(),*['splinter']*len(artifact_feats)]
    assert sorted(r['qualification'] for r in result.values() if 'qualification' in r)==sorted(expected)
    assert sum('events' in r for r in result.values())==len(campaign_events)
    assert sum('profile' in r for r in result.values())==19
    assert sorted(r['magicCheck'] for r in result.values() if 'magicCheck' in r)==sorted(magic_checks.values())
    assert all(result[key]['magicCheck'] for key in variants)
    assert {k for r in result.values() for k in r.get('events',[])}==set(event_labels)
    return result
