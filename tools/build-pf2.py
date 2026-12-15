# -*- coding: utf-8 -*-
"""Rebuild the offline PF2e reference. Run from repository root with Python 3.9+ and Node.
Inputs in .work/pfsource: the four archives listed in SOURCES.md. None are distributed.
Only names, parameters, associations and structured game facts are exported, never HTML or scripts.
"""
import collections
import hashlib
import json
from pathlib import Path
import re
import subprocess
import tarfile
import zipfile
import pf2_player as player

root = Path('.work/pfsource')
def checked(name, digest):
    path = root/name
    if hashlib.sha256(path.read_bytes()).hexdigest() != digest:
        raise ValueError(f'Unexpected {name} revision')
    return path

glossary = zipfile.ZipFile(checked('pf2r-2.2.3.zip', '0e542323c3f6a5d58e9fec0e7179bafcdfb781b5d58e69706c60ecf0995fd8f8'))
archive = checked('pf2e-srd.tar.gz', 'b2c53caa667abe43a6399dce2a22fff9f127db00f28c111cf6c270acb1dc73b2')
source = "import {pfGuide as g} from './pf2-base.js'; console.log(JSON.stringify([...g.book.values()].slice(0,g.baseSize).map(e=>[e.key.slice(3),e.type,e.name,e.en])))"
base = json.loads(subprocess.check_output(['node','--input-type=module','-e',source]))
def dump(x):
    return json.dumps(x,ensure_ascii=False,separators=(',',':'))

def norm(text):
    return re.sub(r'\W','',text.lower().replace('’',"'").replace('‑','-'))
def join(seq, sep=', '):
    return sep.join(dict.fromkeys(str(x) for x in seq if x is not None and x!=''))
def value(x):
    return x.get('value') if isinstance(x,dict) else x
def val(s,k):
    return value(s.get(k))
def clean(v):
    if not isinstance(v,str):
        return ''
    v=re.sub(r'@\w+\[[^\]]+\]\{([^}]+)\}',r'\1',v)
    if '@UUID' in v:return ''
    return re.sub(r'\s+',' ',re.sub(r'<[^>]+>','',v)).strip()
def bonus(n):
    return f'{n:+}' if isinstance(n,int) else ''
def die(f):
    return re.sub(r'(\d)d(?=\d)',r'\1к',str(f).replace('@item.rank','ранг'))
def section(p,path,t):
    if t=='army':return 23
    if t=='vehicle':return 16
    if t=='hazard':return 21
    if t=='npc':return 20 if p in ['pathfinder-npc-core','npc-gallery'] else 19
    if p=='spells':return 13 if '/rituals/' in path else 11
    if p=='feats':return 12 if '/archetype/' in path else 8
    if p=='kingmaker-features':return 23 if '/effects/' not in path else None
    return {'actions':1,'adventure-specific-actions':1,'ancestries':4,'heritages':5,'backgrounds':6,
            'classes':7,'class-features':9,'ancestry-features':9,'equipment':10,'familiar-abilities':14,
            'deities':15,'boons-and-curses':15,'bestiary-ability-glossary-srd':22,
            'bestiary-family-ability-glossary':22}.get(p)

pack_name={'class-features':'classfeatures','actions':'actionspf2e','feats':'feats-srd','equipment':'equipment-srd',
           'ancestry-features':'ancestryfeatures','spells':'spells-srd','fall-of-plaguestone':'fall-of-plaguestone-bestiary'}
def dictionary(p):
    path='data/community/pf2e/packs/pf2e.'+pack_name.get(p,p)+'.json'
    if path not in glossary.namelist():return {}
    return json.loads(glossary.read(path).decode('utf-8-sig'))['entries']
labels=json.loads(glossary.read('data/community/pf2e/pf2e.json').decode('utf-8-sig'))['PF2E']
languages=labels['Actor']['Creature']['Language']
terms={norm(k[5:]):v for k,v in labels.items() if k.startswith('Trait') and isinstance(v,str) and len(v)<68 and '{' not in v}
terms.update({'fly':'полёт','swim':'плавание','climb':'лазание','burrow':'рытьё','darkvision':'тёмное зрение','scent':'нюх','lowlightvision':'сумеречное зрение','greaterdarkvision':'глубокое тёмное зрение','tremorsense':'чувство вибрации','lifesense':'чувство жизни','class':'Класс','common':'Всеобщий'})
terms.update(dict(zip('acid bleed bludgeoning cold electricity fire force mental negative piercing poison positive slashing sonic spirit vitality void'.split(),
                      'кислота кровотечение дробящий холод электричество огонь сила ментальный негатив колющий яд позитив рубящий звук дух жизненность пустота'.split())))
skills=dict(zip('acrobatics athletics thievery survival diplomacy intimidation performance medicine arcana deception society occultism nature religion crafting stealth perception lore'.split(),
                'Акробатика Атлетика Воровство Выживание Дипломатия Запугивание Исполнение Медицина Мистицизм Обман Общество Оккультизм Природа Религия Ремесло Скрытность Внимание Знание'.split()))
stats=dict(zip('str dex con int wis cha'.split(),'СИЛ ЛОВ ТЕЛ ИНТ МДР ХАР'.split()))
ranks=['Без обучения','Обучен','Эксперт','Мастер','Легенда']
rarity={'common':'Обычная','uncommon':'Необычная','rare':'Редкая','unique':'Уникальная'}
saves=dict(fortitude='Стойкость',reflex='Рефлекс',will='Воля',maneuver='Манёвр',morale='Боевой дух')
traditions=dict(arcane='Арканная',divine='Божественная',occult='Оккультная',primal='Природная')
size=dict(tiny='Крошечный',sm='Маленький',med='Средний',lg='Большой',huge='Огромный',grg='Исполинский')
duration={'free':'Свободное','passive':'Пассивное','reaction':'Реакция','1 to 3':'◆–◆◆◆','1 or 2':'◆ / ◆◆','2 or 3':'◆◆ / ◆◆◆','2 to 2 rounds':'◆◆ – 2 раунда','touch':'Касание','varies':'По ситуации','unlimited':'Без ограничения'}
def time(v):
    if not v:return ''
    if str(v) in ['1','2','3']:return '◆'*int(v)
    return re.sub(r'\b(feet|minutes?|hours?|days?|weeks?|rounds?)\b',lambda m:{'feet':'фт.','minute':'мин.','hour':'ч.','day':'дн.','week':'нед.','round':'раунд.'}[m[1].rstrip('s')],duration.get(v,str(v)))

def term(s):
    if not s:return ''
    return skills.get(s) or terms.get(norm(s)) or s.replace('-',' ')
def profile(s):
    return s.get('publication') or s.get('details',{}).get('publication') or {}
def price(m):
    return join((f'{n} {unit}' for k,unit in [('pp','пм'),('gp','зм'),('sp','см'),('cp','мм')] if (n:=m.get(k))), ' ')
def costs(s):
    a=val(s,'actionType')
    return time(val(s,'actions') or a)
def attrs(x):
    return [stats[k] for k in stats if k in x]
def boosts(s):
    return ' + '.join('свободное' if len(a['value'])==6 else ' / '.join(attrs(a['value'])) for a in s.get('boosts',{}).values() if a.get('value'))

existing={(t,norm(e)):(k,n) for k,t,n,e in base if e}
stable={k for k,t,n,e in base}
def load():
    with tarfile.open(archive,mode='r|gz') as tar:
        for member in tar:
            if not member.isreg() or '/packs/pf2e/' not in member.name or not member.name.endswith('.json'):continue
            path=member.name.split('/packs/pf2e/',1)[1]
            p=path.split('/')[0]
            a=json.load(tar.extractfile(member))
            if not isinstance(a,dict) or 'type' not in a or 'system' not in a:continue
            t=section(p,path,a['type'])
            if t is not None:yield p,path,t,a

# Index names once, including the original keys used by saved heroes and bookmarks.
data=collections.defaultdict(list)
for p,path,t,a in load():data[p].append((path,t,a))
spell_ranks={a['name']:0 if 'cantrip' in a['system']['traits']['value'] else val(a['system'],'level')
             for _,t,a in data['spells'] if t==11}
fire_staff=next(val(a['system'],'description') for _,_,a in data['equipment'] if a['name']=='Staff of Fire (Greater)')
ids={}
gm_titles={}
for line in Path(__file__).with_name('pf2_gm.tsv').read_text(encoding='utf-8-sig').splitlines():
    key,en,title=line.split('\t')
    if key in gm_titles or not re.search('[а-яё]',title,re.I) or any(x in title for x in ('<','>','@UUID','[[')):
        raise ValueError(f'Invalid GM entry: {key}')
    gm_titles[key]=(en,title)

labels_by_id={}
lookup={}
classes={}
ancestries={}
archetypes={}
seen=set()
for p in sorted(data):
    lex=dictionary(p)
    for path,t,a in data[p]:
        en=a['name']
        old=existing.get((t,norm(en))) if t in [1,4,5,6,7,8,9,10,11] else None
        if t==5 and en in ['Gandharva','Kanchil','Leungli']:old=existing.get((5,norm(en+' Sprite')))
        if t==8 and en=='Tumble Behind (Rogue)':old=existing.get((8,'tumblebehind'))
        if old and old[0] in seen:old=None
        name=clean(lex.get(en,{}).get('name')) or en
        key='db/'+a['_id']
        if old:key,name=old
        if t==7:name={'Exemplar':'Экземплар','Magus':'Колдун','Commander':'Командор'}.get(en,name)
        if t==4:name={'Faun':'Фавн','Gremlin':'Гремлин','Nymph':'Нимфа'}.get(en,name)
        if key in seen:key+='-'+p
        assert key not in seen and re.fullmatch(r'[\w/-]+',key),key
        if key in player.notes:name=player.notes[key][1]
        if key in gm_titles:name=gm_titles[key][1]
        seen.add(key)
        ids[path]=key
        labels_by_id[key]=name
        lookup[pack_name.get(p,p),en]=key
        lookup[pack_name.get(p,p),a['_id']]=key
        if t==7:classes[en.lower()]=key
        if t==4:ancestries[en.lower().replace(' ','-')]=key
        if t==12 and ('dedication' in a['system']['traits']['value'] or en.endswith(' Dedication')):
            archetypes[path.split('/')[2]]=key
# These archetype feats belong to artifacts, not to ordinary dedication slots.
for slug,title in [('gelid-shard','Gelid Shard'),('splinter-of-finality','Splinter of Finality'),('ursine-avenger-hood','Ursine Avenger Hood')]:
    archetypes[slug]=lookup['equipment-srd',title]
for k,t,n,en in base:
    if t==2:lookup['conditionitems',en]=k
    labels_by_id[k]=n
for group in [classes,ancestries]:
    terms.update({norm(en):labels_by_id[k] for en,k in group.items()})
print('Base matches',len(seen&stable),'of',len(stable),'classes',len(classes),'archetypes',len(archetypes))
equipment_names={norm(a['name']):ids[path] for path,t,a in data['equipment']}

def uuid(v):
    m=re.match(r'(?:Compendium\.)?pf2e\.([^.]+)\.(?:Item|Actor)\.(.+)$',v)
    if m:return lookup.get((m[1],m[2]))
def targets(s):
    for x in (s.get('items') or {}).values():
        yield uuid(x.get('uuid',''))
    for x in s.get('rules',[]):
        if x.get('key')=='GrantItem':yield uuid(x.get('uuid',''))
    for m in re.finditer(r'@UUID\[([^\]]+)\]',val(s,'description') or ''):yield uuid(m[1])

def actor_items(a,x):
    names={v.get('id'):v.get('name') for v in x.get('items',[]) if isinstance(v,dict)}
    for item in a.get('items',[]):
        yield (item['type'],clean(names.get(item['_id'])) or item['name'],item['system'],item['name'])

def impact(s):
    # Extract numeric checks and effects, never free-form adventure or setting text.
    text=val(s,'description') or ''
    result=[]
    for typ,dc in re.findall(r'@Check\[([\w-]+)([^\]]*)\]',text):
        m=re.search(r'\bdc:(\d+)',dc)
        result.append((saves.get(typ) or term(typ))+(' СЛ '+m[1] if m else ''))
    for n,typ in re.findall(r'(\d+d\d+(?:[+-]\d+)?)\[(\w+)\]',text):
        result.append(die(n)+' · '+term(typ))
    for n,unit in re.findall(r'\b(\d+)[ -](foot|feet|rounds?|minutes?|hours?|days?)\b',text):
        result.append(time(n+' '+unit.replace('foot','feet')))
    return join(result[:8],' · ')

domain_names=dict(zip('abomination air ambition change cities cold confidence creation darkness death decay delirium destruction disorientation dragon dreams dust duty earth family fate fire freedom glyph healing indulgence introspection knowledge lightning luck magic metal might moon naga nature nightmares nothingness pain passion perfection plague protection repose secrecy sorrow soul star sun swarm time toil travel trickery truth tyranny undeath vigil void water wealth wood wyrmkin zeal'.split(),
    'Мерзость Воздух Амбиции Изменения Города Холод Уверенность Созидание Тьма Смерть Разложение Бред Разрушение Дезориентация Дракон Сны Пыль Долг Земля Семья Судьба Огонь Свобода Глиф Исцеление Наслаждение Самопознание Знание Молния Удача Магия Металл Мощь Луна Нага Природа Кошмары Ничто Боль Страсть Совершенство Чума Защита Покой Тайны Скорбь Душа Звёзды Солнце Рой Время Труд Путешествие Хитрость Истина Тирания Нежить Бдение Пустота Вода Богатство Дерево Драконье_родство Рвение'.replace('_','-').split()))
action_group=dict(class_='Классы',basic='Основные',skill='Навыки',exploration='Исследование',downtime='Свободное время',
    archetype='Архетипы',ancestry='Народы',background='Происхождения',subsystems='Подсистемы',spells='Магия',equipment='Снаряжение',vehicles='Транспорт')
gear_group=dict(weapon='Оружие',armor='Броня',shield='Щиты',consumable='Расходники',ammo='Боеприпасы',treasure='Ценности',backpack='Контейнеры',kit='Наборы',equipment='Предметы')
gear_types=dict(potion='Зелья',talisman='Талисманы',elixir='Эликсиры',wand='Жезлы',poison='Яды',catalyst='Катализаторы',snare='Западни',gadget='Гаджеты',mutagen='Мутагены',oil='Масла',fulu='Фулу',scroll='Свитки')
km={'kingdom-activities':'Занятия королевства','kingdom-feats':'Черты королевства','army-tactics':'Тактики','army-conditions':'Состояния войск','kingdom-features':'Умения королевства','army-war-actions-basic':'Действия войск','army-war-actions-tactical':'Тактические действия'}
fallback={1:'turn',4:'boosts',5:'boosts',6:'boosts',7:'rank',8:'rank',9:'rank',10:'bulk',11:'magic',12:'rank',13:'magic',14:'familiar',15:'skill/Религия',16:'bulk',19:'gm-encounter',20:'gm-encounter',21:'seek',22:'save',23:'gm-kingdom'}
sources=[]
packs=[]
rows=[]
aliases={}
def index(seq,item):
    if item not in seq:seq.append(item)
    return seq.index(item)

def mechanics(s):
    labels={'saving-throw':'Спасброски','ac':'КБ','skill-check':'Навыки','strike-damage':'Урон Удара',
            'hp':'ПЗ','initiative':'Инициатива','land-speed':'Скорость','fly-speed':'Полёт',
            'swim-speed':'Плавание','attack-roll':'Атака','damage':'Урон','spell-dc':'СЛ магии',**skills,**saves}
    for r in s.get('rules',[]):
        k=r.get('key')
        n=r.get('value')
        if not isinstance(n,int) or isinstance(n,bool):continue
        if k=='FlatModifier':
            sel=r.get('selector',[])
            what=join(labels.get(x) for x in (sel if isinstance(sel,list) else [sel]))
            if what:
                typ={'status':'состояния','circumstance':'обстоятельств','item':'предмета'}.get(r.get('type'),'')
                yield (what+' '+bonus(n)+' '+typ).strip()
        if k=='Resistance' and isinstance(r.get('type'),str):
            yield 'Сопротивление · '+term(r['type'])+' '+str(n)

def prepare(p,path,t,a,x):
    en=a['name']
    key=ids[path]
    name=labels_by_id[key]
    s=a['system']
    cat=s.get('category')
    tag=s.get('traits',{})
    tr=tag.get('value',[])
    d=s.get('details',{})
    att=s.get('attributes',{})
    lvl=val(s,'level') if 'level' in s else val(d,'level')
    if lvl==0 and t in [1,8,9,12,14,15]:lvl=None
    pub=profile(s)
    book=pub.get('title','') or ('Pathfinder Kingmaker' if t==23 else 'Pathfinder')
    sub=path.split('/')[1]
    fk=next((k for k in tr if k in ancestries),None)
    owners=[classes[k] for k in tr if k in classes]
    jobs=[labels_by_id[k] for k in owners]
    group=''
    fields={}
    links=[]
    extra={}
    lines=[]
    brief=''
    detail=''
    def field(name,v):
        if v is not None and v!='' and v!=[]:fields[name]=v
    def connect(k):
        if k and k!=key and k not in links:links.append(k)
    def grant(label,seq):
        seq=list(filter(None,seq))
        field(label,join(labels_by_id[k] for k in seq))
        for k in seq:connect(k)
    def add_skills(sk):
        for k in sk:
            if k in skills:connect('perception' if k=='perception' else 'skill/'+skills[k])
    for k in owners:connect(k)
    if fk:connect(ancestries[fk])
    if t in [1,8,9,12,14,22,23]:
        if t==1:group='Приключения' if p=='adventure-specific-actions' else action_group.get('class_' if sub=='class' else sub,'Другие')
        if t==8:
            group={'class':'Класс','skill':'Навык','general':'Общая','mythic':'Мифическая','ancestry':'Народ'}.get(sub,'Особая')
            if sub=='ancestry':
                folkkeys=[ancestries[k] for k in tr if k in ancestries]
                if not folkkeys and path.split('/')[2] in ancestries:folkkeys=[ancestries[path.split('/')[2]]]
                if folkkeys:extra['audience']=[labels_by_id[k] for k in folkkeys]
        if t==9:group='Народ' if p=='ancestry-features' else 'Мифическое призвание' if cat=='calling' else 'Класс'
        if t==12:
            slug=path.split('/')[2]
            parent=archetypes.get(slug)
            group='Посвящение' if 'dedication' in tr else 'Навык' if cat=='skill' else 'Черта архетипа'
            fallback_name='Сигнифер Адских Рыцарей' if slug=='hellknight-signifer' else slug.replace('-',' ').title()
            extra['archetype']=labels_by_id.get(parent,fallback_name)
            connect(parent)
        cost=costs(s)
        if t==1:cost=player.action_time(en,cost,tr)
        if t==14:
            if sub=='witch':
                group='Дар покровителя'
                cost='Сотворение или поддержание сглаза'
            elif sub=='specific-familiary-abilities':group='Особый фамильяр'
            else:group=player.familiar_groups[en]
            cost=player.familiar_costs.get(en,cost)
            for other in player.familiar_links.get(en,[]):connect(lookup['familiar-abilities',other])
        if t==22:group='Общая' if p.endswith('srd') else 'Семейство'
        if t==23:group=km.get(sub,'Войска')
        if t in [1,8,9,11,12]:extra['job']=jobs or ['Без класса']
        req=[]
        for i,v in enumerate(val(s,'prerequisites') or []):
            text=v.get('value','')
            label=''
            for pack in ['feats-srd','classfeatures']:
                target=lookup.get((pack,text))
                connect(target)
                if target:label=labels_by_id[target]
            translated=x.get('prerequisites') or {}
            item=translated.get(str(i),{}) if isinstance(translated,dict) else {}
            localized=clean(value(item))
            if key in player.notes and not re.search('[а-яё]',localized,re.I):
                localized=label or player.prerequisite(text,skills,ranks)
            if t==12 and (localized or text)=='way of the spellshot':localized='Путь магического стрелка'
            if t==12 and (localized or text)=='Golden Legionnaire Dedication':localized=label
            req.append(localized or text)
        field('Требования',join(req,' · '))
        if jobs:field('Класс',join(jobs))
        if t==12:field('Архетип',extra['archetype'])
        if t==8 and extra.get('audience'):field('Народ',join(extra['audience']))
        field('Применение',cost)
        freq=s.get('frequency')
        if freq:field('Частота',str(freq['max'])+' / '+{'day':'день','turn':'ход','round':'раунд','PT1M':'минуту','PT10M':'10 мин.','PT1H':'час','P1D':'день','P1W':'неделю','P1M':'месяц','P1Y':'год'}.get(freq['per'],freq['per']))
        elif t==14:field('Частота',player.familiar_frequency.get(en))
        if t==1:field('Частота',player.action_frequency(en))
        grant('Даёт',[uuid(i.get('uuid','')) for i in s.get('rules',[]) if i.get('key')=='GrantItem'])
        field('Параметры',impact(s))
        detail=join([group if not jobs else join(jobs,' / '),str(lvl)+' ур.' if lvl!=None else cost],' · ')
        if t==23 and a['type']=='army':
            field('КБ',val(s,'ac'));field('ПЗ',att['hp']['max']);field('Порог бегства',att['hp'].get('routThreshold'))
            field('СЛ найма',s.get('recruitmentDC'));field('Потребление',s.get('consumption'))
            field('Разведка',bonus(s.get('scouting')));field('Манёвр',bonus(s['saves']['maneuver']));field('Боевой дух',bonus(s['saves']['morale']))
    elif t==4:
        group=rarity.get(tag['rarity'],'Обычная')
        field('ПЗ',s.get('hp'));field('Скорость',str(s.get('speed'))+' фт.');field('Размер',size.get(s.get('size')))
        field('Повышения',boosts(s));field('Недостаток',boosts({'boosts':s.get('flaws',{})}))
        field('Зрение',{'normal':'Обычное','low-light-vision':'Сумеречное','darkvision':'Тёмное'}.get(s.get('vision')))
        field('Языки',join(languages[k] for k in s['languages']['value']))
    elif t==5:
        folk=(s.get('ancestry') or {}).get('slug')
        connect(ancestries.get(folk))
        group=extra['folk']=labels_by_id.get(ancestries.get(folk),'Универсальная')
        field('Народ',group);field('Параметры',impact(s))
    elif t==6:
        group={'common':'Обычное','uncommon':'Необычное','rare':'Редкое','unique':'Уникальное'}[tag['rarity']]
        first=s.get('boosts',{}).get('0',{}).get('value',[])
        extra['stats']=attrs(first) or ['Особые']
        field('Повышения',boosts(s))
        sk=s['trainedSkills']
        fixed,choices,pairs,options=player.background_rules(en,s,skills)
        training=sk['value']+choices
        extra['training']=[skills[k] for k in training] or ['Без навыка']
        add_skills(training)
        field('Обучение',join([join(skills[k] for k in sk['value']),join((skills[k] for k in choices),' / ')]))
        lore=x.get('lore') or {}
        lore_names=[(clean(lore.get(str(i))) if isinstance(lore,dict) else '') or n for i,n in enumerate(sk.get('lore',[]))]
        count=player.lore_count.get(en,1)
        if en in player.custom_lore:
            field('Знание','На выбор' if count==1 else f'На выбор · {count}')
        elif en in player.lore_options:
            field('Знание',(f'Выберите {count} · ' if count>1 else '')+join(player.lore_options[en],' / '))
        else:
            field('Знание',join(player.lores.get(n,n) for n in lore_names))
        grant('Черты',map(uuid,fixed))
        if pairs:
            lines_by_skill=[]
            for skill,ref in pairs.items():
                k=uuid(ref)
                connect(k)
                lines_by_skill.append(join([skills[skill],player.skill_lore.get(en,{}).get(skill),labels_by_id[k]],' — '))
            field('По выбранному навыку',join(lines_by_skill,' / '))
        if options:
            for ref in options:connect(uuid(ref))
            field('Черта на выбор',join((labels_by_id[uuid(ref)] for ref in options),' / '))
        detail=join([group,boosts(s)],' · ')
    elif t==7:
        group='Заклинатель' if s['spellcasting'] else 'Боевой' if s['hp']>=10 else 'Специалист'
        ability=join(attrs(s['keyAbility']['value']),' / ')
        if en=='Psychic':ability='ИНТ / ХАР'
        assert ability,en
        detail=ability+' · '+str(s['hp'])+' ПЗ/ур.'
        field('Ключевая',ability)
        field('ПЗ за уровень',str(s['hp'])+' + ТЕЛ')
        field('В Кузнице','Только справочник')
        field('Внимание',ranks[s['perception']])
        for k,v in s['savingThrows'].items():field(saves[k],ranks[v])
        sk=s['trainedSkills']
        field('Обучение',join([*map(term,sk['value']),str(sk['additional'])+' + ИНТ навыков']))
        add_skills(sk['value'])
        for cat,title in [('attacks','Атаки'),('defenses','Защита')]:
            types={'advanced':'сложное','simple':'простое','martial':'воинское','unarmed':'безоружные','heavy':'тяжёлая','light':'лёгкая','medium':'средняя','unarmored':'без брони'}
            field(title,join((types[k]+' — '+ranks[v].lower() for k,v in s[cat].items() if k in types and v),' · '))
        changes=collections.defaultdict(list)
        for k,title in [('ancestryFeat','черта народа'),('generalFeat','общая черта'),('classFeat','черта класса'),('skillFeat','черта навыка'),('skillIncrease','повышение навыка')]:
            for n in val(s,k+'Levels'):changes[n].append(title)
        for v in s['items'].values():
            k=uuid(v['uuid'])
            connect(k)
            changes[v['level']].append(labels_by_id.get(k,v['name']))
        lines=['Развитие класса','Ур.\tПЗ без ТЕЛ\tУмения и выборы']
        for n in range(1,21):
            if n%5==0:changes[n].append('повышения характеристик')
            lines.append(str(n)+'\t'+str(s['hp']*n)+'\t'+(join(changes[n]) or '—'))
    elif t in [11,13]:
        rank=0 if 'cantrip' in tr else lvl
        extra['rank']=rank
        extra['job']=jobs or ['Без класса']
        traditions_here=[traditions[k] for k in tag.get('traditions',[])]
        extra['tradition']=traditions_here or ['Особая']
        group=('Ритуал' if t==13 else 'Невозможное' if sub=='impossible-spells' else
               ('Композиция' if 'composition' in tr and not rank else 'Фокусировка') if 'focus' in tr else 'Заговор' if not rank else 'Заклинание')
        # Channel Arrogance explicitly offers one OR three actions despite the pack's range.
        casting='◆ / ◆◆◆' if en=='Channel Arrogance' else time(val(s,'time'))
        detail=join(['Заговор' if not rank else str(rank)+' ранг',casting],' · ')
        field('Традиции',join(traditions_here));field('Класс',join(jobs))
        field('Сотворение',casting)
        for label,k in [('Цель','target'),('Дальность','range'),('Длительность','duration')]:
            text=clean(x.get(k)) or time(val(s,k))
            if en=='Turnip Lantern' and k=='target':continue  # Pack repeats duration as target.
            if key in player.notes:text=player.spell_fields.get(text,text)
            if k=='duration' and s['duration']['sustained'] and 'поддерж' not in text.lower():text=('Поддержание · '+text).strip(' ·')
            field(label,die(text))
        if s.get('area'):
            q=s['area']
            field('Область',{'burst':'Взрыв','emanation':'Эманация','cone':'Конус','line':'Линия','cube':'Куб','square':'Квадрат','cylinder':'Цилиндр радиусом'}.get(q['type'],q['type'])+' '+str(q['value'])+' фт.')
        defense=s.get('defense') or {}
        save=defense.get('save')
        if save:
            field('Спасбросок',saves.get(save['statistic'],save['statistic'])+(' · базовый' if save['basic'] else ''))
            connect('save')
        if 'attack' in tr:field('Атака','Против КБ');connect('map')
        ritual=s.get('ritual')
        if ritual:
            field('Основная проверка',ritual['primary']['check']);field('Помощники',ritual['secondary']['casters']);field('Доп. проверки',ritual['secondary']['checks'])
        field('Стоимость',player.spell_costs.get(en,val(s,'cost')))
        field('Кости',join((die(v['formula'])+' '+term(v['type']) for v in player.spell_damage(en,s).values()),' + '))
        # The rank panel owns both spell and ritual changes (build-pf2-magic.py).
        if 'focus' in tr:connect('refocus')
        if s['duration']['sustained']:connect('sustain')
        connect('cast')
    elif t==10:
        group=gear_group[a['type']]
        if cat in gear_types:group=gear_types[cat]
        elif 'bomb' in tr:group='Бомбы'
        elif 'staff' in tr:group='Посохи'
        elif 'grimoire' in tr:group='Гримуары'
        elif 'tattoo' in tr:group='Татуировки'
        elif 'rune' in tr or ' rune ' in en.lower():group='Руны'
        elif 'artifact' in tr:group='Артефакты'
        pr=s.get('price',{})
        cost=price(value(pr) or {})
        if pr.get('per',1)>1 and cost:cost+=' за '+str(pr['per'])
        detail=join([str(lvl)+' ур.' if lvl!=None else '',cost],' · ')
        bulk=val(s,'bulk')
        field('Цена',cost);field('Нагрузка','Л' if bulk==0.1 else '—' if bulk==0 else bulk)
        if s.get('acBonus')!=None:field('Бонус КБ',bonus(s['acBonus']))
        if a['type']=='armor':
            field('Предел ЛОВ',s.get('dexCap'));field('Штраф проверок',s.get('checkPenalty'));field('СИЛ',s.get('strength'))
        if a['type']=='shield':field('Твёрдость',s.get('hardness'));field('ПЗ',s['hp']['max'])
        if s.get('speedPenalty'):field('Скорость',str(s['speedPenalty'])+' фт.')
        damage=s.get('damage') or {}
        if damage.get('die'):field('Урон',die(str(damage.get('dice',1))+damage['die'])+' '+term(damage.get('damageType')))
        if damage.get('formula'):field('Кости',die(damage['formula'])+' '+term(damage.get('type')))
        if s.get('range'):field('Дистанция',str(s['range'])+' фт.')
        if s.get('group'):field('Группа',player.groups.get(s['group'],term(s['group'])))
        if cat in ['simple','martial','advanced','light','medium','heavy']:field('Категория',{'simple':'Простое','martial':'Воинское','advanced':'Сложное','light':'Лёгкая','medium':'Средняя','heavy':'Тяжёлая'}[cat])
        if s.get('uses',{}).get('max'):field('Заряды',s['uses']['max'])
        field('Параметры',impact(s))
        # Bounty's Light explicitly functions as a greater staff of fire.
        description=fire_staff if en=="Bounty's Light" else val(s,'description') or ''
        magic=player.magic_equipment(group,en,description,spell_ranks)
        if magic:
            activation,note,spell_rows=magic
            field('Применение',activation)
            lines.append(note)
            if spell_rows:
                extra['itemSpells']=[]
                for rank,names in spell_rows:
                    keys=[lookup['spells-srd',name] for name in names]
                    extra['itemSpells'].append([rank,keys])
                    for target in keys:connect(target)
    elif t==15:
        if p=='deities':
            group={'deity':'Божество','pantheon':'Пантеон','philosophy':'Философия','covenant':'Завет'}[cat]
            if cat=='pantheon':
                members=player.pantheon_members(en,val(s,'description'))
                grant('Участники',(lookup['deities',member] for member in members))
            field('Навык',join(map(term,s['skill'])))
            field('Характеристики',join(attrs(s['attribute'])))
            field('Источник',join({'heal':'Исцеление','harm':'Нанесение ран'}.get(k,k) for k in s['font']))
            field('Освящение',player.sanctification(s.get('sanctification')))
            field('Домены',join(domain_names.get(k,k) for k in s['domains']['primary']))
            field('Альтернативные',join(domain_names.get(k,k) for k in s['domains']['alternate']))
            extra['domain']=[domain_names.get(k,k) for k in s['domains']['primary']+s['domains']['alternate']] or ['Без домена']
            add_skills(s.get('skill',[]))
            preferred=[]
            for k in s['weapons']:
                if k in player.divine_attacks:
                    preferred.append(player.divine_attacks[k])
                else:
                    item=equipment_names[norm(k)]
                    connect(item)
                    preferred.append(labels_by_id[item])
            field('Предпочтение',join(preferred))
            for rank,v in s['spells'].items():
                spell=uuid(v)
                connect(spell)
                field('Ранг '+rank,labels_by_id[spell].replace('[Legacy]','(прежняя версия)'))
        else:
            # Use the named intervention, since Irori's curses have category deityboon.
            effect=en.startswith('Effect: ')
            intervention=en
            if effect:
                intervention=re.search(r'Granted by @UUID\[Compendium\.pf2e\.boons-and-curses\.Item\.([^\]]+)\]',val(s,'description'))[1]
                grant('Причина',[lookup[p,intervention]])
            owner,kind=intervention.split(' - ')
            degree,flavor=kind.split()
            group='Эффект' if effect else {'Boon':'Дар','Curse':'Проклятие'}[flavor]
            extra['degree']={'Minor':'Небольшая','Moderate':'Умеренная','Major':'Серьёзная'}[degree]
            grant('Покровитель',[lookup['deities',owner]])
            field('Степень',extra['degree'])
            field('Параметры',impact(s).replace('flat СЛ','Чистая проверка СЛ'))
            for target in targets(s):connect(target)
    elif t in [16,19,20,21]:
        if t==16:
            group=size.get(val(tag,'size'),'Транспорт')
            if d.get('price'):field('Цена',str(d['price'])+' зм')
            field('Экипаж',clean(x.get('crew')) or d.get('crew'))
            field('Пассажиры','12 (в душе пилота)' if en=='Bunta' else d.get('passengers'))
            speed,extra['travel']=player.vehicle_motion(en,d['speed'])
            field('Скорость',speed)
            field('Тяга',player.vehicle_team(d['speed']))
            checks,training=player.vehicle_checks(d['pilotingCheck'],skills)
            field('Управление',checks)
            field('Среда',join(extra['travel']))
            space=d['space']
            field('Д × Ш × В',' × '.join(str(space[k]) for k in ('long','wide','high'))+' фт.')
            for action in ('Take Control','Drive','Stop'):connect(lookup['actionspf2e',action])
            add_skills(training)
            connect('bulk')
            field('СЛ столкновения',val(att,'collisionDC'))
            field('Урон столкновения',die(val(att,'collisionDamage')) if val(att,'collisionDamage') else '')
        elif t==21:
            group='Комплексная' if d.get('isComplex') else 'Простая'
            field('Скрытность',bonus(val(att,'stealth')))
            field('Отключение',impact({'description':d.get('disable') or ''}))
        else:
            group=next((term(k) for k in tr if k in ['aberration','animal','astral','beast','celestial','construct','dragon','elemental','ethereal','fey','fiend','fungus','giant','humanoid','monitor','ooze','plant','spirit','undead','swarm','troop']), 'Другие')
            field('Внимание',bonus(s.get('perception',{}).get('mod')))
            field('Чувства',join(term(v.get('type'))+(' '+str(v['range'])+' фт.' if v.get('range') else '') for v in s.get('perception',{}).get('senses',[])))
            field('Размер',size.get(val(tag,'size')))
            speed=att.get('speed',{})
            if speed:field('Скорость',join([str(val(att,'speed'))+' фт.' if val(att,'speed') else '',*[term(v['type'])+' '+str(v['value'])+' фт.' for v in speed.get('otherSpeeds',[])]]))
            field('Характеристики',join([stats[k]+' '+bonus(s['abilities'][k]['mod']) for k in stats if k in s.get('abilities',{})],' · '))
            field('Навыки',join([term(k)+' '+bonus(v.get('base')) for k,v in s.get('skills',{}).items()]))
        field('КБ',val(att,'ac'))
        if att.get('hp',{}).get('max'):field('ПЗ',att['hp']['max'])
        if val(att,'hardness'):field('Твёрдость',val(att,'hardness'))
        field('Спасброски',join((saves.get(k,k)+' '+bonus(val(s['saves'],k)) for k in s.get('saves',{})),' · '))
        for k,label in [('resistances','Сопротивление'),('weaknesses','Слабости'),('immunities','Иммунитет')]:
            field(label,join([term(v['type'])+(' '+str(v['value']) if v.get('value') else '') for v in att.get(k,[])]))
        if t!=16:
            brief=join([label+' '+str(fields[label]) for label in ['КБ','ПЗ','Внимание','Скрытность','Спасброски'] if label in fields],' · ')
        detail=join([group,str(lvl)+' ур.'],' · ')
        for typ,item,r,original in actor_items(a,x):
            if t==16:
                # The explicit Space entry overrides token dimensions in some packs.
                if original=='Space':
                    dims=re.findall(r'(\d+) feet (?:long|wide|high)',val(r,'description'))
                    if len(dims)!=3:raise ValueError(f'Invalid dimensions: {en}')
                    fields['Д × Ш × В']=' × '.join(dims)+' фт.'
                    continue
                item=player.vehicles.get(item,item)
            if typ=='melee':
                dmg=join([die(v['damage'])+' '+term(v.get('damageType')) for v in r.get('damageRolls',{}).values()],' + ')
                lines.append('• '+join([item,bonus(val(r,'bonus')),dmg],' · '))
            elif typ in ['action','spellcastingEntry','spell']:
                if typ=='spell':
                    connect(lookup.get(('spells-srd',original)))
                effects=impact(r) if typ=='action' else ''
                if t==16:effects=effects.replace('flat СЛ','Чистая проверка СЛ')
                lines.append('• '+join([item,costs(r),effects],' · '))
        if lines:lines.insert(0,'Действия и способности')
    else:raise ValueError(t)

    candidates=list(dict.fromkeys(filter(lambda k:k and k!=key,targets(s)))) if t not in [4,7,15,16,19,20,21,23] else []
    if t==10 and group=='Посохи':
        candidates=[k for k in candidates if k not in (lookup['familiar-abilities','Darkvision'],lookup['familiar-abilities','Plant Form'])]
    for k in candidates[:20]:connect(k)
    if t!=7 and tr:
        legacy={'evil':'Зло','good':'Добро','chaotic':'Хаотичный'} if t in (11,13) else {}
        field('Признаки',join(legacy.get(k,term(k)) for k in tr))
    if t not in [19,20,21,23]:field('Модификаторы при выполнении условий',join(mechanics(s),' · '))
    if t==16:fields={k:player.vehicles.get(v,v) for k,v in fields.items()}
    if t in [8,9,12,14,15,22,23,1] and candidates:
        brief=join([fields.get('Требования'),fields.get('Частота'),fields.get('Модификаторы при выполнении условий'),fields.get('Параметры'),join(labels_by_id[k] for k in candidates[:4])],' · ')
    if not brief:
        brief=join([str(v) if k in ['Применение','Признаки','Частота','Класс','Традиции','Параметры','Народ','Архетип'] else k+' · '+str(v)
                    for k,v in fields.items() if k not in ['Цена','Редкость','Уровень','В Кузнице']][:5],' · ')
    if not brief:brief=join([group,book,name if key in gm_titles else en],' · ')
    if tag.get('rarity'):field('Редкость',rarity.get(tag['rarity']))
    if lvl is not None and t not in [11,13]:field('Уровень',lvl)
    if not lines and candidates:
        lines.append('Упоминаются в правиле')
        lines.extend('• '+labels_by_id[k] for k in candidates[:8])
    if not detail:detail=group
    if key in stable and t!=7:
        aliases[key]=[index(packs,pack_name.get(p,p)),en,index(sources,[book,pub.get('license','OGL')])]
        if t in [1,8,9,11] and jobs:aliases[key].append(jobs)
        return
    if not links:connect(fallback[t])
    rows.append([t,key,name,en,index(packs,pack_name.get(p,p)),index(sources,[book,pub.get('license','OGL')]),group,lvl,detail,brief,fields,links,extra,'\n'.join(lines)])

for p,entries in sorted(data.items()):
    lex=dictionary(p)
    for path,t,a in entries:
        try:prepare(p,path,t,a,lex.get(a['name'],{}))
        except Exception:
            print('Failed',path)
            raise
# Supplementary stat blocks are independent of the primary PF2e repository.
companion_file=checked('companions.tar.gz','4be0851a30a8df378cf401e66800a645992c2bb96dfd040bbf9b9379d1bb8bc4')
animal_groups={'ac-ancestries-and-class':('AC-Ancestries-and-Class','Верный зверь'),'ac-followers':('AC-Followers','Последователь'),
    'ac-feats':('AC-Feats','Специализация'), 'ac-eidolons':('AC-Eidolons','Эйдолон'),
    'ac-construct-companions':('AC-Construct-Companions','Конструкт'),'ac-advanced-maneuvers':('AC-Advanced-Maneuvers','Манёвр'),
    'ac-support-benefits':('AC-Support','Поддержка')}
def supplemental(t,k,n,en,pack,source,group,level,f,links):
    assert k not in seen
    if k in gm_titles:n=gm_titles[k][1]
    seen.add(k)
    fields={label:v for label,v in f.items() if isinstance(v,(str,int)) and v!=''}
    detail=group+(' · '+str(level)+' ур.' if level else '')
    brief=join([label+' · '+str(v) for label,v in fields.items()][:4],' · ') or group+' · '+n
    rows.append([t,k,n,en,index(packs,pack),index(sources,source),group,level,detail,brief,fields,links,{},''])
ac={}
with tarfile.open(companion_file) as tar:
    for m in tar:
        parts=m.name.split('/')
        if not m.name.endswith('.json') or len(parts)!=4 or parts[1]!='packs' or parts[2] not in animal_groups:continue
        v=json.load(tar.extractfile(m))
        pub=profile(v.get('system',{}))
        # A few companion records have no book title. Only include individually
        # reviewed PF2 records, retaining the license stated by the pack.
        if 'ac/'+v['_id'] in player.notes:
            if pub.get('title')=='Pathfunder: Howl of the Wild':pub['title']='Pathfinder: Howl of the Wild'
            if not pub.get('title') and pub.get('license') in ('OGL','ORC'):pub['title']='PF2e Animal Companions'
        if pub.get('title','').startswith('Pathfinder') or pub.get('title')=='PF2e Animal Companions':ac[v['_id']]=(parts[2],v)
ac_ids={v['name'].lower():'ac/'+i for i,(_,v) in ac.items()}
support_names={
    'Ankylosaurus':'Triceratops Support Benefit','Blood Wolf':'Wolf Support Benefit',
    'Fiery Leopard':'Cat Support Benefit','Yzobu (Infernal Inheritance)':'Yzobu Support Benefit (Infernal Inheritance)',
}
speed_labels={'fly':'Полёт','swim':'Плавание','climb':'Лазание','burrow':'Копание'}
ac_gloss={}
for i,(category,a) in ac.items():
    label,group=animal_groups[category]
    pack='ac/'+label
    if pack not in ac_gloss:
        path='data/community/modules/packs/pf2e-animal-companions/pf2e-animal-companions.'+label+'.json'
        ac_gloss[pack]=json.loads(glossary.read(path).decode('utf-8-sig'))['entries']
    en=a['name']
    name=clean(ac_gloss[pack].get(en,{}).get('name')) or en
    if 'ac/'+i in player.notes:name=player.notes['ac/'+i][1]
    s=a['system']
    pub=profile(s)
    ref=['companion-guide']
    f={}
    if a['type']=='ancestry':
        f['Размер']=size.get(s.get('size'))
        f['ПЗ']=s.get('hp') or None
        f['Скорость']=str(s.get('speed'))+' фт.' if s.get('speed') else ''
        if category!='ac-ancestries-and-class':
            for r in s.get('rules',[]):
                stat=r.get('path','').split('.')
                if len(stat)==4 and stat[1]=='abilities' and stat[2] in stats and isinstance(r.get('value'),int):
                    f[stats[stat[2]]]=bonus(r['value'])
        for m in re.findall(r'\.Item\.([\w]+)\]',val(s,'description') or ''):
            if m in ac and m!=i:ref.append('ac/'+m)
        if category=='ac-ancestries-and-class':
            hp,mods,trained,speeds=player.animal_profile(s)
            f['ПЗ']=hp
            for kind,speed in speeds.items():f[speed_labels[kind]]=str(speed)+' фт.'
            for k,label in stats.items():f[label]=bonus(mods[k])
            f['Навык']=join(skills[k] for k in trained)
            if en=='Cave Pterosaur':f['Навык']='Воровство · спрятать предмет в ладони или украсть'
            # A prefix match also selects the other Yzobu's support.
            if en!='Gibtas':ref.append(ac_ids[support_names.get(en,en+' Support Benefit').lower()])
            if en=='Isgeri Boarhound':ref.append(ac_ids['lock jaw'])
            if en=='Ghost':ref.append(lookup['familiar-abilities','Anchored Incorporeality'])
    if a['type']=='class':
        f['ПЗ за уровень']=s.get('hp')
        f['Обучение']=join(map(term,s['trainedSkills']['value']))
    if 'actions' in s:f['Применение']=costs(s)
    if category=='ac-support-benefits':f['Применение']='◆'
    if category=='ac-advanced-maneuvers' and f.get('Применение')=='Пассивное':
        f['Применение']='Манёвр · стоимость не указана'
    if category!='ac-ancestries-and-class':f['Параметры']=impact(s).replace('type СЛ','Чистая проверка СЛ')
    f['Признаки']=join(map(term,s['traits'].get('value',[])))
    supplemental(17,'ac/'+i,name,en,pack,[pub['title'],pub['license']],group,val(s,'level'),f,list(dict.fromkeys(ref)))

kingdom=checked('kingmaker.tar.gz','f0c1ca722254da5921394e6fa0039d4b06d47435f52bd321266c0dc3772553f1')
kg=json.loads(glossary.read('data/community/modules/pf2e-kingmaker-tools.json').decode('utf-8-sig'))['pf2e-kingmaker-tools']
categories={'structures':'Здания','events':'События','recipes':'Трапезы','camping-activities':'Лагерь','governments':'Правление',
            'charters':'Хартии','heartlands':'Земли','milestones':'Достижения'}
terms.update(dict(zip('economy loyalty stability culture agriculture arts boating defense engineering exploration folklore industry intrigue magic politics scholarship statecraft trade warfare wilderness'.split(),
                    'Экономика Верность Стабильность Культура Земледелие Искусства Судоходство Оборона Инженерия Исследование Фольклор Промышленность Интриги Магия Политика Наука Управление Торговля Война Природа'.split())))
with tarfile.open(kingdom) as tar:
    for m in tar:
        parts=m.name.split('/')
        if not m.name.endswith('.json') or len(parts)!=4 or parts[1]!='data' or parts[2] not in categories:continue
        v=json.load(tar.extractfile(m))
        if v.get('isHomebrew') or 'V&K' in m.name or v['id'].endswith('-vk') or v.get('isCultMilestone'):continue
        cat=parts[2]
        en=Path(parts[-1]).stem
        name=kg.get(v['name'].split('.')[0],{}).get(v['id'],{}).get('name') or en
        f={}
        for k,title in [('level','Уровень'),('lots','Участки'),('modifier','Модификатор'),('basicIngredients','Обычные ингредиенты'),
            ('specialIngredients','Особые ингредиенты'),('survivalDC','СЛ Выживания'),('cookingLoreDC','СЛ кулинарии'),('xp','Опыт'),('freeBoosts','Свободные повышения')]:f[title]=v.get(k)
        f['Повышение']=term(v.get('boost')) or join(map(term,v.get('boosts',[])))
        f['Недостаток']=term(v.get('flaw'))
        f['Навыки']=join(map(term,v.get('skillProficiencies',[])))
        if 'construction' in v:
            c=v['construction']
            for k,title in [('dc','СЛ строительства'),('rp','Очки ресурсов'),('lumber','Древесина'),('stone','Камень'),('luxuries','Роскошь'),('ore','Руда')]:f[title]=c.get(k)
            f['Навыки']=join(term(x['skill'])+' · '+ranks[x.get('proficiencyRank',0)] for x in c.get('skills',[]))
        if cat=='events':
            for i,stage in enumerate(v.get('stages',[])):f['Стадия '+str(i+1)]=join(map(term,stage.get('skills',[])))
        if cat=='camping-activities':f['Навыки']=join(term(x.get('name')) for x in v['skills'])
        supplemental(23,'km/'+cat+'/'+v['id'],name,en,'kingmaker-tools',['Pathfinder Kingmaker','OGL'],categories[cat],v.get('level'),f,
                     ['gm-camp'] if cat in ['camping-activities','recipes'] else ['gm-kingdom'])

known=seen|stable|{'gm-encounter','gm-kingdom','companion-guide','gm-camp'}
pending=set(player.notes)
pending_gm=set(gm_titles)
for row in rows:
    assert all(k in known for k in row[11]),(row[1],row[11])
    t,key,name,en=row[:4]
    if key in gm_titles:
        if gm_titles[key]!=(en,name) or t not in (19,21,22,23):
            raise ValueError(f'GM entry mismatch: {key} {en}')
        pending_gm.remove(key)
    if key not in player.notes:continue
    original,title,note=player.notes[key]
    if (original,title)!=(en,name) or t>=18 or (note=='-')!=(t==13):
        raise ValueError(f'Player entry mismatch: {key} {en}')
    pending.remove(key)
    if note!='-':
        row[9]=note
        row[12]['playerNote']=True
    fields=row[10]
    if t==1:
        if 'Признаки' in fields:fields['Признаки']=fields['Признаки'].replace('evil','Зло')
        if en=='Undying Flesh':fields.pop('Модификаторы при выполнении условий',None)
        if 'Параметры' in fields:
            for lore,label in [('fireworks','фейерверков'),('esoteric','эзотерики'),('andoran','Андорана'),
                               ('architecture','архитектуры'),('guild','гильдии'),('scouting','разведки'),
                               ('jungle','джунглей'),('numeria','Нумерии')]:
                fields['Параметры']=fields['Параметры'].replace(lore+' lore','Знание '+label)
    if t==10:
        fields.update(player.item_rules(en))
        if row[6]=='Посохи':fields['Признаки']=re.sub(r'\bd(?=\d)', 'к', fields['Признаки'])
    if 'Параметры' in fields:
        params=' · '.join(part for part in fields['Параметры'].split(' · ') if part!='type')
        if params:fields['Параметры']=params
        else:del fields['Параметры']
    for k,v in fields.items():
        if not isinstance(v,str):continue
        if k=='Признаки':fields[k]=v.replace('fadrim','Фадрим').replace('shroud','Саван')
        if k=='Требования':
            fields[k]=(v.replace('Эксперт Арканы или Оккультизма','Эксперт Мистицизма или Оккультизма')
                .replace('Игровых знаний (Games)','Знания игр')
                .replace('эксперт Игровых знаний','эксперт Знания азартных игр')
                .replace('Знаний о соответствующей местности','Знания о соответствующей местности')
                .replace('эксперт Арканы','эксперт Мистицизма').replace('обучен Аркане','обучен Мистицизму'))
        if k=='Параметры':
            for term_en,term_ru in [('flat СЛ','Чистая проверка СЛ'),('Games СЛ','Знание игр СЛ'),('legal lore','Юридические знания'),
                ('warfare lore','Знание военного дела'),('incarnation lore','Знание воплощений'),('cooking lore','Знание кулинарии'),
                ('dueling lore','Знание дуэлей'),('herbalism lore','Знание травничества')]:
                v=v.replace(term_en,term_ru)
            fields[k]=v
        if k=='Модификаторы при выполнении условий':
            fields[k]=(v.replace('custom','особое')
                .replace('{item|flags.system.rulesSelections.damageType}','выбранная энергия')
                .replace('{item|flags.system.rulesSelections.featSpellmastersResilience}','урон выбранной традиции'))
if pending:raise ValueError(f'Unknown player entries: {pending}')
if pending_gm:raise ValueError(f'Unknown GM entries: {pending_gm}')
rows.sort(key=lambda r:(r[0],r[7] or 0,r[2].lower(),r[1]))
print(len(rows),collections.Counter(r[0] for r in rows),len(aliases),len(sources))
def local_text(entry):
    return any(isinstance(entry.get(k),str) and entry[k].strip() for k in
               ['description','descriptionHazard','disable','routine','reset'])
with Path('pf2-atlas.js').open('w',encoding='utf8',newline='\n') as f:
    f.write('// Generated by tools/build-pf2.py. Reference data only. See SOURCES.md, ORC.md and OGL.md.\n')
    for const,v in [('packs',packs),('sources',sources),('aliases',aliases)]:
        f.write('export const '+const+'='+dump(v)+'\n')
    # The optional local glossary is a known ZIP. Only expose ranges of its compressed JSON entries.
    offsets={}
    by_pack=collections.defaultdict(list)
    for row in rows:by_pack[row[4]].append(row)
    for i,pack in enumerate(packs):
        name='data/community/pf2e/packs/pf2e.'+pack+'.json'
        if pack.startswith('ac/'):name='data/community/modules/packs/pf2e-animal-companions/pf2e-animal-companions.'+pack[3:]+'.json'
        if name not in glossary.namelist():continue
        entries=json.loads(glossary.read(name).decode('utf-8-sig'))['entries']
        for row in by_pack[i]:
            if local_text(entries.get(row[3],{})):row[12]['hasText']=True
        info=glossary.getinfo(name)
        assert info.compress_type==zipfile.ZIP_DEFLATED
        glossary.fp.seek(info.header_offset+26)
        offset=info.header_offset+30+int.from_bytes(glossary.fp.read(2),'little')+int.from_bytes(glossary.fp.read(2),'little')
        offsets[pack]=[offset,offset+info.compress_size]
    f.write('export const offsets='+dump(offsets)+'\n')
    f.write('export const atlas=[\n')
    for row in rows:f.write(dump(row)+',\n')
    f.write(']\n')
