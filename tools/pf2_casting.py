"""Build read-only PF2e creature spell lists from embedded spellcasting entries."""
import collections
from pathlib import Path
import re


modifiers = {}
for line in Path(__file__).with_suffix('.tsv').read_text(encoding='utf-8-sig').splitlines():
    en, ru = line.split('\t')
    if en in modifiers or not re.search('[а-яё]', ru, re.I) or re.search(r'[<>@]|\[\[', ru):
        raise ValueError(f'Invalid spell qualifier: {line}')
    modifiers[en] = ru

# Some embedded spells were removed, became rituals or changed minimum rank.
# Match the old title AND source. The Kingmaker story ritual has no UUID.
variants = {}
for line in Path(__file__).with_name('pf2_casting_variants.tsv').read_text(encoding='utf-8-sig').splitlines():
    identifier, en, name, facts, rules = line.split('\t')
    source = None if identifier == '-' else 'Compendium.pf2e.spells-srd.Item.' + identifier
    if ((source, en) in variants or not en or re.search(r'[<>@]|\[\[', line)
            or any(not re.search('[а-яё]', s, re.I) for s in [name, facts, *rules.split('|')])):
        raise ValueError(f'Invalid embedded spell: {line}')
    variants[source, en] = name, facts, rules.split('|')


def variant_damage(system, rank):
    """Some creatures store an already heightened base (e.g. brass dragon breath)."""
    heighten = system['heightening']
    base = system['damage']['0']['formula']
    step = heighten['damage']['0']
    dice, size = map(int, base.split('d'))
    increment, step_size = map(int, step.split('d'))
    levels = rank - system['level']['value']
    if levels < 0 or heighten['type'] != 'interval' or step_size != size:
        raise ValueError(f'Unexpected variant damage: {base}, {step}, rank {rank}')
    return f"{dice + increment * (levels // heighten['interval'])}к{size}"


def spell_variant(item, source, title, rank, notes, match, same_type):
    system = item['system']
    name, facts, rules = variants[source, title]
    rules = list(rules)
    if title == 'Produce Flame':
        damage = variant_damage(system, rank)
        if item['name'] == 'Produce Flame (Bludgeoning, Water)':
            rules.append(f'Водный вариант · {damage} дробящего урона. При критическом попадании удвойте урон. '
                         'Тип продолжительного урона в изменённом варианте отдельно не указан.')
        else:
            rules.append(f'Попадание · {damage} огнём. Критическое попадание удваивает урон '
                         f'и добавляет {rank}к4 продолжительного урона огнём.')
    elif title == 'Dragon Breath':
        rules.append('Урон · ' + variant_damage(system, rank) + ' огнём.')
    elif title == 'Litany against Wrath':
        facts += ' · ' + variant_damage(system, rank) + ' духовного урона'
    elif title == 'Undetectable Alignment' and 'постоянно' in notes:
        facts = 'Постоянно · 1 цель'
    elif title == 'Detect Alignment':
        if 'постоянно' in notes:
            facts = 'Постоянно · Эманация 30 фт.'
        rules.insert(0, 'Показывает место и силу каждой подходящей ауры.' if rank >= 2
                     else 'Сообщает только о наличии подходящих аур.')
    elif title in ('Veil', 'Misdirection'):
        only_self = 'только на себя' in notes or system['target']['value'] == 'self'
        targets = 'до 10 существ' if title == 'Veil' else '2 существа или предмета'
        facts += ' · Только на себя' if only_self else ' · 30 фт. · ' + targets
        if title == 'Veil':
            rules.append('Допустим любой облик того же размера. Для точной копии нужно прежде увидеть это существо.' if rank >= 7
                         else 'Телосложение должно совпадать, разница в росте до 6 дюймов, в весе до 50 фунтов. Точная копия невозможна.')
            if rank >= 5:
                rules.append('Маскирует также голос и запах. Добавляются слуховой и обонятельный признаки.')
            else:
                rules.append('Голос и запах сохраняются.')
    elif title == 'Wish' and 'non-arcane spell' in system['description']['value']:
        rules[0] = 'Для неарканного заклинания до 7-го ранга тоже требуется доступ, даже если оно обычное.'
    elif title == 'Divine Vessel':
        facts += ' · 10 мин. · 60 временных ПЗ' if rank >= 9 else ' · 1 мин. · 40 временных ПЗ'
        rules.append('Слабость к противоположному мировоззрению — ' + ('15.' if rank >= 9 else '10.'))
    if same_type:
        reason = f'Обычная версия «{match[3]}» доступна с {match[4]}-го ранга.'
    elif match:
        reason = ('В справочнике это ритуал. Здесь приведено заклинание существа.' if match[1] == 13
                  else 'В справочнике это заклинание. Здесь приведён ритуал существа.')
    elif source:
        reason = 'Для этой версии нет отдельной статьи в справочнике.'
    else:
        reason = 'Сюжетный ритуал без ссылки на общую статью.'
    publication = system['publication']
    edition = 'Remaster' if publication['remaster'] else 'До Remaster'
    origin = ' · '.join(filter(None, (publication.get('title'), edition, publication['license'])))
    return dict(name=name, alias=title, variant='\n'.join([facts, *rules]), reason=reason, origin=origin)


casting_names = {
    'innate': 'Врождённые', 'prepared': 'Подготовленные', 'spontaneous': 'Спонтанные',
    'focus': 'Фокусировка', 'ritual': 'Ритуалы', 'other': 'Без группы', 'item': 'Из предмета',
}
special_lists = {
    'Coven Spells': 'Ковен', 'Scattered Coven Spells': 'Разрозненный ковен',
    'Council Spells (Seven Members)': 'Совет семерых', 'Council Spells (Three Members)': 'Совет троих',
    'Divine Font': 'Божественный источник', 'Emotional Focus': 'Эмоциональный фокус',
    'Demilich Eye Gems (Arcane)': 'Самоцветы демилича', 'Triumvirate Spells': 'Триумвират',
    "Poisoner's Staff (Major)": 'Посох отравителя', "Major Mentalist's Staff": 'Посох менталиста',
    'Staff of Fire (Major)': 'Посох огня', 'Staff of Control': 'Посох контроля',
    'Major Staff of Transmutation': 'Посох трансмутации', "Mage's Hat": 'Шляпа мага',
    'Occult Innate Spells (See Soul Spells)': 'Магия души',
    'Divine Innate Spells (See Ganzi Spells)': 'Магия ганзи',
    'All Made One Spells': 'Всё едино', 'Harness Wellspring': 'Сила источника',
    "General's Word": 'Слово генерала', 'Call of Asmodeus': 'Зов Асмодея',
    'Adaptive Rune Magic': 'Адаптивная рунная магия', 'Paint': 'Краски',
    "Nature's Chosen": 'Избранник природы', 'Uniila Witch Token': 'Ведьмин талисман униилы',
    'Red Mantis Divine Prepared Spells': 'Красный Богомол', 'Red Mantis Focus Spells': 'Красный Богомол',
    'Cleric Divine Prepared Spells': 'Жрец', 'Cleric Domain Spells': 'Домен жреца',
    'Bard Composition Spells': 'Композиции барда', 'Sorcerer Bloodline Spells': 'Наследие чародея',
    'Druid Order Spells': 'Орден друида', 'Champion Devotion Spells': 'Преданность чемпиона',
    'Wizard School Spells': 'Школа волшебника', 'Ranger Warden Spells': 'Следопыт',
    'Witch Hexes': 'Проклятия ведьмы', 'Witch Hex Spells': 'Проклятия ведьмы',
    'Magus Conflux Spells': 'Слияние колдуна', 'Monk Ki Spells': 'Ци монаха',
}


def spell_notes(item):
    """Keep usage and targeting restrictions independent of the spell's base title."""
    raw = item['name'].partition(' (')[2].lower()
    notes = []
    for pattern, label in [(r'\bat[ -]?will\b', 'по желанию'), (r'\bconstant\b', 'постоянно'),
                           (r'\bself[ -]only\b', 'только на себя')]:
        if re.search(pattern, raw):
            notes.append(label)
            raw = re.sub(pattern, '', raw)
    remaining = re.sub(r'[\s;(),]+', ' ', raw).strip()
    explicit = None
    if rank := re.fullmatch(r'(\d+)(?:rd|th)', remaining):
        explicit = int(rank[1])
    elif dc := re.fullmatch(r'dc (\d+)', remaining):
        notes.append('СЛ ' + dc[1])
    elif remaining:
        notes.append(modifiers[remaining])
    location = item['system']['location']
    if location.get('signature'):
        notes.append('коронное')
    uses = location.get('uses') or {}
    if not any(n in notes for n in ('по желанию', 'постоянно')):
        if uses.get('max'):
            notes.append(str(uses['max']) + ' в день')
        if uses.get('value') == 0:
            notes.append('израсходовано')
    return explicit, notes


def prepared_slots(entry, items):
    """Count actual assigned spells, checking the known stale references in the pinned packs."""
    known = {item['_id']: item['name'] for item in items}
    prepared = collections.defaultdict(collections.Counter)
    for slot, data in entry['system'].get('slots', {}).items():
        rank = int(slot[4:])
        for index, choice in enumerate(data.get('prepared', [])):
            spell = choice.get('id')
            if not spell:
                continue
            if spell not in known:
                # Monster Core 2, AoN 4346: the adult retains the young dragon's
                # rank 3 fireball, in addition to its heightened rank 5 copy.
                if (entry['_id'], rank, spell) == ('4OnA40hMc7JonCfm', 3, 'TUgHbPa8HH5HhCcx'):
                    spell, = [k for k, name in known.items() if name == 'Fireball']
                elif index >= data['max']:
                    # Obsolete trailing slots in Dorobu, Barralbus, Teflar and Timonithaea.
                    continue
                elif (entry['_id'] == 'EhdD8hFrqyISTFtx' and rank == 5
                      and spell in ('oBOgO4AYHKFB8MMT', 'QR3EGTv0d5clkGrl')):
                    # The level 7 profile retained two IDs from Timonithaea (7–9).
                    continue
                else:
                    raise ValueError(f'Unresolved prepared spell {entry["_id"]} {slot}: {spell}')
            prepared[spell][rank, bool(choice.get('expended'))] += 1
    return prepared


def spell_block(entry, mode, items, level, spells, traditions):
    system = entry['system'] if entry else {}
    if entry and ('Staff' in entry['name'] or entry['name'] == "Mage's Hat"):
        mode = 'item'
    block = {'kind': casting_names[mode]}
    if system:
        block['tradition'] = traditions[system['tradition']['value']]
        if variant := re.search(r'\(Rank (\d+)\)', entry['name']):
            block['title'] = 'Вариант ' + variant[1]
        elif entry['name'] in special_lists:
            block['title'] = special_lists[entry['name']]
        for field, attr in [('dc', 'dc'), ('value', 'attack')]:
            value = system['spelldc'].get(field)
            if value:
                block[attr] = value
    slots = system.get('slots', {})
    # One embedded spell can occupy multiple slots, even at different ranks.
    prepared = prepared_slots(entry, items) if mode == 'prepared' else {}
    by_rank = {}
    for item in items:
        s = item['system']
        location = s['location']
        cantrip = 'cantrip' in s['traits']['value']
        title = item['name'].split(' (', 1)[0]
        source = (item.get('_stats') or {}).get('compendiumSource')
        match = spells.get(source)
        explicit, notes = spell_notes(item)
        if explicit:
            rank = explicit
        elif cantrip and entry and entry['_id'] == 'F2ujfUEoBTO8i0JE':
            rank = 4  # Young cinder dragon, Monster Core 2 (AoN 4346).
        elif cantrip or mode == 'focus':
            rank = (location.get('autoHeightenLevel') or system.get('autoHeightenLevel', {}).get('value')
                    or max(1, min(10, (level+1)//2)))
        else:
            rank = location.get('heightenedLevel') or s['level']['value']
        assignments = prepared.get(item['_id'])
        reserve = mode == 'prepared' and not assignments
        for (slot, spent), count in (assignments or {(0, False): 1}).items():
            actual = slot or rank
            if not 1 <= actual <= 10:
                raise ValueError(f'Invalid rank for {item["name"]}: {actual}')
            details = list(notes)
            same_type = match and match[1] == (13 if mode == 'ritual' else 11)
            if not same_type or actual < match[4]:
                record = spell_variant(item, source, title, actual, notes, match, same_type)
                details.append('особый ранг' if same_type else 'отдельный вариант')
            else:
                key, _, canonical, _, _ = match
                record = {'key': key}
                if title != canonical:
                    record['alias'] = title
            if count > 1:
                record['count'] = count
            if spent and 'уже сотворено' not in details:
                details.append('израсходовано')
            if details:
                record['note'] = ', '.join(details)
            by_rank.setdefault((reserve, cantrip, -actual), []).append(record)
    rows = []
    for (reserve, cantrip, negative), records in sorted(by_rank.items()):
        rank = -negative
        row = {'rank': rank, 'spells': records}
        if cantrip:
            row['cantrip'] = True
        if reserve:
            row['reserve'] = True
        if mode == 'spontaneous' and not cantrip:
            slot = slots.get(f'slot{rank}', {})
            if slot.get('max'):
                row['slots'] = slot['max']
                if slot.get('value', slot['max']) != slot['max']:
                    row['left'] = slot['value']
        rows.append(row)
    block['rows'] = rows
    return block


def creature_spells(items, level, spells, traditions):
    entries = {item['_id']: item for item, _ in items if item['type'] == 'spellcastingEntry'}
    groups = collections.defaultdict(list)
    for item, _ in items:
        if item['type'] != 'spell':
            continue
        system = item['system']
        group = system['location']['value']
        if system.get('ritual'):
            group = 'ritual'
        elif group not in entries:
            group = 'other'
        groups[group].append(item)
    # Standalone rituals have no caster ID. A few old stat blocks supply
    # a separate ritual heading. Keep it only when it is unambiguous.
    blocks, used = [], set()
    for k in [*entries, 'other', 'ritual']:
        if k not in groups:
            continue
        entry = entries.get(k)
        mode = entry['system']['prepared']['value'] if entry else k
        if k == 'ritual':
            headings = [e for i, e in entries.items() if i not in groups and e['name'].endswith(' Rituals')]
            if len(headings) == 1:
                entry = headings[0]
        if entry:
            used.add(entry['_id'])
        blocks.append(spell_block(entry, mode, groups[k], level, spells, traditions))
    return blocks, used
