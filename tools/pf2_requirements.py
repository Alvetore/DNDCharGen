"""Translate only unambiguous prerequisite clauses from the pinned rules snapshot.

Groups are ANDed, alternatives within a group are ORed. A partially understood
alternative must not turn into a mandatory requirement.
"""
import re
from collections import defaultdict


def review_topic(value):
    """Hints for the player, never used to reject a choice."""
    v=value.lower()
    if v in ('healing font','harmful font'):
        return 'исцеляющий источник' if v=='healing font' else 'ранящий источник'
    if 'kinetic element' in v:return 'число стихий на этом уровне'
    if 'focus pool' in v or 'focus spell' in v:return 'фокусировку'
    if 'dedication' in v:return 'класс или посвящение'
    if re.search(r'armor|breastplate|half plate|hellknight plate',v):return 'владение доспехами'
    if re.search(r'were killed|completed ritual|were mummified|previously been cursed|aldori|slain the type|sphinx or living monolith',v):return 'события кампании'
    if re.search(r'deity|worship|faith|religion or philosophy|follower of|holy|alignment|sanctifi|font|laws of mortality',v):
        return 'веру и обеты'
    if re.search(r'companion|familiar|eidolon|animal shape|your entity',v):return 'спутника и его способности'
    if re.search(r'member|affiliation|knight|order of|accomplishment|student of|attended|rank of',v):return 'членство и признание'
    if re.search(r'ethnicity|origin|language|you speak|from kyonin|years old|ilverani|background',v):return 'происхождение героя'
    if re.search(r'spell|cantrip|ability to cast|able to cast|can cast|ritual|lay on hands|magic|domain|bloodline|patron|ki |elemental philosophy',v):
        return 'магию героя'
    if re.search(r'unarmed attack|iruxi armaments|tongue|wings|metal or ceramic body',v):return 'особенности героя'
    if re.search(r'weapon|firearm|sword|your staff|saber|sabre|spear|dagger',v):return 'снаряжение и владения'
    if re.search(r'you (have seen|have attempted|have been|have deactivated|have encountered|have died|were|are dead|died)|exposure to|earned the trust|you.ve|returned|currently',v):
        return 'события кампании'
    if re.search(r'form|heritage|lineage|vision|scent|speed|wings|animal|were|trait|body|fangs|claw',v):
        return 'особенности героя'
    if re.search(r'trained|expert|master|legendary|lore',v):return 'навыки и владения'
    return 'особые условия черты'


def feat_rules(tables, refs, raw, skills, audit=None):
    feats = tables['abilities']
    heritages = {en.lower():key for key,(_,en,*_) in tables['heritages'].items()}
    def ancestry_rule(text, level):
        words=' '.join(text.lower().split()).rstrip('.')
        if words=='ardande trait, plant trait, or wood trait':return {'plant':True}
        if words=='envenom':return {'ancestry':'vishkanya'}
        if words=='swimming animal heritage, aquatic':
            return {'heritages':[heritages['swimming animal']],'aquatic':True}
        if words.startswith('any heritage except '):
            short=words.removeprefix('any heritage except ')
            choices=[key for name,key in heritages.items() if name==short or name.startswith(short+' ')]
            if len(choices)==1:return {'exceptHeritage':choices[0]}
            return
        if words=='you have a versatile heritage':return {'versatile':True}
        if words=='low-light vision' and level==1:return {'lowLight':True}
        sizes={'tiny size':['Крошечный'],'medium size':['Средний'],'medium or small size':['Средний','Небольшой']}
        if words in sizes:return {'sizes':sizes[words]}
        # A shared suffix applies only to a short option in an explicit
        # heritage list (e.g. "dryad or lampad nymph heritage").
        parts=re.split(r', (?:or )?| or ',words)
        if len(parts)>1 and ' or ' not in words:return
        suffix=parts[-1].removesuffix(' heritage').partition(' ')[2] if words.endswith(' heritage') else ''
        options=[]
        for part in parts:
            name=part.removesuffix(' heritage')
            key=heritages.get(name)
            if not key and suffix and ' ' not in part:key=heritages.get(part+' '+suffix)
            if key:options.append(['heritage',key])
            elif level>1 and (feat:=single(part.removesuffix(' skill feat'),None)) and feat[0]=='feat':
                options.append(feat)
            else:return
        if all(kind=='heritage' for kind,_ in options):return {'heritages':[key for _,key in options]}
        if any(kind=='heritage' for kind,_ in options):return {'groups':[options]}
    names = defaultdict(set)
    labels = {}
    for (pack, name), (key, label) in refs.items():
        if pack == 'feats-srd' and key in feats:
            names[name.lower()].add(key)
        if pack == 'classfeatures':
            labels[key] = name.lower()
    paths = defaultdict(dict)
    primary = {}
    for tag, entries in tables['paths'].items():
        job, _, suffix = tag.partition('-')
        for key, name, en, _, grants, *_ in entries:
            title = en.lower()
            paths[job][title] = [key, name]
            paths[job][title+' '+suffix.replace('-', ' ')] = [key, name]
            for ref,_ in grants:
                if ref in feats and feats[ref][2]=='Посвящение':
                    assert feats[ref][1]==2 and ref not in primary
                    primary[ref]=[key,name,title]
    prof = {'perception':'perception','will':'will','reflex':'reflex','fortitude':'fortitude',
            'unarmed attacks':'unarmed','light armor':'light','medium armor':'medium',
            'heavy armor':'heavy','unarmored defense':'unarmored','martial weapons':'martial',
            'all martial weapons':'martial','simple weapons':'simple'}
    ranks = ['','trained','expert','master','legendary']
    stats = 'strength dexterity constitution intelligence wisdom charisma'.split()

    # Base backgrounds and newer packs sometimes name the same Lore differently.
    lore_names = {
        'legal lore':['Право','Юридические знания'],
        'warfare lore':['Военное дело','Знания военного дела'],
        'games lore':['Игры','Игровые знания'],
        'gambling lore':['Азартные игры','Знания азартных игр'],
        'herbalism lore':['Травничество','Знания травничества'],
        'hero-god lore':['Боги-герои','Знания богов-героев'],
        'legendary beast lore':['Легендарные чудовища','Знания легендарных чудовищ'],
        'zevgavizeb lore':['Зевгавизеб','Знания Зевгавизеба'],
        'alcohol lore':['Алкоголь','Знания алкоголя'],
        'astrology lore':['Астрология','Знания астрологии'],
        'cave worm lore':['Пещерные черви','Знания пещерных червей'],
        'cooking lore':['Кулинария','Знания кулинарии'],
        'curse lore':['Проклятия','Знания проклятий'],
        'demon lore':['Демоны','Знания демонов'],
        'devil lore':['Дьяволы','Знания дьяволов'],
        'driving lore':['Вождение','Знания вождения'],
        'elven lore':['Эльфы','Знания эльфов','Эльфийские знания'],
        'engineering lore':['Инженерия','Инженерные знания'],
        'fey lore':['Феи','Знания фей','Знание о феях'],
        'hellknight lore':['Адские Рыцари','Знания Адских Рыцарей'],
        'mercantile lore':['Торговля','Коммерческие знания'],
        'sailing lore':['Мореплавание','Мореходные знания'],
        'theater lore':['Театр','Театральные знания'],
        'tian xia lore':['Тянь Ся','Знания Тянь Ся'],
        'undead lore':['Нежить','Знания нежити'],
        'underworld lore':['Преступный мир','Знания преступного мира'],
    }

    def skill(atom, minimum):
        atom = atom.removesuffix(' saves')
        if atom in skills:
            return ['skill',skills[atom],minimum]
        if atom in prof:
            return ['prof',prof[atom],minimum]
        if atom in ['lore','a lore skill','any lore skill']:
            return ['lore',minimum]
        if atom in lore_names:
            return ['namedLore',lore_names[atom],minimum]
        if atom == 'at least one skill':
            return ['any',minimum]
        if atom in ('a skill with the recall knowledge action','a recall knowledge skill','a skill used to recall knowledge'):
            return ['recall',minimum]

    def single(v, job):
        v=v.removesuffix(' skill feat')
        match = re.fullmatch(r'(\w+) \+(\d)',v)
        if match and match[1] in stats:
            return ['stat',stats.index(match[1]),int(match[2])]
        if len(names.get(v,()))==1:
            return ['feat',next(iter(names[v]))]
        if job:
            if v in paths[job]:
                return ['path',*paths[job][v]]
            for _,key,label,*_ in tables['jobs'][job]['gains']:
                if labels.get(key)==v:
                    return ['feature',key,label]

    # Only use a shared suffix when all options are known in the same list.
    def ranked(body,rank):
        if ' and ' in body and ' or ' in body:
            return
        parts=re.split(r', (?:or |and )?| or | and ',body)
        if len(parts)>1 and not (' or ' in body or ' and ' in body):return
        if parts[-1].endswith(' armor'):
            parts=[p+' armor' if p in ('light','medium','heavy') else p for p in parts]
        atoms=[skill(p,rank) for p in parts]
        if all(atoms):return [atoms] if ' or ' in body else [[a] for a in atoms]

    def feat(name):
        key=refs['feats-srd',name][0]
        assert key in feats
        return ['feat',key]

    def path(job,title):
        return ['path',*paths[job][title]]

    def matching(label,n,*traits):
        # Archetype cards store the dedication in place of the trait list.
        ids=[k for k,s in raw.items() if set(traits).issubset(s['traits']['value'])]
        assert len(ids)>=n
        return ['count',ids,n,label]

    def tradition(v):
        match=re.fullmatch(r'bloodline (?:that|the) grants (.+) spells|(.+) patron',v)
        if match:
            choices=(match[1] or match[2]).split(' or ')
            if set(choices)<=set(('arcane','divine','occult','primal')):
                return ['tradition','sorcerer' if match[1] else 'witch',choices]
        match=re.fullmatch(r'(master|legendary) in (?:the skill associated with your (eidolon|patron)\'s tradition|arcana, nature, occultism, or religion,? depending on bloodline)',v)
        if match:
            job={'eidolon':'summoner','patron':'witch',None:'sorcerer'}[match[2]]
            return ['traditionSkill',job,ranks.index(match[1])]

    def parse(text,job,kind,key):
        v = ' '.join(text.lower().split()).strip('.')
        if v=='charisma +2 or ability to cast spells from spell slots':
            return [[['stat',5,2],['spellSlots']]]
        if v.endswith(' affiliation'):
            branches=['cascade bearers','emerald boughs','rain scribes','tempest-sun mages','uzunjati']
            branch=v[:-12].replace('-scribes',' scribes')
            if branch in branches:return [[['affiliation',str(branches.index(branch))]]]
        if atom:=tradition(v):return [[atom]]
        if kind=='Архетип':
            # Some packs share "Dedication" across all options, or omit it.
            source,_,extra=v.partition(', trained in ')
            if source in ('celebrity archetype','celebrity or dandy') or source.endswith(' dedication'):
                options=re.split(r', (?:or )?| or ',source.removesuffix(' archetype'))
                atoms=[single(x.removesuffix(' dedication')+' dedication',None) for x in options]
                if all(a and feats[a[1]][2]=='Посвящение' for a in atoms) and (len(options)==1 or ' or ' in source):
                    if not extra:return [atoms]
                    if extra in skills:return [atoms,[skill(extra,1)]]
        match=re.fullmatch(r'([a-z, ]+ or [a-z]+) \+(\d)',v)
        if match:
            parts=re.split(r', (?:or )?| or ',match[1])
            if all(x in stats for x in parts):
                return [[['stat',stats.index(x),int(match[2])] for x in parts]]
        if v=='expert in at least one saving throw':
            return [[skill(s,2) for s in ('will','reflex','fortitude')]]
        if v in ('healing font','harmful font','harmful font or healing font','deity that allows clerics to have both fonts'):
            return [[['font',{'healing font':'heal','harmful font':'harm','harmful font or healing font':'any'}.get(v,'both')]]]
        if v in ('trained in at least one skill to decipher writing','master in a decipher writing skill'):
            return [[skill(s,1 if v.startswith('trained') else 3) for s in ('arcana','occultism','religion','society')]]
        if v=='trained in martial weapons and either diplomacy or intimidation':
            return [[skill('martial weapons',1)],[skill('diplomacy',1),skill('intimidation',1)]]
        if v=='trained in diplomacy as well as either arcana, nature occultism, or religion':
            return [[skill('diplomacy',1)],*ranked('arcana, nature, occultism, or religion',1)]
        if v=='legendary in thievery or master in arcana, nature, occultism, or religion':
            return [[skill('thievery',4),*ranked('arcana, nature, occultism, or religion',3)[0]]]
        if v in ('legendary in either arcana or nature and master in the other',
                 'master in either arcana or nature and expert in the other'):
            n=ranks.index(v.split()[0])
            return [[skill('arcana',n-1)],[skill('nature',n-1)],[skill('arcana',n),skill('nature',n)]]
        if v=='trained in at least one of arcana, nature, occultism, or religion and expert in at least one other':
            return [[['differentSkills',[skills[k] for k in ('arcana','nature','occultism','religion')]]]]
        if v=='animal instinct or untamed order':
            return [[path('barbarian','animal instinct'),path('druid','untamed order')]]
        if v=='armor, construct, or weapon innovation':
            return [[path('inventor',x+' innovation') for x in ('armor','construct','weapon')]]
        if v=='flame stone storm or wave order':
            return [[path('druid',x+' order') for x in ('flame','stone','storm','wave')]]
        if v=='empiricism or interrogation methodology':
            return [[path('investigator',x+' methodology') for x in ('empiricism','interrogation')]]
        if v=='your eidolon is a phantom':
            return [[path('summoner',x+' phantom eidolon') for x in ('anger','devotion')]]
        if v=='ruffian rogue':return [[path('rogue','ruffian')]]
        if v=='enigma muse' and 'thaumaturge' in (feats[key][3] or []):
            return [[path('bard','enigma'),['class','thaumaturge']]]
        if v in ('liberator cause','redeemer cause','paladin cause'):
            return [[path('champion',{'liberator cause':'liberation','redeemer cause':'redemption','paladin cause':'justice'}[v])]]
        if v in ('puppeteer fatal method','reaper fatal method'):
            return [[['method',v.split()[0]]]]
        if v=='counterspell':return [[feat('Counterspell (Prepared)'),feat('Counterspell (Spontaneous)')]]
        if v=='soulsight':return [[feat('Soulsight (Bard)'),feat('Soulsight (Sorcerer)')]]
        if v=='predictive purchase':return [[feat('Predictive Purchase (Investigator)'),feat('Predictive Purchase (Rogue)')]]
        if v=='breath of the dragon' and kind=='Народ':return [[feat('Breath of the Dragon (Dragonblood)')]]
        if v=='startling appearance':return [[feat('Startling Appearance (Vigilante)')]]
        if v=='ricochet stance':return [[feat('Ricochet Stance (Rogue)'),feat('Ricochet Stance (Fighter)')]]
        if v=='stunning fist':return [[feat('Stunning Blows')]]
        if v=='spirit familiar' and job=='animist':return [[feat('Spirit Familiar (Animist)')]]
        if v=='connections or criminal connections':return [[feat('Leverage Connections'),feat('Criminal Connections')]]
        if v=='consults the spirits':return [[feat('Consult the Spirits'),feat('Consult the Spirits (Rivethun Emissary)')]]
        if v=="champion's aura":return [[['class','champion'],feat('Champion Dedication')]]
        if v=='intercept attack':return [[['class','guardian'],feat("Guardian's Intercept")]]
        if v=='intercept attack or shield block':return [[['class','guardian'],feat("Guardian's Intercept"),feat('Shield Block')]]
        if v=='bloodline spell':return [[['class','sorcerer'],feat('Basic Bloodline Spell')]]
        if v=='initial revelation spell':return [[['class','oracle'],feat('First Revelation')]]
        if v=='any oracle mystery':return [[['class','oracle'],feat('Oracle Dedication')]]
        if v=='initial modification':return [[['class','inventor']]]
        # At these feat levels the main class already has the required dice.
        # Sneak Attacker from the rogue dedication only reaches 1d6.
        if v=='sneak attack 2d6' and feats[key][1]>=5:return [[['class','rogue']]]
        if v=='precise strike 6d6' and feats[key][1]>=17:return [[['class','swashbuckler']]]
        if v=='greater weapon specialization':return [[single(v,'fighter')]]
        if v=='exalt':return [[single('exalted reaction','champion')]]
        if v=='powerful fist or expert in unarmed attacks':
            return [[single('powerful fist','monk'),feat('Monk Dedication'),skill('unarmed attacks',2)]]
        if v in ('opening stance (fighter)','reflexive stance (monk)'):
            return [[feat('Opening Stance'),feat('Reflexive Stance')]]
        if v=='any feat with the oath trait':return [[matching('Черты с признаком «Клятва»',1,'oath')]]
        if v=='at least two other class feats from the oozemorph archetype':
            choices=[k for k,(_,_,category,tag,*_) in feats.items() if k!=key and tag==feats[key][3]
                     and category in ('Посвящение','Архетип') and not tables['archetypeRules'].get(k,{}).get('skill')]
            return [[['count',choices,2,'Черты класса из архетипа слиземорфа']]]
        if v=='any nephilim lineage feat':return [[matching('Черты линии нефилима',1,'lineage','nephilim')]]
        if v=='liturgist practice, at least one animist stance':
            return [[path('animistic','liturgist')],[matching('Стойки анимиста',1,'animist','stance')]]
        if v in ('at least one stance feat','at least two stances'):
            return [[matching('Стойки',1 if v=='at least one stance feat' else 2,'stance')]]
        if v.startswith('two of the five elemental stances (') and v.endswith(')'):
            options=re.split(r', (?:and )?',v.partition('(')[2][:-1])
            ids=[single(s,None)[1] for s in options]
            assert len(set(ids))==5 and all('stance' in feats[id][3] for id in ids)
            return [[['count',ids,2,'Стихийные стойки']]]
        # Some packs omit "in" before a single skill. Do not mistake
        # feature names like "Expert Overdrive" for a rank requirement.
        rank,_,subject=v.partition(' ')
        if rank in ranks[1:] and subject in skills:
            return [[['skill',skills[subject],ranks.index(rank)]]]
        match = re.fullmatch(r'(trained|expert|master|legendary) (?:in|at) (?:(?:either|one of) )?(.+)',v)
        if match:
            rank = ranks.index(match[1])
            body = match[2]
            if groups:=ranked(body,rank):return groups
            first,_,last=body.partition(', ')
            if (a:=skill(first,rank)) and (other:=single(last,job)):
                return [[a],[other]]
            return
        if atom:=single(v,job):
            return [[atom]]
        if ' or ' in v:
            atoms=[single(x,job) for x in re.split(r', (?:or )?| or ',v)]
            if all(atoms):
                return [atoms]

    # The second benefit of a trogloshi's Crystal Luminescence uses one
    # selection, since the first is already supplied by the heritage.
    limits = {'Animal Senses':3, 'Greater Animal Senses':4, 'Living Weapon':5,
              'Ceremony of the Evened Hand':2, 'Debilitating Venom':2,
              'Stronger Debilitating Venom':4, 'Fighting Horn':2, 'Fully Flighted':2}
    repeat = {refs['feats-srd',name][0]:n for name,n in limits.items()}
    # Stamina is a variant rule. Speedrun Strats comes from the April Fools blog.
    optional = {refs['feats-srd',name][0] for name in ('Encouraging Words','Steel Your Resolve','Speedrun Strats')}
    result = {}
    for key, s in raw.items():
        _, level, kind, tags, base, *_ = feats[key]
        jobs = [j for j in tags if j in tables['jobs']] if kind=='Класс' else []
        job = jobs[0] if len(jobs)==1 else None
        rule = {}
        if key in primary:rule['primary']=primary[key][:2]
        topics=[]
        def record(text,check,topic=''):
            if topic and topic not in topics:topics.append(topic)
            if audit is not None:audit.append([key,feats[key][0],kind,level,text,check,topic])
        if key in optional:
            topic='шуточное правило' if key==feat('Speedrun Strats')[1] else 'вариант со стойкостью'
            record('VARIANT','Вручную',topic)
        if key in repeat:rule['limit']=repeat[key]
        if s.get('onlyLevel1'):
            rule['first'] = True
        conditions=s.get('prerequisites',{}).get('value',[])
        assert len(base)==len(conditions),key
        for known, condition in zip(base,conditions):
            text=condition['value']
            if known:
                record(text,'Базовое условие')
                continue
            if key in primary and text.lower()==primary[key][2]:
                record(text,'Специализация основного класса')
                continue
            bonus=tables['benefits'].get(key,{})
            if (key=='talent5122' and text=='Assurance in that skill'
                    or bonus.get('resiliency') and text.lower().startswith('class granting no more hit points per level')
                    or bonus.get('mastery') and text.lower()=='trained in at least one skill and expert in at least one skill'):
                record(text,'Проверка при развитии')
                continue
            if kind=='Народ':
                ancestry=ancestry_rule(text,level)
                if ancestry:
                    if 'groups' in ancestry:rule.setdefault('groups',[]).extend(ancestry['groups'])
                    else:rule.update(ancestry)
                    record(text,'Народ и родословная')
                    continue
            groups=parse(text,job,kind,key)
            if groups and not any(a[:2]==['feat',key] for g in groups for a in g):
                record(text,'На уровне выбора')
                for group in groups:
                    if group not in rule.setdefault('groups',[]):rule['groups'].append(group)
                    if kind=='Архетип' and len(group)>1 and all(a[0]=='feat' and feats[a[1]][2]=='Посвящение' for a in group):
                        tables['archetypeRules'].setdefault(key,{}).setdefault('paths',[a[1] for a in group])
            else:
                record(text,'Вручную',review_topic(text))
        if topics:rule['manual']='Проверьте '+', '.join(topics)
        if rule:
            result[key]=rule
    return result
