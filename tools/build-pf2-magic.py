"""Rebuild curriculum lists and rank changes from the pinned rules archive (no PF2R text)."""
import hashlib
import html
import json
import re
import subprocess
import tarfile
from pathlib import Path

archive = Path('.work/pfsource/pf2e-srd.tar.gz')
if hashlib.sha256(archive.read_bytes()).hexdigest() != 'b2c53caa667abe43a6399dce2a22fff9f127db00f28c111cf6c270acb1dc73b2':
    raise ValueError('Unexpected PF2e revision')
source = """
import {atlas, aliases} from './pf2-atlas.js'
import {spells} from './pf2-spells.js'
const names=atlas.filter(([t])=>t===11||t===13).map(([,id,,en])=>[en,id])
for(const [id,s] of Object.entries(spells))names.push([aliases[id]?.[1]||s.en,id])
console.log(JSON.stringify(Object.fromEntries(names)))
"""
ids = json.loads(subprocess.check_output(['node', '--input-type=module', '-e',source]))
schools, effects = {}, {}
branches = ('Cascade Bearers','Emerald Boughs','Rain-Scribes','Tempest-Sun Mages','Uzunjati')

notes = {
    'Dazzling Flash': 'Конус 30 футов.',
    'Caustic Blast': 'Начальный урон +1к8, при критическом провале продолжительный урон +1.',
    'Detect Magic': {3:'Вы узнаёте ранг или уровень сильнейшего из обнаруженных эффектов.',
                     4:'Кроме ранга определите положение источника с точностью до 5-футового куба.'},
    'Frostbite':'Урон +1к4, при критическом провале слабость +1.',
    'Gouging Claw':'Урон +1к6, продолжительное кровотечение +1.',
    'Ignition':'Начальный урон и продолжительный огонь при критическом попадании растут на 1к4.',
    'Know the Way':{3:'Место, где вы были за последнюю неделю.',7:'Любое ранее посещённое место.'},
    'Light':'Яркий свет в радиусе 60 футов, ещё на 60 футов тусклый.',
    'Message':'Дальность 500 футов.',
    'Read Aura':{3:'До 10 предметов.',6:'Любое число предметов.'},
    'Sigil':{3:'Знак держится месяц.',5:'Знак держится год.',7:'Знак не исчезает.'},
    'Summon Instrument':'Ручной инструмент виртуоза.',
    'Tangle Vine':{2:'Длительность 2 раунда.',4:'Длительность 1 минута.'},
    'Telekinetic Hand':{3:'Ничейный предмет массой до 1.',5:'До 60 футов, масса до 1.',7:'До 60 футов, масса до 2.'},
    'Bullhorn':{5:'Голос слышен в пределах 1 200 футов.',7:'Голос слышен в радиусе мили.'},
    'Live Wire':'Рубящий и электрический урон, а также продолжительный урон при критическом попадании растут на 1к4 каждый.',
    'Puff of Poison':'Начальный и продолжительный урон ядом растут на 1к4 каждый.',
    'Alarm':'Выберите типы существ, на которых реагирует сигнал.',
    'Charm':{4:'До следующих ежедневных приготовлений.',8:'До 10 целей, до следующих ежедневных приготовлений.'},
    'Cleanse Cuisine':'Ещё 1 кубический фут смежной области.',
    'Disguise Magic':'Можно выбрать существо и скрыть магию всех его предметов и эффектов.',
    'Grim Tendrils':'Урон пустотой +2к4, продолжительное кровотечение +1.',
    'Illusory Disguise':{3:'Любое существо того же размера. Для копирования личности нужно видеть оригинал, для голоса нужно его слышать.',
                         4:'До 10 согласных целей с разными обликами. В группе нельзя копировать конкретных личностей. Можно снять маскировку по отдельности.',
                         7:'Как на 4-м ранге. Разрешены конкретные личности, которых вы видели, и голоса, которые слышали.'},
    'Illusory Object':{2:'Иллюзия обретает звук, запах и ощущается на ощупь. Длительность 1 час.',5:'Как на 2-м ранге, без ограничения длительности.'},
    'Infuse Vitality':{3:'Урон 2к4.',5:'Урон 3к4.'},
    'Jump':'Коснитесь одного существа. В течение минуты оно может использовать усиленный прыжок при каждом действии Прыжок.',
    'Lock':'Без ограничения длительности. Дополнительно потратьте драгоценные металлы на 6 зм.',
    'Mending':{2:'Немагический предмет массой до 1.',3:'Немагический предмет массой до 2 или магический массой до 1.'},
    'Pest Form':'Доступна летающая форма со скоростью полёта 20 футов.',
    'Phantom Pain':'Урон +2к4, продолжительный урон +1к4.',
    'Protection':'Можно распространить защиту на союзников в эманации 10 футов вокруг цели.',
    'Runic Body':{6:'Безоружные атаки +2, три кости урона.',9:'Безоружные атаки +3, четыре кости урона.'},
    'Runic Weapon':{6:'Оружие +2, три кости урона.',9:'Оружие +3, четыре кости урона.'},
    'Sleep':'Без сознания на раунд при провале или минуту при критическом провале. Цели падают, роняют предметы и не могут очнуться проверкой Внимания. Затем сон становится обычным.',
    'Spirit Link':'При каждой передаче ещё 2 ПЗ.',
    'Thunderstrike':'Электричество +1к12 и звук +1к4.',
    'Vanishing Tracks':{2:'Длительность 8 часов.',4:'До 10 существ в пределах 20 футов, 8 часов.'},
    'Ventriloquism':'Длительность 1 час. Можно менять тембр голоса. Для неверия нужно активно прислушаться или взаимодействовать со звуком.',
    'Hymn of Healing':'Быстрое исцеление +2 и временные ПЗ +2.',
    'Carryall':'Платформа может парить, перевозить существ и нести массу до 10.',
    'Concordant Choir':'За одно действие +1к4, за два или три действия +2к4.',
    'Invisible Item':{3:'До следующих ежедневных приготовлений.',7:'Без ограничения длительности.'},
    'Leaden Steps':'Слабость +1.',
    'Object Reading':{2:'События за месяц.',4:'За год.',6:'За десять лет.',8:'За сто лет.',9:'Вся история предмета.'},
    'Protector Tree':'Дерево получает ещё 10 ПЗ.',
    'Summon Lesser Servitor':{2:'Существо до 1-го уровня.',3:'Существо до 2-го уровня.',4:'Существо до 3-го уровня.'},
    'Thoughtful Gift':{3:'Дальность 500 футов.',5:'До 500 футов, масса до 1. За три действия до мили без прямой видимости, если цель очень хорошо знакома.'},
    'Lay on Hands':'Лечение +6 ПЗ или урон нежити +1к6.',
    'Touch of the Void':'Лечение +6 ПЗ или урон живой цели +1к6.',
    'Wall of Ice':'Каждая секция получает ещё 10 ПЗ. За пересечение разрушенной секции ещё 1к6 урона холодом.',
    'Gluttonous Growth':'Урон растений при поддержании +2к6.',
    'Geas':{5:'Можно выбрать несогласную цель. Воля отменяет эффект. При провале до недели, возможно противодействие очищающей магией.',
            7:'Для несогласной цели срок до года.',9:'Для несогласной цели любой срок, вплоть до бессрочного.'}
}

def plain(text):
    text = html.unescape(re.sub(r'<[^>]+>', '', text))
    text = re.sub(r'@UUID\[[^\]]+\.(?:Item|Actor)\.([^\]]+)\](?:\{([^}]+)\})?', lambda m:m[2] or m[1], text)
    text = re.sub(r'@UUID\[[^\]]+\]\{([^}]+)\}', r'\1', text)
    text = re.sub(r'\[\[/r (.*?)\]\](?:\{([^}]+)\})?',lambda m:m[2] or m[1],text)
    text = re.sub(r'@Damage\[([^\[]+)\[([^\]]+)\]\](?:\{([^}]+)\})?',lambda m:m[3] or m[1]+' '+m[2].replace(',',' '),text)
    text = re.sub(r'@Check\[(\w+)\|dc:(\d+)\]', r'DC \2 \1',text)
    text = text.replace('@Template[emanation|distance:10]','10-foot emanation')
    return ' '.join(text.split())

# Only the mechanical change for this rank. Keep unusual rules in the language
# of the open rules source rather than inventing a formula for them.
def change(name, rank, text):
    if name in notes:
        note=notes[name]
        return note[rank] if isinstance(note,dict) else note
    if name == 'Resurrect':
        return {6:'Цель до 12-го уровня. Базовая цена 125 зм.',
                7:'Достаточно части тела. Смерть в пределах 10 лет, цель до 14-го уровня, 4 помощника, база 200 зм. Уровень каждого помощника не ниже половины уровня цели.',
                8:'Как на 7-м ранге. Цель до 16-го уровня, база 300 зм.',
                9:'Достаточно знать имя и когда-либо касаться тела. До 100 лет после смерти, без негативных состояний при успехе. Цель до 18-го уровня, 8 помощников не ниже половины уровня цели, база 600 зм.',
                10:'Как на 9-м ранге, без ограничения по давности смерти. Цель до 20-го уровня, 16 помощников, база 1 000 зм.'}[rank]
    if name == 'Mystic Armor':
        ac, saves = {4:(1,1),6:(2,1),8:(2,2),10:(3,3)}[rank]
        return f'Бонус предмета к КБ +{ac}, к спасброскам +{saves}.'
    if name == 'Blazing Blade' and rank == 4:
        return 'Огонь 2к6, при критическом успехе ещё 1к6 продолжительного урона духом.'
    if name in ['Heal','Harm']:
        return 'Лечение или урон +1к8. За два действия дополнительно +8 к лечению.'
    if name == 'Force Barrage':
        return 'Ещё один снаряд за каждое потраченное действие.'
    if name == 'Invisibility':
        return 'Длится 1 минуту и сохраняется после враждебного действия.'
    if name == 'Shield':
        return 'Твёрдость щита +5.'
    if name == 'Acid Grip':
        return 'Начальный урон +2к8, продолжительный урон кислотой +1к6.'
    m = re.fullmatch(r'(?:You can target|The spell can target) up to (\d+|five|six|ten) (willing )?creatures\.?',text)
    if m:
        n = {'five':5,'six':6,'ten':10}.get(m[1],m[1])
        return f'Целей до {n}'+(' (только согласные).' if m[2] else '.')
    m = re.fullmatch(r'The (duration|range) (?:increases to|is) (\d+) (hours?|minutes?|rounds?|feet|days?)\.?',text)
    if m:
        unit = {'hour':'ч.','minute':'мин.','round':'раунд.','feet':'фт.','day':'дн.'}[m[3].rstrip('s')]
        return ('Длительность' if m[1]=='duration' else 'Дальность')+f' {m[2]} {unit}'
    if text=='The duration is unlimited.':
        return 'Без ограничения длительности.'
    labels = {'damage':'Урон','initial damage':'Начальный урон','persistent damage':'Продолжительный урон',
              'amount of healing':'Лечение','healing':'Лечение','resistance':'Сопротивление',
              'temporary Hit Points':'Временные ПЗ','status bonus':'Бонус состояния',
              'status penalty':'Штраф состояния','radius':'Радиус','circumstance bonus':'Бонус обстоятельства'}
    for kind,ru in zip('fire cold acid mental sonic spirit piercing electricity bludgeoning slashing force poison void vitality precision'.split(),
                        'огнём холодом кислотой ментальный звуком духом колющий электричеством дробящий рубящий силой ядом пустотой жизненностью точный'.split()):
        labels[kind+' damage']='Урон · '+ru
    m = re.fullmatch(r'(?:The (.+?) increases?|Increase the (.+?)) (by|to) ([+-]?\d+(?:d\d+)?(?:\+\d+)?)( feet)?\.?',text)
    if m and (m[1] or m[2]) in labels:
        return labels[m[1] or m[2]]+(' до ' if m[3]=='to' else ' +')+m[4].replace('d','к')+(' фт.' if m[5] else '.')
    if name=='Blazing Blade' and rank==8:
        return 'Огонь 4к6, при критическом успехе ещё 3к6 продолжительного урона духом.'
    if re.search(r'[@<>{}\[\]]',text):
        raise ValueError((name,text))
    return text

with tarfile.open(archive,mode='r|gz') as tar:
    for m in tar:
        if not m.isreg() or not m.name.endswith('.json') or not re.search(r'/packs/pf2e/(spells|class-features)/',m.name):
            continue
        item = json.load(tar.extractfile(m))
        if 'system' not in item:
            continue
        name, s = item['name'], item['system']
        desc = s['description']['value']
        if item['type']!='spell':
            if name in branches or ('Curriculum' in desc and 'School Spells' in desc and (name.startswith('School of ') or name=='Red Mantis Magic School')):
                links = re.findall(r'Compendium\.pf2e\.spells-srd\.Item\.([^\]]+)',desc.split('School Spells')[0])
                if links:
                    schools[name] = [ids[x] for x in links]
            continue
        rows = []
        for n,body in re.findall(r'Heightened \((\+?\d+)(?:st|nd|rd|th)?\)(.*?)</p>',desc,re.S):
            rank = -int(n) if n.startswith('+') else int(n)
            rows.append([rank,change(name,rank,plain(body))])
        if 'Heightened</strong>' in desc and name.startswith('Summon '):
            rows = [[i,'Максимальный уровень существа '+str(lvl)+'.'] for i,lvl in enumerate([0,-1,1,2,3,5,7,9,11,13,15]) if i>s['level']['value']]
        if rows:
            effects[ids[name]]=rows

def emit(key,obj):
    return 'export const '+key+'={\n'+',\n'.join('  '+json.dumps(k)+':'+json.dumps(v,ensure_ascii=False,separators=(',',':')) for k,v in sorted(obj.items()))+'\n}\n'
assert all(rows and all(t for _,t in rows) for rows in effects.values())
print(len(schools),len(effects))
Path('pf2-magic-data.js').write_text('// Generated by tools/build-pf2-magic.py. See SOURCES.md, ORC.md and OGL.md.\n'+emit('curricula',schools)+emit('rankEffects',effects),encoding='utf8')
