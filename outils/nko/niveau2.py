# Lisân Campus · espace N'ko, niveau 2 : « Lire et écrire le N'ko des livres » (vocabulaire du N'ko standard).
# Appelé par outils/nko/build.py. Mots et phrases : dictionnaire Malidaba (V. Vydrin, avec K. Maslinsky, J.-J. Méric et
# A. Rovenchak, 2e éd., Paris, 2026), qui reprend notamment le « Dictionnaire bilingue français-n'ko / Kodofolan Faransi-N'ko »
# de Solomana Kantè (Académie N'ko, Conakry, 2012) ; licence CC BY-NC-SA 4.0 : ces leçons sont reprises sous la même licence.
# La sélection (graphie N'ko exacte, sens) est dans malidaba_n2.json (produit par une extraction du dictionnaire : ne pas
# retaper le N'ko à la main) ; la lecture en lettres latines est calculée par lcNko.nkoVersLatin() (site/nko-atelier.js),
# avec les règles du niveau 1, pour que la lecture affichée corresponde toujours à ce qui est écrit.
import json, os, random, subprocess

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
K = lambda s: '{{' + s + '}}'
SRC = json.load(open(os.path.join(HERE, 'malidaba_n2.json'), encoding='utf-8'))

def readings(texts):
    js = ("global.window={};global.document={addEventListener(){}};require(%s);"
          "const t=JSON.parse(require('fs').readFileSync(0,'utf8'));process.stdout.write(JSON.stringify(t.map(x=>window.lcNko.nkoVersLatin(x))));"
          % json.dumps(os.path.join(ROOT, 'site/nko-atelier.js')))
    r = subprocess.run(['node', '-e', js], input=json.dumps(texts), capture_output=True, text=True, check=True)
    return json.loads(r.stdout)

allw = [x for th, L in SRC.items() if th != 'phrases' for x in L]
rd = readings([x['nko'] for x in allw] + [p['nko'] for p in SRC['phrases']])
for x, r in zip(allw, rd): x['lec'] = r
for p, r in zip(SRC['phrases'], rd[len(allw):]):
    ws, ls = r.split(' '), p['lat'].split(' ')
    if len(ws) == len(ls): ws = [w[:1].upper() + w[1:] if l[:1].isupper() else w for w, l in zip(ws, ls)]   # noms propres
    p['lec'] = ' '.join(ws)

EM = {'père': '🧔🏾', 'mère': '🤱🏾', 'enfant': '🧒🏾', 'fils': '👦🏾', 'fille': '👧🏾', 'femme': '👩🏾', 'homme': '👨🏾', 'sœur': '💁🏾‍♀️',
  'cadet, cadette': '👶🏾', 'grand-père': '👴🏾', 'vieillard': '🧓🏾', 'ami, amie': '🫂',
  'tête': '👤', 'œil': '👁️', 'bouche': '👄', 'nez': '👃🏾', 'oreille': '👂🏾', 'dent': '🦷', 'cou': '🧣', 'bras, main': '✋🏾',
  'ventre, intérieur': '🫃🏾', 'dos': '🧍🏾', 'cœur': '🫀', 'os': '🦴', 'peau': '🤎',
  'maison': '🏠', 'porte': '🚪', 'mur': '🧱', 'lit': '🛏️', 'chaise': '🪑', 'eau': '💧', 'feu': '🔥', 'couteau': '🔪', 'puits': '🪣',
  'chemin': '🛤️', 'village': '🏘️', 'champ': '🌾',
  'nourriture': '🍲', 'riz': '🍚', 'fonio': '🥣', 'viande': '🥩', 'poisson': '🐟', 'sel': '🧂', 'lait': '🥛', 'huile': '🫗',
  'arachide': '🥜', 'œuf': '🥚', 'miel': '🍯', 'pain': '🍞', 'marché': '🧺', 'argent (monnaie)': '💰',
  'cheval': '🐎', 'bœuf': '🐂', 'mouton': '🐑', 'âne': '🫏', 'chien': '🐕', 'chat': '🐈', 'coq': '🐓', 'oiseau': '🐦',
  'serpent': '🐍', 'lion': '🦁', 'éléphant': '🐘', 'singe': '🐒', 'hyène': '🐾',
  'jour': '🌤️', 'nuit': '🌃', 'matin': '🌅', 'soir': '🌇', 'soleil': '☀️', 'lune, mois': '🌙', 'étoile': '⭐', 'année': '📆',
  'semaine': '🗓️', 'aujourd’hui': '📍', 'demain': '➡️', 'hier': '⬅️', 'pluie': '🌧️', 'vent': '💨',
  'manger': '🍽️', 'boire': '🥤', 'dormir': '😴', 'venir': '👋🏾', 'aller': '🚶🏾', 'voir': '👀', 'entendre': '🎧', 'parler': '🗣️',
  'donner': '🎁', 'prendre': '✊🏾', 'faire': '🛠️', 'savoir, connaître': '💡', 'aimer': '💞', 'marcher': '👣', 'courir': '🏃🏾',
  'acheter': '🛍️', 'vendre': '🏷️', 'travailler': '💼', 'chercher': '🔍', 'entrer': '📥', 'sortir': '📤',
  'lire, étudier': '📖', 'école': '🏫', 'maître, enseignant': '🧑🏾‍🏫', 'élève': '🧑🏾‍🎓', 'écrire': '✍🏾', 'papier': '📄',
  'écriture': '🖋️', 'lettre (de l’alphabet)': '🔤', 'livre': '📚', 'parole': '💬', 'langue (organe)': '👅'}
for x in allw: x['em'] = EM.get(x['sens'], '')
def W(L): return {'nkw': [[x['nko'], x['lec'], x['sens'], x['em']] if x['em'] else [x['nko'], x['lec'], x['sens']] for x in L]}
def lesson(lid, title, intro, L, extra=None, retenir=''):
    body = [{'p': intro}, W(L)]
    if extra: body += extra
    pick = L[1:4]
    body += [{'h': 'Je m’exerce'}, {'p': 'Lisez ces mots, puis dites ce qu’ils veulent dire : ' + ' · '.join(K(x['nko']) for x in pick)},
             {'corrige': [{'p': ' · '.join(f"**{x['lec']}** : {x['sens']}" for x in pick)}]}]
    body.append({'box': retenir or ' · '.join(f"{K(x['nko'])} {x['sens']}" for x in L[:6]), 'title': 'À retenir', 'kind': 'cle'})
    body.append({'p': '*Mots et graphies : dictionnaire Malidaba (licence CC BY-NC-SA 4.0), d’après le dictionnaire français-n’ko de Solomana Kantè.*'})
    return dict(id=lid, title=title, body=body)

T = SRC
L2 = []
L2.append(dict(id='intro2', title='Pour commencer · Le N’ko des livres et des dictionnaires', body=[
  {'p': "Au niveau 1, vous avez appris à écrire votre dioula. Ce niveau vous fait **lire et écrire le N’ko tel qu’il est imprimé** dans les livres, les journaux et les dictionnaires : le N’ko commun, le **kangbè** (« la langue claire »), proche du malinké de Kankan. Beaucoup de mots sont les mêmes qu’en dioula ; d’autres ont une forme un peu différente : apprenez-les comme on les écrit."},
  {'h': 'D’où viennent les mots'},
  {'p': "Tous les mots et toutes les phrases de ce niveau sont tirés du **dictionnaire Malidaba** (Valentin Vydrin, avec Kirill Maslinsky, Jean-Jacques Méric et Andrij Rovenchak, 2e édition, Paris, 2026), qui reprend notamment le *Dictionnaire bilingue français-n’ko* (*Kodofolan Faransi-N’ko*) de **Solomana Kantè** (Académie N’ko, Conakry, 2012). Aucun mot n’est inventé : la graphie N’ko est celle du dictionnaire."},
  {'h': 'La lecture en lettres latines'},
  {'p': f"Sous chaque mot, la lecture est donnée avec les règles du niveau 1 : brève haute sans signe dans le mot, {K(chr(0x07EB))} à la fin ; brève basse {K(chr(0x07EC))} ; une voyelle **finale sans signe se lit descendante** ({K('ߓߊ')} se lit **bâ**, « mère ») ; les voyelles du gbàralí sont rétablies ({K('ߓߟߏ')} **bôlô**, « bras »)."},
  {'p': f"Le dictionnaire donne chaque mot **seul**. Dans une phrase, le signe de la dernière syllabe peut changer : {K('ߝߊ߬')} *fà* « père », mais {K('ߒ߫ ߝߊ߭ ߦߋ߫ ߓߊߟߏߟߊ߫')} *ń fǎ yé bálólá* « mon père est vivant ». Lisez toujours **ce qui est écrit**."},
  {'h': 'Pour aller plus loin'},
  {'p': "Pour chercher un mot qui n’est pas dans les leçons, l’application **Kodofolan** (dictionnaire N’ko pour téléphone Android, plus de 110 000 mots) et le site du dictionnaire **Malidaba** sont deux bons outils. Vérifiez toujours un mot avant de l’écrire dans un texte que vous publiez."},
  {'box': "Les listes de mots et les phrases de ce niveau sont adaptées du dictionnaire Malidaba, mis à disposition selon la licence Creative Commons Attribution – Pas d’utilisation commerciale – Partage dans les mêmes conditions 4.0 (CC BY-NC-SA 4.0) ; elles sont reprises ici, gratuitement, sous la même licence.", 'title': 'Source et licence', 'kind': 'marge'},
  {'box': "Niveau 2 = le N’ko des livres (kangbè). · Mots et graphies du dictionnaire, lecture avec les règles du niveau 1. · Une finale sans signe se lit descendante. · Dans une phrase, lisez ce qui est écrit.", 'title': 'À retenir', 'kind': 'cle'},
]))
L2.append(lesson('famille', 'Leçon 1 · La famille', "Les mots de la famille. Repérez les mots composés : {0} *dén* « enfant » se retrouve dans « fils » et « fille », et {1} *muso* « femme » dans « fille » et « sœur ».".format(K('ߘߋ߲'), K('ߡߎߛߏ')), T['famille']))
L2.append(lesson('corps', 'Leçon 2 · Le corps', f"Les parties du corps. Beaucoup de ces mots ont deux syllabes de même voyelle et de même ton : la règle du gbàralí fait tomber la première voyelle ({K('ߓߟߏ')} *bôlô*, {K('ߕߟߏ')} *tôlô*, {K('ߞߣߐ')} *kɔ̂nɔ̂*).", T['corps']))
L2.append(lesson('maison', 'Leçon 3 · La maison et le village', f"La maison, ce qu’on y trouve, et le chemin du village. {K('ߓߏ߲')} *bôn* « maison » revient dans {K('ߞߊ߬ߙߊ߲߬ߓߏ߲')} « école » (la maison de l’étude), à la leçon 8.", T['maison']))
L2.append(lesson('manger', 'Leçon 4 · Manger et aller au marché', f"La nourriture et le marché. Attention aux voyelles longues : {K('ߖߍ߮')} *jɛ̂ɛ* « poisson », {K('ߞߐ߰')} *kɔ̀ɔ* « sel », {K('ߟߐ߮')} *lɔ̂ɔ* « marché ».", T['manger']))
L2.append(lesson('animaux', 'Leçon 5 · Les animaux', f"Les animaux de la maison et de la brousse. Regardez les signes de ton montant {K(chr(0x07ED))} et {K(chr(0x07F1))} : {K('ߛߏ߭')} *sǒ* « cheval », {K('ߛߊ߱')} *sǎa* « mouton ».", T['animaux']))
L2.append(lesson('temps', 'Leçon 6 · Le jour, la nuit et le temps qu’il fait', "Les moments de la journée, les astres, les jours et le temps qu’il fait. Plusieurs de ces mots se terminent par un signe de ton : ils se lisent tels quels, à la fin du mot.", T['temps']))
nb = T['nombres']
L2.append(lesson('nombres', 'Leçon 7 · Compter en N’ko', f"Les nombres en lettres, avec leurs chiffres N’ko (vus au niveau 1, écrits de droite à gauche). Neuf, *kɔ̀nɔ́ntɔ́n* {K('ߞߐ߬ߣߐ߲ߕߐ߲߫')}, se lit dans la phrase de la leçon 10.", nb,
  extra=[{'table': {'h': ['Chiffre N’ko', 'Nombre', 'En lettres'], 'r': [[K(''.join(chr(0x07C0 + int(c)) for c in n)), n, K(x['nko'])] for n, x in zip(['1', '2', '3', '4', '5', '6', '7', '8', '10', '20', '100', '1000'], nb)]}}]))
L2.append(lesson('verbes', 'Leçon 8 · Les verbes de tous les jours', f"Les actions de tous les jours. Le dictionnaire donne les verbes avec leur ton final : {K('ߘߌ߫')} *dí* « donner », {K('ߕߊ߬')} *tà* « prendre ». {K('ߛߊ߲߬')} *sàn* veut dire « acheter » ; le même mot écrit de la même façon veut aussi dire « année » (leçon 6) : c’est la phrase qui choisit.", T['verbes']))
L2.append(lesson('ecole', 'Leçon 9 · L’école, la lecture et l’écriture', f"Les mots de l’étude, faits à partir de {K('ߞߊ߬ߙߊ߲߬')} *kàràn* « lire, étudier » et de {K('ߛߓߍ߫')} *sɛ́bɛ́* « écrire ». Comparez {K('ߛߓߍ߫')} « écrire » et {K('ߛߓߍ')} « papier » : seul le signe de la fin change.", T['ecole']))
ph = T['phrases']
L2.append(dict(id='phrases', title='Leçon 10 · Lire des phrases', body=[
  {'p': "Des phrases du dictionnaire, avec des mots des leçons précédentes. Lisez d’abord le N’ko, puis vérifiez avec la lecture et la traduction. Les phrases qui commencent par *kà* sont données comme des expressions (« mettre l’enfant à l’école »)."},
  {'nkw': [[p['nko'], p['lec'], p['fr'][:1].upper() + p['fr'][1:]] for p in ph]},
  {'h': 'Je m’exerce'},
  {'p': f"Lisez cette phrase et traduisez-la : {K(ph[1]['nko'])}"},
  {'corrige': [{'p': f"**{ph[1]['lec']}** : {ph[1]['fr']}."}]},
  {'p': f"Retrouvez dans la phrase {K(ph[0]['nko'])} le mot « père », puis dans {K(ph[7]['nko'])} le mot « maison »."},
  {'corrige': [{'p': f"{K('ߝߊ߭')} *fǎ* (« père » dans la phrase ; seul, {K('ߝߊ߬')} *fà*) · {K('ߓߏ߲')} *bôn*."}]},
  {'box': "Dans une phrase, le signe de la dernière syllabe d’un mot peut changer : lisez toujours ce qui est écrit. · ߒ߫ *ń* « je, mon ». · Les noms propres s’écrivent comme les autres mots (ߛߋߞߎ߬ Sékù, ߝߊ߲ߕߊ߬ Fántà).", 'title': 'À retenir', 'kind': 'cle'},
  {'p': '*Phrases : dictionnaire Malidaba (licence CC BY-NC-SA 4.0).*'},
]))

# mini-exercices (trois questions tirées à chaque tentative parmi cinq) : sens, lecture, graphie
rnd = random.Random(2026)
def q(qq, a, e): return dict(q=qq, a=a, c=0, e=e)
def mini_for(L):
    out = []
    pool = L[:]; rnd.shuffle(pool)
    for i, x in enumerate(pool[:5]):
        others = [y for y in L if y['sens'] != x['sens']]; rnd.shuffle(others); o = others[:2]
        if i % 3 == 0: out.append(q(f"{K(x['nko'])} veut dire…", [x['sens']] + [y['sens'] for y in o], f"{x['lec']} : {x['sens']}."))
        elif i % 3 == 1: out.append(q(f"{K(x['nko'])} se lit…", [x['lec']] + [y['lec'] for y in o if y['lec'] != x['lec']][:2], f"{x['sens']}."))
        else: out.append(q(f"Comment écrit-on « {x['sens']} » ?", [K(x['nko'])] + [K(y['nko']) for y in o if y['nko'] != x['nko']][:2], f"{x['lec']}."))
    return out
MINI2 = {'nko2/intro2': [
  q("Le niveau 2 vous apprend surtout…", ["le N’ko des livres (kangbè)", "le dioula d’Abidjan", "l’alphabet"], "La langue commune des livres en N’ko."),
  q("Les mots de ce niveau viennent…", ["du dictionnaire Malidaba, d’après Solomana Kantè", "d’une invention de l’auteur", "d’une traduction automatique"], "Aucun mot n’est inventé."),
  q(f"{K('ߓߊ')} se lit…", ["bâ", "bá", "bà"], "Finale sans signe : descendante."),
  q("Dans une phrase, le signe de la dernière syllabe…", ["peut changer : on lit ce qui est écrit", "ne change jamais", "disparaît toujours"], "ߝߊ߬ fà, mais ߒ߫ ߝߊ߭ ń fǎ."),
  q("Kodofolan est…", ["un dictionnaire N’ko pour téléphone", "une lettre N’ko", "un signe de ton"], "Plus de 110 000 mots.")]}
for l in L2[1:-1]: MINI2['nko2/' + l['id']] = mini_for(T[l['id']])
MINI2['nko2/phrases'] = [
  q(f"{K(ph[0]['nko'])} veut dire…", [ph[0]['fr'], ph[1]['fr'], ph[4]['fr']], ph[0]['lec'] + '.'),
  q(f"{K(ph[1]['nko'])} veut dire…", [ph[1]['fr'], ph[7]['fr'], ph[0]['fr']], ph[1]['lec'] + '.'),
  q(f"{K(ph[4]['nko'])} veut dire…", [ph[4]['fr'], ph[3]['fr'], ph[11]['fr']], ph[4]['lec'] + '.'),
  q(f"Dans {K(ph[0]['nko'])}, « mon » s’écrit…", [K('ߒ߫'), K('ߝߊ߭'), K('ߦߋ߫')], "ߒ߫ ń."),
  q(f"{K(ph[11]['nko'])} veut dire…", [ph[11]['fr'], ph[10]['fr'], ph[6]['fr']], ph[11]['lec'] + '.')]

QUIZ2 = []
for l in L2[1:-1]:
    L = T[l['id']]
    for x in L[:3]:
        o = [y for y in allw if y['sens'] != x['sens'] and y['nko'] != x['nko']]; rnd.shuffle(o)
        QUIZ2.append(dict(q=f"{K(x['nko'])} veut dire…", a=[x['sens']] + [y['sens'] for y in o[:3]], c=0, e=f"{x['lec']}."))
QUIZ2 += [dict(q=f"{K(p['nko'])} veut dire…", a=[p['fr']] + [y['fr'] for y in ph if y is not p][:3], c=0, e=p['lec'] + '.') for p in ph[:4]]
CARDS2 = [[K(x['nko']), f"{x['em'] + ' ' if x['em'] else ''}**{x['lec']}** — {x['sens']}"] for x in allw]

# ---- illustrations, exercices pratiques et questions supplémentaires (outils/nko/exos.py)
import exos
from exos import it, ex, practice, mini_from
items = {th: [it(x['nko'], x['lec'], x['sens'], x['em'], list(x['nko'])) for x in T[th]] for th in T if th != 'phrases'}
phi = [it(p['nko'], p['lec'], p['fr'][:1].upper() + p['fr'][1:]) for p in ph]
BY2 = {l['id']: l for l in L2}
for th, I in items.items():
    short = [x for x in I if len(x['n']) <= 6] or I
    practice(BY2[th], [ex('sens', I, n=8), ex('lire', I, n=8), ex('ecrire', short, n=6),
                       ex('associer', I, n=5, title='J’associe l’image et le mot' if th != 'nombres' else 'J’associe le nombre et le mot'),
                       ex('ecoute', I, n=6)])
practice(BY2['phrases'], [ex('sens', phi, n=8, title='Je comprends des phrases'),
                          ex('ordre', [x for x in phi if 3 <= len(x['n'].split(' ')) <= 5], n=6),
                          ex('lire', phi, n=6, title='Je lis des phrases'), ex('ecoute', phi, n=6)])
practice(BY2['intro2'], [ex('lire', [it(x['n'], x['l'], x['f'], x.get('e', '')) for x in items['famille'][:4] + items['corps'][7:9] + items['maison'][:2]], n=6,
                            title='Un premier essai', cons='Lisez avec les règles du niveau 1 (une finale sans signe se lit descendante), puis choisissez la bonne lecture.')])
rd2 = random.Random(1212)
for th, I in items.items():
    key = 'nko2/' + th; have = {x['q'] for x in MINI2[key]}
    MINI2[key] += mini_from(I, rd2, kinds=('sens', 'lire', 'ecrire'), skip=have)
MINI2['nko2/phrases'] += mini_from(phi, rd2, kinds=('sens', 'lire'), skip={x['q'] for x in MINI2['nko2/phrases']})
MINI2['nko2/intro2'] += [
  q(f"{K('ߓߟߏ')} se lit…", ["bôlô (gbàralí)", "blo", "bôl"], "La voyelle tombée se retrouve en lisant la suivante."),
  q(f"{K('ߝߊ߬')} se lit…", ["fà", "fá", "fâ"], "Brève basse : ߬."),
  q("Pour chercher un mot absent des leçons, on peut utiliser…", ["Kodofolan ou le dictionnaire Malidaba", "un traducteur automatique", "le Coran"], "Deux dictionnaires N’ko."),
  q("La licence CC BY-NC-SA 4.0 permet de reprendre ces mots…", ["en citant la source, sans usage commercial, sous la même licence", "sans aucune condition", "pour les vendre"], "C’est pourquoi la source est citée dans chaque leçon."),
  q("Le kangbè veut dire…", ["« la langue claire »", "« la grande langue »", "« la langue du marché »"], "La langue commune des livres en N’ko."),
  q(f"{K('ߘߋ߲')} se lit…", ["dên", "dén", "dèn"], "Finale nasale sans signe : descendante."),
  q("Dans un dictionnaire N’ko, chaque mot est donné…", ["seul, avec son ton de base", "dans une phrase", "sans ses signes"], "Dans une phrase, le dernier signe peut changer.")]
M2 = dict(id='nko2', space='nko', color='d', noLessonVoice=True, noVoice=True,
          title='Lire et écrire le N’ko · Niveau 2 · Les mots des livres',
          subtitle='Le N’ko commun des livres (kangbè) : famille, corps, maison, marché, animaux, temps, nombres, verbes, école, et des phrases à lire',
          lessons=L2, quiz=QUIZ2, cards=CARDS2, miniN=6)
assert len(MINI2) == len(L2) and all(len(v) >= 12 for v in MINI2.values()), {k: len(v) for k, v in MINI2.items()}
