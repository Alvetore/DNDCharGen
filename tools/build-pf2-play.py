"""Build the offline player tables after build-pf2.py, using the same pinned inputs."""
import csv, hashlib, json, re, subprocess, tarfile, zipfile
from pathlib import Path
from pf2_effects import benefits, archetype_rules
from pf2_requirements import feat_rules
from pf2_innate import innate_rules, dragon_tables
import pf2_player as player

def checked(name, sha):
    path = Path('.work/pfsource') / name
    assert hashlib.sha256(path.read_bytes()).hexdigest() == sha
    return path

archive = checked('pf2e-srd.tar.gz', 'b2c53caa667abe43a6399dce2a22fff9f127db00f28c111cf6c270acb1dc73b2')
glossary = zipfile.ZipFile(checked('pf2r-2.2.3.zip', '0e542323c3f6a5d58e9fec0e7179bafcdfb781b5d58e69706c60ecf0995fd8f8'))
source = """
import {pfGuide as g} from './pf2-book.js'
import {aliases,packs} from './pf2-atlas.js'
console.log(JSON.stringify([Object.entries(aliases).map(([k,[i,en]])=>[k,packs[i],en]),
 [...g.book.values()].filter(e=>e.pack&&(e.type>=4&&e.type<=12||e.pack==='deities'))
 .map(e=>[e.pack,e.packName,e.key.slice(3),e.name,e.type,e.group,e.fields,e.job,e.audience,e.packArchetype||e.archetype,e.level]),
 Object.fromEntries([...g.book.values()].filter(e=>e.type===19&&/Dragon .*Spellcaster/.test(e.en))
 .map(e=>[e.en,[e.key.slice(3),e.name,e.casting]]))]))
"""
aliases, rows, dragon_casters = json.loads(subprocess.check_output(['node','--input-type=module','-e',source]))
translated = []
for pack in sorted(set(x[1] for x in aliases)):
    path = 'data/community/pf2e/packs/pf2e.'+pack+'.json'
    if path not in glossary.namelist():continue
    entries = json.loads(glossary.read(path).decode('utf-8-sig'))['entries']
    for key,p,en in aliases:
        if p!=pack:continue
        row = entries.get(en,{})
        if any(isinstance(row.get(k),str) and row[k].strip()
               for k in ('description','descriptionHazard','disable','routine','reset')):
            translated.append(key)

packs = {'classes':'classes','class-features':'classfeatures','ancestries':'ancestries',
         'heritages':'heritages','spells':'spells-srd','equipment':'equipment-srd',
         'backgrounds':'backgrounds','feats':'feats-srd','deities':'deities'}
data = {}
deity_folders = {}
with tarfile.open(archive,mode='r|gz') as tar:
    for m in tar:
        if m.name.endswith('/src/module/actor/creature/values.ts'):
            source=tar.extractfile(m).read().decode().split('const LANGUAGES_BY_RARITY = ')[1]
            pf_languages=source.split('pf2e:',1)[1].split('sf2e:',1)[0]
            continue
        if not m.isreg() or '/packs/pf2e/' not in m.name or not m.name.endswith('.json'):continue
        folder=m.name.split('/packs/pf2e/')[1].split('/')[0]
        if m.name.endswith('/journals/domains.json'):
            domain_pages=json.load(tar.extractfile(m))['pages']
            continue
        if m.name.endswith('/journals/archetypes.json'):
            catharsis=next(v['text']['content'] for v in json.load(tar.extractfile(m))['pages'] if v['name']=='Cathartic Mage')
            continue
        if folder not in packs:continue
        o=json.load(tar.extractfile(m))
        if folder=='deities' and 'system' in o:deity_folders[o['_id']]=m.name.split('/')[-2]
        if 'system' in o:data[o['_id']]=(packs[folder],o)

byname={(p,o['name']):o for p,o in data.values()}
refs={(p,en):[key,name] for p,en,key,name,*_ in rows}
def get(p,en):
    if en in data:en=data[en][1]['name']
    return refs.get((p,en))
def slug(n):return re.sub('[^a-z0-9]+','-',n.lower().replace("'",'')).strip('-')
def grant(v):return get('feats-srd',v['uuid'].split('.Item.')[-1]) or get('feats-srd',v.get('name',''))
skills=dict(zip('acrobatics athletics thievery survival diplomacy intimidation performance medicine arcana deception society occultism nature religion crafting stealth'.split(),
                'Акробатика Атлетика Воровство Выживание Дипломатия Запугивание Исполнение Медицина Мистицизм Обман Общество Оккультизм Природа Религия Ремесло Скрытность'.split()))
stats='str dex con int wis cha'.split()
def attrs(li):return [stats.index(a) for a in li if a in stats]
def trained(s):return [skills[x] for x in s['trainedSkills']['value'] if x in skills]
def ranks(s,job):
    out={k:v['rank'] for k,v in s.get('subfeatures',{}).get('proficiencies',{}).items() if v.get('rank')}
    # Shared class features have class-dependent upgrades in addition to the base ranks.
    for rule in s.get('rules',[]):
        if rule.get('key')!='ActiveEffectLike' or rule.get('mode')!='upgrade':continue
        path=rule.get('path')
        if path=='system.proficiencies.attacks.martial.rank' and 'class:'+job in rule['predicate'][0].get('or',[]):
            out['martial']=rule['value']
        if path=='system.proficiencies.defenses.heavy.rank' and rule['predicate'][0]['not']!='class:'+job:
            out['heavy']=rule['value']
    return out
def grantedSkills(s):
    out=[]
    for rule in s.get('rules',[]):
        m=re.fullmatch(r'system.skills.(\w+).rank',rule.get('path',''))
        if m and m[1] in skills and rule.get('value')==1:out.append(skills[m[1]])
    return out

results={k:{} for k in 'jobs paths peoples heritages origins abilities magic weapons armor inventory wear pathMagic curses healing benefits archetypeRules deities domains'.split()}
# Use the PF2e list rather than the union with Starfinder in the glossary.
language_names=json.loads(glossary.read('data/community/pf2e/pf2e.json').decode('utf-8-sig'))['PF2E']['Actor']['Creature']['Language']
results['languageNames']={'common':'Всеобщий'}
for rarity,block in re.findall(r'(common|uncommon|rare|secret): \[([^\]]+)\]',pf_languages):
    for language_id in re.findall('"([a-z-]+)"',block):
        results['languageNames'][language_id]=language_names[language_id]
assert len(results['languageNames'])==119
domain_pairs={}
for page in domain_pages:
    pair=re.findall(r'Compendium\.pf2e\.spells-srd\.Item\.([^\]]+)',page['text']['content'])
    assert len(pair)==2
    domain_pairs[page['name'].removesuffix(' Domain').lower()]=[get('spells-srd',n)[0] for n in pair]
# Older deity records retain pre-Remaster slugs. Keep their displayed names.
for old,current in [('void','nothingness'),('wyrmkin','dragon'),('delirium','disorientation')]:
    domain_pairs[old]=domain_pairs[current]
feat_sources={}
weapon_ids={}
favored={}
results['philosophies']={}
# Use specific fiend families and known individual patrons. The ability to
# sanctify as unholy does not by itself make a patron a fiend.
fiend_families={'apocalypse-riders','archdevils','daemon-harbingers','demon-lords','infernal-dukes',
                'qlippoth-lords','queens-of-the-night','sahkil-tormentors'}
fiend_patrons={'Asmodeus','Lamashtu','Ahriman','Alocer','Orcus','Kostchtchie','Treerazer','Lorthact','Mestama'}
ushers={'Atropos','Barzahk','Ceyannan','Dammar','Imot','Mother Vulture','Mrtyu','Narakaas',
        'Phlegyas','Saloc','Teshallas','The Pale Horse','Vale','Vavaalrav','Vonymos'}
groups='barbarian-instinct witch-patron sorcerer-bloodline wizard-arcane-school wizard-arcane-thesis rogue-racket bard-muse cleric-doctrine druid-order magus-hybrid-study summoner-eidolon kineticist-kinetic-gate swashbuckler-style ranger-hunters-edge oracle-mystery psychic-conscious-mind psychic-subconscious-mind alchemist-research-field champion-cause animistic-practice inventor-innovation investigator-methodology gunslinger-way necromancer-grim-fascination thaumaturge-implement exemplar-ikon animist-apparition'.split()
for p,en,key,name,t,group,fields,jobs,audience,archetype,level in rows:
    if p not in packs.values():continue
    o=data.get(key.removeprefix('db/'),[None,None])[1] or byname[p,en]
    s=o['system']
    if p=='deities':
        if not s['font']:
            assert s['category']=='philosophy'
            results['philosophies'][key]=name
            continue
        favored[key]=s['weapons']
        primary,alternate=s['domains']['primary'],s['domains']['alternate']
        for keys,field in [(primary,'Домены'),(alternate,'Альтернативные')]:
            labels=fields.get(field,'').split(', ') if keys else []
            assert len(keys)==len(labels),(en,keys,labels)
            for domain,label in zip(keys,labels):
                entry=[label,*domain_pairs[domain]]
                assert results['domains'].setdefault(domain,entry)==entry
        grants=[[get('spells-srd',v.split('.Item.')[-1])[0],int(rank)] for rank,v in s['spells'].items()]
        results['deities'][key]=dict(name=name,en=en,group=group,skills=[skills[k] for k in s['skill']],
            fonts=sorted(s['font'],reverse=True),primary=primary,alternate=alternate,grants=grants,
            sanctification=fields.get('Освящение',''),sanctify=s.get('sanctification'))
        if deity_folders[o['_id']] in fiend_families or en in fiend_patrons:results['deities'][key]['fiend']=True
        if en in ushers:results['deities'][key]['usher']=True
        continue
    tr=s['traits']
    if t==7:
        job=slug(en)
        base={**s['savingThrows'],**s['defenses'],**{k:v for k,v in s['attacks'].items() if k!='other'},
              'spellcasting':s['spellcasting'],'perception':s['perception'],job:1}
        gains=[]
        for v in s['items'].values():
            n=v['uuid'].split('.Item.')[-1]
            if n in data:n=data[n][1]['name']
            p2='classfeatures'
            if (p2,n) not in refs:p2='feats-srd'
            if (p2,n) not in refs:
                print('unresolved',en,n)
                continue
            names=[n+' ('+path+')' for path in ('Cloistered Cleric','Warpriest')] if en=='Cleric' and n.endswith(' Doctrine') else [n]
            for label in names:
                if (p2,label) not in refs:continue
                gains.append([v['level'],*refs[p2,label],ranks(byname[p2,label]['system'],job),
                    label.split('(')[1][:-1] if len(names)==2 else '',
                    2 if label.startswith('Greater Weapon Specialization') else int(label in ('Weapon Specialization','Psychic Weapon Specialization'))])
        if job=='cleric':
            for gain in gains:
                if gain[1] in (refs['classfeatures','Resolute Faith'][0],refs['classfeatures','Miraculous Spell'][0]):
                    gain[4]='standard'
            for n in ('Initial','Lesser','Moderate','Greater','Major','True','Final'):
                label=n+' Creed'
                creed=byname['classfeatures',label]['system']
                gains.append([creed['level']['value'],*refs['classfeatures',label],ranks(creed,job),'Battle Creed',0])
        results['jobs'][job]=dict(name=name,ref=key,hp=s['hp'],keys=attrs(s['keyAbility']['value']) or [3,5],
            skills=trained(s),trained=s['trainedSkills']['additional'],base=base,gains=sorted(gains),
            schedule={k:s[k+'Levels']['value'] for k in ['classFeat','skillFeat','ancestryFeat','generalFeat','skillIncrease']})
    if t==9:
        for tag in tr.get('otherTags',[]):
            if tag not in groups:continue
            grants=[g for rule in s.get('rules',[]) if rule.get('key')=='GrantItem' and (g:=grant(rule))]
            desc=s['description']['value']
            tradition=re.search(r'(?:Tradition|Spell List)</strong>\s*(arcane|divine|occult|primal)',desc,re.I)
            if en=='Bloodline: Draconic':tradition=None  # The first listed exemplar is only one of four choices.
            spells=[]
            for n in re.findall(r'Compendium\.pf2e\.spells-srd\.Item\.([^\]]+)',desc):
                if ('spells-srd',n) not in refs:continue
                spell=byname['spells-srd',n]['system']
                traits=spell['traits']['value']
                if spell['level']['value']==1 and ('focus' in traits or 'hex' in traits and 'cantrip' in traits):
                    spells.append(refs['spells-srd',n][0])
            # Keep each class's spell grants separate from focus spells and free picks.
            if tag in ('psychic-conscious-mind','sorcerer-bloodline','oracle-mystery','bard-muse','witch-patron','magus-hybrid-study'):
                names=re.findall(r'Compendium\.pf2e\.spells-srd\.Item\.([^\]]+)',desc)
                ids=[refs['spells-srd',n][0] for n in names]
                item={}
                if tag=='magus-hybrid-study':
                    # The last three spells in each study pair with the common studious spells.
                    common=['Gecko Grip','Haste','Fly']
                    assert len(ids)>=4
                    item['studious']=[[refs['spells-srd',n][0],k] for n,k in zip(common,ids[-3:])]
                elif tag=='psychic-conscious-mind':
                    assert len(ids)==14
                    item.update(psi=ids[9:],granted=ids[:9])
                elif tag=='sorcerer-bloodline':
                    # Variable gifts are grouped in source order by bloodline variant.
                    width=4 if en=='Bloodline: Elemental' else 3
                    common={'Bloodline: Elemental':6,'Bloodline: Draconic':7,'Bloodline: Genie':7}.get(en,10)
                    assert len(ids)>=common+3 and (len(ids)-common-3)%width==0
                    item['granted']=ids[:common]
                    item['focus']=ids[common+1:common+3]
                    if common<10:item['variants']=[ids[i:i+width] for i in range(common+3,len(ids),width)]
                elif tag=='oracle-mystery':
                    assert len(ids)==7
                    item['granted']=ids[:4]
                    item['focus']=ids[5:]
                elif tag=='witch-patron':
                    item['lessons']=ids[1:]
                else:item['granted']=ids
                results['pathMagic'][key]=item
            results['paths'].setdefault(tag,[]).append([key,name,en,grantedSkills(s),grants,
                tradition[1].lower() if tradition else None,attrs(s.get('subfeatures',{}).get('keyOptions',[])),spells])
    if t==4:
        fixed=[stats.index(x['value'][0]) for x in s['boosts'].values() if len(x['value'])==1]
        flaws=attrs(s['flaws']['0']['value'])
        innate=[refs['ancestryfeatures',v['uuid'].split('.Item.')[-1]][0] for v in s['items'].values()
                if '.ancestryfeatures.Item.' in v['uuid']]
        results['peoples'][slug(en)]=dict(name=name,en=en,ref=key,hp=s['hp'],speed=s['speed'],
            innate=innate,tongues=s['languages']['value'],
            sight={'darkvision':2,'lowLightVision':1,'low-light-vision':1}.get(s['vision'],0),
            languages=fields.get('Языки',''),sizes=[dict(tiny='Крошечный',sm='Небольшой',med='Средний',lg='Большой').get(s['size'],'Средний')],
            rarity=dict(common='Обычный',uncommon='Необычный',rare='Редкий').get(tr['rarity'],'Редкий'),
            boosts=fixed or None,flaw=flaws[0] if flaws else None,traits=tr['value'])
        if en=='Azarketi':results['peoples'][slug(en)]['swim']=30
    if t==5:
        results['heritages'][key]=[name,en,(s.get('ancestry') or {}).get('slug'),grantedSkills(s),tr['rarity']]
    if t==6 and key.startswith('db/'):
        boosts=[attrs(x['value']) for x in s['boosts'].values() if x['value']]
        fixed,choices,pairs,options=player.background_rules(en,s,skills)
        def feat(ref):
            entry=get('feats-srd',ref.split('.Item.')[-1])
            assert entry,(en,ref)
            return entry
        origin=results['origins'][key]=dict(name=name,ref=key,options=boosts[0] if boosts else list(range(6)),
            trained=trained(s),choice=[skills[k] for k in choices] or None,lore=[],grants=[feat(v) for v in fixed],rare=tr['rarity']!='common',boosts=len(boosts) or 2)
        if pairs:origin['skillGrants']={skills[k]:feat(v) for k,v in pairs.items()}
        if options:origin['featOptions']=[feat(v) for v in options]
        if en in player.skill_lore:origin['skillLore']={skills[k]:v for k,v in player.skill_lore[en].items()}
        if en=='Brevic Noble':
            origin['houses']={skills[k]:house for house,k,_ in player.brevic_houses.values()}
            origin['terrains']=['Водоёмы','Леса','Горы','Равнины','Болота']
        if en=='Saved by Clockwork':origin['initiative']=2
        if en in player.lore_count:origin['loreCount']=player.lore_count[en]
        old=s['trainedSkills'].get('lore',[])
        lore=fields.get('Знание','')
        if en in player.custom_lore:origin['custom']='На выбор'
        elif en in player.lore_options:origin['lore']=player.lore_options[en]
        elif len(old)>1:
            names=lore.split(', ')
            assert len(names)==len(old),en
            origin['lore']=names[:1]
            origin['extraLore']=names[1:]
            origin['legacyLore']=', '.join(v if player.lores.get(v)==n else n for v,n in zip(old,names))
        elif lore:
            origin['lore']=[lore]
            if old and player.lores.get(old[0])==lore:origin['legacyLore']=old[0]
        if en=='Aeronaut':origin['assuranceLore']=True
        if en=='Clown':origin['performance']='Комедия'
        if en=='Alloysmith':origin['crafts']=['Кузнечное дело']
        if en=='Merabite Prodigy':origin['crafts']=['Алхимия']
        if en=='Toymaker':origin['crafts']=['Искусство','Кузнечное дело','Стеклодувное дело','Кожевенное дело','Портняжное дело','Работа по дереву']
        if en=='Dendrologist':origin['terrain']='Леса'
        if en=='Witchlight Follower':origin['terrain']='Болота и подземные водоёмы'
        if en=='Reputation Seeker':origin['terrainByLore']={'Темноземье':'Подземелья','Пустыни':'Пустыни','Джунгли':'Леса'}
        if en in ('Surge Investigator','Trailblazer','Obari Wanderer','The Hunted'):origin['chooseTerrain']=True
        if en=='Isgeri Reclaimer':origin['cover']=['Обломки','Подлесок']
        if en=='Nirmathi Guerrilla':origin['cover']=['Подлесок']
        if en=='Song of the Deep':origin['aquaticChoice']=True
        if en=='The Hunted':origin['restrictedSecond']=True
    if t==8 and group in ('Особая','Мифическая'):
        rule={'level':level}
        if en in player.awakenings:rule['deviant']=True
        if en in ('Awakened Power','Greater Awakened Power'):rule['awakening']=True
        for cond in s['prerequisites']['value']:
            if target:=get(p,cond['value']):
                rule['requires']=target[0]
        results.setdefault('campaignFeats',{})[key]=rule
    elif t in [8,12]:
        feat_sources[key]=s
        if t==12 and (binding:=archetype_rules(en,s,archetype,lambda label:get(p,label))):
            results['archetypeRules'][key]=binding
        if (group=='Класс' or t==12 or group=='Народ' and key.startswith('db/')) and (bonus:=benefits(en,s,skills)):
            results['benefits'][key]=bonus
        elif group=='Народ' and (bonus:=benefits(en,s,skills)):
            # Only continuous movement and senses. Short bursts, spell effects
            # and choices with predicates are not permanent prerequisites.
            passive={k:v for k,v in bonus.items() if k in ('senses','vision','move')}
            if passive:results['benefits'][key]=passive
        if 'cursebound' in tr['value'] and 'oracle' in tr['value']:
            results['curses'][key]=[s['actions']['value'] or 0,slug(en)]
        req=[]
        for cond in s.get('prerequisites',{}).get('value',[]):
            v=cond['value'].strip()
            m=re.fullmatch(r'(trained|expert|master|legendary) in (\w+)',v.lower())
            attr=re.fullmatch(r'(Strength|Dexterity|Constitution|Intelligence|Wisdom|Charisma) \+(\d)',v)
            if m and m[2] in skills:req.append([skills[m[2]],['','trained','expert','master','legendary'].index(m[1])])
            elif attr:req.append([stats.index(attr[1][:3].lower()),int(attr[2])])
            elif v=='Animal Companion' and 'ranger' in tr['value']:
                req.append([get(p,'Animal Companion (Ranger)')[0]])
            elif g:=get(p,v):req.append([g[0]])
            else:req.append([])
        multiclass=slug(en[:-11]) if en.endswith(' Dedication') and 'multiclass' in tr['value'] else None
        kind='Посвящение' if group=='Посвящение' else 'Архетип' if t==12 else group
        if archetype=='Gray Gardener':
            # This organization uses Vigilante Dedication, not a separate dedication.
            parent=get(p,'Vigilante Dedication')
            assert [parent[0]] in req
            archetype=parent[1]
        results['abilities'][key]=[name,s['level']['value'],kind,
            archetype if t==12 else tr['value'] if kind in ('Класс','Народ') else None,req,
            tr.get('rarity','common')!='common',grantedSkills(s),multiclass]
    if t==11:
        traits=sorted(set(tr['value']) & {'darkness','air','cold','earth','fire','plant','water','metal','wood','polymorph','vitality'})
        if traits:results.setdefault('spellTraits',{})[key]=traits
        if 'cold' in tr['value'] and 'arcane' in tr['traditions']:
            results.setdefault('coldSpells',[]).append(key)
        if 'occult' in tr['traditions'] and {'illusion','mental'}.intersection(tr['value']):
            results.setdefault('captivatorSpells',[]).append(key)
        time=s['time']['value']
        d=player.spell_damage(en,s)
        ht=s.get('heightening',{})
        if d and all(v.get('kinds')==['healing'] for v in d.values()):results['healing'][key]=1
        def dice(vals):
            items=[v.replace(' ','') for v in vals]
            return items if items and all(re.fullmatch(r'\d{1,2}d\d{1,2}(\+\d+)?',v) for v in items) else None
        formula=dice(x['formula'] for x in d.values()) if len(d)==1 and not next(iter(d.values())).get('category') else None
        save=(s.get('defense') or {}).get('save') or {}
        results['magic'][key]=[name,0 if 'cantrip' in tr['value'] else s['level']['value'],tr['traditions'],
            int(time) if time in ('1','2','3') else '1–3' if fields.get('Сотворение')=='◆–◆◆◆' else fields.get('Сотворение') or time,
            'focus' in tr['value'] or 'hex' in tr['value'],'attack' in tr['value'],save.get('statistic'),save.get('basic'),
            formula,ht.get('interval'),dice(ht.get('damage',{}).values()),tr['rarity']!='common',jobs]
    if t==10:
        cp=sum(s.get('price',{}).get('value',{}).get(x,0)*v for x,v in zip(['cp','sp','gp','pp'],[1,10,100,1000]))
        bulk=round(10*(s.get('bulk',{}).get('value') or 0))
        results['inventory'][key]=[cp,bulk,s.get('price',{}).get('per',1)]
        if o['type']=='treasure':
            # Coins share one Bulk per full thousand across denominations.
            if s.get('category')=='coin':results['inventory'][key][1]=0
            results['inventory'][key].append(s.get('category') or 'art-object')
        # Unconditional, numeric bonuses only. Conditional activations stay in the entry.
        usage=s.get('usage',{}).get('value') or ''
        if o['type']=='equipment' and usage.startswith('worn') and 'invested' in tr['value']:
            effects={}
            for rule in s.get('rules',[]):
                if rule.get('predicate') or rule.get('disabled') or rule.get('removeAfterRoll'):continue
                amount=rule.get('value')
                if type(amount)!=int or amount<=0:continue
                if rule.get('key')=='ActiveEffectLike' and rule.get('path')=='inventory.bulk.encumberedAfterAddend' and rule.get('mode')=='add':
                    effects['bulk']=amount
                if rule.get('key')!='FlatModifier' or rule.get('type')!='item':continue
                selectors=rule.get('selector',[])
                for selector in selectors if isinstance(selectors,list) else [selectors]:
                    if selector in skills or selector in ('land-speed','perception','saving-throw','ac','will','reflex','fortitude'):
                        stat=skills.get(selector,selector)
                        effects[stat]=max(effects.get(stat,0),amount)
            results['wear'][key]=[usage[4:],effects]
            if bonus:=benefits(en,s,skills,True):results['benefits'][key]=bonus
        if o['type'] not in ('weapon','armor') or s.get('specific') or s.get('runes',{}).get('potency'):continue
        item=dict(name=name,ref=key,category=s['category'],bulk=bulk,price=cp,group=s['group'])
        if o['type']=='weapon':
            die=s['damage'].get('die')
            if not die or s['damage']['dice']!=1:continue
            weapon_ids[slug(en)]=key
            if bonus:=s.get('bonus',{}).get('value'):item['attackBonus']=bonus
            if splash:=s.get('splashDamage',{}).get('value'):item['splash']=splash
            if en=='Bottled Sunlight (Lesser)':
                fire=next(r for r in s['rules'] if r['key']=='DamageDice' and r['damageType']=='fire')
                assert fire['diceNumber']==1 and fire['dieSize']==die
                item['fireDie']=True
            if usage=='held-in-one-hand' and s['group']=='firearm':item['oneHand']=True
            if tr['rarity']=='uncommon':item['uncommon']=True
            results['weapons'][key]=dict(**item,die=int(die[1:]),range=s.get('range'),traits=tr['value'],reload=s.get('reload',{}).get('value'))
        elif s['category'] in ['light','medium','heavy']:
            for trait in ('noisy','flexible'):
                if trait in tr['value']:item[trait]=True
            results['armor'][key]=dict(**item,bonus=s['acBonus'],cap=s['dexCap'],str=s.get('strength') or 0,penalty=-s['checkPenalty'],slow=-s['speedPenalty'])
# Bind the spellcasting progression to feat IDs, independent of translated names.
def casting_tiers(title):
    return {tier.lower():refs['feats-srd',f'{tier} {title}'][0] for tier in ('Basic','Expert','Master')}

for name,breadth in {
    'Animist':'Apparition Magic','Bard':'Occult Breadth','Cleric':'Divine Breadth',
    'Druid':'Primal Breadth','Magus':None,'Necromancer':None,'Oracle':'Mysterious Breadth',
    'Psychic':None,'Sorcerer':'Bloodline Breadth','Summoner':None,
    'Witch':"Patron's Breadth",'Wizard':'Arcane Breadth'
}.items():
    casting=casting_tiers(name+' Spellcasting')
    if breadth:casting['breadth']=refs['feats-srd',breadth][0]
    if name=='Psychic':casting['psi']=refs['feats-srd','Psi Development'][0]
    assert all(k in results['abilities'] for k in casting.values())
    results['jobs'][slug(name)]['archetypeCasting']=casting

# These are independent dedications. They do not unlock another class's feats.
results['otherCasting']={}
for job,name,dedication,title,tradition,attribute in [
    ('captivator','Пленитель','Captivator','Captivator Spellcasting','occult',5),
    ('hedge','Маг-самоучка','Hedge Mage','Hedge Mage Spellcasting',None,None),
    ('pactbreaker','Нарушитель договоров','Infernal Pactbreaker','Pactbreaker Spellcasting','divine',3),
    ('prophet','Пророк Калистрада','Prophet of Kalistrade','Prophet Spellcasting','occult',5),
    ('rivethun','Инволюционист Риветуна','Rivethun Involutionist','Rivethun Spellcasting','divine',4),
    ('cathartic','Маг катарсиса','Cathartic Mage','Cathartic Spellcasting',None,5),
    ('archer','Мистический лучник','Eldritch Archer','Eldritch Archer Spellcasting',None,5),
    ('gunner','Чудовищный стрелок','Beast Gunner','Beast Gunner Spellcasting',None,None),
    ('mantis','Красный Богомол','Red Mantis Assassin','Red Mantis Magic','divine',5)
]:
    key=refs['feats-srd',dedication+' Dedication'][0]
    tiers=casting_tiers(title)
    if job=='prophet':
        tiers['breadth']=refs['feats-srd','Prolific Prophet Spellcasting'][0]
    if job=='captivator':
        # Two conditional upgrades form one choice, never two free trainings.
        results['abilities'][key][6]=[]
        tiers['breadth']=refs['feats-srd','Captivating Intensity'][0]
    if job=='hedge':
        tiers['detect']=refs['feats-srd','Peer Past the Hedge'][0]
        tiers['supremacy']=refs['feats-srd','Cantrip Supremacy'][0]
    assert all(results['abilities'][k][3]==results['abilities'][key][3] for k in tiers.values())
    rule=results['otherCasting'][key]=dict(job=job,name=name,tradition=tradition,attribute=attribute,**tiers)
    if job=='mantis':
        school=byname['classfeatures','Red Mantis Magic School']['system']['description']['value']
        names=re.findall(r'Compendium\.pf2e\.spells-srd\.Item\.([^\]]+)',school)
        rule['additional']=[refs['spells-srd',n][0] for n in names if 'focus' not in byname['spells-srd',n]['system']['traits']['value']]
        assert len(rule['additional'])==20
    if job=='prophet':
        rule['bonus']=[refs['spells-srd',n][0] for n in ('Prestidigitation','Read Aura')]

def feat_id(name):return refs['feats-srd',name][0]
# Order Training and Advanced Order Training grant benefits. Several orders
# share a pair, and four benefits lack an explicit order prerequisite.
order_names = {'Chain':'Цепи','Gate':'Врат','Godclaw':'Божественной десницы','Glyph':'Глифа',
               'Nail':'Гвоздя','Pike':'Пики','Pyre':'Погребального костра','Rack':'Дыбы',
               'Scar':'Шрама','Scourge':'Плети','Torrent':'Потока','Wall':'Стены'}
results['hellOrders']={}
for rule in feat_sources[feat_id('Hellknight Dedication')]['rules']:
    if rule.get('flag')!='hellknightOrder':continue
    for choice in rule['choices']:
        order=choice['label'].split('.')[-1]
        pair=[feat_id(choice['value'][tier].split('.Item.')[-1]) for tier in ('lesser','greater')]
        assert all(k in results['abilities'] for k in pair)
        results['hellOrders'][order]=['Орден '+order_names[order],*pair]
assert results['hellOrders'].keys()==order_names.keys()
assert len({k for _,*pair in results['hellOrders'].values() for k in pair})==18
# Archives of Nethys, Hellknight Orders. Sharing an order benefit is not
# evidence of the same weapons (compare Pike and Nail, Torrent and Scourge).
results['orderWeapons']={
    order:[weapon_ids[weapon] for weapon in weapons]
    for order,weapons in {
        'Chain':['flail','spiked-chain'], 'Gate':['dagger'], 'Godclaw':['morningstar'],
        'Nail':['halberd','lance'], 'Pike':['longspear'], 'Pyre':['glaive'],
        'Rack':['longsword','whip'], 'Scourge':['mace','whip','scourge'], 'Torrent':['halberd','longbow']
    }.items()
}
assert set(order_names)-results['orderWeapons'].keys()=={'Glyph','Scar','Wall'}
assert all(ref in results['weapons'] for weapons in results['orderWeapons'].values() for ref in weapons)
results['bodySources']={}
for tag,names in {
    'claw':['Hag Claws','Slag May','Retractable Claws','My Claws are Daggers','Claws of the Dragon','Ghoul Dedication','Predatory Claws'],
    'jaws':['Saber Teeth','Fang Sharpener',"Ocean's Bite",'Razorsharp Bite','Ghoul Dedication','Zombie Dedication','Tusks (Half-Orc)'],
    'fangs':['Fangs','Vampire Dedication'],
    'tusk':['Tusks (Orc)'],
    'spit':['Venom Spit'],
    'tail':['Hard Tail','Smashing Tail','Powerful Tail'],
    'quill':['Spine Stabber'],
    'speech':['Skittertalk','Natural Ambassador','Aquatic Conversationalist','Animal Elocutionist','Bug Friends','Koi Secrets',
              'Reptile Speaker','Wave Speaker','Cattle Speech','Ratspeak','Speak with Bats','Animal Speaker','Small Speak',
              'Croak Talker','Voice of the Night','Speech of the Mammoth Lords','Words of the Worthy','Nocturnal Kindred',
              'Animal Empathy','Animal Empathy (Ranger)',"Familiar's Language",'Natural Empathy','Wild Speech'],
}.items():
    keys=[feat_id(name) for name in names]
    assert all(k in results['abilities'] for k in keys)
    results['bodySources'][tag]=keys
assert len(results['philosophies'])==7
assert sum(bool(d.get('usher')) for d in results['deities'].values())==len(ushers)
# A favored attack can be an unarmed strike or an item outside the ordinary
# weapon picker. A proficiency check must not grant an attack to the hero.
special={}
for attack,label in player.divine_attacks.items():
    ref='attack' if attack=='fist' else attack
    category={'alchemical-bomb':'martial','shuriken-drone':'special'}.get(attack,'unarmed')
    special[ref]=dict(ref=ref,name=label,category=category,traits=[])
    weapon_ids[attack]=ref
for en in ('Blowgun','Sansetsukon'):
    ref,label=refs['equipment-srd',en]
    s=byname['equipment-srd',en]['system']
    special[ref]=dict(ref=ref,name=label,category=s['category'],group=s['group'],traits=s['traits']['value'])
    weapon_ids[slug(en)]=ref
results['divineWeapons']=special
for key,options in favored.items():
    refs_for_patron=[weapon_ids[w] for w in options]
    if len(options)==1:results['deities'][key]['weapon']=refs_for_patron[0]
    else:
        assert len(options)==2
        results['deities'][key]['weapons']=refs_for_patron
# Only unconditional static weapon bases and ancestry traits. Choices (e.g.
# sword practice) are validated against the character's own selection.
results['weaponFamiliarity']={}
for (pack,name),ref in refs.items():
    if pack!='feats-srd' or not name.endswith(' Weapon Familiarity') or ref[0] not in feat_sources:continue
    definitions=[r['definition'] for r in feat_sources[ref[0]]['rules'] if r['key']=='MartialProficiency']
    terms=json.dumps(definitions)
    bases=set(re.findall(r'"item:base:([a-z-]+)"',terms))
    traits=set(re.findall(r'"item:trait:([a-z-]+)"',terms))
    if name=='Tengu Weapon Familiarity':bases.update(['katana','khakkhara','temple-sword','wakizashi'])
    access=bool(traits and 'all uncommon' in feat_sources[ref[0]]['description']['value'].lower())
    results['weaponFamiliarity'][ref[0]]=dict(access=access,traits=sorted(traits),weapons=sorted(weapon_ids[b] for b in bases if b in weapon_ids))
results['otherCasting'][feat_id('Bloodrager Dedication')]=dict(job='bloodrager',name='Кровопийца',attribute=5,
    basic=feat_id('Rising Blood Magic'),expert=feat_id('Surging Blood Magic'),master=feat_id('Exultant Blood Magic'))
# Medicine is conditional on the earlier Fey Influence choice. Advancement
# resolves training or expertise at the level where Ascension is taken.
results['abilities'][feat_id('Fey Ascension')][6]=[]
attendant=feat_id('Magaambyan Attendant Dedication')
speaker=feat_id('Halcyon Speaker Dedication')
results['otherCasting'][attendant]=dict(job='attendant',name='Служитель Магаамбии',speaker=speaker,
    cascade=feat_id("Cascade Bearer's Spellcasting"))
results['otherCasting'][speaker]=dict(job='halcyon',name='Глас безмятежности',attendant=attendant,
    basic=feat_id('Halcyon Spellcasting Initiate'),expert=feat_id('Halcyon Spellcasting Adept'),
    master=feat_id('Halcyon Spellcasting Sage'),breadth=feat_id('Flexible Halcyon Spellcasting'))
emotions={}
labels=dict(Anger='Гнев',Awe='Благоговение',Dedication='Преданность',Fear='Страх',Hatred='Ненависть',
    Joy='Радость',Love='Любовь',Misery='Горе',Pride='Гордость',Remorse='Раскаяние')
for section in catharsis.split('<h3>')[1:]:
    label=labels.pop(re.sub('<[^>]+>','',section.split('</h3>')[0]))
    pair=re.findall(r'Compendium\.pf2e\.spells-srd\.Item\.([^\]]+)',section)
    assert len(pair)==2 and 'focus' in byname['spells-srd',pair[1]]['system']['traits']['value']
    emotions[label]=[refs['spells-srd',n][0] for n in pair]
assert not labels
results['otherCasting'][feat_id('Cathartic Mage Dedication')].update(emotions=emotions,focus=feat_id('Cathartic Focus Spell'))
results['otherCasting'][feat_id('First Frost')]=dict(job='gelid',name='Застывший осколок',tradition='arcane',attribute=5,
    item=refs['equipment-srd','Gelid Shard'][0],basic=feat_id('Snowcaster'),expert=feat_id('Expert Snowcasting'),
    master=feat_id('Master Snowcasting'),breadth=feat_id('Frozen Breadth'),
    fixed=[refs['spells-srd',n][0] for n in ('Frostbite',"Frost's Touch")])
for rule in results['campaignFeats'].values():
    if rule.get('requires') not in results['campaignFeats']:rule.pop('requires',None)
assert all(results['magic'][k][1]>0 for _,a,b in results['domains'].values() for k in (a,b))
assert all(k in results['magic'] for v in results['deities'].values() for k,_ in v['grants'])
dragon_tables(results,byname,dragon_casters)
# Focus spells and borrowed class feats use their original compendium keys.
# The rank of a borrowed feat in the archetype can differ from its class level.
def focus_spells(*names):
    keys=[refs['spells-srd',name][0] for name in names]
    assert all(results['magic'][k][4] and results['magic'][k][1] for k in keys)
    return keys

# School spells are identified by their place in the school description.
# Tenebrous Freedom is an advanced spell even though the source lists rank 1.
def school_spells(name):
    desc=byname['classfeatures',name]['system']['description']['value']
    return re.findall(r'Compendium\.pf2e\.spells-srd\.Item\.([^\]]+)',desc)

def curriculum(names):
    keys=[refs['spells-srd',n][0] for n in names]
    assert all(not results['magic'][k][4] for k in keys)
    return keys

for row in results['paths']['wizard-arcane-school']:
    key,_,name,*_=row
    path=results['pathMagic'].setdefault(key,{})
    if name=='Runelord':
        program=school_spells('School of Thassilonian Rune Magic')
        path['curriculum']=curriculum(program[:-1])
        path['sins']=[]
        for sin in ['Envy','Gluttony','Greed','Lust','Pride','Sloth','Wrath']:
            names=school_spells(sin)
            path['sins'].append(dict(spell=focus_spells(names[-1])[0],curriculum=curriculum(names[:-1])))
        advanced=program[-1]
    else:
        initial,advanced=school_spells(name)[-2:]
        row[7]=focus_spells(initial)
    path['advancedSchool']=focus_spells(advanced)[0]

results['focusGrants']={}
results['classFocusGrants']={}
# Bonded Focus additionally needs the bonded item in the wizard's possession.
results['fullRefocus']=[feat_id(name) for name in (
    'Inspirational Focus','Devoted Focus','Domain Focus','Primal Focus','Conflux Focus',
    'Meditative Focus','Grave Focus',"Revelation's Focus",'Amp Focus',"Warden's Focus",
    'Bloodline Focus','Link Focus','Hex Focus')]
for job,groups in {
    'ranger':[
        ('Initiate Warden','Gravity Weapon','Heal Companion','Magic Hide'),
        ('Advanced Warden','Animal Feature','Enlarge Companion',"Hunter's Luck",'Soothing Mist'),
        ('Masterful Warden','Ephemeral Tracking',"Ranger's Bramble"),
        ('Peerless Warden',"Hunter's Vision",'Terrain Transposition'),
        'Heal Companion','Magic Hide','Snare Hopping',"Ranger's Bramble",'Enlarge Companion',"Vindicator's Judgment"],
    'monk':[
        ('Qi Spells','Inner Upheaval','Qi Rush'),('Advanced Qi Spells','Qi Blast','Shrink the Span'),
        ('Master Qi Spells',"Medusa's Wrath",'Touch of Death'),('Grandmaster Qi Spells','Embrace Nothingness','Qi Form'),
        ('Clinging Shadows Initiate','Clinging Shadows Stance'),('Wild Winds Initiate','Wild Winds Stance'),
        'Harmonize Self','Wind Jump',"Wronged Monk's Wrath","Shadow's Web",'Ki Cutting Sight'],
    'magus':['Force Fang',"Conjurer's Countermeasure",'Runic Impression','Hasted Assault']
}.items():
    for group in groups:
        source,*names=(group,group) if isinstance(group,str) else group
        key=feat_id(source)
        assert key in results['abilities']
        results['classFocusGrants'][key]=dict(job=job,spells=focus_spells(*names))
for job,source,mode in [
    ('druid','Order Magic','extra'),('druid','Order Spell','branch'),
    ('oracle','First Revelation','branch'),('sorcerer','Basic Bloodline Spell','branch'),
    ('wizard','Arcane School Spell','branch'),('magus','Hybrid Study Spell','any')]:
    key=feat_id(source)
    assert key in results['abilities']
    results['classFocusGrants'][key]=dict(job=job,mode=mode)
for path,label,tradition,grants in [
    ('Dragon Disciple','Ученик дракона','arcane',[
        ('Breath of the Dragon (Dragon Disciple)','Dragon Breath'),('Wings of the Dragon','Dragon Wings')]),
    ('Blessed One','Благословлённый','divine',[
        ('Blessed One Dedication','Lay on Hands'),('Blessed Sacrifice',"Protector's Sacrifice")]),
    ('Champion','Чемпион','divine',[
        ('Devout Magic','Lay on Hands','Touch of the Void','Shields of the Spirit')]),
    ('Beastmaster','Повелитель зверей','primal',[
        ('Heal Animal','Heal Animal'),('Spirit of the Beast','Spirit of the Beast'),
        ("Beastmaster's Trance",'Beastmaster Trance'),('Initiate Warden','Heal Companion','Magic Hide'),
        ('Advanced Warden','Enlarge Companion')]),
    ('Shadowdancer','Танцор теней','occult',[
        ('Shadow Magic','Dance of Darkness','Shadow Jump'),
        ('Additional Shadow Magic','Dance of Darkness','Shadow Jump'),('Shadow Illusion','Shadow Illusion')]),
    ('Hallowed Necromancer','Святой некромант',None,[
        ('Hallowed Necromancer Dedication','Hallowed Ground'),
        ('Hallowed Initiate','Call of the Grave',"Death's Call"),
        ('Advanced Hallowed Spell','Life Siphon','Eradicate Undeath')]),
    ('Time Mage','Маг времени',None,[
        ('Time Mage Dedication','Delay Consequence'),("Chronomancer's Secrets",'Stasis','Path of Least Resistance')])
]:
    for source,*names in grants:
        key=feat_id(source)
        assert key in results['abilities']
        results['focusGrants'][key]=dict(dedication=feat_id(path+' Dedication'),name=label,
                                         tradition=tradition,spells=focus_spells(*names))
results['archetypeExtras']={}
for path,links in [
    ('Blessed One',[(6,'Mercy'),(10,'Greater Mercy'),(14,'Affliction Mercy'),
                    (20,'Rejuvenating Touch'),(20,'Ultimate Mercy')]),
    ('Beastmaster',[(4,'Initiate Warden'),(6,'Advanced Warden'),(6,"Companion's Cry")]),
    ('Dual-Weapon Warrior',[(4,'Dual-Weapon Reload')]),
    ('Knight Vigilant',[(8,'Phalanx Formation')]),  # Knights of Lastwall p. 74
    ('Sentinel',[(10,'Mighty Bulwark')])
]:
    for level,name in links:
        key=feat_id(name)
        assert results['abilities'][key][2]=='Класс'
        results['archetypeExtras'][key]=[feat_id(path+' Dedication'),level]
results['futureSpells']=[refs['spells-srd',name][0] for name in (
    'Behold the Weave','Cast into Time','Haste',"Loose Time's Arrow",'Quicken Time','Slow','Stagnate Time')]
results['benefits'].setdefault(feat_id('Shadowdancer Dedication'),{})['vision']=3
results['causeTraits']={}
for key,_,name,*_ in results['paths']['champion-cause']:
    tags=byname['classfeatures',name]['system']['traits']['otherTags']
    if trait:=next((tag for tag in tags if tag in ('holy','unholy')),None):
        results['causeTraits'][key]=trait
results['sanctifiers']={feat_id(name):trait for trait,names in [
    ('deity',['Champion Dedication','Cleric Dedication','Mortal Herald Dedication','Red Mantis Assassin Dedication']),
    ('holy',['Holy Bloom','Three Pecks of Dew']),('unholy',['Ghost-Path Epiphany','Fiend Worshipper'])
] for name in names}
# Keep ownership separate from the model displayed on the sheet. The level
# timeline determines which grants are available when checking a prerequisite.
results['partnerSources']={}
for kind,names in {
    'familiar':['Familiar','Alchemical Familiar','Leshy Familiar','Spirit Familiar (Animist)','Glyph Familiar',
                'Undead Familiar','Elemental Familiar (Kineticist)','Hyena Familiar','Rat Familiar','Marine Ally',
                'Animal Accomplice','Star Orb',"Crocodile's Twin",'Bonded Companion','Minuscule Mentee','Corgi Mount',
                'Witch Dedication','Familiar Master Dedication','Draconic Familiar','Mask Familiar','Emissary Familiar'],
    'animal':['Animal Companion','Animal Companion (Ranger)','Faithful Steed',"Commander's Companion",
              'Animal Trainer Dedication','Beastmaster Dedication','Cavalier Dedication','Drake Rider Dedication',
              'Mammoth Lord Dedication','Unicorn Rider Dedication','Spirit Companion','Demon-Hunting Companion'],
    'mature':['Mature Animal Companion (Druid)','Mature Animal Companion (Ranger)','Mature Beastmaster Companion',
              'Mature Trained Companion','Mature Dragon Companion','Mature Megafauna Companion','Impressive Mount',
              'Loyal Warhorse','Battle-Tested Companion','Impressive Unicorn'],
    'incredible':['Incredible Companion (Druid)','Incredible Companion (Ranger)','Incredible Beastmaster Companion',
                  'Incredible Dragon Companion','Incredible Megafauna Companion','Incredible Mount','Splendid Companion',
                  'Imposing Destrier','Battle-Hardened Companion'],
    'construct':['Prototype Companion','Clockwork Reanimator Dedication','Rise, My Creature!'],
    'advanced':['Advanced Construct Companion','Advanced Reanimated Companion','Let My Creature Live!'],
    'specialized':['Specialized Companion (Druid)','Specialized Companion (Ranger)','Specialized Beastmaster Companion',
                   'Specialized Mount','Specialized Spirit Companion','Specialized Megafauna Companion',
                   'Specialized Companion (Animal Trainer)','Auspicious Mount','Peerless Mascot Companion']
}.items():
    keys=[feat_id(name) for name in names]
    assert all(k in results['abilities'] for k in keys)
    results['partnerSources'][kind]=keys
# Archives of Nethys, Elemental spell list, Universal group. Resolve renamed
# legacy entries to their Remaster equivalents, once per spell.
results['universalElements']=[refs['spells-srd',name][0] for name in (
    'Banishment','Breadcrumbs','Darkvision','Detect Magic','Dispel Magic','Element Embodied',
    'Elemental Absorption','Elemental Breath','Elemental Counter','Elemental Form','Elemental Gift',
    'Elemental Sense','Elemental Zone','Energy Aegis','Environmental Endurance','Fly','Gate',
    'Indestructibility','Interplanar Teleport','Levitate','Light','Mending','Message','Mystic Armor',
    'Nullify','Peaceful Rest','Pet Cache','Planar Seal','Prestidigitation','Read Aura','Remake',
    'Resist Energy','Revealing Light','Runic Weapon','Safe Passage','Shield','Sigil','Summon Elemental',
    'Summon Elemental Herald','Summon Giant','Telekinetic Hand','Teleport','Temporary Glyph',
    'Truesight','Unfettered Pack','Ventriloquism')]
results['elementalFocus']={element:focus_spells(initial,advanced) for element,initial,advanced in (
    ('air','Updraft','Powerful Inhalation'), ('earth','Crushing Ground','Stone Lance'),
    ('fire','Wildfire','Combustion'), ('metal','Serrate','Repel Metal'),
    ('water','Rising Surf','Pulverizing Cascade'), ('wood','Arms of Nature','Wood Walk'))}
results['inflexibleFeats']=[feat_id(name) for name in (
    'Call of the Wild','Clever Counterspell','Infinite Possibilities','Reprepare Spell',
    'Spell Combination','Elemental Summons','Miraculous Possibility','Rites of Convocation',
    'Rites of Transfiguration')]
results['innateRules']=innate_rules(results,refs)
audit=[]
results['featRules']=feat_rules(results,refs,feat_sources,skills,audit)
# Book of the Dead grants the companion and its progression through either
# dedication. The same article serves both paths, with separate companions.
for name in ['Additional Companion','Mature Beastmaster Companion','Incredible Beastmaster Companion',
             'Specialized Beastmaster Companion','Lead the Pack',"Companion's Cry"]:
    results['archetypeRules'].setdefault(feat_id(name),{})['paths']=[
        feat_id('Beastmaster Dedication'),feat_id('Undead Master Dedication')]
for name in ['Specialized Beastmaster Companion','Specialized Companion (Druid)','Specialized Companion (Ranger)']:
    results['featRules'].setdefault(feat_id(name),{})['limit']=3
# Mythic destinies use campaign awards, never ordinary class feat slots.
for title,label in [('Godling','Божок'),('Beast Lord','Звериный владыка'),('Heroic Scion','Героический потомок')]:
    root_feat=feat_id(title+' Dedication')
    for key,(_,level,_,tag,conditions,*_) in results['abilities'].items():
        if tag!=results['abilities'][root_feat][3]:continue
        assert 'mythic' in feat_sources[key]['traits']['value']
        award={'level':level,'progression':'Мифическая судьба · '+label}
        if key!=root_feat:
            assert [root_feat] in conditions
            award['requires']=root_feat
        results['campaignFeats'][key]=award
with Path('.work/pf2-requirements-review.tsv').open('w',encoding='utf-8-sig',newline='') as report:
    writer=csv.writer(report,delimiter='\t',lineterminator='\n')
    writer.writerow(['Ключ','Название','Тип','Уровень','Условие источника','Проверка','Уточнить'])
    writer.writerows(audit)
print({k:len(v) for k,v in results.items()},len(translated))
for name,values in [('pf2-tables',results),('pf2-aliases',dict(translated=translated))]:
    with Path(name+'.js').open('w',encoding='utf8',newline='\n') as f:
        f.write('// Generated by tools/build-pf2-play.py. See SOURCES.md, ORC.md and OGL.md.\n')
        for k,v in values.items():
            f.write('export const '+k+'='+json.dumps(v,ensure_ascii=False,separators=(',',':'))+'\n')
