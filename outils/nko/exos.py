# Lisân Campus · espace N'ko : exercices pratiques ({ nkex }), illustrations ({ nkfig }) et questions supplémentaires
# des mini-exercices, communs aux deux niveaux (appelé par build.py et niveau2.py).
# Les éléments d'un exercice sont { n: N'ko, l: lecture, f: sens, e: émoticône, t: pièces à assembler } ; le rendu et
# la correction se font sur l'appareil (site/nko-atelier.js, lcNko.exercise / lcNko.figure). Aucun mot n'est inventé :
# les exercices reprennent les lettres, syllabes, mots publiés et mots du dictionnaire déjà présents dans les leçons.
import random

K = lambda s: '{{' + s + '}}'

def it(n, l, f='', e='', t=None):
    d = {'n': n, 'l': l}
    if f: d['f'] = f
    if e: d['e'] = e
    if t: d['t'] = list(t)
    return d

def ex(kind, items, **kw):
    d = {'kind': kind, 'items': items}; d.update(kw); return {'nkex': d}

def fig(name): return {'nkfig': name}

INTRO = "Entraînez-vous autant que vous voulez : chaque exercice se corrige aussitôt et propose les mots dans un autre ordre à chaque essai."

def practice(lesson, blocks, intro=INTRO):
    """Place « Exercices pratiques » juste avant l'encadré « À retenir » de la leçon (sinon à la fin)."""
    body = lesson['body']
    at = max([i for i, b in enumerate(body) if b.get('title') == 'À retenir'] or [len(body)])
    body[at:at] = [{'h': 'Exercices pratiques'}, {'p': intro}] + blocks

def figure_after(lesson, name, after=0):
    lesson['body'].insert(after + 1, fig(name))

def _near(x, others, rnd, key, k=2):
    """Deux propositions fausses, de préférence proches du bon élément (mêmes lettres, autre signe)."""
    seen, cand = {x[key]}, []
    for y in sorted(others, key=lambda y: (-len(set(x['n']) & set(y['n'])), rnd.random())):
        v = y.get(key)
        if v and v not in seen: seen.add(v); cand.append(y)
    top = cand[:4]; rnd.shuffle(top)
    return top[:k] if len(top) >= k else None

def mini_from(items, rnd, kinds=('lire', 'ecrire'), skip=()):
    """Questions de mini-exercice (bonne réponse en premier) : lire, écrire, comprendre."""
    out, seen = [], set(skip)
    def add(q, a, e):
        if q in seen or len(set(a)) < 3: return
        seen.add(q); out.append(dict(q=q, a=a, c=0, e=e))
    for x in items:
        others = [y for y in items if y['n'] != x['n']]
        for kind in kinds:
            if kind == 'lire':
                o = _near(x, others, rnd, 'l')
                if o: add(f"{K(x['n'])} se lit…", [x['l']] + [y['l'] for y in o], f"{K(x['n'])} : **{x['l']}**" + (f", {x['f']}." if x.get('f') else '.'))
            elif kind == 'ecrire':
                o = _near(x, others, rnd, 'n')
                what = f"« {x['f']} » (*{x['l']}*)" if x.get('f') else f"*{x['l']}*"
                if o: add(f"Comment écrit-on {what} ?", [K(x['n'])] + [K(y['n']) for y in o], f"**{x['l']}** s’écrit {K(x['n'])}.")
            elif kind == 'sens' and x.get('f'):
                o = _near(x, [y for y in others if y.get('f') and y['f'] != x['f']], rnd, 'f')
                if o: add(f"{K(x['n'])} veut dire…", [x['f']] + [y['f'] for y in o], f"{K(x['n'])} **{x['l']}** : {x['f']}.")
    return out
