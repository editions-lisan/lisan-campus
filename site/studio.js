// ===== Lisân Campus · Studio d'enregistrement de l'espace Arabe (compte d'administration seulement)
// Chaque texte arabe que le site fait entendre (syllabes, nom et mot des lettres, vocabulaire, répliques, textes, cartes) est
// enregistré par une vraie voix, une prise par texte, rangée par l'empreinte du texte (la même que celle des fichiers audio/),
// dans Firestore sous maitre/studio-arabe (lecture et écriture réservées à isAdmin()). « Préparer pour Claude » télécharge les
// prises d'un niveau ; outils/audio/studio.py les nettoie (silences, volume), les range dans audio/arabe/<empreinte>.mp3 et les
// déclare dans data/audio.js : le site les joue alors partout où ce texte est écouté, à la place de la voix du téléphone.
// Pages : #studio (niveau 0), #studio~a1, #studio~a2, #studio~a3 ; « ~tout » à la fin montre aussi les textes déjà enregistrés.
(function () {
  const LV = [['a0', 'Arabe 0'], ['a1', 'Arabe 1'], ['a2', 'Arabe 2'], ['a3', 'Arabe 3'], ['nk1', 'N’ko 1'], ['nk2', 'N’ko 2']];   // nk1 : les mots de l'espace N’ko (dioula) ; nk2 : le N’ko des livres
  const MAX = 12;                              // secondes au plus par prise
  let IDX = null, loading = null, err = '', msg = '', tries = 0;
  let rec = null;                              // prise en cours : { h, mr, chunks, t0, timer, stream }
  let stream = null, lastUrl = null, autoplay = true;
  try { autoplay = localStorage.getItem('lc.studio.auto') !== '0'; } catch (e) {}
  const adm = () => typeof libAdmin === 'function' && libAdmin();
  const A = () => (typeof AUTH === 'function' ? AUTH() : null);
  const is = h => h === 'studio' || /^studio~(a[0-3]|nk[12])(~tout)?$/.test(h);
  const ar = s => /[؀-ۿ]/.test(s), nk = s => /[߀-߿]/.test(s);
  const NK = lv => lv === 'nk1' || lv === 'nk2';
  // ce qu'il faut dire, en lettres latines, avec une aide pour les sons que l'écriture française note autrement
  const AIDE = { e: 'é (bouche presque fermée)', 'ɛ': 'è (bouche ouverte)', o: 'o fermé, comme « eau »', 'ɔ': 'o ouvert, comme « or »', u: 'ou', ja: 'dja', ca: 'tcha', 'ɲa': 'gna', gba: 'gba (un seul son, lèvres fermées)', rra: 'rra (r roulé appuyé)', ra: 'ra (r roulé léger)', n: 'n seul, sans voyelle', an: 'an (nasal)', kan: 'kan (nasal)', sen: 'sen (nasal, comme « sin »)' };
  const dire = x => { const k = x.lat.toLowerCase(); const a = AIDE[k]; return `<span class="st-dire">À dire : <b>${esc(x.lat)}</b>${a ? ` <span class="meta">— ${esc(a)}</span>` : ''}${x.lat.length > 3 && /[\u0300-\u030C]/.test(x.lat.normalize('NFD')) ? ' <span class="meta">— avec les tons : á haut, à bas, â descendant</span>' : ''}</span>`; };

  // les textes de chaque niveau, dans l'ordre des leçons, sans doublon (une empreinte = un enregistrement)
  function items(lv) {
    if (NK(lv)) { const s = SUBJECTS.find(x => x.id === (lv === 'nk2' ? 'nko2' : 'nko1')); if (!s) return []; const out = [], seen = new Set();
      s.lessons.forEach(l => (l.body || []).forEach(b => (b.nkw || []).forEach(([n, lat, fr]) => { n = String(n || '').trim(); if (!n || !nk(n)) return; const h = audioHash(n); if (seen.has(h)) return; seen.add(h);
        out.push({ h, t: n, fr: fr || '', lat: lat || '', kind: [...n].length <= 3 ? 'Lettre ou syllabe' : 'Mot', lesson: l.title, nk: 1 }); })));
      return out; }
    const s = SUBJECTS.find(x => x.id === lv); if (!s) return [];
    const out = [], seen = new Set();
    const add = (t, fr, kind, lesson) => { t = String(t || '').trim(); if (!t || !ar(t)) return; const h = audioHash(t); if (seen.has(h)) return; seen.add(h); out.push({ h, t, fr: fr || '', kind, lesson }); };
    s.lessons.forEach(l => (l.body || []).forEach(b => {
      if (b.syl) b.syl.forEach(([a, fr]) => add(a, fr, 'Syllabe', l.title));
      if (b.letters) b.letters.forEach(x => { add(x.name_ar, 'nom de la lettre ' + x.name, 'Lettre', l.title); if (x.word) add(x.word.ar, x.word.fr, 'Mot', l.title); });
      if (b.vocab) b.vocab.forEach(([, a, fr]) => add(a, fr, 'Mot', l.title));
      if (b.dialog) b.dialog.lines.forEach(([who, , a, fr]) => add(a, fr, 'Réplique · ' + who, l.title));
      if (b.texte) b.texte.lines.forEach(a => add(a, '', 'Texte', l.title));
    }));
    (s.cards || []).forEach(c => add(arOnly(c[0]), plain(c[1]), 'Carte', 'Cartes de révision'));
    return out;
  }
  function load() {
    if (loading) return loading;
    const a = A(), ready = a && a.adminStudioIndex && (!a.user || a.user());
    if (!ready) { setTimeout(() => { if (!IDX && is(location.hash.slice(1))) route(); }, 900); return Promise.resolve(null); }   // connexion pas encore prête
    loading = a.adminStudioIndex().then(x => { IDX = x; err = ''; tries = 0; return x; })
      .catch(e => { err = /permission/i.test((e && (e.code || e.message)) || '') ? 'rules' : 'net';
        if (err === 'net' && tries++ < 6) setTimeout(() => { if (!IDX && is(location.hash.slice(1))) { err = ''; route(); } }, 2500);   // réseau lent ou connexion en cours : nouvel essai
        return null; })
      .then(x => { loading = null; return x; });
    return loading;
  }
  const lock = () => `${crumbs(['Studio'])}<div class="gate"><span class="sp-icon" aria-hidden="true">🔐</span><h1>Espace réservé</h1><p class="lead">Le studio d’enregistrement est réservé au compte d’administration.</p></div>`;

  function view(h) {
    if (!adm()) return lock();
    const m = h.match(/^studio~(a[0-3]|nk[12])(~tout)?$/), lv = m ? m[1] : 'a0', all = !!(m && m[2]);
    if (!IDX && !loading && !err) load().then(() => { if (is(location.hash.slice(1))) route(); });
    const L = items(lv), done = L.filter(x => IDX && IDX[x.h]).length, pct = L.length ? Math.round(100 * done / L.length) : 0;
    const tabs = `<nav class="lib-tabs st-tabs" aria-label="Niveaux">${LV.map(([id, t]) => { const n = items(id), d = n.filter(x => IDX && IDX[x.h]).length;
      return `<a href="#studio~${id}${all ? '~tout' : ''}" class="${id === lv ? 'on' : ''}"${id === lv ? ' aria-current="page"' : ''}>${t} <small>${d}/${n.length}</small></a>`; }).join('')}</nav>`;
    const list = L.filter(x => all || !(IDX && IDX[x.h]));
    let cur = '';
    const rows = list.map(x => { const g = x.lesson !== cur ? (cur = x.lesson, `<h3 class="st-les">${esc(x.lesson)}</h3>`) : '', ok = IDX && IDX[x.h];
      return `${g}<div class="st-row${ok ? ' ok' : ''}" data-st="${x.h}">
        <div class="st-txt">${x.nk ? `<span class="nko" lang="nqo" dir="rtl">${esc(x.t)}</span>${dire(x)}` : `<span class="ara" lang="ar" dir="rtl">${esc(x.t)}</span>`}<small>${esc(x.kind)}${x.fr ? ' · ' + md(x.fr) : ''}</small></div>
        <div class="st-act"><span class="st-state" aria-live="polite">${ok ? `✓ ${(+ok.d || 0).toFixed(1)} s` : ''}</span>
          <button type="button" class="btn small st-rec" data-st-rec="${x.h}">🎙️ ${ok ? 'Refaire' : 'Enregistrer'}</button>
          ${ok ? `<button type="button" class="btn ghost small" data-st-play="${x.h}">▶ Écouter</button>` : ''}</div></div>`; }).join('');
    return `${crumbs(['Administration', 'admin'], ['Studio arabe'])}
      <header class="st-head"><span class="eyebrow">Administration · enregistrement des voix</span><h1>🎙️ Studio · ${NK(lv) ? 'Écrire mon dioula en N’ko' : 'Apprendre l’arabe'}</h1>
        <p class="lead">${NK(lv) ? 'Chaque lettre, syllabe et mot de l’espace N’ko, dit par un locuteur du dioula : les élèves entendront le son et le ton exacts de ce qui est écrit.' : 'Chaque mot, syllabe et réplique de l’espace Arabe, enregistré par une vraie voix : les élèves entendront exactement la bonne prononciation.'}</p>
        <div class="bar"><i style="width:${pct}%"></i></div><p class="meta">${LV.find(x => x[0] === lv)[1]} : ${done} / ${L.length} textes enregistrés</p>
        <details class="st-tips"><summary>Conseils pour une prise parfaite</summary><ul>
          <li>Pièce calme, sans ventilateur ni télévision ; téléphone à 20 cm de la bouche, toujours à la même distance.</li>
          <li>Touchez 🎙️, attendez « Parlez », dites le texte <b>une seule fois</b>, posément, avec toutes ses voyelles, puis touchez ■.</li>
          <li>Prononcez exactement ce qui est écrit (tanwîn, chadda, voyelles longues) ; les silences du début et de la fin sont retirés ensuite.</li>
          ${NK(lv) ? '<li>N’ko : inutile de savoir lire le N’ko ; dites ce qui est indiqué après <b>« À dire »</b>, en lettres latines : une voyelle seule (a, é, è…), une consonne par son nom (ba, pa, ta…), un mot avec <b>exactement les tons</b> indiqués (á haut, à bas, â descendant).</li>' : '<li>Une lettre seule (carte « ا », « ب »…) : dites son <b>nom</b> (alif, bâ’…), comme le maître la présente.</li>'}
          <li>Une prise ne vous plaît pas : touchez « Refaire », la nouvelle remplace l’ancienne.</li></ul></details>
        <div class="actions"><label class="st-auto"><input type="checkbox" data-st-auto${autoplay ? ' checked' : ''}> Réécouter chaque prise juste après</label>
          <a class="btn ghost small" href="#studio~${lv}${all ? '' : '~tout'}">${all ? 'Voir seulement ce qui reste' : 'Voir aussi les textes enregistrés'}</a>
          <button type="button" class="btn ghost small" data-st-export="${lv}"${done ? '' : ' disabled'}>📦 Préparer pour Claude (${done})</button></div>
        <p class="meta st-msg" aria-live="polite">${esc(msg || (err === 'rules' ? 'Accès refusé : publiez les règles Firebase depuis la page Administration.' : err === 'net' ? 'Connexion impossible pour l’instant : réessayez.' : !IDX ? 'Chargement des enregistrements…' : ''))}</p></header>
      ${tabs}<section class="st-list">${rows || `<p class="lead">✓ Tout le ${LV.find(x => x[0] === lv)[1].toLowerCase()} est enregistré.</p>`}</section>`;
  }

  const say = t => { msg = t; const el = document.querySelector('.st-msg'); if (el) el.textContent = t; };
  async function mic() {
    if (stream && stream.active) return stream;
    stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: true, autoGainControl: true, channelCount: 1 } });
    return stream;
  }
  function stopMic() { if (stream) { stream.getTracks().forEach(t => t.stop()); stream = null; } }
  const mimeOf = () => ['audio/webm;codecs=opus', 'audio/mp4', 'audio/webm', 'audio/ogg;codecs=opus'].find(m => window.MediaRecorder && MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(m)) || '';
  function row(h) { return document.querySelector(`.st-row[data-st="${h}"]`); }
  function setState(h, t, cls) { const r = row(h); if (!r) return; const s = r.querySelector('.st-state'); if (s) s.textContent = t; r.classList.toggle('live', cls === 'live'); }

  async function start(h) {
    if (rec) { const same = rec.h === h; stop(); if (same) return; }
    if (!window.MediaRecorder) { say('Ce navigateur ne sait pas enregistrer : utilisez Chrome à jour.'); return; }
    const text = (items(curLevel()).find(x => x.h === h) || {}).t; if (!text) return;
    let s; try { s = await mic(); } catch (e) { say('Micro refusé : autorisez le micro pour ce site, puis réessayez.'); return; }
    const mt = mimeOf(), mr = new MediaRecorder(s, mt ? { mimeType: mt, audioBitsPerSecond: 96000 } : { audioBitsPerSecond: 96000 });
    rec = { h, text, mr, chunks: [], t0: performance.now(), timer: null };
    mr.ondataavailable = e => { if (e.data && e.data.size) rec && rec.mr === mr && rec.chunks.push(e.data); };
    mr.onstop = () => finish(mr);
    mr.start();
    const b = row(h) && row(h).querySelector('.st-rec'); if (b) { b.textContent = '■ Arrêter'; b.classList.add('rec'); }
    setState(h, '…', 'live');
    setTimeout(() => { if (rec && rec.mr === mr) setState(h, '● Parlez', 'live'); }, 300);   // la prise a déjà commencé : rien n'est coupé
    rec.timer = setTimeout(() => { if (rec && rec.mr === mr) stop(); }, MAX * 1000);
  }
  function stop() { if (!rec) return; clearTimeout(rec.timer); try { rec.mr.state !== 'inactive' && rec.mr.stop(); } catch (e) {} }
  async function finish(mr) {
    const r = rec; if (!r || r.mr !== mr) return; rec = null;
    const d = (performance.now() - r.t0) / 1000, blob = new Blob(r.chunks, { type: mr.mimeType || 'audio/webm' });
    const b = row(r.h) && row(r.h).querySelector('.st-rec'); if (b) { b.textContent = '🎙️ Refaire'; b.classList.remove('rec'); }
    if (d < 0.6 || blob.size < 1500) { setState(r.h, 'Trop court : recommencez', ''); return; }
    setState(r.h, 'Envoi…', '');
    try {
      const u8 = new Uint8Array(await blob.arrayBuffer());
      await A().adminStudioPut(r.h, u8, blob.type, Math.round(d * 10) / 10, r.text);
      IDX = IDX || {}; IDX[r.h] = { d: Math.round(d * 10) / 10, at: new Date().toISOString() };
      const el = row(r.h); if (el) { el.classList.add('ok'); const act = el.querySelector('.st-act');
        if (act && !act.querySelector('[data-st-play]')) act.insertAdjacentHTML('beforeend', `<button type="button" class="btn ghost small" data-st-play="${r.h}">▶ Écouter</button>`); }
      setState(r.h, `✓ ${d.toFixed(1)} s`, '');
      if (autoplay) playBlob(blob);
      const nx = el && [...document.querySelectorAll('.st-row')].slice([...document.querySelectorAll('.st-row')].indexOf(el) + 1).find(x => !x.classList.contains('ok'));
      if (nx) { nx.classList.add('next'); setTimeout(() => nx.scrollIntoView({ block: 'center', behavior: 'smooth' }), 400); document.querySelectorAll('.st-row.next').forEach(x => x !== nx && x.classList.remove('next')); }
      updateHead();
    } catch (e) { setState(r.h, 'Envoi impossible : réessayez', ''); say(/permission/i.test((e && (e.code || e.message)) || '') ? 'Envoi refusé : publiez les règles Firebase depuis la page Administration.' : 'Envoi impossible pour l’instant (connexion).'); }
  }
  function updateHead() {
    const lv = curLevel(), L = items(lv), done = L.filter(x => IDX && IDX[x.h]).length;
    const bar = document.querySelector('.st-head .bar i'); if (bar) bar.style.width = (L.length ? Math.round(100 * done / L.length) : 0) + '%';
    const m = document.querySelector('.st-head .bar + .meta'); if (m) m.textContent = `${LV.find(x => x[0] === lv)[1]} : ${done} / ${L.length} textes enregistrés`;
    const ex = document.querySelector('[data-st-export]'); if (ex) { ex.disabled = !done; ex.textContent = `📦 Préparer pour Claude (${done})`; }
  }
  const curLevel = () => { const m = location.hash.match(/^#studio~(a[0-3])/); return m ? m[1] : 'a0'; };
  function playBlob(blob) {
    if (lastUrl) try { URL.revokeObjectURL(lastUrl); } catch (e) {}
    lastUrl = URL.createObjectURL(blob); const a = new Audio(lastUrl); a.play().catch(() => {});
  }
  async function play(h) {
    try { const c = await A().adminStudioGet(h); if (!c) { say('Prise introuvable.'); return; } playBlob(new Blob([c.u8], { type: c.m })); }
    catch (e) { say('Lecture impossible pour l’instant (connexion).'); }
  }
  // lot pour Claude : les prises du niveau, en base64, avec leur texte (aucune donnée d'élève)
  async function exportLevel(lv) {
    const L = items(lv).filter(x => IDX && IDX[x.h]); if (!L.length) return;
    const out = { format: 'lisan-studio-arabe', v: 1, espace: NK(lv) ? 'nko' : 'arabe', niveau: lv, date: new Date().toISOString(), items: [] };
    for (let i = 0; i < L.length; i++) {
      say(`Préparation : ${i + 1} / ${L.length}…`);
      const c = await A().adminStudioGet(L[i].h); if (!c) continue;
      let bin = ''; const u = c.u8; for (let k = 0; k < u.length; k += 0x8000) bin += String.fromCharCode.apply(null, u.subarray(k, k + 0x8000));
      out.items.push({ h: L[i].h, t: L[i].t, kind: L[i].kind, m: c.m, d: c.d, b64: btoa(bin) });
    }
    const blob = new Blob([JSON.stringify(out)], { type: 'application/json' }), a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = `studio-${NK(lv) ? 'nko' : 'arabe'}-${lv}-${new Date().toISOString().slice(0, 10)}.json`; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    say(`Fichier prêt : ${out.items.length} prises. Envoyez-le à Claude dans la conversation.`);
  }
  function bind() {}
  document.addEventListener('click', e => {
    const r = e.target.closest('[data-st-rec]'); if (r) { e.preventDefault(); start(r.dataset.stRec); return; }
    const p = e.target.closest('[data-st-play]'); if (p) { e.preventDefault(); play(p.dataset.stPlay); return; }
    const x = e.target.closest('[data-st-export]'); if (x) { e.preventDefault(); x.disabled = true; exportLevel(x.dataset.stExport).catch(() => say('Préparation impossible pour l’instant (connexion).')).then(() => { x.disabled = false; }); }
  });
  document.addEventListener('change', e => { const c = e.target.closest('[data-st-auto]'); if (c) { autoplay = c.checked; try { localStorage.setItem('lc.studio.auto', autoplay ? '1' : '0'); } catch (x) {} } });
  window.addEventListener('hashchange', () => { if (!is(location.hash.slice(1))) { stop(); stopMic(); msg = ''; } });
  window.lcStudio = { is, view, bind, items };
})();
