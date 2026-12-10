// ===== Lisân Campus · suggestions de prononciation en audio
// Sous chaque leçon et chaque texte de shadowing, « 🎙️ Proposer une meilleure prononciation » : l'élève connecté indique le mot
// ou le passage mal prononcé par la voix du site, s'enregistre en le disant correctement (30 secondes au plus) et envoie.
// L'enregistrement (audio compressé, en texte base64) est rangé dans Firestore, collection « prononciations » (règles v9 :
// création par l'élève connecté, lecture par l'administrateur seul) et s'écoute dans l'onglet « Prononciations » de #admin.
(function () {
  const MAX = 30;                                     // secondes
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let st = null;                                      // enregistrement en cours : { mr, stream, chunks, t0, timer, blob, url, mime }
  const mimeOk = () => { if (!window.MediaRecorder) return '';
    for (const m of ['audio/webm;codecs=opus', 'audio/ogg;codecs=opus', 'audio/mp4', 'audio/webm']) if (MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(m)) return m; return ''; };

  function panel(ctx, route) {
    const A = typeof AUTH === 'function' ? AUTH() : null, u = A && A.user();
    const sel = String(window.getSelection ? window.getSelection() : '').trim().slice(0, 200);
    const body = !A ? '<p class="notice">Cette fonction demande la connexion au site.</p>'
      : !u ? `<p>Pour proposer une prononciation, connectez-vous d’abord : votre enregistrement est envoyé avec votre nom, pour que l’on puisse vous remercier.</p><div class="actions"><button type="button" class="btn" data-auth="signin">Se connecter avec Google</button></div>`
      : !mimeOk() || !navigator.mediaDevices ? '<p class="notice">Votre navigateur ne sait pas enregistrer le son. Utilisez Chrome (Android, ordinateur) ou Safari (iPhone) à jour.</p>'
      : `<label class="pr-f"><span>Mot ou passage mal prononcé</span><input type="text" id="pr-mot" maxlength="200" value="${esc(sel)}" placeholder="Ex. : Yopougon, Mr. Gnagne, ‘Urf"></label>
        <label class="pr-f"><span>Précision <small>(facultatif)</small></span><textarea id="pr-note" maxlength="600" rows="2" placeholder="Ex. : la voix dit « Yo-pou-gone », on dit « Yo-pou-gon »."></textarea></label>
        <div class="pr-rec"><button type="button" class="btn" data-prrec="1">🎙️ M’enregistrer</button><span class="pr-time" id="pr-time" aria-live="polite">${MAX} s au plus</span></div>
        <div id="pr-play"></div>
        <div class="actions"><button type="button" class="btn" data-prsend="1" disabled>Envoyer la suggestion</button><button type="button" class="btn ghost" data-prclose="1">Annuler</button></div>
        <p class="meta" id="pr-msg" aria-live="polite"></p>`;
    return `<div class="pr-back" data-prclose="1"></div><section class="pr-box" role="dialog" aria-modal="true" aria-labelledby="pr-h"><button type="button" class="pr-x" data-prclose="1" aria-label="Fermer">×</button>
      <h2 id="pr-h">🎙️ Proposer une meilleure prononciation</h2><p class="meta">${esc(ctx)}</p>${body}
      <p class="meta pr-priv">Votre enregistrement n’est écouté que par l’équipe de Lisân Campus, pour corriger les voix du site, puis il est supprimé. <a href="#confidentialite">Confidentialité</a></p></section>`;
  }
  function open(ctx, route) {
    close(); const d = document.createElement('div'); d.id = 'pr-modal'; d.dataset.ctx = ctx; d.dataset.route = route || location.hash.slice(1);
    d.innerHTML = panel(ctx, route); document.body.appendChild(d); const f = d.querySelector('#pr-mot, button'); if (f) f.focus();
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
    const d = document.getElementById('pr-modal'), msg = document.getElementById('pr-msg'), mot = document.getElementById('pr-mot').value.trim();
    if (!mot) { msg.textContent = 'Indiquez le mot ou le passage concerné.'; document.getElementById('pr-mot').focus(); return; }
    if (!st || !st.blob) { msg.textContent = 'Enregistrez-vous d’abord en disant le mot correctement.'; return; }
    const audio = await toDataUrl(st.blob);
    if (audio.length > 650000) { msg.textContent = 'L’enregistrement est trop long : 30 secondes au plus. Recommencez plus court.'; return; }
    btn.disabled = true; msg.textContent = 'Envoi…';
    AUTH().sendPron({ lieu: d.dataset.ctx, route: d.dataset.route, mot, note: document.getElementById('pr-note').value.trim(), audio, mime: st.mime.split(';')[0], dur: st.dur })
      .then(() => { d.querySelector('.pr-box').innerHTML = `<h2>Merci !</h2><p>Votre suggestion de prononciation est bien arrivée. Elle sera écoutée et servira à corriger la voix du site.</p><div class="actions"><button type="button" class="btn" data-prclose="1">Fermer</button></div>`; },
        e => { btn.disabled = false; msg.textContent = /permission/i.test(e && (e.code || e.message) || '') ? 'L’envoi n’est pas encore ouvert : réessayez dans quelques jours.' : 'L’envoi n’a pas abouti (réseau ?) : réessayez.'; });
  }
  document.addEventListener('click', e => {
    const o = e.target.closest('[data-pron]'); if (o) { e.preventDefault(); open(o.dataset.pron, o.dataset.pronRoute); return; }
    if (!document.getElementById('pr-modal')) return;
    if (e.target.closest('[data-prclose]')) { e.preventDefault(); close(); return; }
    const r = e.target.closest('[data-prrec]'); if (r) { e.preventDefault(); rec(r); return; }
    const s = e.target.closest('[data-prsend]'); if (s) { e.preventDefault(); send(s); return; }
    if (e.target.closest('[data-auth="signin"]')) setTimeout(close, 50);
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && document.getElementById('pr-modal')) close(); });
  window.addEventListener('hashchange', close);
  // bouton à placer sous un texte (contexte lisible par l'administrateur)
  window.lcPron = { button: (ctx, route) => !(typeof AUTH === 'function' && AUTH()) ? '' : `<button type="button" class="linkbtn sugg-link" data-pron="${esc(ctx)}"${route ? ` data-pron-route="${esc(route)}"` : ''}>🎙️ Proposer une meilleure prononciation</button>` };
})();
