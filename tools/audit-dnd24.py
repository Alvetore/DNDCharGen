"""Compare public D&D 2024 index entries with the local catalogue. No article downloads."""
import argparse
import json
from pathlib import Path
import re
import subprocess
from urllib.request import urlopen
from bs4 import BeautifulSoup

ROOT = Path(__file__).resolve().parents[1]
PAGES = 'class species backgrounds feats spells bestiary items equipment glossary mechanics inventory monsters bastion'.split()


def read(page, folder):
    if folder:
        return (folder / f'r18-{page}.html').read_text(encoding='utf-8')
    with urlopen(f'https://next.dnd.su/{page}/', timeout=30) as response:
        return response.read().decode('utf-8-sig')


def entries(page, html):
    if page in ('feats', 'spells', 'bestiary', 'items'):
        data = json.JSONDecoder().raw_decode(re.split(r'window.LIST\s*=\s*', html, 1)[1])[0]
        for row in data['cards']:
            yield row['link'].strip('/'), row['title']
        return
    soup = BeautifulSoup(html, 'html.parser')
    if page == 'glossary':
        for title in soup.select('h4.card-title'):
            name = title.get_text(strip=True).split('[')[0].strip()
            link = title.select_one('a[data-ref]')['href'].strip('/')
            # The two headings currently share /encounter. Match Adventure by title.
            if name == 'Приключение':
                link = 'glossary/adventure'
            yield link, name
    elif page == 'bastion':
        # Individual user bastions such as /bastion/102 are not rules.
        if soup.select_one('a[href="/bastion/"]') and 'Бастион' in soup.title.text:
            yield 'bastion', None
    elif page in ('mechanics', 'inventory', 'monsters'):
        for link in sorted({a['href'].strip('/') for a in soup.select(f'a[href^="/{page}/"]')} - {page}):
            yield link, None
    else:
        for a in soup.select(f'a[href^="/{page}/"]'):
            label = a.select_one('.article_title, .list-item-title')
            if label:
                yield a['href'].strip('/'), label.get_text(strip=True)


def norm(s):
    return re.sub(r'\W+', '', s.lower().replace('ё', 'е'))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--snapshot', type=Path, help='Use previously saved r18-*.html indexes offline')
    args = parser.parse_args()
    src = "import {book} from './book.js'; console.log(JSON.stringify([...book.values()].map(e=>[e.source,e.indexName||e.name])))"
    local = {}
    for link, title in json.loads(subprocess.check_output(
            ['node', '--input-type=module', '-e', src], cwd=ROOT, encoding='utf-8')):
        if link:
            local.setdefault(link.split('#')[0].strip('/'), set()).add(norm(title))
    missing = []
    renamed = []
    for page in PAGES:
        rows = list(entries(page, read(page, args.snapshot)))
        if not rows or len(dict(rows)) != len(rows):
            raise ValueError(f'Check structure of {page} index before drawing conclusions')
        for link, title in rows:
            if link not in local:
                missing.append(link)
            elif title and norm(title) not in local[link]:
                renamed.append((link, title))
        print(f'{page:13} {sum(link in local for link, _ in rows)}/{len(rows)}')
    print('Missing', missing)
    print('Check titles', renamed)
    return int(bool(missing or renamed))


if __name__ == '__main__':
    raise SystemExit(main())
