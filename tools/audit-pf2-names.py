# -*- coding: utf-8 -*-
"""Compare offline display names with the pinned personal PF2R dictionary.

Run from the repository root. The review queue stays in the ignored .work
directory. Names can legitimately differ, so this never changes the guide.
"""
import csv
from collections import Counter
import hashlib
import json
from pathlib import Path
import re
import subprocess
import zipfile
from pf2_names import companion_excluded, excluded, normalized, searchable


def compare(archive):
    source = """
    import {pfGuide as g} from './pf2-book.js'
    console.log(JSON.stringify([...g.book.values()].filter(e=>e.pack).map(e=>
      [e.pack,e.packName,g.sections[e.type],e.group,e.name,e.otherName,e.lookupName,e.key])))
    """
    cards = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', source]))
    paths = set(archive.namelist())
    compared = Counter()
    differences = []
    exceptions = excluded | companion_excluded
    checked = set()
    kingdom = json.loads(archive.read('data/community/modules/pf2e-kingmaker-tools.json').decode('utf-8-sig'))['pf2e-kingmaker-tools']
    previous = None
    for pack, original, section, group, title, alias, lookup, key in sorted(cards, key=lambda row: row[0]):
        if pack == 'kingmaker-tools':
            _, _, category, identifier = key.split('/')
            category = 'campingActivities' if category == 'camping-activities' else category
            entry = kingdom[category][identifier]
            module = 'Kingmaker'
        else:
            module = 'Companions' if pack.startswith('ac/') else 'PF2e'
            if previous != pack:
                path = (f'data/community/modules/packs/pf2e-animal-companions/pf2e-animal-companions.{pack[3:]}.json'
                        if module == 'Companions' else f'data/community/pf2e/packs/pf2e.{pack}.json')
                entries = json.loads(archive.read(path).decode('utf-8-sig'))['entries'] if path in paths else {}
                previous = pack
            entry = entries.get(original)
        name = entry.get('name') if isinstance(entry, dict) else None
        if not name or not re.search('[а-яё]', name, re.I):
            if alias or lookup:
                raise ValueError(f'No dictionary name for {key}')
            continue
        compared[module] += 1
        identifier = key[3:]
        if normalized(name) != normalized(title):
            note = exceptions.get(identifier, 'Сверить')
            if identifier in exceptions:
                checked.add(identifier)
                if alias or bool(lookup) != (identifier in searchable):
                    raise ValueError(f'Incorrect display or lookup policy: {key}')
            if lookup:
                if alias or normalized(lookup) != normalized(name):
                    raise ValueError(f'Incorrect search spelling: {key}')
                note = 'Только поиск' + (' · ' + note if identifier in exceptions else '')
            elif normalized(name) == normalized(alias or ''):
                note = 'Учтено в поиске'
            differences.append([section, group or '', title, name, original, note, key])
        elif alias or lookup:
            raise ValueError(f'Redundant alternative title for {key}')
    if checked != exceptions.keys():
        raise ValueError(f'Stale exceptions: {checked ^ exceptions.keys()}')
    return compared, sorted(differences)


def main():
    archive = Path('.work/pfsource/pf2r-2.2.3.zip')
    if hashlib.sha256(archive.read_bytes()).hexdigest() != '0e542323c3f6a5d58e9fec0e7179bafcdfb781b5d58e69706c60ecf0995fd8f8':
        raise ValueError(f'Unexpected revision: {archive}')
    with zipfile.ZipFile(archive) as dictionary:
        compared, differences = compare(dictionary)
    report = Path('.work/pf2-name-review.tsv')
    with report.open('w', encoding='utf-8-sig', newline='') as output:
        writer = csv.writer(output, delimiter='\t')
        writer.writerow(['Раздел', 'Группа', 'Кузница', 'PF2R', 'Оригинал', 'Пометка', 'ID'])
        for row in differences:
            writer.writerow(["'" + s if s.lstrip().startswith(('=', '+', '-', '@')) else s for s in row])
    print(f'Compared {sum(compared.values())} names {dict(compared)}, {len(differences)} differences in {report}')
    if any(row[-2] == 'Сверить' for row in differences):
        raise ValueError('Unreviewed names in ' + str(report))


if __name__ == '__main__':
    main()
