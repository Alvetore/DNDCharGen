"""Select supported permanent PF2 bonuses. Never put source expressions in the app."""
import re

def benefits(name, system, skills, worn=False):
    out={}
    rules=[r for r in system.get('rules',[]) if not any(r.get(k) for k in ('predicate','disabled','removeAfterRoll'))]
    land='@actor.system.movement.speeds.land.value'
    if not worn:
        ranks=system.get('subfeatures',{}).get('proficiencies',{})
        for k,r in ranks.items():
            if k in ('simple','martial','advanced','unarmed','light','medium','heavy','will','reflex','fortitude','perception') and r.get('rank'):
                out.setdefault('ranks',{})[k]=r['rank']
        if name in ('Sentinel Dedication','Champion Dedication','Guardian Dedication'):
            out.pop('ranks',None)
            out['armor']=True
        if name in ('Fighter Dedication','Monk Dedication'):out['choose']=[['Акробатика','Атлетика']]
        if name=='Investigator Dedication':out['choose']=[[]]
        if name=='Thaumaturge Dedication':out['choose']=[['Мистицизм','Природа','Оккультизм','Религия']]
        if name=='Rogue Dedication':
            out['choose']=[['Скрытность','Воровство'],[]]
            out['skillFeat']=True
        if name=='Skill Mastery':
            out['mastery']=True
            out['skillFeat']=True
        if name in ("Invulnerable Rager","Harbinger's Protection","Mountain Skin"):out['scaleArmor']=True
        if name=='Invulnerable Rager':out['heavyRage']=True
        if name=='Arcana of Iron':out['weaponExpertise']=True
        if name=='Dandy Dedication':out['improve']=['Обман','Общество']
        if name=='Linguist Dedication':
            out['improve']=['Общество']
            out['multilingual']=2
        if name=='Red Mantis Assassin Dedication':out['improve']=['Скрытность','Знание · Убийцы']
        if name=='Prophet of Kalistrade Dedication':out['skills']={'Общество':2}
        if name=='Keepsake of Power':out['invested']=2
        if name=='Pathfinder Agent Dedication':out['improvise']=True
        if name=='Peerless Form':out['saves']=2
        if name=='Superior Sight':out['perception']=2
        if name=='Become Thought':out['weak']={'mental':5}
        if name in ('Alabaster Eyes','Deep Vision','Nightvision Adaptation','Pierce the Darkness'):out['vision']=2
        if name=='Canopy Sight':out['vision']=1
        if name in ('Aquatic Eyes',"Ember's Eyes"):out['improveVision']=True
        if name=='Uncanny Awareness':out['senses']={'motion':30}
        if name=='Fearsense':out['senses']={'scent':30}
        if name=='Earthsense':out['senses']={'tremorsense':30}
        if name=='Stormsoul':out['resist']={'electricity':'halfMin'}
        if name=='Swift':out['ancestrySpeed']=5
        if name in ('Ambush Awareness','Proximity Alert'):out['initiative']=2
        if name=='Tough Skin':out['natural']=True
        if name=='Gremlin Hide':
            out['gremlinHide']=True
            out['weak']={'cold-iron':'half'}
        if name=='Sea Gremlin':out['seaGremlin']=True
        if name=='Fully Flighted':out['repeatFlight']=True
        if name in ('Poison Resistance','Timeless Body'):
            out['poisonSave']=1 if name=='Poison Resistance' else 2
        for cond in system.get('prerequisites',{}).get('value',[]):
            match=re.search(r'class granting no more Hit Points per level than (\d+)',cond['value'])
            if match and name.endswith('Resiliency'):out['resiliency']=int(match[1])
    choices=next((r['choices'] for r in rules if r['key']=='ChoiceSet' and 'choices' in r),None)
    if choices=={'config':'skills'}:choices=list(skills)
    elif isinstance(choices,list):choices=[x.get('value') for x in choices if isinstance(x,dict)]
    else:choices=[]
    for rule in rules:
        kind=rule['key']
        k=rule.get('selector','')
        v=rule.get('value')
        path=rule.get('path','')
        if kind=='ActiveEffectLike':
            match=re.fullmatch(r'system\.skills\.(\w+)\.rank',path)
            if match and match[1] in skills and rule.get('mode')=='upgrade':
                if v in (2,3) or name in ('Acrobat Dedication','Fan Dancer Dedication','Twilight Speaker Dedication'):
                    out.setdefault('skills',{})[skills[match[1]]]=v if v in (2,3) else 'scale'
            if worn and path=='system.attributes.dying.recoveryDC' and rule['mode']=='subtract':out['recovery']=v
            if worn and path=='system.build.languages.max' and rule['mode']=='add':out['languages']=v
            if worn and path=='system.build.languages.granted' and v.get('slug') in ('diabolic','petran'):
                out['language']={'petran':'Каменный','diabolic':'Дьявольский'}[v['slug']]
        if kind=='FlatModifier':
            if k=='hp' and v=='@actor.level':out['hp']='level'
            if k=='hp' and v==20:out['hp']=20
            if k=='land-speed' and rule.get('type')=='status' and type(v)==int:
                out['unarmoredSpeed' if name=='Monk Moves' else 'speed']=v
            if worn and isinstance(k,str) and k.startswith('{item|flags.system.rulesSelections.') and choices:
                if all(isinstance(x,str) and x in skills for x in choices):
                    out['choice']=['skill',v,[skills[x] for x in choices]]
        if kind=='GrantItem' and rule.get('uuid','').endswith('.Item.Reactive Shield'):out['reactiveShield']=True
        if kind=='Sense':
            sense=rule.get('selector')
            if sense in ('low-light-vision','darkvision','greater-darkvision'):
                out['vision']=['','low-light-vision','darkvision','greater-darkvision'].index(sense)
            if sense in ('scent','lifesense','tremorsense') and type(rule.get('range'))==int:
                out.setdefault('senses',{})[sense]=rule['range']
        if kind=='BaseSpeed':
            k=k.removesuffix('-speed')
            if k not in ('swim','climb','fly','burrow'):continue
            val={land:'speed',land+'*0.5':'half',f'floor({land}*0.5)':'half',f'max(30,{land})':'min30'}.get(str(v))
            if type(v)==int:val=v
            if val and name not in ('Like a Fish in Water','Sink and Swim','Ghost Dedication'):
                out.setdefault('move',{})[k]=val
        if kind=='Resistance' and not rule.get('doubleVs'):
            types=rule['type']
            if rule.get('exceptions')==['bludgeoning'] and types=='physical':types=['piercing','slashing']
            elif rule.get('exceptions'):continue
            if worn and types=='{item|flags.system.rulesSelections.damageType}' and choices:
                out['choice']=['energy',v,choices]
                continue
            val={'floor(@actor.level/2)':'half','max(1,floor(@actor.level/2))':'halfMin',
                '@actor.level':'level','@actor.abilities.con.mod+3':'con3'}.get(str(v).replace(' ',''))
            if type(v)==int:val=v
            if val:
                for t in types if isinstance(types,list) else [types]:
                    if t in ('cold','electricity','acid','fire','poison','mental','void','spirit','bleed','precision','persistent-damage','physical','all-damage','piercing','slashing','bludgeoning'):
                        out.setdefault('resist',{})[t]=val
    return out

def archetype_rules(name,system,group,lookup):
    out={}
    if 'skill' in system['traits']['value']:out['skill']=True
    # Store only the granted class and level rule from multiclass feats.
    text=' '.join(re.sub('<[^>]+>',' ',system['description']['value']).split())
    basic=re.match(r'You gain a 1st- or 2nd-level (\w+) feat\b',text)
    advanced=re.match(r'You gain (?:one|an?) (\w+) feat\. For .*?level is (?:equal to )?half your (?:character )?level\.',text)
    if basic or advanced:
        out['classFeat']=(basic or advanced)[1]
        if advanced:
            assert 'more than once' in text
            out['advanced']=True
    requirements=[x['value'] for x in system.get('prerequisites',{}).get('value',[])]
    if group=='Shared Archetype Feats':
        # The snapshot groups shared feats in a directory, not a dedication.
        source=next((x for x in requirements if 'Dedication' in x),requirements[0])
        source=source.split(', trained in ')[0].replace(' Dedication','')
        names=re.split(', (?:or )?| or ',source)
        out['paths']=[lookup(x+' Dedication')[0] for x in names]
        if name=='Cutting Flattery':out['trained']='Запугивание'
        if name=='Tragic Lament':out['legendary']='Исполнение'
    for text in requirements:
        v=text.lower()
        for stat in ['will','fortitude','reflex','perception']:
            if v in ('expert in '+stat,'expert in '+stat+' saves'):out['expert']=[stat]
        if v.startswith('expert in any kind of weapon'):out['expert']=['unarmed','simple','martial','advanced']
        if v=='expert in light armor, medium armor, or unarmored defense':out['expert']=['light','medium','unarmored']
        if v=='trained in heavy armor':out['heavy']=True
    return out
