"""PF2e hazard checks and original GM notes. Only export structured mechanics."""
from pathlib import Path
import re


# Adventure profiles without a Disable entry. Keep the two preparation steps
# distinct from both ordinary Perception DCs and disabling a device.
def disaster_checks(shift):
    magic = 'Мистицизм, Природа, Оккультизм или Религия СЛ ' + str(45 + shift) + ' (мастер)'
    return (
        f'Знание затронутого плана СЛ {40 + shift} (эксперт) или {magic}.',
        f'Обряд стабилизации · Знание этого плана СЛ {42 + shift} (эксперт), {magic} или Исполнение СЛ {48 + shift} (легенда).')


meteor = (
    'Знание астрономии СЛ 41 (мастер) или Природа СЛ 45 (легенда).',
    'Найти безопасную зону · Знание астрономии СЛ 40 (мастер) или Природа СЛ 50 (легенда).\n'
    'Выкопать убежище · Атлетика СЛ 45 (легенда) или Ремесло СЛ 47 (мастер).\n'
    'Организовать эвакуацию · Дипломатия СЛ 45 или Запугивание СЛ 47 (мастер).')
disasters = {
    'db/59P7RXOjA4nwcMMj': disaster_checks(0),
    'db/Pc86yoga9y1MAJS0': disaster_checks(3),
    'db/qWoRrv6Xw84vrU9t': meteor,
    'db/79o8JqOC2wf1es9Y': meteor,
    'db/EkotP7bqpIjOW6tN': (
        'Знание океана СЛ 36 (эксперт), Природа СЛ 38 (эксперт) или Выживание СЛ 40 (мастер).',
        'Предсказать путь волны · Знание океана СЛ 36 (эксперт), Природа или Выживание СЛ 38 (мастер).\n'
        'Укрепить укрытие · Ремесло СЛ 38 (мастер).\n'
        'Перенести людей или припасы на высоту · Атлетика СЛ 40 (эксперт).'),
    'db/wS28Ma8oh1yf2p4m': (
        'Рассчитать траекторию · Знание астрономии СЛ 42 (мастер) или Природа СЛ 45 (легенда).\n'
        'Вспомнить гибель Син-Бакрахана · Общество СЛ 50 (мастер).',
        'Предсказать затопление · Знание океана СЛ 42 (эксперт), Природа или Выживание СЛ 45 (мастер).\n'
        'Укрепить укрытие · Ремесло СЛ 50 (легенда).'),
    'db/q5LPNeiPiC2CV9If': (
        'Знание гор СЛ 40 (мастер), Выживание СЛ 42 (мастер) или Природа СЛ 45 (легенда).',
        'Найти путь отхода · Знание гор СЛ 42 (мастер), Выживание СЛ 45 (мастер) или Природа СЛ 48 (легенда).\n'
        'Помочь отравленным · Медицина СЛ 45 (мастер).\n'
        'Перенести людей и припасы · Атлетика СЛ 48 (мастер).\n'
        'Сделать фильтры и заграждения · Ремесло СЛ 48 (легенда).'),
    'db/9LBOEO6v3fu3vApz': (
        'Мастер · навык для Воспоминания информации об этих существах СЛ 32 (профильное Знание СЛ 30) или Выживание СЛ 38.',
        'Все проверки требуют мастера. Для ловушек — Ремесло СЛ 48 или Воровство.\n'
        'Учесть вид существ · навык для Воспоминания информации СЛ 50 (профильное Знание СЛ 46).\n'
        'Собрать войска · Знание военного дела СЛ 46, Запугивание СЛ 48 или Дипломатия СЛ 50.'),
}


def countermeasures(key):
    if key == 'db/0h5S5DqqGGvnsZfX':
        return 'Упомянут критический провал отключения, но способ и СЛ в профиле не указаны.'
    if key in disasters:
        return 'Вместо отдельной проверки отключения в профиле описана подготовка к катастрофе.'
    return 'В профиле описано срабатывание без отдельной проверки отключения.'


def planar_effects(key):
    persistent = '4к6' if key == 'db/Pc86yoga9y1MAJS0' else '2к6'
    return '\n'.join([
        '1 · Абаддон · Стойкость, яд. Испуг 2 на 1 ч., обычными способами не снижается.',
        '2 · Астральный или Эфирный план · для каждого нового разрыва бросьте заново.',
        '3 · Ось · Стойкость, сила. Неуклюжесть 2 на 1 ч.',
        '4 · Костяной Двор · Воля, духовный. Истощение 2 на 1 ч.',
        '5 · Кузница творения · Воля, жизненность. Ослеплён светом на 1 ч.',
        '6 · Элизиум · Стойкость, звук. Глухота на 24 ч.',
        '7 · Первый мир · Воля, ментальный. Замешательство на 1 мин.',
        '8 · Небеса · Рефлекс, огонь. Заворожён разломом на 10 мин.',
        '9 · Ад · Рефлекс, огонь. Обречённость 1 на 1 ч.',
        '10 · Водоворот · параметры переменные, уточните по приключению.',
        '11 · Нирвана · Стойкость, дробящий. Одурманенность 2 на 1 ч.',
        '12 · Загробный мир · Стойкость, холод. Слепота на 10 мин.',
        '13 · Внешние разломы · Рефлекс, кислота. Тошнота 1 на 1 ч.',
        '14 · Воздух · Рефлекс, электричество. Ошеломление 1 на 1 мин.',
        '15 · Земля · Стойкость, дробящий. Утомление.',
        f'16 · Огонь · Рефлекс, огонь. Продолжительный урон огнём {persistent}.',
        f'17 · Металл · Рефлекс, рубящий. Продолжительный урон кровотечением {persistent}.',
        '18 · Вода · Рефлекс, дробящий. Застигнут врасплох на 10 мин.',
        '19 · Дерево · Рефлекс, колющий. Штраф обстоятельства −15 фт. к Скоростям на 10 мин.',
        '20 · Пустота · Воля, пустота. Ослабление 2 на 1 ч.',
    ])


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
            if (key in disasters) != ('Anticipate' in (details.get('description') or '') and 'Prepare' in details['description']):
                raise ValueError(f'Check disaster preparation: {key}')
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
