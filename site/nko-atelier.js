// ===== Lisân Campus · espace N’ko : atelier « Écrire mon dioula » et blocs de mots à écouter
// latinVersNko() applique les règles d'écriture du N’ko à un mot dioula écrit en lettres latines avec ses tons :
//   tons (Library of Congress, « Mande languages in N’ko script ») — voyelle brève haute : sans signe à l'intérieur du mot,
//   ߫ à la fin ; brève basse ߬ ; brève montante ߭ ; brève descendante en fin de mot : sans signe ; longues : haute ߯,
//   basse ߰, montante ߱, descendante ߮ ; voyelle nasale : point ߲ dessous ;
//   gbàralí : deux syllabes de suite avec la même voyelle brève, orale et le même ton, et deux consonnes différentes :
//   la première voyelle ne s'écrit pas (sòlòmànà → ߛߟߏ߬ߡߣߊ߬) ; deux consonnes sans voyelle entre elles : ߑ (dagbasinna).
// nkoVersLatin() fait l'inverse (aide à la lecture). Vérifié sur des graphies publiées (bibliothèque numérique ASK, Harvard).
(function () {
  const V = { a: 'ߊ', e: 'ߋ', i: 'ߌ', 'ɛ': 'ߍ', u: 'ߎ', o: 'ߏ', 'ɔ': 'ߐ' };
  const C = { gb: 'ߜ', ny: 'ߢ', 'ɲ': 'ߢ', rr: 'ߚ', b: 'ߓ', p: 'ߔ', t: 'ߕ', j: 'ߖ', c: 'ߗ', d: 'ߘ', r: 'ߙ', s: 'ߛ', f: 'ߝ', k: 'ߞ',
              l: 'ߟ', m: 'ߡ', n: 'ߣ', h: 'ߤ', w: 'ߥ', y: 'ߦ', g: 'ߜ' };
  const T = { H: '߫', L: '߬', R: '߭', HH: '߯', LL: '߰', RR: '߱', FF: '߮' }, NAS = '߲', DAGBA = 'ߑ', NSYL = 'ߒ';
  const ACC = { '\u0301': 'H', '\u0300': 'L', '\u0302': 'F', '\u030C': 'R' };
  const DIG = '߀߁߂߃߄߅߆߇߈߉';

  // découpe un mot latin en syllabes { c: [consonnes], v, long, nas, tone } (tone : H, L, R, F ou '' si non indiqué)
  function parse(w) {
    const s = w.normalize('NFD').toLowerCase().replace(/è/g, 'ɛ').replace(/ò/g, 'ɔ'), out = [], warn = [];
    let i = 0, cons = [];
    const vowelAt = k => V[s[k]] !== undefined;
    const readTone = k => { let t = ''; while (k < s.length && ACC[s[k]]) { t = t || ACC[s[k]]; k++; } return [t, k]; };
    while (i < s.length) {
      const ch = s[i];
      if (vowelAt(i)) {
        const v = ch; let [t, k] = readTone(i + 1), long = false;
        if (s[k] === v) { long = true; let t2; [t2, k] = readTone(k + 1); if (!t) t = t2; else if (t2 && t2 !== t) t = t === 'L' && t2 === 'H' ? 'R' : t === 'H' && t2 === 'L' ? 'F' : t; }
        let nas = false;
        if ((s[k] === 'n' || s[k] === 'ŋ') && !vowelAt(k + 1) && !(s[k + 1] && ACC[s[k + 1]])) { if (!(s[k] === 'n' && (s[k + 1] === 'y'))) { nas = true; k++; } }
        out.push({ c: cons, v, long, nas, tone: t }); cons = []; i = k; continue;
      }
      if (ACC[ch]) { i++; continue; }
      const two = s.slice(i, i + 2);
      if (C[two] && two !== 'ny' || two === 'ny' && vowelAt(i + 2)) { cons.push(two); i += 2; continue; }
      if (ch === 'ŋ') { cons.push('ŋ'); i++; continue; }
      if (C[ch]) { cons.push(ch); i++; continue; }
      warn.push(ch); i++;
    }
    if (cons.length) out.push({ c: cons, v: '', long: false, nas: false, tone: '' });
    return { syl: out, warn };
  }
  const mark = (x, final) => {
    if (!x.tone) return '';
    if (x.long) return { H: T.HH, L: T.LL, R: T.RR, F: T.FF }[x.tone];
    if (x.tone === 'H') return final ? T.H : '';
    if (x.tone === 'L') return T.L;
    if (x.tone === 'R') return T.R;
    return '';                                   // brève descendante (fin de mot) : sans signe
  };
  const cons1 = c => c === 'ŋ' ? NSYL : C[c] || '';
  function word(w) {
    if (/^\d+$/.test(w)) return [...w].map(d => DIG[+d]).join('');
    const { syl, warn } = parse(w); let out = '', missing = 0;
    syl.forEach((x, i) => {
      const final = i === syl.length - 1 || (i === syl.length - 2 && !syl[i + 1].v);
      // n syllabique : « n » seul devant une consonne (n'ko, nka…)
      let cs = x.c.slice();
      if (!x.v) { out += cs.map((c, k) => (k === 0 && (c === 'n' || c === 'ŋ') && !out ? NSYL : cons1(c))).join(DAGBA); return; }
      if (cs.length > 1 && (cs[0] === 'n' || cs[0] === 'ŋ') && i === 0) { out += NSYL; cs = cs.slice(1); }
      out += cs.map(cons1).join(DAGBA);
      const nx = syl[i + 1];
      const gbarali = nx && nx.v && x.c.length === 1 && nx.c.length === 1 && x.c[0] !== nx.c[0] && cs.length === 1 &&
        !x.long && !nx.long && !x.nas && !nx.nas && x.v === nx.v && x.tone && x.tone === nx.tone;
      if (gbarali) return;
      if (!x.tone) missing++;
      out += V[x.v] + (x.nas ? NAS : '') + mark(x, final);
    });
    return { nko: out, warn, missing };
  }
  function latinVersNko(text) {
    let warn = [], missing = 0;
    const nko = String(text).split(/(\s+|[.,;:!?])/).map(p => {
      if (!p || /^\s+$/.test(p)) return p;
      if (p === ',') return '߸'; if (p === '!') return '߹'; if (/^[.;:?]$/.test(p)) return p;
      const r = word(p); if (typeof r === 'string') return r; warn = warn.concat(r.warn); missing += r.missing; return r.nko;
    }).join('');
    return { nko, warn: [...new Set(warn)], missing };
  }

  // lecture : N’ko → latin avec les tons (rétablit les voyelles du gbàralí)
  const RV = Object.fromEntries(Object.entries(V).map(([k, v]) => [v, k]));
  const RC = { 'ߓ': 'b', 'ߔ': 'p', 'ߕ': 't', 'ߖ': 'j', 'ߗ': 'c', 'ߘ': 'd', 'ߙ': 'r', 'ߚ': 'rr', 'ߛ': 's', 'ߜ': 'gb', 'ߝ': 'f', 'ߞ': 'k', 'ߟ': 'l',
               'ߠ': 'n', 'ߡ': 'm', 'ߢ': 'ɲ', 'ߣ': 'n', 'ߤ': 'h', 'ߥ': 'w', 'ߦ': 'y', 'ߧ': 'ɲ' };
  const ACCV = { H: '\u0301', L: '\u0300', R: '\u030C', F: '\u0302' };
  function readWord(w) {
    const u = [...w], units = []; let k = 0;
    while (k < u.length) {
      const ch = u[k];
      if (ch === NSYL) { const x = { t: 'n', m: '' }; k++; while (k < u.length && /[߫߬߭]/.test(u[k])) { x.m = u[k]; k++; } units.push(x); continue; }   // ߒ peut porter un ton (ߒ߫ ń « je, mon »)
      if (RC[ch]) { units.push({ t: 'c', v: RC[ch] }); k++; continue; }
      if (ch === DAGBA) { units.push({ t: 'x' }); k++; continue; }
      if (RV[ch]) { const x = { t: 'v', v: RV[ch], nas: false, m: '' }; k++;
        while (k < u.length && /[߲߫߬߭߮߯߰߱]/.test(u[k])) { if (u[k] === NAS) x.nas = true; else x.m = u[k]; k++; }
        units.push(x); continue; }
      if (DIG.includes(ch)) { units.push({ t: 'd', v: String(DIG.indexOf(ch)) }); k++; continue; }
      if (ch === 'ߴ' || ch === 'ߵ') { units.push({ t: 'a', v: '’' }); k++; continue; }
      units.push({ t: 'o', v: ch === '߸' ? ',' : ch === '߹' ? '!' : ch }); k++;
    }
    // voyelles du gbàralí : consonne suivie directement d'une consonne (sans ߑ) → elle reprend la voyelle suivante
    const nextV = i => { for (let j = i + 1; j < units.length; j++) if (units[j].t === 'v') return units[j]; return null; };
    const lastV = units.reduce((a, x, i) => x.t === 'v' ? i : a, -1);
    const tone = (x, i) => { const m = x.m;
      const long = m === '߯' || m === '߰' || m === '߱' || m === '߮';
      const t = m === '߫' || m === '߯' ? 'H' : m === '߬' || m === '߰' ? 'L' : m === '߭' || m === '߱' ? 'R' : m === '߮' ? 'F' : (i === lastV ? 'F' : 'H');
      const base = x.v + ACCV[t]; return (long ? x.v + ACCV[t] + x.v : base) + (x.nas ? 'n' : ''); };
    let out = '';
    units.forEach((x, i) => {
      if (x.t === 'n') out += 'n' + (x.m === '߫' ? ACCV.H : x.m === '߬' ? ACCV.L : x.m === '߭' ? ACCV.R : '');
      else if (x.t === 'c') { out += x.v; const nx = units[i + 1];
        if (nx && nx.t === 'c') { const v = nextV(i); if (v) out += tone({ v: v.v, nas: false, m: v.m }, units.indexOf(v)); } }
      else if (x.t === 'v') out += tone(x, i);
      else if (x.t === 'x') {}
      else out += x.v;
    });
    return out.normalize('NFC');
  }
  const nkoVersLatin = t => String(t).split(/(\s+)/).map(p => /^\s+$/.test(p) || !p ? p : readWord(p)).join('');

  // ---- blocs de leçon : mots à lire et à écouter ; atelier
  const recOK = t => typeof recFor === 'function' && recFor(t);
  function sayBlock(rows) {
    return `<div class="nk-words">${rows.map(([n, lat, fr, em]) => { const r = recOK(n);
      return `<div class="nk-w">${em ? `<span class="nk-em" aria-hidden="true">${em}</span>` : ''}<span class="nko nk-big" lang="nqo" dir="rtl">${esc(n)}</span><span class="nk-lat">${esc(lat || '')}</span>${fr ? `<span class="nk-fr">${md(fr)}</span>` : ''}${r ? `<button type="button" class="btn ghost small nk-play" data-say="${esc(n)}" aria-label="Écouter ${esc(lat || '')}">▶</button>` : ''}</div>`; }).join('')}</div>`;
  }

  // ---- illustrations de leçon : { nkfig: 'sens' | 'syllabe' | 'nasale' | 'tons' | 'longues' | 'gbarali' | 'chiffres' | 'alphabet' }
  const NK = t => `<span class="nko" lang="nqo" dir="rtl">${esc(t)}</span>`;
  const CONTOUR = { H: 'M4 8 H36', L: 'M4 24 H36', R: 'M4 26 L36 6', F: 'M4 6 L36 26' };
  const contour = (t, long) => `<svg class="nkf-tone" viewBox="0 0 ${long ? 64 : 40} 32" aria-hidden="true"><path d="${long ? CONTOUR[t].replace('36', '60') : CONTOUR[t]}" /></svg>`;
  const part = (txt, lab, cls) => `<span class="nkf-part ${cls}"><b class="nko" lang="nqo" dir="rtl">${esc(txt)}</b><small>${lab}</small></span>`;
  const op = s => `<span class="nkf-op" aria-hidden="true">${s}</span>`;
  // parts dans l'ordre de lecture (de droite à gauche), affichées dans la même direction
  const eq = (parts, res, lat, note) => `<div class="nkf-eq"><div class="nkf-row" dir="rtl">${parts.map(([t, l, c]) => part(t, l, c)).join(op('+'))}${op('=')}<span class="nkf-res">${NK(res)}<small>${lat}</small></span></div>${note ? `<p class="meta">${note}</p>` : ''}</div>`;
  const DOT = '\u07FA';   // lajanyalan : support des signes isolés (dans la police N’ko)
  function figure(name) {
    const fig = (title, inner, cls) => `<figure class="nk-fig ${cls || ''}"><figcaption>${title}</figcaption>${inner}</figure>`;
    if (name === 'sens') return fig('Le N’ko se lit et s’écrit de droite à gauche', `<div class="nkf-dir"><span class="nkf-start">début</span><span class="nko nkf-word" lang="nqo" dir="rtl">ߒߞߏ</span><span class="nkf-end">fin</span></div>
      <div class="nkf-arrow" aria-hidden="true"><svg viewBox="0 0 300 24"><path d="M290 12 H14 M26 3 L12 12 L26 21"/></svg></div>
      <div class="nkf-row" dir="rtl">${part('ߒ', '1 · n', 'c')}${part('ߞ', '2 · k', 'c')}${part('ߏ', '3 · o', 'v')}</div><p class="meta">Les lettres sont liées entre elles, comme en arabe. La première lettre du mot est la plus à droite.</p>`);
    if (name === 'syllabe') return fig('Une syllabe : la consonne, puis sa voyelle', eq([['ߓ', 'consonne b', 'c'], ['ߊ', 'voyelle a', 'v']], 'ߓߊ', 'ba') + eq([['ߞ', 'k', 'c'], ['ߏ', 'o', 'v']], 'ߞߏ', 'ko') + eq([['ߛ', 's', 'c'], ['ߌ', 'i', 'v']], 'ߛߌ', 'si', 'La consonne se place à droite, la voyelle à sa gauche, et les deux se lient.'));
    if (name === 'nasale') return fig('Le son du nez : un point sous la voyelle', eq([['ߞ', 'k', 'c'], ['ߊ', 'a', 'v'], [DOT + '߲', 'point : nasale', 'm']], 'ߞߊ߲', 'kan') + eq([['ߛ', 's', 'c'], ['ߋ', 'e', 'v'], [DOT + '߲', 'nasale', 'm']], 'ߛߋ߲', 'sen', 'On n’écrit pas de n : le point sous la voyelle suffit.'));
    if (name === 'tons') return fig('Les signes de ton sur une voyelle brève', `<div class="nkf-grid">${[['ߓߊ߫', 'bá', 'H', 'haut (fin du mot)'], ['ߓߊ߬', 'bà', 'L', 'bas'], ['ߓߊ߭', 'bǎ', 'R', 'montant'], ['ߓߊ', 'bâ', 'F', 'descendant (fin du mot, sans signe)']].map(([n, l, t, d]) => `<div class="nkf-cell">${contour(t)}${NK(n)}<b>${l}</b><small>${d}</small></div>`).join('')}</div><p class="meta">Au milieu d’un mot, une voyelle brève sans signe se lit haute.</p>`);
    if (name === 'longues') return fig('Une voyelle longue : un seul signe pour la longueur et le ton', `<div class="nkf-grid">${[['ߓߊ߯', 'báa', 'H', 'longue haute'], ['ߓߊ߰', 'bàa', 'L', 'longue basse'], ['ߓߊ߱', 'bǎa', 'R', 'longue montante'], ['ߓߊ߮', 'bâa', 'F', 'longue descendante']].map(([n, l, t, d]) => `<div class="nkf-cell">${contour(t, true)}${NK(n)}<b>${l}</b><small>${d}</small></div>`).join('')}</div>`);
    if (name === 'gbarali') return fig('Le gbàralí : la première des deux voyelles semblables tombe', `<div class="nkf-row" dir="rtl">${part('ߛ', 's', 'c')}${part('ߏ߬', 'ò', 'v nkf-out')}${part('ߟ', 'l', 'c')}${part('ߏ߬', 'ò', 'v')}${op('=')}<span class="nkf-res">${NK('ߛߟߏ߬')}<small>sòlò</small></span></div>
      <p class="meta">sò-lò : même voyelle <b>o</b>, même ton <b>bas</b>, deux consonnes différentes (s, l) → le premier <b>ò</b> ne s’écrit pas : on le retrouve en lisant le second.</p>
      <div class="nkf-row" dir="rtl">${part('ߞ', 'k', 'c')}${part('ߊ߬', 'à', 'v nkf-out')}${part('ߓ', 'b', 'c')}${part('ߊ߬', 'à', 'v')}${op('=')}<span class="nkf-res">${NK('ߞߓߊ߬')}<small>Kàbà</small></span></div>`);
    if (name === 'chiffres') return fig('Les chiffres N’ko', `<div class="nkf-digits">${[...DIG].map((d, k) => `<span>${NK(d)}<b>${k}</b></span>`).join('')}</div>
      <div class="nkf-dir"><span class="nkf-start">milliers</span><span class="nko nkf-word" lang="nqo" dir="rtl">߁߉߄߉</span><span class="nkf-end">unités</span></div><p class="meta">1949 : on lit de droite à gauche, comme les lettres ; le chiffre de droite est celui des milliers.</p>`);
    if (name === 'alphabet') {
      const vw = [['ߊ', 'a'], ['ߋ', 'e'], ['ߌ', 'i'], ['ߍ', 'ɛ'], ['ߎ', 'u'], ['ߏ', 'o'], ['ߐ', 'ɔ']];
      const cs = [['ߓ', 'b'], ['ߔ', 'p'], ['ߕ', 't'], ['ߖ', 'j'], ['ߗ', 'c'], ['ߘ', 'd'], ['ߙ', 'r'], ['ߚ', 'rr'], ['ߛ', 's'], ['ߜ', 'gb'], ['ߝ', 'f'], ['ߞ', 'k'], ['ߟ', 'l'], ['ߡ', 'm'], ['ߢ', 'ɲ'], ['ߣ', 'n'], ['ߤ', 'h'], ['ߥ', 'w'], ['ߦ', 'y']];
      const cell = cls => ([n, l]) => `<span class="${cls}">${NK(n)}<b>${l}</b></span>`;
      return fig('L’alphabet N’ko : 7 voyelles, 19 consonnes et le n syllabique', `<p class="nkf-lab">Voyelles</p><div class="nkf-abc">${vw.map(cell('v')).join('')}</div><p class="nkf-lab">Consonnes</p><div class="nkf-abc">${cs.map(cell('c')).join('')}${cell('m')(['ߒ', 'n seul'])}</div>`, 'nkf-alpha');
    }
    return '';
  }

  // ---- exercices pratiques : { nkex: { kind, items: [{ n, l, f, e, t }], n, left, title, cons } }
  //   lire : lire le N’ko · sens : comprendre · ecrire : composer le mot lettre par lettre, signes compris ·
  //   ordre : remettre les mots d’une phrase dans l’ordre · associer : relier image et mot · ecoute : entendre puis choisir
  //   (seulement avec les mots qui ont un enregistrement). Rien n’est enregistré : on s’entraîne autant qu’on veut.
  const sh = a => { const r = a.slice(); for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };
  const ISMARK = t => /^[\u07EB-\u07F3]$/.test(t);
  const tileLab = t => ISMARK(t) ? DOT + t : t;
  const KINDS = { lire: ['Je lis', 'Lisez le mot en N’ko, puis choisissez la bonne lecture.'],
    sens: ['Je comprends', 'Lisez le mot en N’ko, puis choisissez ce qu’il veut dire.'],
    ecrire: ['J’écris', 'Touchez les lettres et les signes dans l’ordre. La première lettre touchée se place à droite, comme quand on écrit le N’ko.'],
    ordre: ['Je remets la phrase dans l’ordre', 'Touchez les mots dans l’ordre de lecture : le premier mot se place à droite.'],
    associer: ['J’associe', 'Touchez une case de gauche, puis le mot N’ko qui lui correspond.'],
    ecoute: ['J’écoute et je choisis', 'Touchez ▶ pour écouter, puis choisissez le mot entendu.'] };
  const tilesFor = (x, st) => {
    if (st.kind === 'ordre') return sh(x.n.split(' '));
    const own = x.t || [...x.n], pool = [...new Set(st.pool.flatMap(y => y.t || [...y.n]))].filter(c => c !== ' ' && !own.includes(c));
    const marks = sh(pool.filter(ISMARK)), lets = sh(pool.filter(c => !ISMARK(c)));
    const extra = (own.some(ISMARK) && marks.length ? [marks[0]] : []).concat(lets.slice(0, own.length > 4 ? 2 : 1 + (marks.length ? 0 : 1)));
    return sh(own.concat(extra));
  };
  const label = (x, st) => st.kind === 'lire' ? x.l : (x.e ? x.e + ' ' : '') + (x.f || x.l);
  function newItem(st, run) {
    const x = st.pool[run.order[run.i]]; run.ans = null; run.used = []; run.tiles = null; run.opts = null;
    if (!x) return;
    if (st.kind === 'ecrire' || st.kind === 'ordre') run.tiles = tilesFor(x, st);
    else { const me = label(x, st), seen = new Set([me]), others = sh(st.pool.map((_, k) => k).filter(k => k !== run.order[run.i]))
        .filter(k => { const lb = label(st.pool[k], st); if (seen.has(lb)) return false; seen.add(lb); return true; }).slice(0, 2);
      run.opts = sh([run.order[run.i], ...others]); }
  }
  function freshRun(st) {
    const run = { i: 0, ok: 0, done: false };
    if (st.kind === 'associer') { run.order = sh(st.pool.map((_, k) => k)).slice(0, st.n); run.right = sh(run.order); run.m = []; run.sel = null; run.miss = 0; return run; }
    run.order = sh(st.pool.map((_, k) => k)).slice(0, st.n); newItem(st, run); return run;
  }
  function exInner(st, run) {
    const N = run.order.length, head = `<div class="nk-ex-h"><b>${esc(st.title)}</b><span class="nk-ex-n">${run.done ? 'Terminé' : st.kind === 'associer' ? `${run.m.length} / ${N}` : `${run.i + 1} / ${N}`}</span></div>
      <div class="nk-ex-bar" aria-hidden="true"><i style="width:${Math.round((st.kind === 'associer' ? run.m.length : run.i + (run.ans ? 1 : 0)) / N * 100)}%"></i></div>`;
    if (run.done) { const sc = st.kind === 'associer' ? Math.max(0, N - run.miss) : run.ok, pct = sc / N;
      return head + `<div class="nk-ex-end"><span class="nk-ex-score">${sc} / ${N}</span><p>${pct === 1 ? 'Parfait ! Tout est juste.' : pct >= .7 ? 'Très bien ! Recommencez pour viser le sans-faute.' : 'Recommencez : chaque essai propose les mots dans un autre ordre.'}</p>
        <button type="button" class="btn small" data-a="again">Recommencer</button></div>`; }
    const fb = run.ans ? `<p class="nk-ex-fb ${run.ans.ok ? 'ok' : 'ko'}" aria-live="polite">${run.ans.html}</p><div class="actions"><button type="button" class="btn small" data-a="next">${run.i + 1 < N ? 'Suivant →' : 'Voir mon résultat'}</button></div>` : '';
    if (st.kind === 'associer') {
      const L = run.order.map(k => { const x = st.pool[k], m = run.m.includes(k);
        return `<button type="button" class="nk-ex-card${m ? ' ok' : ''}${run.sel === k ? ' sel' : ''}" data-a="left" data-k="${k}"${m ? ' disabled' : ''}>${st.left === 'l' ? `<b>${esc(x.l)}</b>` : `${x.e ? `<span class="nk-em">${x.e}</span>` : ''}<span>${esc(x.f || x.l)}</span>`}</button>`; }).join('');
      const R = run.right.map(k => { const m = run.m.includes(k);
        return `<button type="button" class="nk-ex-card nko${m ? ' ok' : ''}${run.bad === k ? ' ko' : ''}" data-a="right" data-k="${k}" lang="nqo" dir="rtl"${m ? ' disabled' : ''}>${esc(st.pool[k].n)}</button>`; }).join('');
      return head + `<p class="meta">${esc(st.cons)}</p><div class="nk-ex-match"><div>${L}</div><div>${R}</div></div>`;
    }
    const x = st.pool[run.order[run.i]];
    if (st.kind === 'ecrire' || st.kind === 'ordre') {
      const built = run.used.map(k => run.tiles[k]).join(st.kind === 'ordre' ? ' ' : '');
      return head + `<p class="meta">${esc(st.cons)}</p><div class="nk-ex-q">${x.e ? `<span class="nk-em big">${x.e}</span>` : ''}<span class="nk-ex-say">${x.f ? `« ${esc(x.f)} »` : ''}${x.l ? ` <b>${esc(x.l)}</b>` : ''}</span></div>
        <div class="nk-ex-slot${run.ans ? (run.ans.ok ? ' ok' : ' ko') : ''}"><span class="nko" lang="nqo" dir="rtl">${esc(built) || '&nbsp;'}</span></div>
        <div class="nk-ex-tiles">${run.tiles.map((t, k) => `<button type="button" class="nk-tile nko${st.kind === 'ordre' ? ' w' : ''}" data-a="tile" data-k="${k}" lang="nqo"${run.used.includes(k) || run.ans ? ' disabled' : ''}>${esc(tileLab(t))}</button>`).join('')}</div>
        ${run.ans ? '' : `<div class="actions"><button type="button" class="btn ghost small" data-a="back"${run.used.length ? '' : ' disabled'}>⌫ Effacer</button><button type="button" class="btn small" data-a="check"${run.used.length ? '' : ' disabled'}>Vérifier</button></div>`}${fb}`;
    }
    const prompt = st.kind === 'ecoute' ? `<button type="button" class="btn nk-ex-play" data-say="${esc(x.n)}" aria-label="Écouter">▶ Écouter</button>` : `<span class="nko nk-ex-big" lang="nqo" dir="rtl">${esc(x.n)}</span>`;
    return head + `<p class="meta">${esc(st.cons)}</p><div class="nk-ex-q">${prompt}</div>
      <div class="opts">${run.opts.map((k, j) => { const y = st.pool[k], cls = run.ans ? (k === run.order[run.i] ? ' right' : k === run.ans.pick ? ' wrong' : '') : '';
        return `<button type="button" class="opt${cls}" data-a="opt" data-k="${k}"${run.ans ? ' disabled' : ''}><span class="ol" aria-hidden="true">${'ABC'[j]}</span><span class="ot${st.kind === 'ecoute' ? ' nko" lang="nqo" dir="rtl' : ''}">${esc(st.kind === 'ecoute' ? y.n : label(y, st))}</span></button>`; }).join('')}</div>${fb}`;
  }
  const solved = x => `${NK(x.n)} se lit <b>${esc(x.l)}</b>${x.f ? ` : ${esc(x.f)}` : ''}.`;
  const runs = new WeakMap();
  document.addEventListener('click', e => {
    const b = e.target.closest('.nk-ex [data-a]'); if (!b) return; const box = b.closest('.nk-ex'); e.preventDefault();
    const st = JSON.parse(box.dataset.nkex); let run = runs.get(box) || JSON.parse(box.dataset.run || 'null') || freshRun(st);
    const a = b.dataset.a, k = +b.dataset.k, x = st.pool[run.order[run.i]];
    if (a === 'again') run = freshRun(st);
    else if (a === 'next') { run.i++; if (run.i >= run.order.length) run.done = true; else newItem(st, run); }
    else if (a === 'opt' && !run.ans) { const ok = k === run.order[run.i]; if (ok) run.ok++; run.ans = { ok, pick: k, html: (ok ? '✓ Juste ! ' : '✗ Pas tout à fait. ') + solved(x) }; }
    else if (a === 'tile' && !run.ans) run.used.push(k);
    else if (a === 'back') run.used.pop();
    // le point de la nasale et le signe du ton se posent dans un ordre ou dans l’autre : c’est le même mot (forme NFC)
    else if (a === 'check' && !run.ans) { const built = run.used.map(j => run.tiles[j]).join(st.kind === 'ordre' ? ' ' : ''), ok = built.normalize('NFC') === x.n.normalize('NFC'); if (ok) run.ok++;
      run.ans = { ok, html: (ok ? '✓ Juste ! ' : `✗ La bonne écriture : `) + solved(x) }; }
    else if (a === 'left') run.sel = k;
    else if (a === 'right' && run.sel !== null) { if (k === run.sel) { run.m.push(k); run.sel = null; run.bad = null; if (run.m.length === run.order.length) run.done = true; } else { run.miss++; run.bad = k; } }
    runs.set(box, run); box.innerHTML = exInner(st, run);
    const nx = box.querySelector('[data-a="next"], [data-a="check"]:not([disabled])'); if (a === 'opt' || a === 'check') nx && nx.focus({ preventScroll: true });
  });
  function exercise(b) {
    let pool = (b.items || []).filter(x => x && x.n);
    if (b.kind === 'ecoute') pool = pool.filter(x => recOK(x.n));
    const st = { kind: b.kind, title: b.title || KINDS[b.kind][0], cons: b.cons || KINDS[b.kind][1], left: b.left || 'f', pool };
    st.n = Math.min(b.n || (b.kind === 'associer' ? 5 : 6), pool.length);
    if (pool.length < 3) return '';
    const run = freshRun(st);
    return `<div class="nk-ex k-${b.kind}" data-nkex="${esc(JSON.stringify(st))}" data-run="${esc(JSON.stringify(run))}">${exInner(st, run)}</div>`;
  }
  function atelier() {
    return `<div class="tool nk-tool"><b>Atelier · Écrire mon dioula en N’ko</b>
      <p class="meta">Écrivez en lettres latines, avec les tons que vous entendez : <b>á</b> haut, <b>à</b> bas, <b>â</b> descendant, <b>ǎ</b> montant ; voyelle longue doublée (<b>aa</b>) ; voyelle nasale suivie de <b>n</b> (<b>kan</b>) ; ɛ et ɔ par les touches ci-dessous (ou è et ò).</p>
      <div class="nk-keys" role="group" aria-label="Lettres et tons">${['ɛ', 'ɔ', 'ɲ', 'ŋ', '́', '̀', '̂', '̌'].map(k => `<button type="button" class="btn ghost small" data-nk-key="${k}">${k.length === 1 && /[\u0300-\u030C]/.test(k) ? '◌' + k : k}</button>`).join('')}</div>
      <label for="nk-in" class="meta">Votre texte en dioula</label>
      <input id="nk-in" type="text" value="Sòlòmànà Kántɛ́" autocomplete="off" spellcheck="false" lang="dyu">
      <div class="nk-out"><span class="nko nk-big" id="nk-out" lang="nqo" dir="rtl">${esc(latinVersNko('Sòlòmànà Kántɛ́').nko)}</span></div>
      <p class="meta" id="nk-note" aria-live="polite">Tous les tons sont indiqués.</p>
      <label for="nk-in2" class="meta">Lire un texte en N’ko (collez-le ici)</label>
      <input id="nk-in2" type="text" value="ߒߞߏ ߛߟߏ߬ߡߣߊ߬ ߞߊ߲ߕߍ߫" autocomplete="off" spellcheck="false" lang="nqo" dir="rtl" class="nko">
      <p class="nk-lat2" id="nk-out2">${esc(nkoVersLatin('ߒߞߏ ߛߟߏ߬ߡߣߊ߬ ߞߊ߲ߕߍ߫'))}</p></div>`;
  }
  function refresh() {
    const i = document.getElementById('nk-in'); if (i) { const r = latinVersNko(i.value); document.getElementById('nk-out').textContent = r.nko;
      const n = document.getElementById('nk-note'); n.textContent = (r.missing ? `${r.missing} voyelle${r.missing > 1 ? 's' : ''} sans ton indiqué : ajoutez l’accent que vous entendez. ` : 'Tous les tons sont indiqués. ') + (r.warn.length ? `Lettres non reconnues : ${r.warn.join(' ')}.` : ''); }
    const j = document.getElementById('nk-in2'); if (j) document.getElementById('nk-out2').textContent = nkoVersLatin(j.value);
  }
  document.addEventListener('input', e => { if (e.target.id === 'nk-in' || e.target.id === 'nk-in2') refresh(); });
  document.addEventListener('click', e => { const k = e.target.closest('[data-nk-key]'); if (!k) return; e.preventDefault();
    const i = document.getElementById('nk-in'); if (!i) return; const p = i.selectionStart ?? i.value.length;
    i.value = (i.value.slice(0, p) + k.dataset.nkKey + i.value.slice(i.selectionEnd ?? p)).normalize('NFC'); i.focus(); refresh(); });
  window.lcNko = { latinVersNko, nkoVersLatin, sayBlock, atelier, refresh, figure, exercise };
})();
