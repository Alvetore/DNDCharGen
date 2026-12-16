"""Build the offline player tables after build-pf2.py, using the same pinned inputs."""
import hashlib, json, re, subprocess, tarfile, zipfile
from pathlib import Path
from pf2_effects import benefits, archetype_rules
from pf2_requirements import feat_rules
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
 [...g.book.values()].filter(e=>e.pack&&e.type>=4&&e.type<=12)
 .map(e=>[e.pack,e.packName,e.key.slice(3),e.name,e.type,e.group,e.fields,e.job,e.audience,e.packArchetype||e.archetype,e.level])]))
"""
aliases, rows = json.loads(subprocess.check_output(['node','--input-type=module','-e',source]))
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
         'backgrounds':'backgrounds','feats':'feats-srd'}
data = {}
with tarfile.open(archive,mode='r|gz') as tar:
    for m in tar:
        if not m.isreg() or '/packs/pf2e/' not in m.name or not m.name.endswith('.json'):continue
        folder=m.name.split('/packs/pf2e/')[1].split('/')[0]
        if folder not in packs:continue
        o=json.load(tar.extractfile(m))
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
def ranks(s):return {k:v['rank'] for k,v in s.get('subfeatures',{}).get('proficiencies',{}).items() if v.get('rank')}
def grantedSkills(s):
    out=[]
    for rule in s.get('rules',[]):
        m=re.fullmatch(r'system.skills.(\w+).rank',rule.get('path',''))
        if m and m[1] in skills and rule.get('value')==1:out.append(skills[m[1]])
    return out

results={k:{} for k in 'jobs paths peoples heritages origins abilities magic weapons armor inventory wear pathMagic curses healing benefits archetypeRules'.split()}
feat_sources={}
groups='barbarian-instinct witch-patron sorcerer-bloodline wizard-arcane-school wizard-arcane-thesis rogue-racket bard-muse cleric-doctrine druid-order magus-hybrid-study summoner-eidolon kineticist-kinetic-gate swashbuckler-style ranger-hunters-edge oracle-mystery psychic-conscious-mind psychic-subconscious-mind alchemist-research-field champion-cause animistic-practice inventor-innovation investigator-methodology gunslinger-way necromancer-grim-fascination thaumaturge-implement exemplar-ikon animist-apparition'.split()
for p,en,key,name,t,group,fields,jobs,audience,archetype,level in rows:
    if p not in packs.values():continue
    o=data.get(key.removeprefix('db/'),[None,None])[1] or byname[p,en]
    s=o['system']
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
                gains.append([v['level'],*refs[p2,label],ranks(byname[p2,label]['system']),
                    label.split('(')[1][:-1] if len(names)==2 else '',
                    2 if label.startswith('Greater Weapon Specialization') else int(label=='Weapon Specialization')])
        if job=='cleric':
            for gain in gains:
                if gain[1] in (refs['classfeatures','Resolute Faith'][0],refs['classfeatures','Miraculous Spell'][0]):
                    gain[4]='standard'
            for n in ('Initial','Lesser','Moderate','Greater','Major','True','Final'):
                label=n+' Creed'
                creed=byname['classfeatures',label]['system']
                gains.append([creed['level']['value'],*refs['classfeatures',label],ranks(creed),'Battle Creed',0])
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
            if tag in ('psychic-conscious-mind','sorcerer-bloodline','oracle-mystery','bard-muse','witch-patron'):
                names=re.findall(r'Compendium\.pf2e\.spells-srd\.Item\.([^\]]+)',desc)
                ids=[refs['spells-srd',n][0] for n in names]
                item={}
                if tag=='psychic-conscious-mind':
                    assert len(ids)==14
                    item.update(psi=ids[9:],granted=ids[:9])
                elif tag=='sorcerer-bloodline':
                    # Variable gifts are grouped in source order by bloodline variant.
                    width=4 if en=='Bloodline: Elemental' else 3
                    common={'Bloodline: Elemental':6,'Bloodline: Draconic':7,'Bloodline: Genie':7}.get(en,10)
                    assert len(ids)>=common+3 and (len(ids)-common-3)%width==0
                    item['granted']=ids[:common]
                    if common<10:item['variants']=[ids[i:i+width] for i in range(common+3,len(ids),width)]
                elif tag=='oracle-mystery':
                    assert len(ids)==7
                    item['granted']=ids[:4]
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
            innate=innate,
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
        if 'cursebound' in tr['value'] and 'oracle' in tr['value']:
            results['curses'][key]=[s['actions']['value'] or 0,slug(en)]
        req=[]
        for cond in s.get('prerequisites',{}).get('value',[]):
            v=cond['value'].strip()
            m=re.fullmatch(r'(trained|expert|master|legendary) in (\w+)',v.lower())
            attr=re.fullmatch(r'(Strength|Dexterity|Constitution|Intelligence|Wisdom|Charisma) \+(\d)',v)
            if m and m[2] in skills:req.append([skills[m[2]],['','trained','expert','master','legendary'].index(m[1])])
            elif attr:req.append([stats.index(attr[1][:3].lower()),int(attr[2])])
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
            results['weapons'][key]=dict(**item,die=int(die[1:]),range=s.get('range'),traits=tr['value'],reload=s.get('reload',{}).get('value'))
        elif s['category'] in ['light','medium','heavy']:
            results['armor'][key]=dict(**item,bonus=s['acBonus'],cap=s['dexCap'],str=s.get('strength') or 0,penalty=-s['checkPenalty'],slow=-s['speedPenalty'])
for rule in results['campaignFeats'].values():
    if rule.get('requires') not in results['campaignFeats']:rule.pop('requires',None)
results['featRules']=feat_rules(results,refs,feat_sources,skills)
print({k:len(v) for k,v in results.items()},len(translated))
for name,values in [('pf2-tables',results),('pf2-aliases',dict(translated=translated))]:
    with Path(name+'.js').open('w',encoding='utf8',newline='\n') as f:
        f.write('// Generated by tools/build-pf2-play.py. See SOURCES.md, ORC.md and OGL.md.\n')
        for k,v in values.items():
            f.write('export const '+k+'='+json.dumps(v,ensure_ascii=False,separators=(',',':'))+'\n')
