// ===== Lisân Campus · suggestions vocales
// « 🎙️ Dire ma suggestion » (fin de leçon, shadowing, boîte à idées) : l'élève connecté choisit le genre de remarque
// (prononciation, erreur dans le cours, passage pas clair, idée), indique le mot ou le passage, s'enregistre (60 s au plus)
// et envoie. Le lieu (parcours et leçon), l'adresse de la page et le passage sélectionné ou en cours d'écoute sont joints.
// L'enregistrement (audio compressé, en texte base64) est rangé dans Firestore, collection « prononciations » (règles v10 :
// création par l'élève connecté, lecture par l'administrateur seul) ; il s'écoute dans l'onglet « Suggestions vocales » de #admin,
// où l'administrateur valide une prononciation (lexique en ligne, appliqué aussitôt) ou une correction à faire.
(function () {
  const MAX = 60;                                     // secondes
  const CATS = [['pron', '🗣️', 'Prononciation'], ['erreur', '⚠️', 'Erreur dans le cours'], ['flou', '🤔', 'Passage pas clair'], ['idee', '💡', 'Idée']];
  const LBL = { pron: ['Mot ou passage mal prononcé', 'Ex. : Yopougon, Mr. Gnagne, ‘Urf', 'Ex. : la voix dit « Yo-pou-gone », on dit « Yo-pou-gon ».', 'Dites le mot correctement'],
    erreur: ['Où est l’erreur ? <small>(mot, phrase, article…)</small>', 'Ex. : article 12, 2e paragraphe', 'Ex. : l’article cité a été modifié en 2025.', 'Expliquez l’erreur'],
    flou: ['Passage concerné', 'Ex. : la définition du domicile', 'Ex. : je ne comprends pas la différence entre…', 'Dites ce qui n’est pas clair'],
    idee: ['À propos de <small>(facultatif)</small>', 'Ex. : une leçon, une fonction du site', 'Ex. : ajouter des exercices sur…', 'Racontez votre idée'] };
  // passage en cours : texte sélectionné, sinon passage surligné par l'écoute
  const passage = () => { const sel = String(window.getSelection ? window.getSelection() : '').trim(); if (sel) return sel.slice(0, 300);
    const sp = document.querySelector('.speaking'); return sp ? sp.textContent.replace(/\s+/g, ' ').trim().slice(0, 300) : ''; };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let st = null;                                      // enregistrement en cours : { mr, stream, chunks, t0, timer, blob, url, mime }
  const mimeOk = () => { if (!window.MediaRecorder) return '';
    for (const m of ['audio/webm;codecs=opus', 'audio/ogg;codecs=opus', 'audio/mp4', 'audio/webm']) if (MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(m)) return m; return ''; };

  function panel(ctx, cat, ext) {
    const A = typeof AUTH === 'function' ? AUTH() : null, u = A && A.user(), L = LBL[cat];
    const body = !A ? '<p class="notice">Cette fonction demande la connexion au site.</p>'
      : !u ? `<p>Pour envoyer une suggestion vocale, connectez-vous d’abord : elle est envoyée avec votre nom, pour que l’on puisse vous prévenir quand elle aura été prise en compte.</p><div class="actions"><button type="button" class="btn" data-auth="signin">Se connecter avec Google</button></div>`
      : !mimeOk() || !navigator.mediaDevices ? '<p class="notice">Votre navigateur ne sait pas enregistrer le son. Utilisez Chrome (Android, ordinateur) ou Safari (iPhone) à jour.</p>'
      : `<div class="pr-cats" role="radiogroup" aria-label="Genre de suggestion">${CATS.map(([k, i, t]) => `<button type="button" class="chip" role="radio" data-prcat="${k}" aria-checked="${k === cat}" aria-pressed="${k === cat}">${i} ${t}</button>`).join('')}</div>
        <label class="pr-f"><span id="pr-l1">${L[0]}</span><input type="text" id="pr-mot" maxlength="200" value="${esc(cat === 'pron' ? ext.slice(0, 200) : '')}" placeholder="${esc(L[1])}"></label>
        ${ext ? `<p class="meta pr-ext">Passage joint : « ${esc(ext.length > 160 ? ext.slice(0, 160) + '…' : ext)} »</p>` : ''}
        <label class="pr-f"><span>Précision écrite <small>(facultatif)</small></span><textarea id="pr-note" maxlength="600" rows="2" placeholder="${esc(L[2])}"></textarea></label>
        <div class="pr-rec"><button type="button" class="btn" data-prrec="1">🎙️ M’enregistrer</button><span class="pr-time" id="pr-time" aria-live="polite"><span id="pr-l2">${L[3]}</span> · ${MAX} s au plus</span></div>
        <div id="pr-play"></div>
        <div class="actions"><button type="button" class="btn" data-prsend="1" disabled>Envoyer la suggestion</button><button type="button" class="btn ghost" data-prclose="1">Annuler</button></div>
        <p class="meta" id="pr-msg" aria-live="polite"></p>`;
    return `<div class="pr-back" data-prclose="1"></div><section class="pr-box" role="dialog" aria-modal="true" aria-labelledby="pr-h"><button type="button" class="pr-x" data-prclose="1" aria-label="Fermer">×</button>
      <h2 id="pr-h">🎙️ Dire ma suggestion</h2>${ctx ? `<p class="meta">${esc(ctx)}</p>` : ''}${body}
      <p class="meta pr-priv">Votre enregistrement n’est écouté que par l’équipe de Lisân Campus, pour améliorer le site, puis il est supprimé. <a href="#confidentialite">Confidentialité</a></p></section>`;
  }
  function open(ctx, route, cat) {
    const ext = passage(); close(); cat = LBL[cat] ? cat : 'pron';
    const d = document.createElement('div'); d.id = 'pr-modal'; d.dataset.ctx = ctx || ''; d.dataset.route = route || location.hash.slice(1); d.dataset.cat = cat; d.dataset.ext = ext;
    d.innerHTML = panel(ctx, cat, ext); document.body.appendChild(d); const f = d.querySelector('#pr-mot, button'); if (f) f.focus();
  }
  function setCat(k) {
    const d = document.getElementById('pr-modal'); if (!d || !LBL[k]) return; d.dataset.cat = k; const L = LBL[k];
    d.querySelectorAll('[data-prcat]').forEach(b => { const on = b.dataset.prcat === k; b.setAttribute('aria-checked', on); b.setAttribute('aria-pressed', on); });
    document.getElementById('pr-l1').innerHTML = L[0]; document.getElementById('pr-mot').placeholder = L[1]; document.getElementById('pr-note').placeholder = L[2];
    const l2 = document.getElementById('pr-l2'); if (l2) l2.textContent = L[3];
  }
  function stopRec() { if (st && st.mr && st.mr.state !== 'inactive') try { st.mr.stop(); } catch (e) {} }
  function close() { stopRec(); if (st && st.stream) st.stream.getTracks().forEach(t => t.stop()); if (st && st.url) URL.revokeObjectURL(st.url); st = null; const d = document.getElementById('pr-modal'); if (d) d.remove(); }

  async function rec(btn) {
    const msg = document.getElementById('pr-msg'), tm = document.getElementById('pr-time');
    if (st && st.mr && st.mr.state === 'recording') { stopRec(); return; }
    try { if (typeof stopAudio === 'function') stopAudio(); if (window.speechSynthesis) speechSynthesis.cancel(); } catch (e) {}
    let stream; try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); }
    catch (e) { msg.textContent = 'Le micro n’est pas autorisé : autorisez-le pour ce site dans votre navigateur, puis réessayez.'; return; }
    if (st && st.url) URL.revokeObjectURL(st.url);
    const mime = mimeOk(), mr = new MediaRecorder(stream, { mimeType: mime, audioBitsPerSecond: 32000 });
    st = { mr, stream, chunks: [], t0: Date.now(), mime };
    mr.ondataavailable = e => { if (e.data && e.data.size) st.chunks.push(e.data); };
    mr.onstop = () => { clearInterval(st.timer); stream.getTracks().forEach(t => t.stop());
      st.dur = Math.min(MAX, Math.round((Date.now() - st.t0) / 100) / 10); st.blob = new Blob(st.chunks, { type: mime.split(';')[0] }); st.url = URL.createObjectURL(st.blob);
      btn.textContent = '🎙️ Recommencer'; btn.classList.remove('listening'); tm.textContent = `${st.dur} s enregistrées`;
      document.getElementById('pr-play').innerHTML = `<audio controls src="${st.url}"></audio>`;
      document.querySelector('[data-prsend]').disabled = st.dur < 0.5; };
    mr.start(250); btn.textContent = '■ Arrêter'; btn.classList.add('listening'); msg.textContent = '';
    st.timer = setInterval(() => { const s = Math.round((Date.now() - st.t0) / 1000); tm.textContent = `● ${s} s / ${MAX} s`; if (s >= MAX) stopRec(); }, 250);
  }
  const toDataUrl = b => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(b); });
  async function send(btn) {
    const d = document.getElementById('pr-modal'), msg = document.getElementById('pr-msg'), mot = document.getElementById('pr-mot').value.trim(), cat = d.dataset.cat;
    if (!mot && cat === 'pron') { msg.textContent = 'Indiquez le mot ou le passage concerné.'; document.getElementById('pr-mot').focus(); return; }
    if (!st || !st.blob) { msg.textContent = cat === 'pron' ? 'Enregistrez-vous d’abord en disant le mot correctement.' : 'Enregistrez-vous d’abord : touchez « M’enregistrer ».'; return; }
    const audio = await toDataUrl(st.blob);
    if (audio.length > 690000) { msg.textContent = `L’enregistrement est trop long : ${MAX} secondes au plus. Recommencez plus court.`; return; }
    btn.disabled = true; msg.textContent = 'Envoi…';
    AUTH().sendPron({ cat, lieu: d.dataset.ctx, route: d.dataset.route, mot, extrait: d.dataset.ext || '', note: document.getElementById('pr-note').value.trim(), audio, mime: st.mime.split(';')[0], dur: st.dur })
      .then(() => { d.querySelector('.pr-box').innerHTML = `<h2>Merci !</h2><p>Votre suggestion est bien arrivée. Elle sera écoutée par l’équipe de Lisân Campus ; quand elle aura été prise en compte, vous en serez prévenu ici, sur le site.</p><div class="actions"><button type="button" class="btn" data-prclose="1">Fermer</button></div>`; },
        e => { btn.disabled = false; msg.textContent = /permission/i.test(e && (e.code || e.message) || '') ? 'L’envoi n’est pas encore ouvert : réessayez dans quelques jours.' : 'L’envoi n’a pas abouti (réseau ?) : réessayez.'; });
  }
  document.addEventListener('click', e => {
    const o = e.target.closest('[data-pron]'); if (o) { e.preventDefault(); open(o.dataset.pron, o.dataset.pronRoute, o.dataset.pronCat); return; }
    if (!document.getElementById('pr-modal')) return;
    if (e.target.closest('[data-prclose]')) { e.preventDefault(); close(); return; }
    const c = e.target.closest('[data-prcat]'); if (c) { e.preventDefault(); setCat(c.dataset.prcat); return; }
    const r = e.target.closest('[data-prrec]'); if (r) { e.preventDefault(); rec(r); return; }
    const s = e.target.closest('[data-prsend]'); if (s) { e.preventDefault(); send(s); return; }
    if (e.target.closest('[data-auth="signin"]')) setTimeout(close, 50);
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && document.getElementById('pr-modal')) close(); });
  window.addEventListener('hashchange', close);
  // bouton à placer sous un texte (contexte lisible par l'administrateur) ; cat : genre proposé d'abord (pron, erreur, flou, idee)
  const btn = (ctx, route, cat, label) => !(typeof AUTH === 'function' && AUTH()) ? '' : `<button type="button" class="linkbtn sugg-link" data-pron="${esc(ctx)}"${route ? ` data-pron-route="${esc(route)}"` : ''}${cat ? ` data-pron-cat="${cat}"` : ''}>${label}</button>`;
  window.lcPron = { button: (ctx, route) => btn(ctx, route, 'pron', '🎙️ Proposer une meilleure prononciation'),
    voice: (ctx, route, cat) => btn(ctx, route, cat || 'erreur', '🎙️ Dire ma suggestion (prononciation, erreur, idée)'), open };
})();
