"""Translate only unambiguous prerequisite clauses from the pinned rules snapshot.

Groups are ANDed, alternatives within a group are ORed. A partially understood
alternative must not turn into a mandatory requirement.
"""
import re
from collections import defaultdict


def feat_rules(tables, refs, raw, skills):
    feats = tables['abilities']
    heritages = {en.lower():key for key,(_,en,*_) in tables['heritages'].items()}
    def ancestry_rule(text, level):
        words=' '.join(text.lower().split()).rstrip('.')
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
    for tag, entries in tables['paths'].items():
        job, _, suffix = tag.partition('-')
        for key, name, en, *_ in entries:
            title = en.lower()
            paths[job][title] = [key, name]
            paths[job][title+' '+suffix.replace('-', ' ')] = [key, name]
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
    }

    def skill(atom, minimum, kind):
        atom = atom.removesuffix(' saves')
        if atom in skills:
            return ['skill',skills[atom],minimum]
        if atom in prof:
            return ['prof',prof[atom],minimum]
        if atom in ['lore','a lore skill','any lore skill']:
            return ['lore',minimum]
        if kind=='Навык' and atom in lore_names:
            return ['namedLore',lore_names[atom],minimum]
        if atom == 'at least one skill':
            return ['any',minimum]
        if atom == 'a skill with the recall knowledge action':
            return ['recall',minimum]

    def single(v, job):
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

    def parse(text,job,kind):
        v = ' '.join(text.lower().split()).strip('.')
        # Some packs omit "in" before a single skill. Do not mistake
        # feature names like "Expert Overdrive" for a rank requirement.
        rank,_,subject=v.partition(' ')
        if rank in ranks[1:] and subject in skills:
            return [[['skill',skills[subject],ranks.index(rank)]]]
        match = re.fullmatch(r'(trained|expert|master|legendary) (?:in|at) (?:(?:either|one of) )?(.+)',v)
        if match:
            rank = ranks.index(match[1])
            body = match[2]
            if ' and ' in body and ' or ' in body:
                return
            parts = re.split(r', (?:or |and )?| or | and ',body)
            atoms = [skill(p,rank,kind) for p in parts]
            if all(atoms) and (' or ' in body or ' and ' in body or len(parts)==1):
                return [atoms] if ' or ' in body else [[a] for a in atoms]
            if len(parts)==2 and atoms[0] and ', ' in body and (other:=single(parts[1],job)):
                return [[atoms[0]],[other]]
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
        if key in optional:rule['manual']=True
        if key in repeat:rule['limit']=repeat[key]
        if s.get('onlyLevel1'):
            rule['first'] = True
        for known, condition in zip(base,s.get('prerequisites',{}).get('value',[])):
            if known:
                continue
            if key=='talent5122' and condition['value']=='Assurance in that skill':
                # The builder checks both requirements against the same skill.
                continue
            if kind=='Народ' and (level>1 or key.startswith('db/')):
                ancestry=ancestry_rule(condition['value'],level)
                if ancestry:
                    if 'groups' in ancestry:rule.setdefault('groups',[]).extend(ancestry['groups'])
                    else:rule.update(ancestry)
                    continue
            groups=parse(condition['value'],job,kind)
            if groups and not any(a[:2]==['feat',key] for g in groups for a in g):
                rule.setdefault('groups',[]).extend(groups)
                for group in groups:
                    if kind=='Архетип' and len(group)>1 and all(a[0]=='feat' and feats[a[1]][2]=='Посвящение' for a in group):
                        tables['archetypeRules'].setdefault(key,{}).setdefault('paths',[a[1] for a in group])
            else:
                rule['manual']=True
        if rule:
            result[key]=rule
    return result
