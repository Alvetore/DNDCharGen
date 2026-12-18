"""Short Russian Kingmaker summaries and parameters from the pinned packs."""
from pathlib import Path
import re

terms = {
    'skirmisher': 'Застрельщики', 'cavalry': 'Кавалерия', 'infantry': 'Пехота', 'siege': 'Осадные орудия',
    'maneuver': 'Манёвр', 'morale': 'Боевой дух', 'scouting': 'Разведка', 'army': 'Войско',
    'region': 'Регион', 'civic': 'Городское', 'leadership': 'Руководство', 'upkeep': 'Содержание',
    'commerce': 'Коммерция', 'flat': 'Чистая проверка', 'cooking': 'Кулинария', 'hunting': 'Охота',
    'continuous': 'Длительное', 'dangerous': 'Опасное', 'beneficial': 'Благоприятное',
    'settlement': 'Поселение', 'hex': 'Гекс', 'fortune': 'Удача', 'downtime': 'Отдых',
    'warden': 'Страж', 'magister': 'Магистр', 'emissary': 'Эмиссар', 'counselor': 'Советник',
    'ruler': 'Правитель', 'viceroy': 'Наместник', 'treasurer': 'Казначей',
    'building': 'Здание', 'yard': 'Двор', 'edifice': 'Монументальное', 'infrastructure': 'Инфраструктура',
    'famous': 'Славное', 'infamous': 'Бесславное', 'residential': 'Жилое',
    'criticalSuccess': 'Критический успех', 'success': 'Успех', 'criticalFailure': 'Критический провал',
}
def valid_note(text):
    return re.search('[а-яё]', text, re.I) and not re.search('[a-z<>@]', text, re.I)


notes = {}
for line in Path(__file__).with_suffix('.tsv').read_text(encoding='utf-8-sig').splitlines():
    key, en, note, refs = line.split('\t')
    if key in notes or not valid_note(note):
        raise ValueError(f'Invalid Kingmaker note: {key}')
    notes[key] = en, note, refs.split() if refs != '-' else []

outcomes = {}
for line in Path(__file__).with_name('pf2_kingmaker_outcomes.tsv').read_text(encoding='utf-8-sig').splitlines():
    key, stage, critical, failure, disaster, resolution = line.split('\t')
    if key not in notes or not key.startswith(('km/events/', 'km/recipes/')):
        raise ValueError(f'Unknown Kingmaker outcome: {key}')
    stages = outcomes.setdefault(key, [])
    if int(stage) != len(stages) + 1 or (stages and resolution != '-'):
        raise ValueError(f'Invalid stage: {key} {stage}')
    if key.startswith('km/recipes/') and failure == '-':
        failure = 'Блюдо утоляет голод без других эффектов.'
    if not all(map(valid_note, (critical, failure, disaster))) or (resolution != '-' and not valid_note(resolution)):
        raise ValueError(f'Invalid outcome: {key} {stage}')
    stages.append((critical, failure, disaster, resolution))


def parameters(category, item, fields):
    if category in ('events', 'structures'):
        fields['Признаки'] = ', '.join(terms[t] for t in item['traits'])
    if category in ('events', 'recipes'):
        key = f"km/{category}/{item['id']}"
        stages = outcomes[key]
        if len(stages) != (len(item['stages']) if category == 'events' else 1):
            raise ValueError(f'Kingmaker stage count: {key}')
        for i, (critical, failure, disaster, _) in enumerate(stages, 1):
            suffix = f' · стадия {i}' if len(stages) > 1 else ''
            if category == 'events':
                fields[f'Руководитель {i}'] = terms[item['stages'][i-1]['leader']]
            if item['id'] == 'cult-activity' and i == 2:
                fields['Успех на второй стадии'] = 'Культ изгнан из города. Снизьте беспорядки на 1к4, получите 1к4 роскоши или уменьшите один вид упадка на 1.'
            fields['Критический успех' + suffix] = critical
            fields['Провал' + suffix] = failure
            fields['Критический провал' + suffix] = disaster
        resolution = stages[0][3]
        if resolution != '-':
            fields['Завершение'] = resolution
        elif item.get('resolvedOn'):
            raise ValueError(f'Missing Kingmaker resolution: {key}')
    if category == 'structures':
        if decrease := item.get('reduceUnrestBy'):
            value = decrease['value'].replace('d', 'к')
            if item['id'] == 'brewery':
                value += ' (пока пивоварен меньше четырёх)'
            if 'wall' in item['id']:
                value += ' (первая стена)'
            fields['Снижение беспорядков'] = value
        if stock := item.get('storage'):
            resources = {'food': 'Продовольствие', 'lumber': 'Древесина', 'stone': 'Камень', 'ore': 'Руда', 'luxuries': 'Роскошь'}
            fields['Хранение'] = ', '.join(f'{resources[k]} +{n}' for k, n in stock.items())
    if category == 'recipes':
        cost = item['cost']
        fields['Стоимость'] = str(cost['value']) + {'sp': ' см', 'gp': ' зм'}[cost['currency']]
        if item.get('isSpecialMeal', True):
            fields['Длительность'] = 'Если срок не указан, до следующей разбивки лагеря или на 24 часа, что наступит раньше.'
    if category == 'camping-activities':
        if item['isLocked']:
            fields['Доступ'] = 'Особое занятие спутника. Сначала проверьте доступ к нему.'
        if len({(x['dcType'], x.get('dc'), x['proficiency']) for x in item['skills']}) > 1:
            raise ValueError(f"Kingmaker activity requires separate skill checks: {item['id']}")
        if item['skills']:
            skill = item['skills'][0]
            if skill['dcType'] == 'static':
                fields['СЛ'] = skill['dc']
            elif skill['dcType'] in ('zone', 'actorLevel'):
                fields['СЛ'] = 'По местности' if skill['dcType'] == 'zone' else 'По уровню героя'
            if skill['proficiency'] in ('trained', 'expert'):
                fields['Подготовка'] = 'Обучен' if skill['proficiency'] == 'trained' else 'Эксперт'


def apply_notes(rows, vocabulary):
    cards = {r[1]: r for r in rows if r[0] == 23}
    if cards.keys() != notes.keys():
        raise ValueError(f'Kingmaker coverage: {cards.keys() ^ notes.keys()}')
    def term(match):
        word = match[0]
        return terms[word] if word in terms else vocabulary[word]
    for key, row in cards.items():
        en, note, refs = notes[key]
        if en != row[3] or key in refs or any(k not in cards for k in refs):
            raise ValueError(f'Invalid Kingmaker links or source: {key}')
        row[9] = note
        fields = row[10]
        for label, value in fields.items():
            if isinstance(value, str):
                fields[label] = re.sub('[a-zA-Z]+', term, value)
        if row[6] == 'Тактические действия':
            tactic, = [cards[k] for k in refs if cards[k][6] == 'Тактики']
            fields['Требуется тактика'] = tactic[2]
        row[11] = list(dict.fromkeys([*row[11], *refs]))
