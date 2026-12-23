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
    return `<div class="nk-words">${rows.map(([n, lat, fr]) => { const r = recOK(n);
      return `<div class="nk-w"><span class="nko nk-big" lang="nqo" dir="rtl">${esc(n)}</span><span class="nk-lat">${esc(lat || '')}</span>${fr ? `<span class="nk-fr">${md(fr)}</span>` : ''}${r ? `<button type="button" class="btn ghost small nk-play" data-say="${esc(n)}" aria-label="Écouter ${esc(lat || '')}">▶</button>` : ''}</div>`; }).join('')}</div>`;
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
  window.lcNko = { latinVersNko, nkoVersLatin, sayBlock, atelier, refresh };
})();
