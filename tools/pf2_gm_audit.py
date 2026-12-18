"""Cross-check GM cards against the pinned source packs before publishing the atlas."""
from collections import Counter
from pf2_casting import variants


def audit(records, rows, packs, spells):
    cards = {r[1]: r for r in rows if r[0] >= 18}
    if cards.keys() != records.keys() or len(cards) != 8756:
        raise ValueError(f'GM coverage: {len(cards)}, mismatched keys: {records.keys() ^ cards.keys()}')
    totals = Counter()
    seen = set()
    for key, (section, pack, name, profile) in records.items():
        row = cards[key]
        if (row[0], packs[row[4]], row[3]) != (section, pack, name):
            raise ValueError(f'GM profile mismatch: {key} {pack} {name}')
        if section == 21:
            details = profile['system']['details']
            fields = row[10]
            if bool(details.get('disable')) != bool(fields.get('Отключение')):
                raise ValueError(f'Wrong disable field: {key}')
            if not details.get('disable'):
                totals['no_disable'] += 1
                if not fields.get('Противодействие'):
                    raise ValueError(f'Unexplained missing disable field: {key}')
                if 'Anticipate' in (details.get('description') or ''):
                    totals['disasters'] += 1
                    if not (fields.get('Предвестники') and fields.get('Подготовка')):
                        raise ValueError(f'Missing disaster checks: {key}')
        if section not in (19, 20):
            continue
        embedded = {((item.get('_stats') or {}).get('compendiumSource'), item['name'].split(' (', 1)[0])
                    for item in profile['items'] if item['type'] == 'spell'}
        for block in row[12].get('casting', []):
            for level in block['rows']:
                for spell in level['spells']:
                    if spell.get('key'):
                        totals['linked'] += 1
                        continue
                    # An English label alone cannot identify the spell or its edition.
                    signature, = [pair for pair in embedded if pair in variants and pair[1] == spell['alias']]
                    seen.add(signature)
                    source, title = signature
                    match = spells.get(source)
                    if not source and title == 'Monstrous Bloom':
                        kind = 'story'
                    elif source and not match:
                        kind = 'missing'
                    elif match and match[1] == 13 and title in ('Wish', 'Glyph of Warding', 'Control Weather'):
                        kind = 'ritual'
                    elif match and match[1] == 11 and level['rank'] < match[4]:
                        kind = 'rank'
                    else:
                        raise ValueError(f'Unexpected separate variant: {key} {signature}')
                    if not all(spell.get(k) for k in ('origin', 'reason', 'variant')):
                        raise ValueError(f'Incomplete variant: {key} {signature}')
                    totals[kind] += 1
    expected = dict(linked=31260, missing=368, ritual=19, story=2, rank=15, no_disable=14, disasters=8)
    if totals != expected or seen != variants.keys():
        raise ValueError(f'GM exceptions: {dict(totals)}, mismatched variants: {seen ^ variants.keys()}')
    print('GM reference:', len(cards), 'records,', len(seen), 'variant signatures,', dict(totals))
