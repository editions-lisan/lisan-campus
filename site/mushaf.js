// ===== Lisân Campus · le Mouss-haf en couleurs (espace « Lire le Coran pas à pas »)
// Le Coran complet, lecture de Ḥafṣ ‘an ‘Âṣim, chaque règle du tajwîd dans sa couleur (data/mushaf.js, chargé à la
// demande : texte Tanzil Uthmani, annotations quran-tajweed ; voir outils/mushaf/). Toucher une lettre colorée montre la
// règle ; toucher un mot le fait entendre (audio mot à mot de Quran.com) ; chaque verset s'écoute récité par cheikh
// al-Ḥouṣarî (lecture d'enseignement, everyayah.com), un à un ou à la suite.
// « Réciter » : l'élève récite le verset au micro. La reconnaissance vocale du navigateur (arabe) transcrit ce qu'il dit ;
// le site compare, sur l'appareil, le squelette des lettres mot par mot (mots justes, oubliés, ordre) et mesure la durée
// réellement récitée pour la comparer aux temps (ḥarakât) que demandent les madd et les ghounna du verset (rythme).
// Les endroits du tajwîd sont ensuite repris règle par règle, à comparer à l'oreille avec la récitation d'al-Ḥouṣarî et
// avec sa propre récitation (gardée en mémoire sur l'appareil le temps de la page, jamais envoyée).
// Accès : la page du Mouss-haf, le tableau des règles et Al-Fâtiḥa sont libres ; le reste demande la connexion et
// l'inscription à l'espace Coran (libAccess('coran') d'app.js), comme les leçons.
(function () {
  const NAMES = ['Al-Fâtiḥa', 'Al-Baqara', 'Âl ‘Imrân', 'An-Nisâ’', 'Al-Mâ’ida', 'Al-An‘âm', 'Al-A‘râf', 'Al-Anfâl', 'At-Tawba', 'Yoûnous', 'Hoûd', 'Yoûsouf', 'Ar-Ra‘d', 'Ibrâhîm', 'Al-Ḥijr', 'An-Naḥl', 'Al-Isrâ’', 'Al-Kahf', 'Maryam', 'Ṭâ-Hâ', 'Al-Anbiyâ’', 'Al-Ḥajj', 'Al-Mou’minoûn', 'An-Noûr', 'Al-Fourqân', 'Ach-Chou‘arâ’', 'An-Naml', 'Al-Qaṣaṣ', 'Al-‘Ankaboût', 'Ar-Roûm', 'Louqmân', 'As-Sajda', 'Al-Aḥzâb', 'Saba’', 'Fâṭir', 'Yâ-Sîn', 'Aṣ-Ṣâffât', 'Ṣâd', 'Az-Zoumar', 'Ghâfir', 'Fouṣṣilat', 'Ach-Choûrâ', 'Az-Zoukhrouf', 'Ad-Doukhân', 'Al-Jâthiya', 'Al-Aḥqâf', 'Mouḥammad', 'Al-Fatḥ', 'Al-Ḥoujourât', 'Qâf', 'Adh-Dhâriyât', 'Aṭ-Ṭoûr', 'An-Najm', 'Al-Qamar', 'Ar-Raḥmân', 'Al-Wâqi‘a', 'Al-Ḥadîd', 'Al-Moujâdala', 'Al-Ḥachr', 'Al-Moumtaḥana', 'Aṣ-Ṣaff', 'Al-Joumou‘a', 'Al-Mounâfiqoûn', 'At-Taghâboun', 'Aṭ-Ṭalâq', 'At-Taḥrîm', 'Al-Moulk', 'Al-Qalam', 'Al-Ḥâqqa', 'Al-Ma‘ârij', 'Noûḥ', 'Al-Jinn', 'Al-Mouzzammil', 'Al-Mouddaththir', 'Al-Qiyâma', 'Al-Insân', 'Al-Moursalât', 'An-Naba’', 'An-Nâzi‘ât', '‘Abasa', 'At-Takwîr', 'Al-Infiṭâr', 'Al-Mouṭaffifîn', 'Al-Inchiqâq', 'Al-Bouroûj', 'Aṭ-Ṭâriq', 'Al-A‘lâ', 'Al-Ghâchiya', 'Al-Fajr', 'Al-Balad', 'Ach-Chams', 'Al-Layl', 'Aḍ-Ḍouḥâ', 'Ach-Charḥ', 'At-Tîn', 'Al-‘Alaq', 'Al-Qadr', 'Al-Bayyina', 'Az-Zalzala', 'Al-‘Âdiyât', 'Al-Qâri‘a', 'At-Takâthour', 'Al-‘Aṣr', 'Al-Houmaza', 'Al-Fîl', 'Quraych', 'Al-Mâ‘oûn', 'Al-Kawthar', 'Al-Kâfiroûn', 'An-Naṣr', 'Al-Masad', 'Al-Ikhlâṣ', 'Al-Falaq', 'An-Nâs'];
  // chaque règle : nom, nom arabe, famille, ce qu'il faut faire, temps (ḥarakât ajoutés au calcul du rythme), leçon de « Lire le Coran pas à pas 2 »
  const R = {
    hamzat_wasl: ['Hamzat al-waṣl', 'هَمْزَةُ ٱلْوَصْلِ', 'muet', 'Alif de liaison (ٱ) : il ne se prononce pas quand on enchaîne avec le mot précédent ; au début de la lecture, on le prononce avec la voyelle qui convient.', 0, 't22'],
    lam_shamsiyyah: ['Lâm solaire', 'ٱللَّامُ ٱلشَّمْسِيَّةُ', 'muet', 'Le lâm de l’article ne se prononce pas devant une lettre solaire : il entre dans la lettre suivante, qui porte la chadda.', 0, 't22'],
    silent: ['Lettre non prononcée', 'حَرْفٌ لَا يُنْطَقُ', 'muet', 'Lettre écrite dans le Mouss-haf mais non lue dans la récitation (alif après le wâw du pluriel, lettre marquée du petit zéro, alif de « anâ »…).', 0, null],
    madd_2: ['Madd naturel', 'ٱلْمَدُّ ٱلطَّبِيعِيُّ', 'madd', 'La lettre de madd prolonge la voyelle sur 2 temps, ni plus, ni moins.', 1, 't29'],
    madd_246: ['Madd avant un arrêt, madd des lettres douces', 'ٱلْمَدُّ ٱلْعَارِضُ لِلسُّكُونِ وَمَدُّ ٱللِّينِ', 'madd', 'Quand on s’arrête sur le mot (fin de verset), le madd se fait sur 2, 4 ou 6 temps, au choix, mais de la même façon tout au long de la récitation.', 1, 't31'],
    madd_munfasil: ['Madd séparé', 'ٱلْمَدُّ ٱلْجَائِزُ ٱلْمُنْفَصِلُ', 'madd', 'La lettre de madd finit le mot et la hamza commence le mot suivant : 4 ou 5 temps dans la lecture de Ḥafṣ (voie ach-Châṭibiyya).', 3, 't30'],
    madd_muttasil: ['Madd joint', 'ٱلْمَدُّ ٱلْوَاجِبُ ٱلْمُتَّصِلُ', 'madd', 'La lettre de madd et la hamza sont dans le même mot : 4 ou 5 temps, obligatoirement (6 si l’on s’arrête sur la hamza).', 3, 't30'],
    madd_6: ['Madd obligatoire', 'ٱلْمَدُّ ٱللَّازِمُ', 'madd', 'La lettre de madd est suivie d’un soukoun permanent (ou d’une lettre doublée), comme dans les lettres isolées du début des sourates : 6 temps.', 5, 't32'],
    ghunnah: ['Ghounna des lettres doublées', 'ٱلْغُنَّةُ', 'ghunna', 'Le noûn ou le mîm portant la chadda se prononcent avec une ghounna (son du nez) de 2 temps.', 2, 't20'],
    ikhfa: ['Ikhfâ’', 'ٱلْإِخْفَاءُ', 'ghunna', 'Le noûn sans voyelle ou le tanwîn devant l’une des 15 lettres de l’ikhfâ’ : on le cache, sans le prononcer clairement, avec une ghounna de 2 temps.', 2, 't17'],
    ikhfa_shafawi: ['Ikhfâ’ chafawî', 'ٱلْإِخْفَاءُ ٱلشَّفَوِيُّ', 'ghunna', 'Le mîm sans voyelle devant le bâ’ : on le cache, les lèvres à peine fermées, avec une ghounna de 2 temps.', 2, 't19'],
    iqlab: ['Iqlâb', 'ٱلْإِقْلَابُ', 'ghunna', 'Le noûn sans voyelle ou le tanwîn devant le bâ’ devient un mîm caché (petit mîm écrit), avec une ghounna de 2 temps.', 2, 't16'],
    idghaam_ghunnah: ['Idghâm avec ghounna', 'ٱلْإِدْغَامُ بِغُنَّةٍ', 'ghunna', 'Le noûn sans voyelle ou le tanwîn entre dans la lettre suivante (ي ن م و) avec une ghounna de 2 temps.', 2, 't15'],
    idghaam_no_ghunnah: ['Idghâm sans ghounna', 'ٱلْإِدْغَامُ بِلَا غُنَّةٍ', 'muet', 'Le noûn sans voyelle ou le tanwîn entre complètement dans le lâm ou le râ’ qui suit, sans ghounna : on ne l’entend plus.', 0, 't15'],
    idghaam_shafawi: ['Idghâm chafawî', 'ٱلْإِدْغَامُ ٱلشَّفَوِيُّ', 'ghunna', 'Le mîm sans voyelle devant un autre mîm : les deux se fondent en un mîm doublé, avec une ghounna de 2 temps.', 2, 't20'],
    idghaam_mutajanisayn: ['Idghâm de lettres sœurs', 'إِدْغَامُ ٱلْمُتَجَانِسَيْنِ', 'idgham', 'Deux lettres du même point de sortie (comme ت et ط, ذ et ظ, د et ت) : la première, sans voyelle, entre dans la seconde.', 0, 't23'],
    idghaam_mutaqaribayn: ['Idghâm de lettres voisines', 'إِدْغَامُ ٱلْمُتَقَارِبَيْنِ', 'idgham', 'Deux lettres de points de sortie proches (comme ق et ك, ل et ر) : la première, sans voyelle, entre dans la seconde.', 0, 't23'],
    qalqalah: ['Qalqala', 'ٱلْقَلْقَلَةُ', 'qalqala', 'Les lettres ق ط ب ج د sans voyelle rebondissent légèrement, sans y ajouter de voyelle ; le rebond est plus fort à l’arrêt.', 0, 't12'],
  };
  const FAM = [['muet', 'Lettres non prononcées', 'gris'], ['madd', 'Les madd (prolongations)', 'du jaune ocre au bordeaux, du plus court au plus long'], ['ghunna', 'La ghounna (son du nez)', 'verts et bleus'], ['qalqala', 'La qalqala', 'bleu'], ['idgham', 'Lettres sœurs et voisines', 'violet']];
  const LESSON_RULES = { t12: ['qalqalah'], t15: ['idghaam_ghunnah', 'idghaam_no_ghunnah'], t16: ['iqlab'], t17: ['ikhfa'], t18: ['ikhfa', 'idghaam_ghunnah', 'idghaam_no_ghunnah', 'iqlab'],
    t19: ['ikhfa_shafawi'], t20: ['idghaam_shafawi', 'ghunnah'], t22: ['hamzat_wasl', 'lam_shamsiyyah'], t23: ['idghaam_mutajanisayn', 'idghaam_mutaqaribayn'], t24: ['idghaam_mutajanisayn', 'idghaam_mutaqaribayn'],
    t29: ['madd_2'], t30: ['madd_muttasil', 'madd_munfasil'], t31: ['madd_246'], t32: ['madd_6'], t33: ['madd_2', 'madd_246', 'madd_munfasil', 'madd_muttasil', 'madd_6'] };
  const RULE_KEYS = Object.keys(R);
  const AUD = (s, a) => `https://everyayah.com/data/Husary_Muallim_128kbps/${String(s).padStart(3, '0')}${String(a).padStart(3, '0')}.mp3`;
  const WBW = (s, a, w) => `https://audio.qurancdn.com/wbw/${String(s).padStart(3, '0')}_${String(a).padStart(3, '0')}_${String(w).padStart(3, '0')}.mp3`;
  const AR_DIG = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
  const e = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fr = n => n.toLocaleString('fr-FR');

  // ---------- préférences et suivi, sur l'appareil seulement
  const ST = (() => { try { return Object.assign({ fs: 30, off: false, hide: [], last: null, ok: {} }, JSON.parse(localStorage.getItem('lc.mushaf') || '{}')); } catch (x) { return { fs: 30, off: false, hide: [], last: null, ok: {} }; } })();
  const saveST = () => { try { localStorage.setItem('lc.mushaf', JSON.stringify(ST)); } catch (x) {} };

  // ---------- données (1,8 Mo, chargées à la première ouverture, puis gardées par le service worker)
  let loading = null;
  const load = () => window.MUSHAF ? Promise.resolve(window.MUSHAF) : loading || (loading = new Promise((ok, ko) => {
    const sc = document.createElement('script'); sc.src = 'data/mushaf.js'; sc.async = true;
    sc.onload = () => window.MUSHAF ? ok(window.MUSHAF) : ko(new Error('mushaf')); sc.onerror = () => { loading = null; ko(new Error('réseau')); };
    document.head.appendChild(sc);
  }));
  const access = s => s === 1 ? 'ok' : (typeof libAccess === 'function' ? libAccess('coran') : 'ok');
  const gate = why => typeof viewGate === 'function' && typeof subj === 'function' && subj('qr') ? viewGate(subj('qr'), why === 'signin' ? 'login' : 'enroll') : '';

  // ---------- rendu d'un verset : chaque mot (data-w, numéro du mot pour l'audio mot à mot), chaque règle dans sa couleur
  function ayahHTML(text, ann, w0) {
    const M = window.MUSHAF, map = new Int8Array(text.length).fill(-1);
    for (let k = 0; k < ann.length; k += 3) for (let i = ann[k + 1]; i < ann[k + 2] && i < text.length; i++) if (map[i] < 0) map[i] = ann[k];
    let out = '', pos = 0, wi = w0 || 0;
    text.split(' ').forEach(w => {
      const st = pos; let inner = '', run = '', cur = -2;
      const flush = () => { if (run) inner += cur >= 0 ? `<span class="tj tj-${M.r[cur]}" data-r="${M.r[cur]}">${run}</span>` : run; run = ''; };
      for (let i = st; i < st + w.length; i++) { if (map[i] !== cur) { flush(); cur = map[i]; } run += text[i]; }
      flush(); wi++;
      out += `<span class="w" data-w="${wi}">${inner}</span> `;
      pos = st + w.length + 1;
    });
    return out.trim();
  }
  const rulesOf = ann => { const c = {}; for (let k = 0; k < ann.length; k += 3) { const r = window.MUSHAF.r[ann[k]]; c[r] = (c[r] || 0) + 1; } return c; };
  // temps (ḥarakât) que demande le verset : chaque voyelle brève compte 1, chaque madd et chaque ghounna ajoutent leurs temps
  function harakat(text, ann) {
    let n = (text.match(/[ً-ِ]/g) || []).length;
    for (let k = 0; k < ann.length; k += 3) n += R[window.MUSHAF.r[ann[k]]][4];
    return Math.max(1, n);
  }

  // ---------- pages
  const legendChips = (cls) => FAM.map(([f, t]) => `<div class="tjfam"><span class="eyebrow">${e(t)}</span><div class="tjchips">${RULE_KEYS.filter(k => R[k][2] === f).map(k =>
    `<a class="tjchip ${cls || ''}" href="#mushaf~${k}" data-rule="${k}"><i class="sw tjc-${k}"></i>${e(R[k][0])}</a>`).join('')}</div></div>`).join('');
  function viewIndex() {
    const M = window.MUSHAF, okN = Object.keys(ST.ok).length, last = ST.last;
    const juz = M.j.map(([s, a], k) => `<a class="juz" href="#mushaf-${s}.${a}"><b>${k + 1}</b><small>${e(NAMES[s - 1])} ${a > 1 ? a : ''}</small></a>`).join('');
    const suras = M.s.map((x, i) => `<a class="sura" href="#mushaf-${i + 1}" data-q="${e((i + 1) + ' ' + NAMES[i] + ' ' + x.n).toLowerCase()}"><span class="sn">${i + 1}</span><span class="st"><b>${e(NAMES[i])}</b><small>${x.t === 'medinan' ? 'médinoise' : 'mecquoise'} · ${x.a.length} versets</small></span><span class="sa" lang="ar" dir="rtl">${e(x.n)}</span>${i === 0 ? '' : access(i + 1) === 'ok' ? '' : '<span class="lk" aria-label="Après inscription">🔒</span>'}</a>`).join('');
    return `${crumbs(['Lire le Coran pas à pas', 'espace-coran'], ['Le Mouss-haf en couleurs'])}
      <div class="mushaf-home">
        <header class="subject-head c-g"><span class="eyebrow">Lecture de Ḥafṣ ‘an ‘Âṣim</span><h1>📖 Le Mouss-haf en couleurs</h1>
          <p class="lead">Le Coran en entier, chaque règle du tajwîd dans sa couleur. Touchez une lettre colorée pour voir sa règle, touchez un mot pour l’entendre, écoutez chaque verset récité par cheikh al-Ḥouṣarî, puis récitez à votre tour : le site écoute et vérifie votre lecture.</p>
          <div class="actions">${last ? `<a class="btn" href="#mushaf-${last.s}.${last.a}">Reprendre : ${e(NAMES[last.s - 1])}, verset ${last.a}</a>` : `<a class="btn" href="#mushaf-1">Commencer par Al-Fâtiḥa</a>`}<a class="btn ghost" href="#mushaf~regles">Les règles et leurs couleurs</a></div>
          ${okN ? `<p class="meta">✓ ${fr(okN)} verset${okN > 1 ? 's' : ''} récité${okN > 1 ? 's' : ''} sans faute au micro (sur cet appareil).</p>` : ''}</header>
        <section class="tjlegend"><h2>Les couleurs</h2>${legendChips()}</section>
        <section><h2>Les trente juz’</h2><div class="juzs">${juz}</div></section>
        <section><h2>Les 114 sourates</h2><input type="search" class="sura-find" id="sura-find" placeholder="Chercher une sourate (nom ou numéro)" aria-label="Chercher une sourate"><div class="suras" id="suras">${suras}</div></section>
        <p class="meta credits">Texte coranique : <a href="https://tanzil.net" target="_blank" rel="noopener">Tanzil</a> (écriture ‘outhmânî, recopiée sans changement) · repérage des règles : <a href="https://github.com/cpfair/quran-tajweed" target="_blank" rel="noopener">quran-tajweed</a> (CC BY 4.0) · récitation : cheikh Maḥmoûd Khalîl al-Ḥouṣarî (lecture d’enseignement), diffusée par everyayah.com · mots seuls : Quran.com.</p>
      </div>`;
  }
  function viewRules() {
    return `${crumbs(['Lire le Coran pas à pas', 'espace-coran'], ['Le Mouss-haf en couleurs', 'mushaf'], ['Les règles et leurs couleurs'])}
      <div class="mushaf-rules"><h1>Les règles du tajwîd et leurs couleurs</h1>
      <p class="lead">Dans le Mouss-haf du Campus, chaque règle a sa couleur. Les familles se reconnaissent d’un coup d’œil : le gris pour ce qui ne se prononce pas, les couleurs chaudes pour les madd (plus la couleur est foncée, plus le madd est long), les verts et les bleus pour la ghounna, le bleu franc pour la qalqala, le violet pour les lettres sœurs et voisines.</p>
      ${FAM.map(([f, t, c]) => `<section><h2>${e(t)} <small>· ${e(c)}</small></h2>${RULE_KEYS.filter(k => R[k][2] === f).map(k => ruleCard(k, true)).join('')}</section>`).join('')}
      </div>`;
  }
  const ruleCard = (k, links) => { const x = R[k], L = x[5] && typeof subj === 'function' && subj('qr2') && subj('qr2').lessons.find(l => l.id === x[5]);
    return `<article class="rcard"><h3><i class="sw tjc-${k}"></i>${e(x[0])} <span class="ar" lang="ar" dir="rtl">${e(x[1])}</span></h3><p>${e(x[3])}</p>
      ${links ? `<p class="actions"><a class="btn small" href="#mushaf~${k}">Voir des exemples</a>${L ? `<a class="btn ghost small" href="#l-qr2.${L.id}">${e(L.title.replace(/^Leçon (\d+) : /, 'Leçon $1 · '))}</a>` : ''}</p>` : ''}</article>`; };
  function viewRule(k) {
    const M = window.MUSHAF, rid = M.r.indexOf(k), ex = [];
    for (let s = 78; s <= 114 && ex.length < 14; s++) M.s[s - 1].a.forEach(([t, an], i) => { if (ex.length < 14 && an.some((v, j) => j % 3 === 0 && v === rid) && !ex.some(x => x.s === s)) ex.push({ s, a: i + 1, t, an }); });
    if (ex.length < 6) for (let s = 2; s < 78 && ex.length < 10; s++) M.s[s - 1].a.forEach(([t, an], i) => { if (ex.length < 10 && an.some((v, j) => j % 3 === 0 && v === rid) && !ex.some(x => x.s === s)) ex.push({ s, a: i + 1, t, an }); });
    return `${crumbs(['Lire le Coran pas à pas', 'espace-coran'], ['Le Mouss-haf en couleurs', 'mushaf'], ['Les règles', 'mushaf~regles'], [R[k][0]])}
      <div class="mushaf-rule">${ruleCard(k, false)}
      <div class="actions">${R[k][5] ? `<a class="btn ghost small" href="#l-qr2.${R[k][5]}">La leçon de « Lire le Coran pas à pas 2 »</a>` : ''}<a class="btn ghost small" href="#mushaf~regles">Toutes les règles</a></div>
      <h2>Exemples dans le Mouss-haf</h2><p class="meta">Seule cette règle est colorée. Touchez un mot pour l’entendre, ou ouvrez le verset dans sa sourate.</p>
      <div class="mushaf focus focus-${k}" style="--mfs:${ST.fs}px">${ex.map(x => `<div class="ay ex" data-s="${x.s}" data-a="${x.a}"><p class="ayt" lang="ar" dir="rtl">${ayahHTML(x.t, x.an)}</p>
        <p class="ayref"><a href="#mushaf-${x.s}.${x.a}~${k}">${e(NAMES[x.s - 1])} (${x.s}), verset ${x.a} →</a></p></div>`).join('')}</div></div>`;
  }
  function viewSura(s, a0, focus) {
    const M = window.MUSHAF, S = M.s[s - 1], name = NAMES[s - 1];
    const hide = ST.hide.map(k => ' hide-' + k).join('');
    const head = `<header class="sura-head"><span class="eyebrow">Sourate ${s} · ${S.t === 'medinan' ? 'médinoise' : 'mecquoise'} · ${S.a.length} versets</span>
      <h1>${e(name)} <span class="ar" lang="ar" dir="rtl">سُورَةُ ${e(S.n.replace(/^سُورَةُ\s*/, ''))}</span></h1>
      <nav class="sura-nav">${s > 1 ? `<a href="#mushaf-${s - 1}">← ${e(NAMES[s - 2])}</a>` : '<span></span>'}<a href="#mushaf">Les sourates</a>${s < 114 ? `<a href="#mushaf-${s + 1}">${e(NAMES[s])} →</a>` : '<span></span>'}</nav></header>`;
    const tools = `<div class="mtools" role="toolbar" aria-label="Lecture">
      <button type="button" class="btn small" data-mplay="all">▶ Écouter la sourate</button>
      <button type="button" class="btn ghost small" data-mcol aria-pressed="${!ST.off}">🎨 Couleurs</button>
      <button type="button" class="btn ghost small" data-mrules aria-expanded="false">Règles</button>
      <span class="mfs"><button type="button" class="btn ghost small" data-mfs="-2" aria-label="Texte plus petit">A−</button><button type="button" class="btn ghost small" data-mfs="2" aria-label="Texte plus grand">A+</button></span></div>
      <div class="mrules" hidden><p class="meta">Touchez une règle pour l’afficher ou la cacher. ${focus ? `Seule la règle « ${e(R[focus][0])} » est colorée : <a href="#mushaf-${s}${a0 ? '.' + a0 : ''}">voir toutes les couleurs</a>.` : ''}</p>
      ${FAM.map(([f, t]) => `<div class="tjchips">${RULE_KEYS.filter(k => R[k][2] === f).map(k => `<button type="button" class="tjchip" data-tog="${k}" aria-pressed="${!ST.hide.includes(k)}"><i class="sw tjc-${k}"></i>${e(R[k][0])}</button>`).join('')}</div>`).join('')}
      <p><a href="#mushaf~regles">Les règles expliquées</a></p></div>`;
    const bas = S.b ? `<div class="basmala" data-s="1" data-a="1"><p class="ayt" lang="ar" dir="rtl">${ayahHTML(S.b, S.bt)}</p><button type="button" class="say-b" data-mplay="b" aria-label="Écouter la basmala">▶</button></div>`
      : s === 9 ? `<p class="meta nobas">At-Tawba commence sans la basmala : on la récite sans « bismi-llâh », en commençant par l’isti‘âdha si l’on débute la lecture ici.</p>` : '';
    const ays = S.a.map(([t, an], i) => { const a = i + 1, okd = ST.ok[s + ':' + a];
      return `<div class="ay${okd ? ' okd' : ''}" id="ay-${a}" data-s="${s}" data-a="${a}"><p class="ayt" lang="ar" dir="rtl">${ayahHTML(t, an)} <span class="an" aria-label="verset ${a}">۝${AR_DIG(a)}</span></p>
        <div class="aytools"><span class="ayno">${a}</span><button type="button" class="mb" data-mplay="${a}" aria-label="Écouter le verset ${a}">▶</button><button type="button" class="mb rec-b" data-mrec="${a}">🎤 Réciter</button>${okd ? '<span class="okmark" title="Récité sans faute">✓</span>' : ''}</div></div>`; }).join('');
    return `${crumbs(['Lire le Coran pas à pas', 'espace-coran'], ['Le Mouss-haf', 'mushaf'], [name])}
      <div class="mushaf-sura">${head}${tools}
      <div class="mushaf${ST.off ? ' tj-off' : ''}${hide}${focus ? ' focus focus-' + focus : ''}" id="mushaf-text" data-s="${s}" style="--mfs:${ST.fs}px">${bas}${ays}</div>
      <nav class="sura-nav foot">${s > 1 ? `<a class="btn ghost small" href="#mushaf-${s - 1}">← ${e(NAMES[s - 2])}</a>` : '<span></span>'}${s < 114 ? `<a class="btn small" href="#mushaf-${s + 1}">${e(NAMES[s])} →</a>` : ''}</nav></div>
      <div class="tjpop" id="tjpop" hidden role="dialog" aria-live="polite"></div>`;
  }

  // ---------- point d'entrée appelé par route() d'app.js
  const parse = h => { const m = /^mushaf(?:-(\d+)(?:\.(\d+))?)?(?:~([a-z_0-9]+))?$/.exec(h); if (!m) return null;
    return { s: m[1] ? Math.min(114, Math.max(1, +m[1])) : 0, a: m[2] ? +m[2] : 0, k: m[3] || '' }; };
  window.isMushafRoute = h => /^mushaf([-~]|$)/.test(h);
  window.viewMushaf = h => `<div id="mushaf-root" data-h="${e(h)}"><p class="meta loading-m">Chargement du Mouss-haf…</p></div>`;
  window.bindMushaf = h => {
    const root = document.getElementById('mushaf-root'), p = parse(h);
    if (!p) { root.innerHTML = viewIndexSafe(); return; }
    const need = p.s ? p.s : (p.k && p.k !== 'regles' ? 2 : 1), acc = access(need);
    if (acc !== 'ok') { root.innerHTML = `${gate(acc)}<p class="actions"><a class="btn ghost" href="#mushaf-1">Lire Al-Fâtiḥa</a><a class="btn ghost" href="#mushaf~regles">Les règles et leurs couleurs</a></p>`; return; }
    if (p.k === 'regles' && !p.s) { root.innerHTML = viewRules(); return; }
    load().then(() => {
      if (document.getElementById('mushaf-root') !== root) return;
      if (!p.s && !p.k) { root.innerHTML = viewIndex(); bindIndex(); }
      else if (!p.s && R[p.k]) { root.innerHTML = viewRule(p.k); }
      else if (p.s) { root.innerHTML = viewSura(p.s, p.a, R[p.k] ? p.k : ''); bindSura(p.s, p.a); }
      else root.innerHTML = viewIndex();
      if (typeof revealAll === 'function') revealAll();
      if (typeof window.navRetitle === 'function') window.navRetitle();
    }).catch(() => { root.innerHTML = '<div class="notice">Le Mouss-haf n’a pas pu être chargé : vérifiez votre connexion internet, puis rouvrez la page.</div>'; });
  };
  const viewIndexSafe = () => window.MUSHAF ? viewIndex() : '';
  function bindIndex() {
    const f = document.getElementById('sura-find'); if (!f) return;
    f.addEventListener('input', () => { const q = f.value.trim().toLowerCase(); document.querySelectorAll('#suras .sura').forEach(a => { a.hidden = q && !a.dataset.q.includes(q); }); });
  }
  function bindSura(s, a0) {
    const go = a0 && document.getElementById('ay-' + a0);
    if (go) setTimeout(() => { go.scrollIntoView({ block: 'center' }); go.classList.add('flash'); setTimeout(() => go.classList.remove('flash'), 2200); }, 80);
    ST.last = { s, a: a0 || 1 }; saveST();
    // la dernière position lue suit le défilement
    const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => { es.forEach(x => { if (x.isIntersecting) { ST.last = { s, a: +x.target.dataset.a }; } }); clearTimeout(bindSura.t); bindSura.t = setTimeout(saveST, 800); }, { rootMargin: '-45% 0px -50% 0px' }) : null;
    if (io) document.querySelectorAll('#mushaf-text .ay').forEach(x => io.observe(x));
  }

  // ---------- écoute : verset, sourate à la suite, mot seul (un lecteur propre au Mouss-haf)
  const au = new Audio(); au.preload = 'auto';
  const P = { s: 0, a: 0, all: false, b: false };
  function stopPlay() { try { au.pause(); } catch (x) {} P.all = false; P.b = false; document.querySelectorAll('.ay.cur, .basmala.cur').forEach(x => x.classList.remove('cur'));
    document.querySelectorAll('[data-mplay="all"]').forEach(b => b.textContent = '▶ Écouter la sourate'); document.querySelectorAll('.mb.playing').forEach(b => b.classList.remove('playing')); }
  function playAyah(s, a, all) {
    if (typeof stopVoice === 'function') try { stopVoice(); } catch (x) {}
    stopRec(true);
    document.querySelectorAll('.ay.cur, .basmala.cur').forEach(x => x.classList.remove('cur')); document.querySelectorAll('.mb.playing').forEach(b => b.classList.remove('playing'));
    P.s = s; P.a = a; P.all = !!all; P.b = a === 0;
    const el = a === 0 ? document.querySelector('.basmala') : document.getElementById('ay-' + a);
    if (el) { el.classList.add('cur'); const b = el.querySelector('[data-mplay]'); if (b) b.classList.add('playing'); if (all) el.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
    au.src = a === 0 ? AUD(1, 1) : AUD(s, a); const src0 = au.src; (window.lcWarm ? window.lcWarm() : Promise.resolve()).then(() => { if (au.src === src0) au.play().catch(() => {}); });
    if (all) document.querySelectorAll('[data-mplay="all"]').forEach(b => b.textContent = '■ Arrêter l’écoute');
  }
  au.addEventListener('ended', () => {
    if (P.w) { P.w = false; return; }
    const S = window.MUSHAF && window.MUSHAF.s[P.s - 1];
    if (P.all && S && P.a < S.a.length) { const n = P.a + 1; P.a = n; ST.last = { s: P.s, a: n }; saveST(); playAyah(P.s, n, true); return; }
    stopPlay();
  });
  function playWord(s, a, w, el) {
    if (typeof stopVoice === 'function') try { stopVoice(); } catch (x) {}
    stopPlay(); P.w = true; document.querySelectorAll('.w.on').forEach(x => x.classList.remove('on')); if (el) { el.classList.add('on'); setTimeout(() => el.classList.remove('on'), 1400); }
    au.src = WBW(s, a, w); const src0 = au.src; (window.lcWarm ? window.lcWarm() : Promise.resolve()).then(() => { if (au.src === src0) au.play().catch(() => {}); });
  }
  window.addEventListener('hashchange', () => { stopPlay(); stopRec(true); closePop(); if (SELF) try { SELF.mr.stop(); } catch (x) {} });

  // ---------- fiche d'une règle (lettre colorée touchée)
  function closePop() { const p = document.getElementById('tjpop'); if (p) p.hidden = true; }
  function showPop(k, w) {
    const p = document.getElementById('tjpop'); if (!p) return; const x = R[k];
    const ay = w && w.closest('.ay'), s = ay ? +ay.dataset.s : 0, a = ay ? +ay.dataset.a : 0, wn = w ? +w.dataset.w : 0;
    p.innerHTML = `<button type="button" class="tjpop-x" data-popx aria-label="Fermer">✕</button><h3><i class="sw tjc-${k}"></i>${e(x[0])} <span class="ar" lang="ar" dir="rtl">${e(x[1])}</span></h3><p>${e(x[3])}</p>
      <p class="actions">${s && a && wn ? `<button type="button" class="btn small" data-wplay="${s}.${a}.${wn}">▶ Le mot</button>` : ''}${x[5] ? `<a class="btn ghost small" href="#l-qr2.${x[5]}">La leçon</a>` : ''}<a class="btn ghost small" href="#mushaf~${k}">D’autres exemples</a></p>`;
    p.hidden = false;
  }

  // ---------- réciter un verset au micro
  const SRC = window.SpeechRecognition || window.webkitSpeechRecognition || null;
  // squelette des lettres : sans voyelles ni signes coraniques, alif et hamza ramenés à une seule forme et retirés,
  // pour comparer l'écriture du Mouss-haf (‘outhmânî) à l'écriture ordinaire que donne la reconnaissance vocale
  const skel = t => String(t).replace(/[ـً-ٰٟۖ-ۭ]/g, '').replace(/[ٱأإآا]/g, '').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/ء/g, '').replace(/[^ء-ي ]/g, '');
  // lettres isolées du début des sourates : la reconnaissance vocale les écrit souvent par leur nom (« ألف لام ميم »)
  const MUQ = new Set(['2:1', '3:1', '7:1', '10:1', '11:1', '12:1', '13:1', '14:1', '15:1', '19:1', '20:1', '26:1', '27:1', '28:1', '29:1', '30:1', '31:1', '32:1', '36:1', '38:1', '40:1', '41:1', '42:1', '42:2', '43:1', '44:1', '45:1', '46:1', '50:1', '68:1']);
  const LNAME = { 'الف': 'ا', 'ألف': 'ا', 'لام': 'ل', 'ميم': 'م', 'صاد': 'ص', 'را': 'ر', 'راء': 'ر', 'كاف': 'ك', 'ها': 'ه', 'هاء': 'ه', 'يا': 'ي', 'ياء': 'ي', 'عين': 'ع', 'طا': 'ط', 'طاء': 'ط', 'سين': 'س', 'حا': 'ح', 'حاء': 'ح', 'قاف': 'ق', 'نون': 'ن' };
  const letterNames = h => { let k = 0; return String(h).split(/\s+/).map(w => k++ < 8 && LNAME[w] ? LNAME[w] : w).join(' '); };
  function matchAr(words, heard, sa) {
    if (sa && MUQ.has(sa)) heard = letterNames(heard);
    const tc = [], tw = []; words.forEach((w, i) => { for (const c of skel(w)) { tc.push(c); tw.push(i); } });
    const hc = [...skel(heard).replace(/\s+/g, '')].slice(0, 2400), n = tc.length, m = hc.length;
    const ok = new Array(words.length).fill(false), hit = new Array(n).fill(-1);
    if (n && m) {
      const W = m + 1, L = new Uint16Array((n + 1) * W);
      for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i * W + j] = tc[i] === hc[j] ? L[(i + 1) * W + j + 1] + 1 : Math.max(L[(i + 1) * W + j], L[i * W + j + 1]);
      let i = 0, j = 0; while (i < n && j < m) { if (tc[i] === hc[j]) { hit[i] = j; i++; j++; } else if (L[(i + 1) * W + j] >= L[i * W + j + 1]) i++; else j++; }
    }
    words.forEach((w, k) => { const idx = tw.map((x, i) => x === k ? i : -1).filter(i => i >= 0); if (!idx.length) { ok[k] = true; return; }
      const got = idx.filter(i => hit[i] >= 0), need = idx.length <= 2 ? idx.length : Math.ceil(idx.length * 0.75);
      const span = got.length ? hit[got[got.length - 1]] - hit[got[0]] + 1 : 0;
      ok[k] = got.length >= need && span <= idx.length * 2 + 2; });
    return { ok, score: words.length ? ok.filter(Boolean).length / words.length : 0 };
  }
  let REC = null;   // récitation en cours
  function stopRec(silent) {
    if (!REC) return; const r = REC; REC = null; clearTimeout(r.auto);
    try { r.sr && r.sr.abort(); } catch (x) {}
    if (!silent && r.done) r.done();
  }
  function recPanel(ay) { let p = ay.querySelector('.rec'); if (!p) { p = document.createElement('div'); p.className = 'rec'; p.setAttribute('aria-live', 'polite'); ay.appendChild(p); } return p; }
  function startRec(ay) {
    stopPlay(); stopRec(true); if (typeof stopVoice === 'function') try { stopVoice(); } catch (x) {}
    const s = +ay.dataset.s, a = +ay.dataset.a, [text, ann] = window.MUSHAF.s[s - 1].a[a - 1], words = text.split(' ');
    const panel = recPanel(ay), wEls = [...ay.querySelectorAll('.ayt .w')];
    wEls.forEach(x => x.classList.remove('w-ok', 'w-no'));
    ay.classList.add('reciting');
    if (!SRC) {
      panel.innerHTML = `<p class="notice">Votre navigateur ne sait pas reconnaître la voix. Ouvrez le site dans <b>Chrome</b> (Android, ordinateur) ou <b>Safari</b> (iPhone, avec la dictée activée) pour faire vérifier votre récitation. En attendant, écoutez al-Ḥouṣarî ▶ puis récitez à voix haute.</p>`;
      return;
    }
    const r = { s, a, words, text, ann, heard: '', keep: '', t0: Date.now(), speech: 0, restarts: 0, stopped: false, langs: ['ar-SA', 'ar-EG', 'ar'] };
    REC = r;
    panel.innerHTML = `<div class="rec-live"><span class="rec-dot" aria-hidden="true"></span><b class="rec-st">Ouverture du micro…</b> <span class="rec-tip">Attendez « Je vous écoute », puis récitez le verset : les mots reconnus passent au vert.</span><button type="button" class="btn small" data-mstop>■ J’ai terminé</button></div><p class="meta rec-heard" dir="rtl" lang="ar"></p>`;
    const live = () => { const m = matchAr(words, r.heard, s + ':' + a); wEls.forEach((x, i) => x.classList.toggle('w-ok', m.ok[i]));
      const h = panel.querySelector('.rec-heard'); if (h) h.textContent = r.heard.trim();
      if (m.score >= 0.999 && !r.auto) r.auto = setTimeout(() => finish(), 1300); return m; };
    const finish = () => { if (REC !== r || r.stopped) return; r.stopped = true; if (r.sp0) { r.speech += Date.now() - r.sp0; r.sp0 = 0; } r.done = () => report(ay, r); stopRec(false); };
    r.finish = finish;
    // la reconnaissance vocale garde le micro pour elle seule (sur Android, un second accès au micro la rend sourde) ;
    // le temps récité se mesure par ses propres signaux : début et fin de parole, premier et dernier mot reconnus
    const startSR = () => {
      const sr = new SRC(); r.sr = sr; sr.lang = r.langs[0]; sr.continuous = true; sr.interimResults = true; sr.maxAlternatives = 1;
      sr.onaudiostart = () => { const b = panel.querySelector('.rec-st'); if (b) b.textContent = 'Je vous écoute…'; };
      sr.onspeechstart = () => { r.sp0 = Date.now(); };
      sr.onspeechend = () => { if (r.sp0) { r.speech += Date.now() - r.sp0; r.sp0 = 0; } };
      sr.onresult = ev => { let fin = '', inter = ''; for (let i = 0; i < ev.results.length; i++) { const t = ev.results[i][0].transcript; if (ev.results[i].isFinal) fin += ' ' + t; else inter += ' ' + t; }
        const now = Date.now(); if (!r.first) r.first = now; r.last = now;
        r.heard = (r.prev || '') + fin + ' ' + inter; r.keep = (r.prev || '') + fin; live(); };
      sr.onerror = ev => { r.err = ev.error;
        if (ev.error === 'language-not-supported' && r.langs.length > 1) { r.langs.shift(); r.relang = true; return; }
        if (['not-allowed', 'service-not-allowed', 'audio-capture', 'network', 'language-not-supported'].includes(ev.error)) { r.stopped = true; r.done = () => report(ay, r); stopRec(false); } };
      sr.onend = () => { if (REC !== r || r.stopped) return; if (r.sp0) { r.speech += Date.now() - r.sp0; r.sp0 = 0; } r.prev = r.keep || r.prev || '';
        if (r.relang) { r.relang = false; startSR(); return; }
        // sur Android, l'écoute s'arrête après un silence : elle reprend tant que l'élève n'a pas fini (2 minutes au plus)
        if (Date.now() - r.t0 < 120000 && r.restarts < 15) { r.restarts++; try { sr.start(); } catch (x) { finish(); } } else finish(); };
      try { sr.start(); } catch (x) { finish(); }
    };
    startSR();
  }
  // s'enregistrer pour se réécouter (sans reconnaissance de la voix : le micro est alors libre)
  let SELF = null;
  function selfRec(btn) {
    const ay = btn.closest('.ay');
    if (SELF) { const x = SELF; SELF = null; try { x.mr.stop(); } catch (er) {} return; }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder) { btn.textContent = 'Enregistrement impossible sur ce navigateur'; return; }
    stopPlay();
    navigator.mediaDevices.getUserMedia({ audio: true }).then(st => {
      const mr = new MediaRecorder(st), ch = []; SELF = { mr, st };
      mr.ondataavailable = ev => { if (ev.data && ev.data.size) ch.push(ev.data); };
      mr.onstop = () => { st.getTracks().forEach(t => t.stop()); SELF = null; if (ay._url) try { URL.revokeObjectURL(ay._url); } catch (er) {}
        ay._url = ch.length ? URL.createObjectURL(new Blob(ch, { type: mr.mimeType || 'audio/webm' })) : '';
        btn.textContent = '⏺ M’enregistrer à nouveau'; btn.classList.remove('listening');
        const pl = ay.querySelector('[data-myrec]'); if (pl) pl.hidden = !ay._url; };
      mr.start(); btn.textContent = '■ Arrêter l’enregistrement'; btn.classList.add('listening');
    }).catch(() => { btn.textContent = 'Le micro n’est pas autorisé'; });
  }
  function report(ay, r) {
    const panel = recPanel(ay), wEls = [...ay.querySelectorAll('.ayt .w')];
    ay.classList.remove('reciting');
    const ERR = { 'language-not-supported': 'La reconnaissance de la voix de cet appareil ne connaît pas l’arabe. Sur Android, ouvrez l’application Google › Paramètres › Voix › Langues et ajoutez l’arabe, puis réessayez.', 'not-allowed': 'Le micro n’est pas autorisé : autorisez-le pour ce site dans votre navigateur, puis réessayez.', 'service-not-allowed': 'La reconnaissance de la voix n’est pas autorisée sur cet appareil (sur iPhone, activez la dictée dans Réglages > Général > Clavier).', 'audio-capture': 'Aucun micro n’a été trouvé.', network: 'La reconnaissance de la voix a besoin d’Internet.' };
    if (r.err && ERR[r.err] && !(r.keep || r.heard || '').trim()) { panel.innerHTML = `<p class="notice">${ERR[r.err]}</p>`; return; }
    const heard = (r.heard || r.keep || '').trim();
    if (!heard) { panel.innerHTML = `<p class="notice">Je n’ai rien entendu${r.err === 'no-speech' ? ' (aucune parole détectée)' : ''}. Touchez 🎤 Réciter, attendez « Je vous écoute… », puis récitez d’une voix claire, le téléphone près de la bouche.</p>`; return; }
    const m = matchAr(r.words, heard, r.s + ':' + r.a), N = r.words.length, n = m.ok.filter(Boolean).length;
    wEls.forEach((x, i) => { x.classList.toggle('w-ok', m.ok[i]); x.classList.toggle('w-no', !m.ok[i]); });
    // temps récité : la durée de parole signalée par la reconnaissance vocale, sinon du premier au dernier mot reconnu
    const byRes = r.first && r.last ? (r.last - r.first) / 1000 + 0.8 : 0, voiced = r.speech > 600 ? Math.min(r.speech / 1000, byRes ? byRes + 2 : 1e9) : byRes;
    const H = harakat(r.text, r.ann), per = voiced > 0.6 ? voiced / H : 0;
    const rythme = !per ? null : per < 0.08 ? ['no', `trop rapide (environ ${per.toFixed(2).replace('.', ',')} s par temps) : à cette vitesse, les madd et les ghounna du verset ne peuvent pas avoir leurs temps. Reprenez plus posément, en tadwîr ou en taḥqîq.`]
      : per < 0.15 ? ['ok', `ḥadr, lecture rapide (environ ${per.toFixed(2).replace('.', ',')} s par temps) : gardez bien les temps des madd et des ghounna.`]
      : per < 0.22 ? ['ok', `tadwîr, lecture moyenne (environ ${per.toFixed(2).replace('.', ',')} s par temps).`] : ['ok', `taḥqîq, lecture posée (environ ${per.toFixed(2).replace('.', ',')} s par temps), celle de l’apprentissage.`];
    const words = n === N, fast = rythme && rythme[0] === 'no';
    const [cls, title] = words && !fast ? ['ok', 'Verset récité sans faute de mots'] : words ? ['mid', 'Les mots sont justes, mais le rythme est trop rapide'] : n / N >= 0.8 ? ['mid', 'Presque : reprenez les mots en rouge'] : ['no', 'À reprendre : écoutez le verset, puis récitez-le lentement'];
    if (words && !fast) { ST.ok[r.s + ':' + r.a] = 1; saveST(); ay.classList.add('okd'); const t = ay.querySelector('.aytools'); if (t && !t.querySelector('.okmark')) t.insertAdjacentHTML('beforeend', '<span class="okmark" title="Récité sans faute">✓</span>'); }
    const miss = r.words.filter((w, i) => !m.ok[i]);
    const rc = rulesOf(r.ann), rl = RULE_KEYS.filter(k => rc[k] && k !== 'silent');
    panel.innerHTML = `<div class="rec-res ${cls}"><p class="rp-v ${cls}"><b>${title}</b> <span class="meta">· ${n} / ${N} mots</span></p>
      <ul class="rec-list">
        <li><b>Les mots.</b> ${words ? 'Tous les mots du verset ont été reconnus, dans l’ordre.' : `À revoir : <span class="ar" lang="ar" dir="rtl">${miss.map(e).join(' · ')}</span> (en rouge dans le verset : oubliés, déplacés ou mal prononcés).`}</li>
        <li><b>Le rythme.</b> ${rythme ? rythme[1] + ' <span class="meta">(estimation)</span>' : 'non mesuré : récitez le verset en entier, sans vous arrêter longtemps.'} <span class="meta">Le verset demande environ ${H} temps.</span></li>
      </ul>
      ${rl.length ? `<details class="rec-tj" open><summary>Le tajwîd de ce verset, règle par règle</summary><p class="meta">Écoutez al-Ḥouṣarî, enregistrez-vous et réécoutez-vous, puis comparez ces endroits, colorés dans le verset. La reconnaissance de la voix vérifie les mots ; la justesse des sons (sorties des lettres, ghounna, qalqala, durée des madd) se contrôle à l’oreille, et avec votre enseignant.</p>
        <ul>${rl.map(k => `<li><i class="sw tjc-${k}"></i><b>${e(R[k][0])}</b> ×${rc[k]} : ${e(R[k][3])}</li>`).join('')}</ul></details>` : ''}
      <p class="actions"><button type="button" class="btn small" data-mplay="${r.a}">▶ al-Ḥouṣarî</button><button type="button" class="btn ghost small" data-mrec="${r.a}">🎤 Recommencer</button></p>
      <p class="actions self"><button type="button" class="btn ghost small" data-self>⏺ M’enregistrer pour me réécouter</button><button type="button" class="btn ghost small" data-myrec${ay._url ? '' : ' hidden'}>▶ Ma récitation</button></p>
      <p class="meta">J’ai entendu : « <span lang="ar" dir="rtl">${e(heard)}</span> »</p></div>`;
  }

  // ---------- événements
  document.addEventListener('click', ev => {
    const t = ev.target; if (!t.closest) return;
    if (!t.closest('#mushaf-root, .tjpop')) return;
    const px = t.closest('[data-popx]'); if (px) { closePop(); return; }
    const pl = t.closest('[data-mplay]');
    if (pl) { ev.preventDefault(); const v = pl.dataset.mplay, mt = document.getElementById('mushaf-text'); if (!mt) return; const s = +mt.dataset.s;
      if (v === 'all') { if (P.all) { stopPlay(); return; } const S = window.MUSHAF.s[s - 1]; const start = ST.last && ST.last.s === s ? ST.last.a : 1; playAyah(s, start === 1 && S.b ? 0 : start, true); return; }
      if (v === 'b') { playAyah(s, 0, false); return; }
      const a = +v; if (P.s === s && P.a === a && !au.paused && !P.w) { stopPlay(); return; } playAyah(s, a, false); return; }
    const rb = t.closest('[data-mrec]'); if (rb) { ev.preventDefault(); const ay = rb.closest('.ay'); if (REC && REC.a === +rb.dataset.mrec) { REC.finish(); return; } startRec(ay); return; }
    const sf = t.closest('[data-self]'); if (sf) { ev.preventDefault(); selfRec(sf); return; }
    const sb = t.closest('[data-mstop]'); if (sb) { ev.preventDefault(); if (REC) REC.finish(); return; }
    const my = t.closest('[data-myrec]'); if (my) { ev.preventDefault(); const ay = my.closest('.ay'); if (ay && ay._url) { stopPlay(); P.w = true; au.src = ay._url; au.play().catch(() => {}); } return; }
    const wp = t.closest('[data-wplay]'); if (wp) { ev.preventDefault(); const [s, a, w] = wp.dataset.wplay.split('.').map(Number); const el = document.querySelector(`.ay[data-s="${s}"][data-a="${a}"] .w[data-w="${w}"]`); playWord(s, a, w, el); return; }
    const col = t.closest('[data-mcol]'); if (col) { ST.off = !ST.off; saveST(); col.setAttribute('aria-pressed', String(!ST.off)); const mt = document.getElementById('mushaf-text'); if (mt) mt.classList.toggle('tj-off', ST.off); return; }
    const rbtn = t.closest('[data-mrules]'); if (rbtn) { const box = document.querySelector('.mrules'); if (box) { box.hidden = !box.hidden; rbtn.setAttribute('aria-expanded', String(!box.hidden)); } return; }
    const tg = t.closest('[data-tog]'); if (tg) { const k = tg.dataset.tog, i = ST.hide.indexOf(k); if (i >= 0) ST.hide.splice(i, 1); else ST.hide.push(k); saveST();
      tg.setAttribute('aria-pressed', String(i >= 0)); const mt = document.getElementById('mushaf-text'); if (mt) mt.classList.toggle('hide-' + k, i < 0); return; }
    const fs = t.closest('[data-mfs]'); if (fs) { ST.fs = Math.max(22, Math.min(48, ST.fs + +fs.dataset.mfs)); saveST(); document.querySelectorAll('.mushaf').forEach(x => x.style.setProperty('--mfs', ST.fs + 'px')); return; }
    if (t.closest('.ay.reciting')) return;
    const tj = t.closest('.tj'), w = t.closest('.w');
    const box = t.closest('.mushaf');
    if (tj && box && !box.classList.contains('tj-off') && !box.classList.contains('hide-' + tj.dataset.r) && !(box.classList.contains('focus') && !box.classList.contains('focus-' + tj.dataset.r))) { showPop(tj.dataset.r, w); return; }
    if (w) { const ay = w.closest('[data-s]'); if (ay && ay.dataset.a) playWord(+ay.dataset.s, +ay.dataset.a, +w.dataset.w, w); }
  });

  // ---------- dans les leçons de tajwîd et sur la page de l'espace Coran
  window.mushafLessonLinks = (s, l) => { if (!s || s.id !== 'qr2' || !LESSON_RULES[l.id]) return '';
    return `<section class="mushaf-link"><h2>Dans le Mouss-haf en couleurs</h2><p>Retrouvez cette règle dans tout le Coran, dans sa couleur, avec des exemples à écouter et à réciter.</p>
      <div class="tjchips">${LESSON_RULES[l.id].map(k => `<a class="tjchip" href="#mushaf~${k}"><i class="sw tjc-${k}"></i>${e(R[k][0])}</a>`).join('')}</div></section>`; };
  window.mushafCard = () => `<section class="mushaf-card"><div><span class="eyebrow">Lecture de Ḥafṣ ‘an ‘Âṣim</span><h2>📖 Le Mouss-haf en couleurs</h2>
      <p>Le Coran en entier, chaque règle du tajwîd dans sa couleur. Touchez une lettre colorée pour voir sa règle, écoutez chaque verset par cheikh al-Ḥouṣarî, puis récitez au micro : le site vérifie les mots et votre rythme.</p>
      <div class="tjchips mini">${['madd_2', 'madd_munfasil', 'madd_6', 'ghunnah', 'ikhfa', 'iqlab', 'qalqalah', 'hamzat_wasl'].map(k => `<span class="tjchip"><i class="sw tjc-${k}"></i>${e(R[k][0])}</span>`).join('')}</div>
      <p class="actions"><a class="btn" href="#mushaf">Ouvrir le Mouss-haf</a><a class="btn ghost" href="#mushaf~regles">Les règles et leurs couleurs</a></p></div>
      <p class="ar-sample" lang="ar" dir="rtl" aria-hidden="true"><span class="tjc-hamzat_wasl">ٱ</span>ل<span class="tjc-madd_2">ْ</span>حَمْدُ لِلَّهِ رَبِّ <span class="tjc-hamzat_wasl">ٱ</span>لْعَ<span class="tjc-madd_2">ٰ</span>لَمِ<span class="tjc-madd_246">ي</span>نَ</p></section>`;
  window.lcMushaf = { load, matchAr, skel, harakat, rules: R };
})();
