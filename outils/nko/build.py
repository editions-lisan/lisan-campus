# Lisân Campus · espace N'ko : produit site/data/nko.js et le bloc « ESPACE N'KO » de site/data/mini.js.
# python3 outils/nko/build.py   (ne pas modifier les deux fichiers produits à la main)
# Sources vérifiées : Unicode (bloc NKo U+07C0–07FF), Library of Congress « Mande languages in N’ko script » (règles des tons,
# gbàralí), R. Ishida « N’Ko orthography notes » (ߓߟߏ, ߛߓߊ߬, ߟߎ߬, ߕߐ߮), graphies publiées de la bibliothèque numérique ASK
# (Harvard : ߛߟߏ߬ߡߣߊ߬ ߞߊ߲ߕߍ߫, ߓߊ߬ߓߊ߫ ߡߊ߬ߡߊߘߌ߫ ߖߊ߰ߣߍ߫, ߞߓߊ߬, ߓߡߊߣߊ߲ߞߊ߲, ߘߊ߬ߟߎ߬, ߘߐ߬ߝߐ, ߡߊ߲߬ߘߋ߲߬, ߖߍ߯, ߜ߭ߏ߬ߙߋ߫) ;
# histoire : D. W. Oyler, History in Africa 24 (1997). Pour un locuteur du dioula : on part de l’écriture latine du dioula avec ses tons.
import json, os, re, random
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

# mots publiés en N’ko (bibliothèque numérique ASK, Harvard ; r12a ; Library of Congress), avec leur lecture
SOLO = C['s'] + C['l'] + V['o'] + T['bb'] + C['m'] + C['n'] + V['a'] + T['bb']                  # ߛߟߏ߬ߡߣߊ߬ Sòlòmànà
BABA = C['b'] + V['a'] + T['bb'] + C['b'] + V['a'] + T['hb']                                      # ߓߊ߬ߓߊ߫ Bàbá
MAMADI = C['m'] + V['a'] + T['bb'] + C['m'] + V['a'] + C['d'] + V['i'] + T['hb']                  # ߡߊ߬ߡߊߘߌ߫ Màmádí
JAANE = C['j'] + V['a'] + T['bl'] + C['n'] + V['è'] + T['hb']                                     # ߖߊ߰ߣߍ߫ Jàanɛ́ (Diané)
JEE = C['j'] + V['è'] + T['hl']                                                                     # ߖߍ߯ Jɛ́ɛ
KABA = C['k'] + C['b'] + V['a'] + T['bb']                                                           # ߞߓߊ߬ Kàbà
BAMANANKAN = C['b'] + C['m'] + V['a'] + C['n'] + V['a'] + NAS + C['k'] + V['a'] + NAS                 # ߓߡߊߣߊ߲ߞߊ߲
DALU = C['d'] + V['a'] + T['bb'] + C['l'] + V['u'] + T['bb']                                       # ߘߊ߬ߟߎ߬ dàlù
DOFO = C['d'] + V['ɔ'] + T['bb'] + C['f'] + V['ɔ']                                                  # ߘߐ߬ߝߐ dɔ̀fɔ̂ « histoire »
MANDEN = C['m'] + V['a'] + NAS + T['bb'] + C['d'] + V['e'] + NAS + T['bb']                          # ߡߊ߲߬ߘߋ߲߬ Màndèn
KARAN = C['k'] + V['a'] + C['r'] + V['a'] + NAS                                                     # ߞߊߙߊ߲ (début de ߞߊߙߊ߲ߡߐ߮)
KANGBE = C['k'] + V['a'] + NAS + C['gb'] + V['è']                                                   # ߞߊ߲ߜߍ kángbɛ
GORE = C['gb'] + T['mb'] + V['o'] + T['bb'] + C['r'] + V['e'] + T['hb']                              # ߜ߭ߏ߬ߙߋ߫ Gòré (g noté ߜ߭)

def W(*rows): return {'nkw': [list(r) for r in rows]}
def vowel_rows(): return [[K(V['a']), '**a**', 'a'], [K(V['e']), '**e**', 'é fermé'], [K(V['i']), '**i**', 'i'],
  [K(V['è']), '**ɛ**', 'è ouvert (écrit è ou ɛ en dioula)'], [K(V['u']), '**u**', 'ou'], [K(V['o']), '**o**', 'o fermé, comme « eau »'],
  [K(V['ɔ']), '**ɔ**', 'o ouvert, comme « or » (écrit ò ou ɔ en dioula)']]

L = []   # leçons (les identifiants des leçons sont gardés d'une version à l'autre : la progression des élèves reste valable)
L.append(dict(id='intro', title='Pour commencer · Du dioula que vous parlez au N’ko que vous écrivez', body=[
  {'p': f"Vous parlez dioula : vous n’avez pas besoin d’apprendre la langue, mais de **l’écrire**. Cet espace part donc de ce que vous dites pour arriver à ce que vous écrivez. Le plus difficile pour un étranger, entendre les **tons**, vous le faites déjà sans y penser : ici, vous apprendrez à les **noter**."},
  {'p': f"Le **N’ko** ({K(NKO)}, « je dis ») a été mis au point par **Solomana Kanté** ({K(SOLO + ' ' + KANTE)}) à **Bingerville**, et achevé le **14 avril 1949**, date fêtée chaque année comme Journée de l’alphabet N’ko. C’est une écriture faite pour les langues mandingues : chaque son a sa lettre, chaque voyelle s’écrit, et des signes notent le ton et la longueur."},
  {'h': 'Votre dioula et la langue des livres'},
  {'p': f"Les livres en N’ko sont souvent écrits dans une langue commune, le **kangbè** ({K(KANGBE)}, « la langue claire »), proche du malinké de Kankan. Vous pouvez écrire **votre dioula tel que vous le parlez**, et vous reconnaîtrez les formes du kangbè en lisant. Deux exemples :"},
  {'table': {'h': ['En dioula', 'En kangbè (dans les livres)'], 'r': [
    ['*tɔgɔ* « nom »', f"{K(TO)} *tɔ̂ɔ*"], ['le pluriel par **-w** (*mɔgɔw*)', f"la petite marque séparée {K(LU)} *lù*"]]}},
  {'h': 'Comment on écrit le dioula en lettres latines dans cet espace'},
  {'p': "On reprend l’écriture latine du dioula de Côte d’Ivoire, avec les tons : **á** haut, **à** bas, **â** descendant, **ǎ** montant, la voyelle longue doublée (**aa**), la voyelle nasale suivie de **n** (**kan**). Exemple : *Sòlòmànà Kántɛ́*. Vous retrouverez cette écriture dans l’**atelier** de la dernière leçon, qui transforme votre dioula en N’ko."},
  {'h': 'Écouter'},
  {'p': "Les lettres, syllabes et mots de chaque leçon sont enregistrés par un locuteur du dioula : touchez ▶ pour les entendre. Les boutons apparaissent au fur et à mesure des enregistrements."},
  {'box': "Si des lettres s’affichent en petits carrés, rechargez la page une fois connecté à internet : Lisân Campus fournit la police N’ko (Noto Sans NKo).", 'title': 'Affichage', 'kind': 'marge'},
  {'box': f"N’ko = « je dis » ; achevé à Bingerville le 14 avril 1949 par Solomana Kanté. · On écrit de droite à gauche, lettres liées, toutes les voyelles, et le ton. · Vous écrivez votre dioula ; les livres sont souvent en kangbè.", 'title': 'À retenir', 'kind': 'cle'},
]))
L.append(dict(id='voyelles', title='Leçon 1 · Les sept voyelles', body=[
  {'p': "Le dioula a sept voyelles, et le N’ko a une lettre pour chacune. Attention aux deux paires que le français mélange : **e / ɛ** et **o / ɔ**. Chacune a sa lettre en N’ko : ne les confondez jamais."},
  {'table': {'h': ['Lettre', 'Dioula', 'Repère'], 'r': vowel_rows()}},
  W([V['a'], 'a', ''], [V['e'], 'e', ''], [V['i'], 'i', ''], [V['è'], 'ɛ', ''], [V['u'], 'u', ''], [V['o'], 'o', ''], [V['ɔ'], 'ɔ', '']),
  {'p': "Le N’ko s’écrit **de droite à gauche**. Une voyelle qui commence un mot s’écrit seule, à droite."},
  {'h': 'Je m’exerce'},
  {'p': f"Lisez de droite à gauche : {K(' '.join([V['a'], V['ɔ'], V['i'], V['è'], V['u'], V['e'], V['o']]))}"},
  {'corrige': [{'p': "**a, ɔ, i, ɛ, u, e, o**."}]},
  {'box': f"{K(V['a'])} a · {K(V['e'])} e · {K(V['i'])} i · {K(V['è'])} ɛ · {K(V['u'])} u · {K(V['o'])} o · {K(V['ɔ'])} ɔ · Deux paires à bien séparer : e / ɛ et o / ɔ.", 'title': 'À retenir', 'kind': 'cle'},
]))
def cons_lesson(lid, title, items, intro, extra=None):
  rows = [[K(C[c]), f'**{lat}**', rep] for c, lat, rep in items]
  body = [{'p': intro}, {'table': {'h': ['Lettre', 'Dioula', 'Repère'], 'r': rows}},
          {'p': "Chaque consonne porte le nom de son son suivi de *a* : on l’appelle et on l’écrit avec la voyelle qui la suit, **la consonne à droite, la voyelle à gauche**, liées."},
          W(*[[syl(c, 'a'), lat + 'a', ''] for c, lat, rep in items])]
  body += extra or []
  pr = [(items[k % len(items)][0], 'aieèuoɔ'[k % 7]) for k in range(7)]
  lat = {'è': 'ɛ'}
  body += [{'h': 'Je m’exerce'}, {'p': f"Lisez : {K(' '.join(syl(c, v) for c, v in pr))}"},
           {'corrige': [{'p': '**' + ', '.join(dict(items_l(items))[c] + lat.get(v, v) for c, v in pr) + '**.'}]},
           {'box': ' · '.join(f"{K(C[c])} {l}" for c, l, r in items) + '.', 'title': 'À retenir', 'kind': 'cle'}]
  return dict(id=lid, title=title, body=body)
def items_l(items): return [(c, l) for c, l, r in items]
G1 = [('b', 'b', 'comme en français'), ('p', 'p', 'rare en dioula, surtout dans les mots empruntés'), ('t', 't', 'comme en français'),
      ('j', 'j', '« dj », comme dans *jamana*'), ('c', 'c', '« tch », comme dans *cɛ*'), ('d', 'd', 'comme en français')]
G2 = [('r', 'r', 'r roulé léger'), ('rr', 'rr', 'r roulé appuyé'), ('s', 's', 'toujours « s », jamais « z »'),
      ('gb', 'gb', 'un seul son, lèvres fermées : *gbɛ*, *gbaka*'), ('f', 'f', 'comme en français'), ('k', 'k', 'comme en français')]
G3 = [('l', 'l', 'comme en français'), ('m', 'm', 'comme en français'), ('ny', 'ɲ', '« gn », comme dans « pagne »'), ('n', 'n', 'comme en français'),
      ('h', 'h', 'h soufflé'), ('w', 'w', '« ou » de « oui »'), ('y', 'y', '« y » de « yeux »')]
L.append(cons_lesson('consonnes1', 'Leçon 2 · b, p, t, j, c, d', G1, "Les consonnes se présentent dans l’ordre de l’alphabet N’ko. Les lettres latines sont celles du dioula de Côte d’Ivoire : **j** se dit « dj », **c** se dit « tch »."))
L.append(cons_lesson('consonnes2', 'Leçon 3 · r, rr, s, gb, f, k', G2, "Six consonnes, dont le **gb**, un seul son que vous prononcez sans y penser.",
  [{'box': f"Le N’ko n’a pas de lettre propre pour le **g** du dioula (*mɔgɔ*, *tɔgɔ*) : on l’écrit avec {K(C['gb'])}, que chacun lit selon sa langue. Certains auteurs ajoutent un petit signe pour le distinguer : {K(GORE)} *Gòré*.", 'title': 'Et le g ?', 'kind': 'marge'}]))
L.append(cons_lesson('consonnes3', 'Leçon 4 · l, m, ɲ, n, h, w, y', G3, "Les sept dernières consonnes. Vous connaissez maintenant **les 19 consonnes** du N’ko."))
L.append(dict(id='nasales', title='Leçon 5 · Les sons du nez', body=[
  {'p': "Le dioula a des voyelles nasales : *kan*, *sen*, *bon*. Le N’ko les note par **un point sous la voyelle**, sans écrire de **n**."},
  W([V['a'] + NAS, 'an', ''], [C['k'] + V['a'] + NAS, 'kan', ''], [C['s'] + V['e'] + NAS, 'sen', ''], [MANDEN, 'Màndèn', 'le Manding']),
  {'h': 'Le n qui forme une syllabe'},
  {'p': f"La lettre {K(N_SYL)} est un **n** qui se prononce seul, sans voyelle : c’est le *n* de *n’ko* ({K(NKO)}), le *n* de *n bɛ* « je suis »."},
  W([N_SYL, 'n', ''], [NKO, 'n’kô', '« je dis »']),
  {'h': 'Quand l ou y deviennent nasals'},
  {'p': f"Après une voyelle nasale, **l** se prononce **n** et **y** se prononce **ɲ**. Le N’ko a deux lettres pour ces cas : {K(NA_W)} (« na woloso ») et {K(NYA_W)} (« nya woloso »). Dans les livres, la marque du pluriel s’écrit {K(LU)} *lù* après une voyelle simple et {K(NU)} *nù* après une voyelle nasale."},
  {'h': 'Je m’exerce'},
  {'p': f"Lisez : {K(C['k'] + V['a'] + NAS)} · {K(C['b'] + V['o'] + NAS)} · {K(C['s'] + V['e'] + NAS)} · {K(N_SYL)}"},
  {'corrige': [{'p': "**kan, bon, sen, n**."}]},
  {'box': f"Point sous la voyelle = voyelle nasale ({K(C['k']+V['a']+NAS)} kan). · {K(N_SYL)} = n qui forme une syllabe ({K(NKO)}). · {K(NA_W)} et {K(NYA_W)} : l et y devenus nasals.", 'title': 'À retenir', 'kind': 'cle'},
]))
L.append(dict(id='tons', title='Leçon 6 · Noter les tons : les voyelles brèves', body=[
  {'p': "Vous entendez les tons de votre dioula. Le N’ko les note **au-dessus de la voyelle**, mais pas toujours : un ton haut, par exemple, ne s’écrit qu’à la fin du mot. Voici les règles pour une voyelle **brève**."},
  {'table': {'h': ['Ce que vous entendez', 'Dans le mot', 'À la fin du mot'], 'r': [
    ['ton **haut** (á)', 'aucun signe', K(V['a'] + T['hb'])], ['ton **bas** (à)', K(V['a'] + T['bb']), K(V['a'] + T['bb'])],
    ['ton **montant** (ǎ)', K(V['a'] + T['mb']), K(V['a'] + T['mb'])], ['ton **descendant** (â)', '—', 'aucun signe']]}},
  {'p': "Pour lire, c’est l’inverse : une voyelle **sans signe** se lit **haute** dans le mot et **descendante** à la fin."},
  {'h': 'Dans des mots publiés'},
  W([KANTE, 'Kántɛ́', 'kan : sans signe, donc haut ; tɛ́ : haut à la fin, avec son signe'], [DALU, 'dàlù', 'deux tons bas'],
    [DOFO, 'dɔ̀fɔ̂', '« histoire » : bas, puis descendant à la fin, sans signe'], [NKO, 'n’kô', 'descendant à la fin, sans signe']),
  {'h': 'Je m’exerce'},
  {'p': f"Lisez en indiquant les tons : {K(BABA)} · {K(MAMADI)}"},
  {'corrige': [{'p': "**Bàbá** (bas, puis haut final avec son signe) · **Màmádí** (bas ; *ma* sans signe dans le mot : haut ; haut final)."}]},
  {'box': "Brève haute : sans signe dans le mot, {{ߊ߫}} à la fin. · Brève basse : {{ߊ߬}} partout. · Montante : {{ߊ߭}}. · À la fin du mot, sans signe = descendant.", 'title': 'À retenir', 'kind': 'cle'},
]))
L.append(dict(id='longues', title='Leçon 7 · Noter les tons : les voyelles longues', body=[
  {'p': "Une voyelle **longue** (*aa*, *ɛɛ*, *ɔɔ*) ne s’écrit pas deux fois : un seul signe dit à la fois qu’elle est longue et quel est son ton. Ces signes s’écrivent partout, dans le mot comme à la fin."},
  {'table': {'h': ['Voyelle longue', 'Signe (sur a)'], 'r': [['haute (áa)', K(V['a'] + T['hl'])], ['basse (àa)', K(V['a'] + T['bl'])],
    ['montante (ǎa)', K(V['a'] + T['ml'])], ['descendante (âa)', K(V['a'] + T['dl'])]]}},
  W([TO, 'tɔ̂ɔ', '« nom » (kangbè)'], [JAANE, 'Jàanɛ́', 'Diané : *jaa* long et bas'], [JEE, 'Jɛ́ɛ', 'long et haut']),
  {'h': 'Je m’exerce'},
  {'p': f"Quel signe pour un *aa* long et bas ? Et pour un *ɔɔ* long et descendant ?"},
  {'corrige': [{'p': f"{K(V['a'] + T['bl'])} et {K(V['ɔ'] + T['dl'])}, comme dans {K(TO)} *tɔ̂ɔ*."}]},
  {'box': f"Une voyelle longue s’écrit une fois, avec son signe : {K(V['a']+T['hl'])} haute · {K(V['a']+T['bl'])} basse · {K(V['a']+T['ml'])} montante · {K(V['a']+T['dl'])} descendante.", 'title': 'À retenir', 'kind': 'cle'},
]))
L.append(dict(id='regles', title='Leçon 8 · La règle du gbàralí', body=[
  {'p': "Quand **deux syllabes de suite** ont **la même voyelle brève et le même ton**, avec **deux consonnes différentes**, la première voyelle **ne s’écrit pas** : on la retrouve en lisant la suivante. C’est la règle du **gbàralí**."},
  W([SOLO, 'Sòlòmànà', 'sò-lò : même o bas → {{ߛߟߏ߬}} ; mà-nà : même a bas → {{ߡߣߊ߬}}'], [KABA, 'Kàbà', 'kà-bà → {{ߞߓߊ߬}}'], [BAMANANKAN, 'Bámánánkân', 'bá-má → {{ߓߡߊ}}'], [BOLO, 'bolo', '']),
  {'h': 'Quand la règle ne joue pas'},
  {'ul': [f"**Consonnes identiques** : {K(BABA)} *Bàbá*, {K(MAMADI)} *Màmádí*.",
          f"**Syllabe nasale** : {K(KARAN)} *kàrán*-, la seconde syllabe est nasale.",
          "**Tons différents** ou **voyelle longue** : chaque voyelle s’écrit.",
          f"**Aucune voyelle** entre deux consonnes : on place {K(DAGBA)} (« dagbasinna ») entre elles : {K(BLO)} *blo*, à ne pas confondre avec {K(BOLO)} *bolo*."]},
  {'h': 'Je m’exerce'},
  {'p': f"Comment écrit-on *kàbà* ? Et comment lit-on {K(C['s'] + C['b'] + V['a'] + T['bb'])} ?"},
  {'corrige': [{'p': f"{K(KABA)} ; {K(SABA)} se lit **sàbà** (même voyelle, même ton bas)."}]},
  {'box': "Même voyelle brève + même ton + deux consonnes différentes : la première voyelle tombe. · Pas de gbàralí avec deux consonnes identiques, une nasale, une longue ou deux tons différents. · {{ߑ}} = aucune voyelle.", 'title': 'À retenir', 'kind': 'cle'},
]))
L.append(dict(id='chiffres', title='Leçon 9 · Les chiffres, la ponctuation, l’apostrophe', body=[
  {'p': "Les chiffres N’ko s’écrivent, comme les lettres, de droite à gauche : le premier chiffre lu, à droite, est celui des milliers, des centaines ou des dizaines."},
  {'table': {'h': ['Chiffre', 'Valeur'], 'r': [[K(D[k]), str(k)] for k in range(10)]}},
  {'p': f"**1949** s’écrit {K(num(1949))} ; le **14 avril** : {K(num(14))}. Un signe sur le chiffre en fait un ordinal : {K(D[1] + T['mb'])} « premier », {K(D[2] + NAS)} « deuxième »."},
  {'table': {'h': ['Signe', 'Rôle'], 'r': [[K(VIRG), 'la virgule'], [K(EXCL), 'le point d’exclamation'], ['.', 'le point final'], [K(GBAK), '« gbakurunen » : fin d’une partie ou d’un texte']]}},
  {'p': f"Quand une voyelle tombe en parlant vite, une **apostrophe** la remplace et garde son ton : {K(APH)} ton haut, {K(APB)} ton bas."},
  {'h': 'Je m’exerce'}, {'p': f"Lisez : {K(num(25))} · {K(num(100))} · {K(num(2026))}"}, {'corrige': [{'p': "**25, 100, 2026**."}]},
  {'box': f"Chiffres de droite à gauche : {K(num(1949))} = 1949. · {K(VIRG)} virgule · {K(GBAK)} fin d’une partie · apostrophes {K(APH)} {K(APB)} : voyelle tombée, ton gardé.", 'title': 'À retenir', 'kind': 'cle'},
]))
L.append(dict(id='lire', title='Leçon 10 · Atelier : écrire mon dioula', body=[
  {'p': "Voici la méthode pour écrire n’importe quel mot de votre dioula, puis un outil pour vous vérifier."},
  {'ol': ["**Dites le mot** à voix haute, lentement, et découpez-le en syllabes : *mɔ-gɔ*, *kà-bà*.",
          "**Écoutez le ton** de chaque syllabe (haut, bas, montant, descendant) et sa longueur.",
          "**Écrivez les lettres**, de droite à gauche, la consonne puis sa voyelle ; point dessous pour une nasale.",
          "**Placez les tons** : haut sans signe dans le mot, avec {{ߊ߫}} à la fin ; bas {{ߊ߬}} ; longues avec leur signe.",
          "**Appliquez le gbàralí** : même voyelle, même ton, deux consonnes différentes → la première voyelle tombe."]},
  {'tool': 'nko'},
  {'h': 'Je m’exerce'},
  {'p': "Écrivez dans l’atelier, avec leurs tons : *Sòlòmànà Kántɛ́*, *Bàbá Màmádí Jàanɛ́*, *Kàbà*, puis votre prénom et cinq mots de votre dioula de tous les jours. Comparez avec ce que vous auriez écrit à la main."},
  {'corrige': [{'p': f"{K(SOLO + ' ' + KANTE)} · {K(BABA + ' ' + MAMADI + ' ' + JAANE)} · {K(KABA)}"}]},
  {'box': "L’atelier applique les règles ; c’est votre oreille qui donne les tons. Pour un texte à publier, faites relire par un enseignant de N’ko.", 'title': 'Conseil', 'kind': 'marge'},
  {'box': "Dire, découper, écouter le ton, écrire, placer les signes, appliquer le gbàralí. · L’atelier vérifie les règles ; l’oreille donne le ton.", 'title': 'À retenir', 'kind': 'cle'},
]))

QUIZ = [
  ("Le mot « n’ko » veut dire…", ["« je dis »", "« la langue »", "« l’écriture »", "« le savoir »"], "La même expression dans toutes les langues mandingues."),
  ("L’alphabet N’ko a été achevé…", ["à Bingerville, le 14 avril 1949", "à Kankan, en 1960", "à Bamako, en 1949", "à Abidjan, en 1980"], "Le 14 avril est la Journée de l’alphabet N’ko."),
  ("Le N’ko s’écrit…", ["de droite à gauche", "de gauche à droite", "de haut en bas", "dans les deux sens"], "Comme l’arabe."),
  ("Le « kangbè », c’est…", ["la langue commune des livres en N’ko", "un dialecte du dioula", "une lettre", "un signe de ton"], "« La langue claire »."),
  (f"{K(V['è'])} correspond au dioula…", ["ɛ (è ouvert)", "e (é fermé)", "a", "i"], "e et ɛ sont deux lettres différentes."),
  (f"{K(V['ɔ'])} correspond au dioula…", ["ɔ (o ouvert)", "o (o fermé)", "u", "a"], "o et ɔ sont deux lettres différentes."),
  (f"{K(C['c'])} correspond au dioula…", ["c (« tch »)", "j (« dj »)", "s", "k"], "Comme dans cɛ."),
  (f"{K(C['ny'])} correspond au dioula…", ["ɲ (« gn »)", "n", "y", "ŋ"], "Comme dans « pagne »."),
  ("Le g du dioula (mɔgɔ) s’écrit avec…", [f"{K(C['gb'])}", f"{K(C['k'])}", f"{K(C['j'])}", f"{K(C['y'])}"], "Le N’ko n’a pas de lettre propre pour g."),
  ("Une voyelle nasale (kan) se note…", ["par un point sous la voyelle", "par un n écrit après", "par un signe au-dessus", "par un trait"], f"{K(C['k']+V['a']+NAS)} = kan."),
  (f"{K(N_SYL)} est…", ["un n qui forme une syllabe seul", "une voyelle", "un signe de ton", "un chiffre"], f"Le n de {K(NKO)}."),
  ("Une voyelle brève à ton haut, au milieu du mot, s’écrit…", ["sans signe", f"avec {K(T['hb'])}", f"avec {K(T['bb'])}", f"avec {K(T['hl'])}"], "Le ton haut ne s’écrit qu’à la fin du mot."),
  ("Une voyelle brève à ton haut, à la fin du mot, s’écrit…", [f"avec {K(T['hb'])}", "sans signe", f"avec {K(T['bb'])}", f"avec {K(T['dl'])}"], "Le signe du ton haut final."),
  ("Une voyelle brève à ton bas s’écrit…", [f"avec {K(T['bb'])}, partout", "sans signe", f"avec {K(T['hb'])}", "seulement à la fin"], "Le ton bas s’écrit partout."),
  ("À la fin d’un mot, une voyelle sans signe se lit…", ["descendante", "haute", "basse", "longue"], f"Comme dans {K(NKO)} n’kô."),
  (f"{K(DALU)} se lit…", ["dàlù", "dálú", "dalu, sans ton", "dàlú"], "Deux tons bas."),
  (f"{K(KANTE)} se lit…", ["Kántɛ́", "Kàntɛ̀", "Kantɛ̂", "Kàntɛ́"], "kan sans signe : haut ; tɛ́ : haut final."),
  ("Une voyelle longue s’écrit…", ["une seule fois, avec un signe de longue", "deux fois", "avec un point dessous", "sans signe"], f"{K(TO)} tɔ̂ɔ."),
  (f"{K(V['a']+T['bl'])} se lit…", ["aa long et bas", "a bref et bas", "aa long et haut", "a nasal"], f"Comme dans {K(JAANE)}."),
  ("La règle du gbàralí s’applique quand…", ["deux syllabes ont la même voyelle brève, le même ton et deux consonnes différentes", "deux consonnes sont identiques", "une voyelle est longue", "une voyelle est nasale"], f"{K(SOLO)} Sòlòmànà."),
  (f"{K(KABA)} se lit…", ["Kàbà", "Kbà", "Kabá", "Kòbà"], "La voyelle tombée se retrouve en lisant la suivante."),
  (f"Pourquoi {K(BABA)} garde-t-il ses deux voyelles ?", ["les deux consonnes sont identiques", "les tons sont les mêmes", "le mot est court", "c’est une erreur"], "Pas de gbàralí entre consonnes identiques."),
  (f"{K(DAGBA)} entre deux consonnes indique…", ["qu’aucune voyelle ne se prononce", "une voyelle longue", "une nasale", "un ton bas"], f"{K(BLO)} blo."),
  (f"{K(num(1949))} se lit…", ["1949", "9491", "1994", "4919"], "De droite à gauche."),
  (f"{K(VIRG)} est…", ["la virgule", "le point final", "un chiffre", "un signe de ton"], "La virgule N’ko."),
  ("Pour écrire un mot de votre dioula, vous commencez par…", ["le dire et le découper en syllabes", "chercher une traduction", "écrire les tons", "écrire la dernière lettre"], "Dire, découper, écouter le ton, écrire."),
]
quiz = [dict(q=q, a=a, c=0, e=e) for q, a, e in QUIZ]

cards = [[K(V[v]), f"voyelle **{s}**"] for v, s in [('a','a'),('e','e'),('i','i'),('è','ɛ'),('u','u'),('o','o'),('ɔ','ɔ')]]
cards += [[K(C[c]), f"**{l}** — {r}"] for c, l, r in G1 + G2 + G3]
cards += [[K(N_SYL), "**n** qui forme une syllabe (n’ko)"], [K(V['a'] + NAS), "**an** : point dessous = nasale"],
          [K(V['a'] + T['hb']), "**á** bref haut, à la fin du mot"], [K(V['a'] + T['bb']), "**à** bref bas"], [K(V['a'] + T['mb']), "**ǎ** bref montant"],
          [K(V['a'] + T['hl']), "**áa** long haut"], [K(V['a'] + T['bl']), "**àa** long bas"], [K(V['a'] + T['ml']), "**ǎa** long montant"], [K(V['a'] + T['dl']), "**âa** long descendant"],
          [K(DAGBA), "dagbasinna : aucune voyelle"], [K(SOLO), "**Sòlòmànà** (gbàralí)"], [K(num(1949)), "**1949**"], [K(NKO), "**n’ko** : « je dis »"]]

M = dict(id='nko1', space='nko', color='d', noLessonVoice=True, noVoice=True,
         title='Écrire mon dioula en N’ko · Niveau 1', subtitle='Pour les locuteurs du dioula : lettres, sons du nez, tons, gbàralí, chiffres, et l’atelier pour écrire sa langue',
         lessons=L, quiz=quiz, cards=cards)

def q(qq, a, e): return dict(q=qq, a=a, c=0, e=e)
MINI = {
 'nko1/intro': [q("« N’ko » veut dire…", ["« je dis »", "« la lumière »", "« l’Afrique »"], "La même expression dans les langues mandingues."),
   q("Le N’ko a été achevé à…", ["Bingerville", "Bouaké", "Dakar"], "Le 14 avril 1949."),
   q("Le kangbè est…", ["la langue commune des livres en N’ko", "le dioula d’Abidjan", "une lettre"], "« La langue claire »."),
   q("Dans cet espace, le ton haut s’écrit en lettres latines…", ["á", "à", "â"], "à bas, â descendant, ǎ montant."),
   q("Pour un locuteur du dioula, le but est surtout…", ["de noter ce qu’il dit, tons compris", "d’apprendre la langue", "de traduire en français"], "Vous entendez déjà les tons.")],
 'nko1/voyelles': [q(f"{K(V['a'])} se lit…", ["a", "i", "e"], "a."), q(f"{K(V['è'])} se lit…", ["ɛ", "e", "a"], "e ouvert."),
   q(f"{K(V['e'])} se lit…", ["e (é fermé)", "ɛ", "i"], "e fermé."), q(f"{K(V['ɔ'])} se lit…", ["ɔ", "o", "u"], "o ouvert."),
   q(f"{K(V['u'])} se lit…", ["u (« ou »)", "o", "i"], "u.")],
 'nko1/consonnes1': [q(f"{K(C['j'])} se lit…", ["j (« dj »)", "c", "y"], "Comme dans jamana."), q(f"{K(C['c'])} se lit…", ["c (« tch »)", "j", "s"], "Comme dans cɛ."),
   q(f"{K(syl('b','a'))} se lit…", ["ba", "ab", "da"], "La consonne à droite, la voyelle à gauche."), q(f"{K(C['d'])} se lit…", ["d", "b", "t"], "d."),
   q("Une consonne s’appelle…", ["par son son suivi de a (ba, ca…)", "par une lettre latine", "par un chiffre"], "ba, pa, ta, ja, ca, da.")],
 'nko1/consonnes2': [q(f"{K(C['gb'])} se lit…", ["gb", "k", "b"], "Un seul son."), q(f"{K(C['s'])} se lit…", ["s", "z", "c"], "Jamais « z »."),
   q("Le g de mɔgɔ s’écrit avec…", [K(C['gb']), K(C['k']), K(C['j'])], "Pas de lettre propre pour g."), q(f"{K(C['rr'])} se lit…", ["r roulé appuyé", "r léger", "l"], "rr."),
   q(f"{K(syl('k','u'))} se lit…", ["ku", "uk", "ko"], "k puis u.")],
 'nko1/consonnes3': [q(f"{K(C['ny'])} se lit…", ["ɲ", "n", "y"], "« gn »."), q(f"{K(C['w'])} se lit…", ["w", "v", "u"], "w."),
   q(f"{K(C['l'])} se lit…", ["l", "n", "r"], "l."), q("Le N’ko a…", ["19 consonnes", "26 consonnes", "12 consonnes"], "Toutes vues."),
   q(f"{K(syl('y','a'))} se lit…", ["ya", "ay", "ɲa"], "y puis a.")],
 'nko1/nasales': [q("Une voyelle nasale se note…", ["par un point dessous", "par un n écrit", "par un signe au-dessus"], f"{K(C['k']+V['a']+NAS)} kan."),
   q(f"{K(C['k']+V['a']+NAS)} se lit…", ["kan", "ka", "ak"], "ka + point."), q(f"{K(N_SYL)} se lit…", ["n, seul", "a", "na"], f"Comme dans {K(NKO)}."),
   q(f"{K(NA_W)} se lit…", ["n (l devenu nasal)", "l", "w"], "Na woloso."), q(f"{K(MANDEN)} se lit…", ["Màndèn", "Mandé", "Madè"], "Deux nasales, tons bas.")],
 'nko1/tons': [q("Une brève haute au milieu du mot s’écrit…", ["sans signe", f"avec {K(T['hb'])}", f"avec {K(T['bb'])}"], "Le haut ne s’écrit qu’à la fin."),
   q("Une brève haute à la fin du mot s’écrit…", [f"avec {K(T['hb'])}", "sans signe", f"avec {K(T['bb'])}"], "Signe du haut final."),
   q("Une brève basse s’écrit…", [f"avec {K(T['bb'])}", "sans signe", f"avec {K(T['hb'])}"], "Partout."),
   q("À la fin du mot, sans signe =…", ["descendant", "haut", "bas"], f"{K(NKO)} n’kô."), q(f"{K(DALU)} se lit…", ["dàlù", "dálú", "dàlú"], "Deux tons bas.")],
 'nko1/longues': [q("Une voyelle longue s’écrit…", ["une fois, avec son signe", "deux fois", "avec un point"], "Un signe pour ton et longueur."),
   q(f"{K(V['a']+T['hl'])} se lit…", ["áa long haut", "á bref haut", "àa long bas"], "Long haut."), q(f"{K(V['a']+T['bl'])} se lit…", ["àa long bas", "à bref bas", "áa long haut"], "Long bas."),
   q(f"{K(TO)} se lit…", ["tɔ̂ɔ", "tɔ́", "tò"], "Long descendant."), q(f"{K(JAANE)} se lit…", ["Jàanɛ́", "Janɛ", "Jáanɛ̀"], "jaa long bas, nɛ́ haut final.")],
 'nko1/regles': [q("Le gbàralí : la première voyelle tombe quand…", ["même voyelle brève, même ton, consonnes différentes", "consonnes identiques", "voyelle longue"], f"{K(SOLO)}."),
   q(f"{K(KABA)} se lit…", ["Kàbà", "Kbà", "Kabá"], "Voyelle reprise de la suivante."), q(f"{K(SOLO)} se lit…", ["Sòlòmànà", "Slomna", "Sòlmàna"], "Deux gbàralí."),
   q(f"{K(BLO)} se lit…", ["blo", "bolo", "balo"], "Dagbasinna : aucune voyelle."), q(f"{K(BABA)} garde ses deux voyelles car…", ["les consonnes sont identiques", "les tons sont égaux", "le mot est court"], "Exception.")],
 'nko1/chiffres': [q(f"{K(num(1949))} se lit…", ["1949", "9491", "1994"], "De droite à gauche."), q(f"{K(D[7])} vaut…", ["7", "1", "4"], "Sept."),
   q(f"{K(VIRG)} est…", ["la virgule", "le point final", "l’exclamation"], "Virgule."), q(f"{K(GBAK)} marque…", ["la fin d’une partie", "une question", "un ton bas"], "Gbakurunen."),
   q("L’apostrophe remplace…", ["une voyelle tombée, en gardant son ton", "une consonne", "un chiffre"], "Haute ou basse.")],
 'nko1/lire': [q("Pour écrire un mot de son dioula, on commence par…", ["le dire et le découper en syllabes", "écrire les tons", "le traduire"], "Puis écouter le ton."),
   q("Dans l’atelier, kàbà s’écrit…", [K(KABA), K(C['k']+V['a']+T['bb']+C['b']+V['a']+T['bb']), K(C['k']+V['a']+C['b']+V['a'])], "Gbàralí."),
   q("L’atelier donne…", ["l’application des règles, à partir des tons que vous indiquez", "les tons à votre place", "la traduction"], "L’oreille donne le ton."),
   q("Une voyelle laissée sans accent dans l’atelier…", ["est signalée : il faut indiquer son ton", "est mise au ton haut", "est supprimée"], "Indiquez ce que vous entendez."),
   q("Avant de publier un texte, il est sage…", ["de le faire relire par un enseignant de N’ko", "de supprimer les tons", "de l’écrire en latin"], "Une relecture.")],
}
import sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import niveau2                                    # niveau 2 : le N’ko des livres (mots et phrases du dictionnaire Malidaba)
import exos
from exos import it, ex, practice, figure_after, mini_from

# ---- niveau 1 : illustrations, exercices pratiques et questions supplémentaires des mini-exercices
LV = {'a': 'a', 'e': 'e', 'i': 'i', 'è': 'ɛ', 'u': 'u', 'o': 'o', 'ɔ': 'ɔ'}
LC = {c: l for c, l, r in G1 + G2 + G3}
BYID = {l['id']: l for l in L}
rd1 = random.Random(1949)
def rdict(strs): return dict(zip(strs, niveau2.readings(strs)))
vow = [it(V[v], LV[v]) for v in V]
def syls(G): return [it(C[c] + V[v], LC[c] + LV[v], t=[C[c], V[v]]) for c, _, _ in G for v in V]
def lets(G): return [it(C[c], LC[c]) for c, _, _ in G]
NASC = ['b', 'd', 'f', 'k', 'l', 'm', 's', 't', 'gb', 'y']
nas = [it(C[c] + V[v] + NAS, LC[c] + LV[v] + 'n', t=[C[c], V[v], NAS]) for c in NASC for v in 'aeiouɔ']
nas_w = [it(MANDEN, 'Màndèn', 'le Manding'), it(NKO, 'n’kô', '« je dis »'), it(V['a'] + NAS, 'an')]
BASES = [('b', 'a'), ('d', 'a'), ('k', 'o'), ('s', 'i'), ('t', 'ɔ'), ('l', 'u'), ('f', 'è'), ('m', 'e'), ('j', 'a'), ('n', 'i')]
tone_s = [C[c] + V[v] + m for c, v in BASES for m in (T['hb'], T['bb'], T['mb'], '')]
long_s = [C[c] + V[v] + m for c, v in BASES for m in (T['hl'], T['bl'], T['ml'], T['dl'])]
WORDS = {KANTE: 'Kántɛ́', DALU: 'dàlù', DOFO: 'dɔ̀fɔ̂', NKO: 'n’kô', BABA: 'Bàbá', MAMADI: 'Màmádí', SOLO: 'Sòlòmànà', KABA: 'Kàbà',
         SABA: 'sàbà', BLO: 'blo', BOLO: 'bolo', BAMANANKAN: 'Bámánánkân', TO: 'tɔ̂ɔ', JAANE: 'Jàanɛ́', JEE: 'Jɛ́ɛ', MANDEN: 'Màndèn'}
SENS = {DOFO: 'histoire', NKO: '« je dis »', TO: 'nom', MANDEN: 'le Manding', BAMANANKAN: 'la langue bambara'}
R = rdict(tone_s + long_s)
tone = [it(x, R[x], t=list(x)) for x in tone_s]
longv = [it(x, R[x], t=list(x)) for x in long_s]
W1 = lambda ks: [it(k, WORDS[k], SENS.get(k, ''), t=list(k)) for k in ks]
NUMS = [3, 7, 10, 14, 41, 25, 52, 49, 94, 100, 365, 563, 1949, 9491, 2026, 6202]
nums = [it(num(n), str(n), t=list(num(n))) for n in NUMS]
def nkw_items(lesson):
    return [it(r[0], r[1].replace('*', ''), (r[2] or '').replace('*', '') if len(r[2] or '') < 30 else '') for b in lesson['body'] if 'nkw' in b for r in b['nkw']]

figure_after(BYID['intro'], 'sens', 1)
figure_after(BYID['voyelles'], 'sens', 0)
figure_after(BYID['consonnes1'], 'syllabe', 1)
figure_after(BYID['consonnes3'], 'alphabet', 1)
figure_after(BYID['nasales'], 'nasale', 0)
figure_after(BYID['tons'], 'tons', 1)
figure_after(BYID['longues'], 'longues', 1)
figure_after(BYID['regles'], 'gbarali', 0)
figure_after(BYID['chiffres'], 'chiffres', 1)
ECOUTE = lambda l: ex('ecoute', nkw_items(l), n=6)
practice(BYID['voyelles'], [ex('lire', vow, n=7), ex('associer', vow, left='l', n=7, title='J’associe la lettre et le son'), ECOUTE(BYID['voyelles'])])
for lid, G in (('consonnes1', G1), ('consonnes2', G2), ('consonnes3', G3)):
    practice(BYID[lid], [ex('associer', lets(G), left='l', n=min(7, len(G)), title='J’associe la lettre et le son'),
                         ex('lire', syls(G) + syls(G1 if lid != 'consonnes1' else []), n=8, title='Je lis des syllabes'),
                         ex('ecrire', syls(G), n=6, title='J’écris des syllabes'), ECOUTE(BYID[lid])])
practice(BYID['nasales'], [ex('lire', nas + nas_w, n=8), ex('ecrire', nas, n=6, title='J’écris les sons du nez'), ECOUTE(BYID['nasales'])])
practice(BYID['tons'], [ex('lire', tone, n=8, title='Je lis le ton', cons='Lisez la syllabe comme si elle finissait un mot, puis choisissez la bonne lecture avec son ton.'),
                        ex('ecrire', tone, n=6, title='J’écris le ton', cons='Écrivez la syllabe en fin de mot : lettres, puis signe de ton s’il en faut un. La première lettre touchée se place à droite.'),
                        ex('lire', W1([KANTE, DALU, DOFO, NKO, BABA, MAMADI]), title='Je lis des mots publiés'), ECOUTE(BYID['tons'])])
practice(BYID['longues'], [ex('lire', longv, n=8, title='Je lis les voyelles longues'), ex('ecrire', longv, n=6, title='J’écris les voyelles longues'),
                           ex('lire', W1([TO, JAANE, JEE, DALU, KANTE]), title='Je lis des mots publiés'), ECOUTE(BYID['longues'])])
practice(BYID['regles'], [ex('lire', W1([SOLO, KABA, SABA, BLO, BOLO, BAMANANKAN, BABA, MAMADI]), n=8, title='Je lis avec le gbàralí'),
                          ex('ecrire', W1([SOLO, KABA, SABA, BLO, BOLO, BABA]), title='J’écris avec le gbàralí', cons='Composez le mot : faut-il écrire la première voyelle, ou tombe-t-elle ? La première lettre touchée se place à droite.'),
                          ECOUTE(BYID['regles'])])
practice(BYID['chiffres'], [ex('lire', nums, n=8, title='Je lis les nombres', cons='Lisez de droite à gauche, puis choisissez le bon nombre.'),
                            ex('ecrire', nums, n=6, title='J’écris les nombres', cons='Touchez les chiffres dans l’ordre : le premier chiffre (milliers, centaines ou dizaines) se place à droite.')])
practice(BYID['lire'], [ex('lire', W1([SOLO, KANTE, BABA, MAMADI, JAANE, KABA, DALU, DOFO, NKO, MANDEN, TO]), n=8),
                        ex('ecrire', W1([KANTE, BABA, MAMADI, JAANE, KABA, DOFO, NKO, MANDEN]), n=6, title='J’écris des mots publiés'),
                        ex('sens', W1([DOFO, NKO, TO, MANDEN, BAMANANKAN]), n=5), ECOUTE(BYID['lire'])])
M['miniN'] = 6
MORE = {
 'intro': [q("Le N’ko a été créé pour…", ["les langues mandingues", "le français", "l’arabe"], "Dioula, malinké, bambara…"),
   q("Solomana Kanté a achevé l’alphabet N’ko en…", ["1949", "1960", "1900"], "Le 14 avril 1949."),
   q("La Journée de l’alphabet N’ko est le…", ["14 avril", "1er janvier", "7 août"], "Date de son achèvement."),
   q("En N’ko, les voyelles…", ["s’écrivent toutes", "ne s’écrivent jamais", "s’écrivent seulement à la fin"], "Chaque voyelle a sa lettre."),
   q("Les lettres d’un mot N’ko sont…", ["liées entre elles", "toujours séparées", "écrites en colonne"], "Comme en arabe."),
   q("Dans cet espace, le ton bas s’écrit en lettres latines…", ["à", "á", "ǎ"], "á haut, â descendant, ǎ montant."),
   q("Une voyelle longue s’écrit en lettres latines…", ["doublée (aa)", "avec un point", "en majuscule"], "Comme dans *Jàanɛ́*."),
   q(f"{K(NKO)} s’écrit…", ["de droite à gauche", "de gauche à droite", "de haut en bas"], "La première lettre est à droite.")],
 'regles': [q("sò-lò : la première voyelle tombe parce que…", ["même voyelle o, même ton bas, consonnes s et l différentes", "les consonnes sont identiques", "le mot est long"], f"{K(SOLO)}."),
   q("bà-bá garde ses deux voyelles parce que…", ["les deux consonnes sont identiques", "le ton est haut", "le mot est court"], f"{K(BABA)}."),
   q(f"{K(DAGBA)} s’appelle…", ["dagbasinna", "gbakurunen", "na woloso"], "Il indique qu’aucune voyelle ne se prononce."),
   q("Avec une voyelle longue, le gbàralí…", ["ne s’applique pas", "s’applique toujours", "double la voyelle"], "Chaque voyelle s’écrit."),
   q("Avec deux tons différents (bà-bá), la première voyelle…", ["s’écrit", "tombe", "devient nasale"], "Le gbàralí demande le même ton.")],
}
for lid, lesson in BYID.items():
    key = 'nko1/' + lid
    MINI[key] = MINI[key] + MORE.get(lid, [])
GEN = {'voyelles': mini_from(vow, rd1), 'consonnes1': mini_from(lets(G1) + rd1.sample(syls(G1), 8), rd1), 'consonnes2': mini_from(lets(G2) + rd1.sample(syls(G2), 8), rd1),
       'consonnes3': mini_from(lets(G3) + rd1.sample(syls(G3), 8), rd1), 'nasales': mini_from(rd1.sample(nas, 10) + nas_w, rd1),
       'tons': mini_from(rd1.sample(tone, 10) + W1([KANTE, DALU, DOFO]), rd1), 'longues': mini_from(rd1.sample(longv, 10) + W1([TO, JAANE, JEE]), rd1),
       'regles': mini_from(W1([SOLO, KABA, SABA, BLO, BOLO, BAMANANKAN, BABA, MAMADI]), rd1), 'chiffres': mini_from(nums, rd1),
       'lire': mini_from(W1([SOLO, KANTE, BABA, MAMADI, JAANE, KABA, DALU, DOFO, NKO, MANDEN, TO]), rd1, kinds=('lire', 'ecrire', 'sens'))}
for lid, extra in GEN.items():
    key = 'nko1/' + lid; have = {x['q'] for x in MINI[key]}
    MINI[key] += [x for x in extra if x['q'] not in have]
head = "// Lisân Campus · espace N’ko (Éditions Lisân) : niveau 1, l’alphabet ; niveau 2, les mots des livres (mots et phrases du dictionnaire Malidaba, CC BY-NC-SA 4.0). Généré par outils/nko/build.py : ne pas modifier à la main.\n"
js = head + 'const M_NKO1 = ' + json.dumps(M, ensure_ascii=False) + ';\nconst M_NKO2 = ' + json.dumps(niveau2.M2, ensure_ascii=False) + ';\nwindow.NKO = [M_NKO1, M_NKO2];\n'
open(os.path.join(ROOT, 'site/data/nko.js'), 'w', encoding='utf-8').write(js)
mp = os.path.join(ROOT, 'site/data/mini.js'); s = open(mp, encoding='utf-8').read()
tag = "// ===== ESPACE N'KO (outils/nko/build.py) ====="
s = s.split('\n' + tag)[0].rstrip('\n') + '\n' + tag + '\nObject.assign(window.MINI, ' + json.dumps({**MINI, **niveau2.MINI2}, ensure_ascii=False) + ');\n'
open(mp, 'w', encoding='utf-8').write(s)
assert all(k.split('/')[1] in [l['id'] for l in L] for k in MINI) and len(MINI) == len(L), sorted(MINI)
print('niveau 2 :', len(niveau2.L2), 'leçons ·', len(niveau2.QUIZ2), 'questions ·', len(niveau2.CARDS2), 'cartes'); print(len(L), 'leçons ·', len(quiz), 'questions ·', len(cards), 'cartes ·', sum(len(v) for v in MINI.values()), 'mini-questions')
