# Lisân Campus · espace N'ko : produit site/data/nko.js et le bloc « ESPACE N'KO » de site/data/mini.js.
# python3 outils/nko/build.py   (ne pas modifier les deux fichiers produits à la main)
# Sources vérifiées : Unicode (bloc NKo U+07C0–07FF, noms des signes de ton), W3C « N'Ko Script Resources »,
# R. Ishida, « N'Ko orthography notes » ; histoire : D. W. Oyler, History in Africa 24 (1997).
import json, os, re
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

V = dict(a='\u07CA', e='\u07CB', i='\u07CC', è='\u07CD', u='\u07CE', o='\u07CF', ɔ='\u07D0')
C = dict(b='\u07D3', p='\u07D4', t='\u07D5', j='\u07D6', c='\u07D7', d='\u07D8', r='\u07D9', rr='\u07DA', s='\u07DB',
         gb='\u07DC', f='\u07DD', k='\u07DE', l='\u07DF', m='\u07E1', ny='\u07E2', n='\u07E3', h='\u07E4', w='\u07E5', y='\u07E6')
N_SYL, NA_W, NYA_W, DAGBA = '\u07D2', '\u07E0', '\u07E7', '\u07D1'
T = dict(hb='\u07EB', bb='\u07EC', mb='\u07ED', dl='\u07EE', hl='\u07EF', bl='\u07F0', ml='\u07F1')
NAS, APH, APB, GBAK, VIRG, EXCL = '\u07F2', '\u07F4', '\u07F5', '\u07F7', '\u07F8', '\u07F9'
D = ''.join(chr(0x07C0 + k) for k in range(10))
K = lambda s: '{{' + s + '}}'                      # texte N'ko dans les leçons : {{…}}
def syl(c, v): return C[c] + V[v]

# mots et noms vérifiés dans les sources (avec leurs signes)
NKO = N_SYL + C['k'] + V['o']                                                      # ߒߞߏ
KANTE = C['k'] + V['a'] + NAS + C['t'] + V['è'] + T['hb']                           # ߞߊ߲ߕߍ߫
SULEMANA = C['s'] + V['u'] + T['bb'] + C['l'] + V['e'] + T['bb'] + C['m'] + V['a'] + T['bb'] + C['n'] + V['a'] + T['bb']
TO = C['t'] + V['ɔ'] + T['dl']                                                       # ߕߐ߮ « nom »
BOLO = C['b'] + C['l'] + V['o']                                                      # ߓߟߏ, se lit bolo
SABA = C['s'] + C['b'] + V['a'] + T['bb']                                            # ߛߓߊ߬, se lit saba
BLO = C['b'] + DAGBA + C['l'] + V['o']                                               # ߓߑߟߏ, se lit blo
FAFA = C['f'] + V['a'] + C['f'] + V['a']                                             # ߝߊߝߊ
LU, NU = C['l'] + V['u'] + T['bb'], NA_W + V['u'] + T['bb']                           # ߟߎ߬ / ߠߎ߬ (marque du pluriel)
num = lambda n: ''.join(D[int(x)] for x in str(n))

def vowel_rows(): return [[K(V['a']), '**a**', 'comme dans « papa »'], [K(V['e']), '**é**', 'comme dans « été » (e fermé)'],
  [K(V['i']), '**i**', 'comme dans « ami »'], [K(V['è']), '**è**', 'comme dans « mère » (e ouvert)'],
  [K(V['u']), '**ou**', 'comme dans « nous »'], [K(V['o']), '**o** fermé', 'comme dans « eau », « dos »'],
  [K(V['ɔ']), '**o** ouvert', 'comme dans « or », « porte »']]

L = []   # leçons
L.append(dict(id='intro', title='Pour commencer · Une écriture née à Bingerville', body=[
  {'p': f"Le **N’ko** ({K(NKO)}) est une écriture créée par **Solomana Kanté** (Souleymane Kanté, 1922-1987) pour écrire les **langues mandingues** : le malinké, le bambara, le dioula, le mandinka. En N’ko, le mot « n’ko » veut dire **« je dis »** : c’est la même expression dans toutes ces langues."},
  {'p': "Kanté, né près de Kankan, en Guinée, faisait du commerce en Côte d’Ivoire. Il a mis au point son alphabet à **Bingerville**, où il a été achevé le **14 avril 1949**. Cette date est aujourd’hui fêtée comme la **Journée de l’alphabet N’ko**. Kanté a ensuite fait connaître son écriture depuis Kankan ; il a écrit lui-même de nombreux livres en N’ko, et l’écriture s’est répandue dans toute l’Afrique de l’Ouest."},
  {'h': 'Ce qu’il faut savoir avant de commencer'},
  {'ul': ["**On écrit de droite à gauche**, comme en arabe.",
          "**Les lettres d’un mot sont liées** entre elles par une ligne de base.",
          "**Chaque son a sa lettre** : 7 voyelles et 19 consonnes. Rien n’est muet, rien ne se devine.",
          "**Les voyelles s’écrivent toujours**, et de petits signes posés sur elles notent le **ton** (la hauteur de la voix) et la **longueur** : dans les langues mandingues, le ton peut changer le sens d’un mot.",
          "**Il n’y a ni majuscules ni minuscules.**"]},
  {'h': 'Une écriture pour plusieurs langues'},
  {'p': "Les livres en N’ko sont souvent écrits dans une langue commune, le **kangbè** (« la langue claire »), que comprennent les locuteurs du malinké, du bambara et du dioula. Le même mot écrit se lit dans sa propre langue : le mot « nom », par exemple, s’écrit une seule fois, et chacun le prononce à sa façon (*tɔgɔ* en bambara, *tɔɔ* en malinké)."},
  {'h': 'Comment apprendre dans cet espace'},
  {'ol': ["Chaque leçon présente quelques lettres, avec le son français le plus proche.",
          "Vous lisez des syllabes, puis des mots, et vous vérifiez avec le corrigé.",
          "Le mini-exercice de fin de leçon doit être réussi pour passer à la leçon suivante ; les cartes de révision vous font revoir toutes les lettres.",
          "Pour la prononciation exacte et les tons, faites-vous lire les mots par une personne qui parle une langue mandingue : c’est la meilleure façon de bien entendre."]},
  {'box': "Si des lettres s’affichent en petits carrés sur votre écran, votre appareil n’a pas de police N’ko. Lisân Campus en fournit une (Noto Sans NKo) : rechargez la page une fois connecté à internet.", 'title': 'Affichage', 'kind': 'marge'},
  {'box': f"N’ko ({K(NKO)}) veut dire « je dis ». · Créé par Solomana Kanté, achevé à Bingerville le 14 avril 1949. · On écrit de droite à gauche, les lettres sont liées. · 7 voyelles, 19 consonnes, des signes pour le ton et la longueur.", 'title': 'À retenir', 'kind': 'cle'},
]))
L.append(dict(id='voyelles', title='Leçon 1 · Les sept voyelles', body=[
  {'p': "Le N’ko a **sept voyelles**. Le français confond souvent deux paires que le N’ko distingue toujours : **é / è** et **o fermé / o ouvert**. Lisez chaque lettre en regardant bien sa forme."},
  {'table': {'h': ['Lettre', 'Son', 'Repère en français'], 'r': vowel_rows()}},
  {'h': 'Les paires à ne pas confondre'},
  {'ul': [f"{K(V['e'])} **é** (bouche presque fermée) et {K(V['è'])} **è** (bouche plus ouverte).",
          f"{K(V['o'])} **o** de « eau » et {K(V['ɔ'])} **o** de « or »."]},
  {'p': f"Une voyelle peut commencer un mot : elle s’écrit alors seule, à droite. Le mot {K(V['a'] + C['w'] + V['a'])} se lit **a-wa** (le prénom Awa) : on lit d’abord {K(V['a'])}, à droite, puis la syllabe {K(syl('w','a'))}."},
  {'h': 'Je m’exerce'},
  {'p': f"Lisez ces voyelles de droite à gauche : {K(' '.join([V['a'], V['i'], V['u'], V['e'], V['è'], V['o'], V['ɔ']]))}"},
  {'corrige': [{'p': "De droite à gauche : **a, i, ou, é, è, o fermé, o ouvert**."}]},
  {'box': f"Sept voyelles : {K(V['a'])} a · {K(V['e'])} é · {K(V['i'])} i · {K(V['è'])} è · {K(V['u'])} ou · {K(V['o'])} o fermé · {K(V['ɔ'])} o ouvert.", 'title': 'À retenir', 'kind': 'cle'},
]))
def cons_lesson(lid, title, items, intro, practice, answer, retenir, extra=None):
  rows = [[K(C[c]), f'**{snd}**', rep, K(syl(c, 'a'))] for c, snd, rep in items]
  body = [{'p': intro}, {'table': {'h': ['Lettre', 'Son', 'Repère', 'Avec a'], 'r': rows}},
          {'p': "Pour lire une syllabe, on écrit **la consonne d’abord (à droite), puis la voyelle (à gauche)**, et les deux lettres se lient."}]
  body += extra or []
  body += [{'h': 'Je m’exerce'}, {'p': practice}, {'corrige': [{'p': answer}]}, {'box': retenir, 'title': 'À retenir', 'kind': 'cle'}]
  return dict(id=lid, title=title, body=body)
G1 = [('b', 'b', '« bateau »'), ('p', 'p', '« papa »'), ('t', 't', '« tête »'), ('j', 'dj', '« Djibril »'), ('c', 'tch', '« tchatcher »'), ('d', 'd', '« dos »')]
G2 = [('r', 'r', 'r roulé léger, d’un seul battement'), ('rr', 'rr', 'r roulé appuyé, plusieurs battements'), ('s', 's', '« sac » (jamais « z »)'), ('gb', 'gb', '« gbaka »'), ('f', 'f', '« fête »'), ('k', 'k', '« kilo »')]
G3 = [('l', 'l', '« lait »'), ('m', 'm', '« mère »'), ('ny', 'gn', '« pagne »'), ('n', 'n', '« nez »'), ('h', 'h', 'h soufflé, comme en anglais « hello »'), ('w', 'w', '« oui »'), ('y', 'y', '« yeux »')]
def sy(pairs): return K(' '.join(syl(c, v) for c, v in pairs))
def rd(pairs, lat): return ', '.join(lat)
L.append(cons_lesson('consonnes1', 'Leçon 2 · Six consonnes : b, p, t, dj, tch, d', G1,
  "Les consonnes se présentent dans l’ordre de l’alphabet N’ko. Voici les six premières.",
  f"Lisez ces syllabes de droite à gauche : {sy([('b','a'),('t','i'),('d','u'),('j','è'),('c','o'),('p','e'),('b','ɔ')])}",
  "**ba, ti, dou, djè, tcho, pé, bɔ** (o ouvert).",
  f"{K(C['b'])} b · {K(C['p'])} p · {K(C['t'])} t · {K(C['j'])} dj · {K(C['c'])} tch · {K(C['d'])} d. · La consonne s’écrit à droite, la voyelle à sa gauche."))
L.append(cons_lesson('consonnes2', 'Leçon 3 · Six consonnes : r, rr, s, gb, f, k', G2,
  "Six nouvelles consonnes, dont deux sons que le français n’a pas : le **r roulé appuyé** et le **gb**, prononcé d’un seul coup, comme dans « gbaka » (le minibus d’Abidjan).",
  f"Lisez : {sy([('s','a'),('k','u'),('f','ɔ'),('gb','e'),('r','i'),('k','è'),('s','o')])}",
  "**sa, kou, fɔ, gbé, ri, kè, so**.",
  f"{K(C['r'])} r · {K(C['rr'])} rr · {K(C['s'])} s · {K(C['gb'])} gb · {K(C['f'])} f · {K(C['k'])} k. · Le gb se dit d’un seul coup, lèvres fermées.",
  [{'box': f"Dans la langue commune (kangbè), {K(C['gb'])} se lit **gb**. Le N’ko n’a pas de lettre pour le **g** des langues mandingues : selon la langue du lecteur, cette même lettre se prononce aussi **g**, **dj** ou **w** dans certains mots.", 'title': 'Bon à savoir', 'kind': 'marge'}]))
L.append(cons_lesson('consonnes3', 'Leçon 4 · Sept consonnes : l, m, gn, n, h, w, y', G3,
  "Les sept dernières consonnes de l’alphabet. Avec elles, vous connaissez les **19 consonnes** du N’ko.",
  f"Lisez ces prénoms : {K(C['f']+V['a']+C['t']+V['u'])} · {K(C['k']+V['o']+C['f']+V['i'])} · {K(C['m']+V['u']+C['s']+V['a'])} · {K(C['s']+V['a']+C['l']+V['i'])} · {K(V['a']+C['y']+V['a'])}",
  "**Fatou, Koffi, Moussa, Sali, Aya** (écrits ici sans les signes de ton).",
  f"{K(C['l'])} l · {K(C['m'])} m · {K(C['ny'])} gn · {K(C['n'])} n · {K(C['h'])} h · {K(C['w'])} w · {K(C['y'])} y. · Le N’ko a 19 consonnes."))
L.append(dict(id='nasales', title='Leçon 5 · Les sons du nez', body=[
  {'p': "Les langues mandingues ont des **voyelles nasales**, comme le français dans « an », « on », « in ». Le N’ko les note très simplement."},
  {'h': 'Le point sous la voyelle'},
  {'p': f"Un **petit point sous une voyelle** la rend nasale : {K(V['a'])} **a** devient {K(V['a'] + NAS)} **an**. Exemple : dans le nom {K(KANTE)} (Kanté), la première syllabe {K(C['k'] + V['a'] + NAS)} se lit **kan**."},
  {'h': 'Le n qui se prononce seul'},
  {'p': f"La lettre {K(N_SYL)} est un **n** qui forme une syllabe à lui seul, sans voyelle. C’est le **n’** du mot {K(NKO)} : **n’-ko**, « je dis »."},
  {'h': 'Quand le l devient n'},
  {'p': f"Après une voyelle nasale, le son **l** se prononce **n**. Le N’ko a pour cela une lettre propre, {K(NA_W)} (« na woloso »), qui se lit **n**. Ainsi la petite marque du pluriel s’écrit {K(LU)} (**lou**) après une voyelle simple, et {K(NU)} (**nou**) après une voyelle nasale. Il existe de même {K(NYA_W)}, qui se lit **gn** là où **y** devient nasal."},
  {'h': 'Je m’exerce'},
  {'p': f"Lisez : {K(V['a'] + NAS)} · {K(C['k'] + V['a'] + NAS)} · {K(C['s'] + V['i'] + NAS)} · {K(N_SYL)}"},
  {'corrige': [{'p': "**an, kan, sin, n’** (le n qui se prononce seul)."}]},
  {'box': f"Point sous la voyelle = voyelle nasale : {K(V['a']+NAS)} an. · {K(N_SYL)} = n qui forme une syllabe seul ({K(NKO)} n’-ko). · {K(NA_W)} se lit n là où l devient nasal.", 'title': 'À retenir', 'kind': 'cle'},
]))
TONES = [(T['hb'], 'brève', 'haut'), (T['bb'], 'brève', 'bas'), (T['mb'], 'brève', 'montant'), (T['hl'], 'longue', 'haut'),
         (T['bl'], 'longue', 'bas'), (T['ml'], 'longue', 'montant'), (T['dl'], 'longue', 'descendant')]
L.append(dict(id='tons', title='Leçon 6 · Les tons et la longueur des voyelles', body=[
  {'p': "Dans les langues mandingues, la **hauteur de la voix** sur une syllabe, le **ton**, fait partie du mot : deux mots écrits avec les mêmes lettres peuvent avoir un sens différent selon le ton. La **longueur** de la voyelle compte aussi. Le N’ko note les deux avec **sept signes** posés au-dessus de la voyelle."},
  {'table': {'h': ['Signe (sur a)', 'Voyelle', 'Ton'], 'r': [[K(V['a'] + m), l, t] for m, l, t in TONES]}},
  {'p': "Une voyelle sans aucun signe est **brève**. Chaque signe indique donc à la fois le ton et la longueur : les signes de la voyelle longue ne s’emploient que pour une voyelle longue."},
  {'h': 'Des signes dans des mots réels'},
  {'ul': [f"{K(TO)} **tɔ̂** : « nom », avec une voyelle **longue à ton descendant**.",
          f"{K(SULEMANA)} **Sulemana** : quatre voyelles **brèves à ton bas**.",
          f"{K(KANTE)} **Kanté** : la dernière voyelle est **brève, à ton haut**."]},
  {'box': "Reconnaître les signes est le but de cette leçon. Placer le bon ton sur chaque mot s’apprend avec l’oreille : écoutez une personne qui parle la langue et faites relire vos écrits par un enseignant de N’ko.", 'title': 'Conseil', 'kind': 'marge'},
  {'box': "Sept signes au-dessus de la voyelle notent le ton (haut, bas, montant, descendant) et la longueur (brève ou longue). · Une voyelle sans signe est brève. · Le ton peut changer le sens d’un mot.", 'title': 'À retenir', 'kind': 'cle'},
]))
L.append(dict(id='regles', title='Leçon 7 · Deux règles d’écriture', body=[
  {'h': 'La voyelle qui ne se répète pas'},
  {'p': f"Quand **deux consonnes qui se suivent ont la même voyelle**, cette voyelle ne s’écrit **qu’une fois**, après la seconde consonne. On écrit {K(BOLO)} et on lit **bolo** ; on écrit {K(SABA)} et on lit **saba**."},
  {'p': f"La règle ne s’applique pas quand les deux consonnes sont **identiques** : on écrit {K(FAFA)} (**fafa**), avec les deux voyelles."},
  {'h': 'Le signe « pas de voyelle »'},
  {'p': f"Pour montrer qu’**aucune voyelle** ne se prononce entre deux consonnes, on place entre elles la petite lettre {K(DAGBA)} (« dagbasinna »). {K(BLO)} se lit **blo**, alors que {K(BOLO)} se lit **bolo**."},
  {'h': 'L’apostrophe'},
  {'p': f"Quand une voyelle tombe dans la prononciation rapide, une **apostrophe** la remplace et garde son ton : {K(APH)} pour un ton haut, {K(APB)} pour un ton bas."},
  {'h': 'Je m’exerce'},
  {'p': f"Comment lit-on {K(C['b'] + C['l'] + V['o'])}, {K(C['s'] + C['b'] + V['a'])} et {K(C['b'] + DAGBA + C['l'] + V['o'])} ?"},
  {'corrige': [{'p': "**bolo**, **saba** et **blo** : sans le signe « pas de voyelle », la voyelle de la seconde consonne se lit aussi après la première."}]},
  {'box': f"Deux consonnes de suite avec la même voyelle : la voyelle s’écrit une fois ({K(BOLO)} = bolo). · Pas de règle si les consonnes sont identiques ({K(FAFA)}). · {K(DAGBA)} = aucune voyelle ({K(BLO)} = blo).", 'title': 'À retenir', 'kind': 'cle'},
]))
L.append(dict(id='chiffres', title='Leçon 8 · Les chiffres et la ponctuation', body=[
  {'p': "Le N’ko a ses propres chiffres. Comme les lettres, **ils s’écrivent de droite à gauche** : le premier chiffre lu, à droite, est celui des milliers, des centaines ou des dizaines, comme en français."},
  {'table': {'h': ['Chiffre', 'Valeur'], 'r': [[K(D[k]), str(k)] for k in range(10)]}},
  {'p': f"L’année **1949** s’écrit {K(num(1949))} : on lit d’abord {K(D[1])} à droite, puis {K(D[9])}, {K(D[4])} et {K(D[9])}. Le **14 avril**, Journée de l’alphabet N’ko : {K(num(14))} avril."},
  {'p': f"Un petit signe sous ou sur le chiffre en fait un **nombre ordinal** : {K(D[1] + T['mb'])} « premier », {K(D[2] + NAS)} « deuxième »."},
  {'h': 'La ponctuation'},
  {'table': {'h': ['Signe', 'Rôle'], 'r': [[K(VIRG), 'la virgule'], [K(EXCL), 'le point d’exclamation'], ['.', 'le point qui termine la phrase'], [K(GBAK), '« gbakurunen » : marque la fin d’une partie ou d’un texte']]}},
  {'h': 'Je m’exerce'},
  {'p': f"Quels nombres sont écrits ici ? {K(num(25))} · {K(num(100))} · {K(num(2026))}"},
  {'corrige': [{'p': "**25, 100 et 2026**."}]},
  {'box': f"Chiffres de droite à gauche : {K(num(1949))} = 1949. · {K(VIRG)} virgule · {K(EXCL)} exclamation · {K(GBAK)} fin d’une partie.", 'title': 'À retenir', 'kind': 'cle'},
]))
L.append(dict(id='lire', title='Leçon 9 · Lire mes premiers mots', body=[
  {'p': "Vous connaissez maintenant tout l’alphabet. Lisez ces mots et ces noms en appliquant ce que vous avez appris : de droite à gauche, la consonne puis sa voyelle, le point du nez, les signes du ton."},
  {'table': {'h': ['Écrit en N’ko', 'Se lit', 'Sens'], 'r': [
    [K(NKO), '**n’ko**', '« je dis », le nom de l’écriture'],
    [K(SULEMANA + ' ' + KANTE), '**Sulemana Kanté**', 'le créateur du N’ko'],
    [K(TO), '**tɔ̂**', '« nom » (lu *tɔgɔ* en bambara, *tɔɔ* en malinké)'],
    [K(V['a'] + C['w'] + V['a']), '**Awa**', 'prénom'],
    [K(C['k'] + V['o'] + C['f'] + V['i']), '**Koffi**', 'prénom']]}},
  {'h': 'Écrire son prénom'},
  {'ol': ["Découpez votre prénom en syllabes : **Fa-tou**, **Kof-fi**, **A-wa**.",
          "Écrivez chaque syllabe : la consonne à droite, puis sa voyelle à gauche.",
          "Vérifiez la règle de la voyelle qui ne se répète pas.",
          "Faites relire votre écrit par une personne qui connaît le N’ko : c’est elle qui vous donnera les bons signes de ton."]},
  {'h': 'Je m’exerce'},
  {'p': f"Lisez : {K(C['f']+V['a']+C['t']+V['u'])} · {K(C['m']+V['a']+C['r']+V['i'])} · {K(C['d']+V['a']+C['n']+V['i'])} · {K(C['s']+V['e']+C['k']+V['u'])}"},
  {'corrige': [{'p': "**Fatou, Mari, Dani, Sékou**."}]},
  {'box': "Lire le N’ko : de droite à gauche, consonne puis voyelle, point du nez, signes du ton. · Votre prénom s’écrit syllabe par syllabe. · Faites toujours relire les tons par un connaisseur.", 'title': 'À retenir', 'kind': 'cle'},
]))

QUIZ = [
  ("Le mot « n’ko » veut dire…", ["« je dis »", "« la langue »", "« l’écriture »", "« le savoir »"], "C’est la même expression dans toutes les langues mandingues."),
  ("Le N’ko a été créé par…", ["Solomana Kanté", "Cheikh Anta Diop", "Amadou Hampâté Bâ", "Bernard Dadié"], "Solomana (Souleymane) Kanté, 1922-1987."),
  ("L’alphabet N’ko a été achevé…", ["à Bingerville, en 1949", "à Kankan, en 1960", "à Bamako, en 1949", "à Abidjan, en 1980"], "Le 14 avril 1949, à Bingerville."),
  ("Le N’ko s’écrit…", ["de droite à gauche", "de gauche à droite", "de haut en bas", "dans les deux sens"], "Comme l’arabe, de droite à gauche."),
  ("Combien de voyelles le N’ko a-t-il ?", ["7", "5", "6", "10"], "a, é, i, è, ou, o fermé, o ouvert."),
  ("Combien de consonnes le N’ko a-t-il ?", ["19", "26", "15", "28"], "19 consonnes."),
  (f"La lettre {K(V['a'])} se lit…", ["a", "i", "ou", "é"], "C’est la voyelle a."),
  (f"La lettre {K(V['u'])} se lit…", ["ou", "o", "i", "a"], "C’est le son « ou »."),
  (f"{K(V['e'])} et {K(V['è'])} se lisent…", ["é et è", "è et é", "i et é", "a et è"], "Le N’ko distingue toujours é et è."),
  (f"{K(V['ɔ'])} se lit…", ["o ouvert, comme dans « or »", "o fermé, comme dans « eau »", "ou", "a"], "o ouvert."),
  (f"La syllabe {K(syl('b','a'))} se lit…", ["ba", "ab", "bi", "da"], "La consonne à droite, la voyelle à gauche."),
  (f"La syllabe {K(syl('s','i'))} se lit…", ["si", "is", "sa", "ki"], "s puis i."),
  (f"La lettre {K(C['gb'])} se lit…", ["gb, comme dans « gbaka »", "g", "b", "k"], "Un seul son, lèvres fermées."),
  (f"La lettre {K(C['ny'])} se lit…", ["gn, comme dans « pagne »", "n", "y", "ny séparés"], "Un seul son, gn."),
  (f"La lettre {K(C['c'])} se lit…", ["tch", "dj", "s", "k"], "Comme dans « tchatcher »."),
  ("Un point sous une voyelle indique…", ["que la voyelle est nasale", "un ton haut", "une voyelle longue", "la fin du mot"], f"{K(V['a']+NAS)} se lit an."),
  (f"La lettre {K(N_SYL)} est…", ["un n qui forme une syllabe à lui seul", "une voyelle", "un signe de ton", "un chiffre"], f"C’est le n’ de {K(NKO)}."),
  ("Les signes posés au-dessus des voyelles notent…", ["le ton et la longueur", "les majuscules", "la fin de la phrase", "les chiffres"], "Sept signes : ton et longueur."),
  ("Une voyelle sans aucun signe de ton est…", ["brève", "longue", "nasale", "muette"], "Les voyelles longues ont toujours leur signe."),
  (f"{K(BOLO)} se lit…", ["bolo", "blo", "bol", "lobo"], "La voyelle répétée ne s’écrit qu’une fois."),
  (f"Le signe {K(DAGBA)} entre deux consonnes indique…", ["qu’aucune voyelle ne se prononce", "une voyelle longue", "une voyelle nasale", "un ton bas"], f"{K(BLO)} = blo."),
  (f"{K(num(1949))} se lit…", ["1949", "9491", "1994", "4919"], "Les chiffres s’écrivent aussi de droite à gauche."),
  (f"Le signe {K(VIRG)} est…", ["la virgule", "le point final", "un chiffre", "un signe de ton"], "La virgule N’ko."),
  (f"Le signe {K(GBAK)} (gbakurunen) marque…", ["la fin d’une partie ou d’un texte", "une question", "une voyelle nasale", "un nombre"], "Il ferme une partie."),
  (f"{K(C['f']+V['a']+C['t']+V['u'])} se lit…", ["Fatou", "Tafou", "Fati", "Toufa"], "fa, puis tou."),
]
quiz = [dict(q=q, a=a, c=0, e=e) for q, a, e in QUIZ]

cards = [[K(V[v]), f"voyelle **{s}**"] for v, s in [('a','a'),('e','é'),('i','i'),('è','è'),('u','ou'),('o','o fermé (« eau »)'),('ɔ','o ouvert (« or »)')]]
cards += [[K(C[c]), f"consonne **{snd}** — {rep}"] for c, snd, rep in G1 + G2 + G3]
cards += [[K(N_SYL), "**n’** qui forme une syllabe seul (n’ko)"], [K(V['a'] + NAS), "**an** : le point sous la voyelle la rend nasale"],
          [K(NA_W), "**n** (« na woloso ») : là où l devient nasal"], [K(DAGBA), "« dagbasinna » : aucune voyelle entre deux consonnes"],
          [K(VIRG), "la **virgule**"], [K(GBAK), "**gbakurunen** : fin d’une partie"], [K(num(1949)), "**1949** (de droite à gauche)"],
          [K(NKO), "**n’ko** : « je dis »"]]

M = dict(id='nko1', space='nko', color='d', noLessonVoice=True, noVoice=True,
         title='Lire et écrire le N’ko · Niveau 1', subtitle='L’alphabet : voyelles, consonnes, sons du nez, tons, chiffres et premiers mots',
         lessons=L, quiz=quiz, cards=cards)

def q(qq, a, e): return dict(q=qq, a=a, c=0, e=e)
MINI = {
 'nko1/intro': [q("« N’ko » veut dire…", ["« je dis »", "« la lumière »", "« l’Afrique »"], "La même expression dans toutes les langues mandingues."),
   q("Le N’ko a été achevé à…", ["Bingerville", "Bouaké", "Dakar"], "Le 14 avril 1949."),
   q("Le N’ko s’écrit…", ["de droite à gauche", "de gauche à droite", "de haut en bas"], "Comme l’arabe."),
   q("Le N’ko sert à écrire…", ["les langues mandingues (malinké, bambara, dioula…)", "le français", "l’arabe"], "Une écriture pour les langues mandingues."),
   q("Le N’ko a-t-il des majuscules ?", ["non", "oui, au début des phrases", "oui, pour les noms propres"], "Il n’y a ni majuscules ni minuscules.")],
 'nko1/voyelles': [q(f"{K(V['a'])} se lit…", ["a", "i", "é"], "La voyelle a."),
   q(f"{K(V['i'])} se lit…", ["i", "a", "ou"], "La voyelle i."),
   q(f"{K(V['u'])} se lit…", ["ou", "o", "è"], "Le son « ou »."),
   q(f"{K(V['è'])} se lit…", ["è", "é", "a"], "e ouvert."),
   q(f"{K(V['o'])} se lit…", ["o fermé, comme dans « eau »", "o ouvert, comme dans « or »", "ou"], "o fermé.")],
 'nko1/consonnes1': [q(f"{K(C['b'])} se lit…", ["b", "d", "p"], "b."),
   q(f"{K(C['j'])} se lit…", ["dj", "tch", "t"], "Comme dans « Djibril »."),
   q(f"{K(syl('t','i'))} se lit…", ["ti", "it", "di"], "t puis i."),
   q(f"{K(C['d'])} se lit…", ["d", "b", "t"], "d."),
   q("Dans une syllabe, la consonne s’écrit…", ["à droite, avant la voyelle", "à gauche, après la voyelle", "au-dessus de la voyelle"], "On lit de droite à gauche.")],
 'nko1/consonnes2': [q(f"{K(C['s'])} se lit…", ["s", "z", "k"], "Toujours « s »."),
   q(f"{K(C['gb'])} se lit…", ["gb", "g", "b"], "Comme dans « gbaka »."),
   q(f"{K(C['k'])} se lit…", ["k", "f", "r"], "k."),
   q(f"{K(syl('f','ɔ'))} se lit…", ["fɔ (o ouvert)", "fo (o fermé)", "of"], "f puis o ouvert."),
   q(f"{K(C['rr'])} se lit…", ["r roulé appuyé", "r léger", "l"], "Plusieurs battements.")],
 'nko1/consonnes3': [q(f"{K(C['ny'])} se lit…", ["gn", "n", "y"], "Comme dans « pagne »."),
   q(f"{K(C['m'])} se lit…", ["m", "n", "l"], "m."),
   q(f"{K(C['w'])} se lit…", ["w, comme dans « oui »", "v", "y"], "w."),
   q(f"{K(C['k']+V['o']+C['f']+V['i'])} se lit…", ["Koffi", "Fiko", "Kofa"], "ko, puis fi."),
   q("Le N’ko a…", ["19 consonnes", "26 consonnes", "12 consonnes"], "Vous les connaissez toutes.")],
 'nko1/nasales': [q("Un point sous la voyelle la rend…", ["nasale", "longue", "muette"], f"{K(V['a']+NAS)} = an."),
   q(f"{K(C['k']+V['a']+NAS)} se lit…", ["kan", "ka", "ak"], "ka + point du nez."),
   q(f"{K(N_SYL)} se lit…", ["n, seul, sans voyelle", "a", "na"], f"Le n’ de {K(NKO)}."),
   q(f"{K(NA_W)} (na woloso) se lit…", ["n", "l", "w"], "Là où l devient nasal."),
   q(f"La marque du pluriel {K(NU)} s’écrit avec {K(NA_W)}…", ["après une voyelle nasale", "après une voyelle simple", "en début de phrase"], f"Sinon on écrit {K(LU)}.")],
 'nko1/tons': [q("Le ton, c’est…", ["la hauteur de la voix sur une syllabe", "la force de la voix", "la vitesse de lecture"], "Il peut changer le sens d’un mot."),
   q("Combien de signes de ton le N’ko a-t-il ?", ["7", "3", "12"], "Ils notent aussi la longueur."),
   q("Les signes de ton se placent…", ["au-dessus de la voyelle", "sous la consonne", "après le mot"], "Au-dessus."),
   q("Une voyelle sans signe est…", ["brève", "longue", "nasale"], "Les longues ont toujours un signe."),
   q(f"Dans {K(TO)} (« nom »), la voyelle est…", ["longue, à ton descendant", "brève, à ton haut", "nasale"], "Le signe de la longue descendante.")],
 'nko1/regles': [q(f"{K(BOLO)} se lit…", ["bolo", "blo", "bol"], "La voyelle répétée s’écrit une fois."),
   q(f"{K(SABA)} se lit…", ["saba", "sba", "sab"], "Même règle."),
   q(f"{K(BLO)} se lit…", ["blo", "bolo", "balo"], "Le signe « pas de voyelle »."),
   q(f"Pourquoi écrit-on {K(FAFA)} avec deux voyelles ?", ["les deux consonnes sont identiques", "c’est une erreur", "le mot est long"], "La règle ne s’applique pas aux consonnes identiques."),
   q("L’apostrophe remplace…", ["une voyelle qui tombe, en gardant son ton", "une consonne", "un chiffre"], "Haute ou basse selon le ton.")],
 'nko1/chiffres': [q(f"{K(num(1949))} se lit…", ["1949", "9491", "1994"], "De droite à gauche."),
   q(f"{K(D[7])} vaut…", ["7", "1", "4"], "Le chiffre sept."),
   q(f"{K(num(14))} se lit…", ["14", "41", "5"], "Le 14 avril."),
   q(f"{K(VIRG)} est…", ["la virgule", "le point final", "le point d’exclamation"], "La virgule N’ko."),
   q(f"{K(GBAK)} marque…", ["la fin d’une partie ou d’un texte", "une question", "un ton bas"], "Le gbakurunen.")],
 'nko1/lire': [q(f"{K(V['a']+C['w']+V['a'])} se lit…", ["Awa", "Wawa", "Aya"], "a, puis wa."),
   q(f"{K(C['f']+V['a']+C['t']+V['u'])} se lit…", ["Fatou", "Toufa", "Fati"], "fa, puis tou."),
   q(f"{K(KANTE)} se lit…", ["Kanté", "Kata", "Tékan"], "kan (point du nez), puis té."),
   q(f"{K(C['s']+V['e']+C['k']+V['u'])} se lit…", ["Sékou", "Kousé", "Saki"], "sé, puis kou."),
   q("Pour bien placer les tons de son prénom, le mieux est…", ["de le faire relire par un connaisseur du N’ko", "de deviner", "de ne jamais les écrire"], "Le ton s’apprend avec l’oreille.")],
}

head = "// Lisân Campus · espace N’ko (Éditions Lisân) : niveau 1, l’alphabet. Généré par outils/nko/build.py : ne pas modifier à la main.\n"
js = head + 'const M_NKO1 = ' + json.dumps(M, ensure_ascii=False) + ';\nwindow.NKO = [M_NKO1];\n'
open(os.path.join(ROOT, 'site/data/nko.js'), 'w', encoding='utf-8').write(js)
mp = os.path.join(ROOT, 'site/data/mini.js'); s = open(mp, encoding='utf-8').read()
tag = "// ===== ESPACE N'KO (outils/nko/build.py) ====="
s = s.split('\n' + tag)[0].rstrip('\n') + '\n' + tag + '\nObject.assign(window.MINI, ' + json.dumps(MINI, ensure_ascii=False) + ');\n'
open(mp, 'w', encoding='utf-8').write(s)
assert all(k.split('/')[1] in [l['id'] for l in L] for k in MINI) and len(MINI) == len(L)
print(len(L), 'leçons ·', len(quiz), 'questions ·', len(cards), 'cartes ·', sum(len(v) for v in MINI.values()), 'mini-questions')
