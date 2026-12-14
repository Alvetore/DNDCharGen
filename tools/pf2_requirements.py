"""Translate only unambiguous prerequisite clauses from the pinned rules snapshot.

Groups are ANDed, alternatives within a group are ORed. A partially understood
alternative must not turn into a mandatory requirement.
"""
import re
from collections import defaultdict


def feat_rules(tables, refs, raw, skills):
    feats = tables['abilities']
    heritages = {en.lower():key for key,(_,en,*_) in tables['heritages'].items()}
    def heritage_rule(text):
        # Match complete, unambiguous requirements only. The last alternative
        # may supply a shared ancestry name (e.g. "dryad or lampad nymph").
        words=text.lower().strip().rstrip('.')
        excluded=words.startswith('any heritage except ')
        if excluded:
            short=words.removeprefix('any heritage except ')
            choices=[key for name,key in heritages.items() if name==short or name.startswith(short+' ')]
            if len(choices)==1:return {'exceptHeritage':choices[0]}
            return
        if not words.endswith(' heritage') and words!='athamasi or xyloshi':return
        names=[s.removesuffix(' heritage') for s in words.split(' or ')]
        suffix=names[-1].partition(' ')[2]
        keys=[heritages.get(name) or heritages.get(name+' '+suffix) for name in names]
        if all(keys):return {'heritages':keys}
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

    def skill(atom, minimum):
        atom = atom.removesuffix(' saves')
        if atom in skills:
            return ['skill',skills[atom],minimum]
        if atom in prof:
            return ['prof',prof[atom],minimum]
        if atom in ['lore','a lore skill','any lore skill']:
            return ['lore',minimum]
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

    def parse(text,job):
        v = ' '.join(text.lower().split()).strip('.')
        match = re.fullmatch(r'(trained|expert|master|legendary) (?:in|at) (?:(?:either|one of) )?(.+)',v)
        if match:
            rank = ranks.index(match[1])
            body = match[2]
            if ' and ' in body and ' or ' in body:
                return
            parts = re.split(r', (?:or |and )?| or | and ',body)
            atoms = [skill(p,rank) for p in parts]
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

    result = {}
    for key, s in raw.items():
        _, _, kind, tags, base, *_ = feats[key]
        jobs = [j for j in tags if j in tables['jobs']] if kind=='Класс' else []
        job = jobs[0] if len(jobs)==1 else None
        rule = {}
        if s.get('onlyLevel1'):
            rule['first'] = True
        for known, condition in zip(base,s.get('prerequisites',{}).get('value',[])):
            if known:
                continue
            if key=='talent5122' and condition['value']=='Assurance in that skill':
                # The builder checks both requirements against the same skill.
                continue
            if kind=='Народ' and key.startswith('db/') and (heritage:=heritage_rule(condition['value'])):
                rule.update(heritage)
                continue
            groups=parse(condition['value'],job)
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
