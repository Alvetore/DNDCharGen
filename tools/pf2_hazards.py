"""PF2e hazard checks and original GM notes. Only export structured mechanics."""
from pathlib import Path
import re


def read_notes(pending, targets):
    """Match the final key and the pack. Foundry IDs recur across adventures."""
    notes = {}
    for filename in ('pf2_hazards.tsv', 'pf2_adventure_hazards.tsv'):
        standard = filename == 'pf2_hazards.tsv'
        for line in Path(__file__).with_name(filename).read_text(encoding='utf-8-sig').splitlines():
            row = line.split('\t')
            pack = 'hazards' if standard else row.pop()
            key, en, trigger, disable, effect, cycle, reset, links = row
            source, profile = pending.pop(key, (None, None))
            if source != pack or standard != (pack == 'hazards') or profile['name'] != en:
                raise ValueError(f'Wrong hazard profile: {pack} {key} {en}')
            details = profile['system']['details']
            # Trinity Star stores its turn in reset, Spectral Archers in a reaction.
            comet = key == 'db/EcSc3C1qSmm4qfpC'
            archers = key == 'db/tKCrebehC0sHvvE2'
            has_cycle = details['isComplex'] and (standard or bool(details['routine']) or comet or archers)
            parts = [trigger, disable, effect, cycle, reset]
            refs = links.split()
            if (not trigger or not effect or (standard and not disable)
                    or bool(cycle) != has_cycle
                    or bool(reset) != (bool(details['reset']) and not comet)
                    or any(not re.search('[а-яё]', s, re.I) for p in parts if p for s in p.split('|'))
                    or re.search(r'[<>@]|\[\[', line) or key in refs
                    or not set(refs).issubset(targets)):
                raise ValueError(f'Invalid hazard note: {key} {en}')
            notes[key] = (trigger, disable, effect.replace('|', '\n'), cycle.replace('|', '\n'), reset, refs)
    if pending:
        raise ValueError(f'Missing hazard notes: {list(pending)}')
    return notes


training = {'untrained': 'без обучения', 'trained': 'обучен', 'expert': 'эксперт',
            'master': 'мастер', 'legendary': 'легенда'}
lore = {
    'engineering': 'инженерии', 'demon': 'демонов', 'sailing': 'мореходства',
    'pathfinder-society': 'Общества следопытов', 'cooking': 'кулинарии',
    'dwarven': 'дварфов', 'warfare': 'военного дела', 'azlant': 'Азланта',
    'explosives': 'взрывчатых веществ', 'mining': 'горного дела', 'arazni': 'Аразни',
    'iomedae': 'Иомедай', 'irori': 'Ирори', 'hellknight': 'Рыцарей Преисподней',
    'devil': 'дьяволов', 'hell': 'Ада', 'hero-god': 'богов-героев', 'geometry': 'геометрии',
    'mathematics': 'математики', 'thassilon': 'Тассилона', 'stabling': 'ухода за лошадьми',
    'games': 'игр', 'maelstrom': 'Мальстрёма',
}
defenses = {
    'precision': 'точный урон', 'critical-hits': 'критические попадания',
    'object-immunities': 'иммунитеты объектов', 'swarm-mind': 'разум роя',
    'unconscious': 'потеря сознания', 'physical': 'физический урон', 'death-effects': 'эффекты смерти',
    'paralyzed': 'паралич', 'persistent-damage': 'продолжительный урон', 'all-damage': 'весь урон',
    'area-damage': 'урон по области', 'splash-damage': 'урон брызгами', 'cold-iron': 'холодное железо',
    'axe-vulnerability': 'топоры', 'orichalcum': 'орихалк', 'energy': 'энергия',
}


def detection(stealth, complex_hazard):
    """The stat usually contains a modifier. Some profiles separate it from initiative."""
    value = stealth.get('value')
    if value is None:
        return None, None, None
    text = re.sub('<[^>]*>', '', stealth.get('details', '')).lower().strip()
    if 'initiative roll as its stealth' in text:
        return None, 'По инициативе владельца', None
    initiative = value if complex_hazard else None
    if 'initiative' in text:
        if m := re.search(r'initiative modifier is (?:\[\[/r 1d20)?\+(\d+)', text):
            initiative = int(m[1])
        if text.startswith('-10') or re.search(r'dc (?:of |is )?0\b', text):
            value = -10
    dc = 'СЛ ' + str(10 + value)
    # A second Perception check can refer to a different part of the hazard.
    rank = re.match(r'(?:[+-]?\d+ |@check\[[^]]+\] )?\((\w+)\)', text)
    if rank and rank[1] in training:
        dc += ' (' + training[rank[1]] + ')'
    if 'detect magic' in text:
        dc += ' или обнаружение магии'
    return value, dc, initiative


def disable_checks(text, skills, saves):
    """Keep distinct DCs and ranks. Do not infer success counts or AND/OR from lists."""
    text = re.sub('<[^>]+>', '', text).lower()
    text = re.sub(r'\[\[/act disable-device dc=(\d+)\]\]', r'@check[thievery|dc:\1]', text)
    text = text.replace('survival (trained) or thievery (expert) dc 20',
                        '@check[survival|dc:20] (trained) or @check[thievery|dc:20] (expert)')
    methods, checks, saves_on_failure = [], [], []
    for match in re.finditer(r'@check\[(?:type:)?([^|\]]+)([^\]]*)\]', text):
        dc = re.search(r'\bdc:(\d+)', match[2])
        # A basic save in the disable paragraph applies to damage, not to
        # dismantling the hazard. The same holds for a condition on a wrong answer.
        if match[1] in saves and ('|basic' in match[2] or 'inflicts:' in match[2]):
            saves_on_failure.append(saves[match[1]] + (' СЛ ' + dc[1] if dc else ''))
            continue
        rank = re.match(r'(?:\{[^}]*?)?\s*\((\w+)\)', text[match.end():])
        names = []
        for name in match[1].split(','):
            name = {'occult': 'occultism', 'helllore': 'hell-lore'}.get(name, name)
            if name in skills or name in saves:
                label = skills.get(name) or saves[name]
                methods.append(label)
            else:
                label = 'Знание ' + lore[name.replace(' ', '-').removesuffix('-lore')]
                methods.append('Знание')
            names.append(label)
        check = ' / '.join(names)
        if dc:
            check += ' СЛ ' + dc[1]
        if rank and rank[1] in training:
            check += ' (' + training[rank[1]] + ')'
        checks.append(check)
    if 'dispel magic' in text:
        methods.append('Рассеивание магии')
        label = 'Рассеивание магии'
        if m := re.search(r'dispel magic(?:\]|\}|\s)*\((\d+)(?:st|nd|rd|th)[ -](?:rank|level)[;,] (?:counteract )?dc (\d+)\)', text):
            label += ' (цель ' + m[1] + '-го ранга, СЛ ' + m[2] + ')'
        checks.append(label)
    return list(dict.fromkeys(methods)), ' · '.join(dict.fromkeys(checks)), ' · '.join(saves_on_failure)


def routine(text):
    text = re.sub(r'<[^>]+>', '', text).strip().lower()
    m = re.match(r'\((\d+|one|two|three|four) actions?[;)]', text)
    if m:
        return {'one': '1', 'two': '2', 'three': '3', 'four': '4'}.get(m[1], m[1])
