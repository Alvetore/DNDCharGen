"""Check the fully assembled player cards against the pinned source records."""

from collections import Counter
import json
import subprocess


def audit(records, format_time):
    source = """import {pfGuide as g} from './pf2-book.js'
const cards=g.player.flatMap(t=>g.byType[t]).filter(e=>e.pack)
console.log(JSON.stringify(Object.fromEntries(cards.map(e=>[e.key.slice(3),[e.type,e.pack,e.packName,e.fields]]))))"""
    cards = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', source]))
    if cards.keys() != records.keys():
        raise ValueError(f'Pack IDs differ: {sorted(cards.keys() ^ records.keys())}')
    counts = Counter()

    def check(field, ok):
        if not ok:
            raise ValueError(f'{key} ({name}): check {field}')
        counts[field] += 1

    for key, (section, pack, record) in records.items():
        name, s = record['name'], record['system']
        t, actual, title, f = cards[key]
        check('source', (t, actual, title) == (section, pack, name))
        if t in (11, 13):
            casting = format_time(s['time']['value'].lower())
            if name == 'Channel Arrogance':
                casting = '◆ / ◆◆◆'  # The text offers two modes, never two actions.
            shown = f['Сотворение'].replace('1 минута', '1 мин.').replace('10 минут', '10 мин.')
            check('casting', shown == casting)
            for attr, label in [('target', 'Цель'), ('range', 'Дальность'), ('duration', 'Длительность')]:
                if s.get(attr, {}).get('value') or (attr == 'duration' and s[attr].get('sustained')):
                    check(attr, f.get(label))
            if s.get('area'):
                check('area', f.get('Область'))
        if t not in (1, 8, 9, 12, 14, 17):
            continue
        if s.get('prerequisites', {}).get('value'):
            # Spectral Dagger checks the free hand when used, not when learned.
            check('requirements', f.get('При применении' if key == 'db/ZbK0WZRDjm1sfOKD' else 'Требования'))
        if s.get('frequency'):
            limit = s['frequency']
            shown = f.get('Частота', '')
            n = limit['max']
            if key == 'feat4437':
                # The Homeward Bound prose says twice per week in two places, despite max=1.
                check('homeward', 'twice per week' in s['description']['value'] and shown == 'Дважды в неделю')
            elif key == 'db/8aIe57gXJ94mPpW4':
                check('venom', 'per day equal to your level' in s['description']['value'] and shown == 'По уровню в день')
            else:
                units = {'day':'день', 'turn':'ход', 'round':'раунд', 'PT1M':'минуту',
                         'PT10M':'10 мин.', 'PT1H':'час', 'P1D':'день', 'P1W':'неделю',
                         'P1M':'месяц', 'P1Y':'год'}
                unit = units[limit['per']]
                words = {1:'Раз', 2:'Дважды', 3:'Трижды'}.get(n, str(n))
                alternatives = {f'{n} / {unit}', words+' в '+unit.replace('мин.', 'минут')}
                if n == 1 and unit == 'день':
                    alternatives.add('Каждое заклинание раз в день')
                if n == 1 and unit == '10 мин.':
                    alternatives.add('После 10 минут в обычном облике')
                check('frequency', shown in alternatives)
        mode = s.get('actionType', {}).get('value')
        if mode not in ('action', 'reaction', 'free'):
            continue
        shown = f.get('Применение', '')
        if key == 'db/HNoR0D2sKQaDNh5Z':
            # Familiar of Bolstering Aid triggers when the witch casts or sustains a hex.
            check('hex', 'Cast or Sustain a hex' in s['description']['value'] and shown == 'Сотворение или поддержание сглаза')
        elif mode == 'action':
            n = s['actions']['value']
            check('actions', n in (1,2,3) and ('◆'*n in shown.split() or shown.startswith(str(n)+' действ')))
        else:
            check(mode, shown.startswith('Реакция' if mode == 'reaction' else 'Свободное'))
    print('Player reference:', dict(counts))
