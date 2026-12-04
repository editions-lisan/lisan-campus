// ===== Lisân Campus · l'oral de l'espace Anglais
// « Écouter et répéter » : la reconnaissance vocale du navigateur (Chrome, Edge, Safari) transcrit ce que dit l'élève,
// et la phrase attendue s'affiche mot à mot, en vert (reconnu) ou en rouge (à retravailler). Rien n'est enregistré :
// le navigateur transmet la voix à son propre service de reconnaissance, le site ne reçoit que le texte et le compare sur l'appareil.
// « Dictée » : l'élève écrit ce qu'il entend, la correction se fait mot à mot.
// « Jouer le dialogue » : l'élève choisit un personnage ; ses répliques sont cachées (la traduction reste en aide) et se disent au micro.
(function () {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition || null;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const NUM = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
  const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
  const numWords = n => { n = +n; if (n < 20) return NUM[n]; if (n < 100) return TENS[Math.floor(n / 10)] + (n % 10 ? ' ' + NUM[n % 10] : '');
    if (n < 1000) return NUM[Math.floor(n / 100)] + ' hundred' + (n % 100 ? ' ' + numWords(n % 100) : '');
    if (n < 1000000) return numWords(Math.floor(n / 1000)) + ' thousand' + (n % 1000 ? ' ' + numWords(n % 1000) : ''); return String(n); };
  // formes contractées : comparées sous leur forme pleine, pour que « I’m » et « I am » se valent
  const CONTR = [[/\bcan't\b/g, 'can not'], [/\bcannot\b/g, 'can not'], [/\bwon't\b/g, 'will not'], [/\bshan't\b/g, 'shall not'], [/n't\b/g, ' not'],
    [/\bi'm\b/g, 'i am'], [/'re\b/g, ' are'], [/'ve\b/g, ' have'], [/'ll\b/g, ' will'], [/'d\b/g, ' would'],
    [/\b(he|she|it|that|there|what|where|who|here|how|let)'s\b/g, (m, a) => a === 'let' ? 'let us' : a + ' is'], [/'s\b/g, '']];
  function words(t, loose) {
    let s = String(t).toLowerCase().replace(/[’‘`´]/g, "'").replace(/[«»"“”]/g, ' ').replace(/(\d),(\d{3})/g, '$1$2');
    CONTR.forEach(([a, b]) => { s = s.replace(a, b); });
    s = s.replace(/\d+/g, d => ' ' + numWords(d) + ' ').replace(/-/g, ' ').replace(/[^a-z' ]+/g, ' ').replace(/'/g, '');
    // à l'oral, ce qui se prononce pareil compte pareil (« its » / « it’s », « gonna » / « going to »…)
    if (loose) s = s.replace(/\bits\b/g, 'it is').replace(/\bgonna\b/g, 'going to').replace(/\bwanna\b/g, 'want to').replace(/\bmr\b/g, 'mister').replace(/\bmrs\b/g, 'missus').replace(/\bdr\b/g, 'doctor');
    return s.split(/\s+/).filter(Boolean).map(w => w === 'ok' ? 'okay' : w === 'mr' ? 'mister' : w === 'mrs' ? 'missus' : w === 'dr' ? 'doctor' : w);
  }
  // mots de la phrase attendue retrouvés, dans l'ordre, dans ce qui a été dit ou écrit (plus longue sous-suite commune)
  function match(target, said, loose) {
    const a = words(target, loose), b = words(said, loose), n = a.length, m = b.length, L = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
    for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
    const ok = new Array(n).fill(false); let i = 0, j = 0;
    while (i < n && j < m) { if (a[i] === b[j]) { ok[i] = true; i++; j++; } else if (L[i + 1][j] >= L[i][j + 1]) i++; else j++; }
    return { ok, score: n ? ok.filter(Boolean).length / n : 0 };
  }
  // affichage : la phrase attendue, mot par mot (les mots de la phrase écrite, ponctuation comprise)
  function colored(target, ok) {
    const toks = String(target).split(/\s+/); let k = 0;
    return toks.map(tok => { const n = words(tok).length; if (!n) return esc(tok);
      const good = ok.slice(k, k + n).every(Boolean); k += n; return `<span class="${good ? 'w-ok' : 'w-no'}">${esc(tok)}</span>`; }).join(' ');
  }
  const verdict = s => s >= 0.999 ? ['ok', 'Parfait !'] : s >= 0.8 ? ['ok', 'Très bien !'] : s >= 0.5 ? ['mid', 'Presque : réécoutez les mots en rouge et recommencez.'] : ['no', 'Recommencez : écoutez la phrase, puis dites-la lentement.'];
  const stopAll = () => { try { if (typeof stopAudio === 'function') stopAudio(); if (window.speechSynthesis) speechSynthesis.cancel(); } catch (e) {} };

  // ---------- micro
  let cur = null;   // reconnaissance en cours
  function listen(target, res, btn) {
    if (!SR) { res.innerHTML = '<p class="notice">Votre navigateur ne sait pas reconnaître la voix. Utilisez <b>Chrome</b> (Android, ordinateur) ou <b>Safari</b> (iPhone, avec la dictée activée). En attendant, écoutez la phrase et répétez-la à voix haute.</p>'; return; }
    if (cur) { try { cur.abort(); } catch (e) {} cur = null; }
    stopAll();
    const r = new SR(); cur = r; r.lang = 'en-US'; r.interimResults = false; r.maxAlternatives = 5; r.continuous = false;
    const label = btn.innerHTML; btn.classList.add('listening'); btn.innerHTML = '🎙️ Je vous écoute…'; res.innerHTML = '';
    let got = false;
    r.onresult = e => { got = true;
      const alts = Array.from(e.results[0] || []).map(x => x.transcript);
      let best = { score: -1 }, said = '';
      alts.forEach(t => { const m = match(target, t, true); if (m.score > best.score) { best = m; said = t; } });
      const [cls, msg] = verdict(best.score);
      res.innerHTML = `<p class="rp-say">${colored(target, best.ok)}</p><p class="rp-v ${cls}"><b>${msg}</b> <span class="meta">· ${Math.round(best.score * 100)} %</span></p><p class="meta">J’ai entendu : « ${esc(said)} »</p>`;
    };
    r.onerror = e => { got = true; const m = { 'not-allowed': 'Le micro n’est pas autorisé : autorisez-le pour ce site dans votre navigateur, puis réessayez.', 'service-not-allowed': 'La reconnaissance de la voix n’est pas autorisée sur cet appareil (sur iPhone, activez la dictée dans Réglages > Général > Clavier).',
      'no-speech': 'Je n’ai rien entendu : touchez 🎤 et parlez juste après.', 'audio-capture': 'Aucun micro n’a été trouvé.', network: 'La reconnaissance de la voix a besoin d’Internet.', aborted: '' }[e.error];
      res.innerHTML = m === '' ? '' : `<p class="notice">${m || 'La reconnaissance de la voix n’a pas fonctionné : réessayez.'}</p>`; };
    r.onend = () => { btn.classList.remove('listening'); btn.innerHTML = label; if (cur === r) cur = null; if (!got) res.innerHTML = '<p class="notice">Je n’ai rien entendu : touchez 🎤 et parlez juste après.</p>'; };
    try { r.start(); } catch (e) { btn.classList.remove('listening'); btn.innerHTML = label; }
  }

  // ---------- dictée
  function check(dt) {
    const target = dt.dataset.t, inp = dt.querySelector('.dt-in'), res = dt.querySelector('.dt-res'), said = inp.value.trim();
    if (!said) { res.innerHTML = '<p class="notice">Écoutez la phrase, puis écrivez-la avant de vérifier.</p>'; inp.focus(); return; }
    const m = match(target, said), s = m.score;
    const [cls, msg] = s >= 0.999 ? ['ok', 'Parfait !'] : s >= 0.8 ? ['ok', 'Très bien : regardez les mots en rouge.'] : s >= 0.5 ? ['mid', 'Presque : réécoutez et comparez.'] : ['no', 'Réécoutez la phrase et recommencez.'];
    res.innerHTML = `<p class="rp-v ${cls}"><b>${msg}</b> <span class="meta">· ${Math.round(s * 100)} %</span></p><p class="rp-say">${colored(target, m.ok)}</p><p class="meta">${esc(dt.dataset.fr || '')}</p>`;
  }

  // ---------- jouer un rôle dans un dialogue
  function role(chip) {
    const box = chip.closest('.endialog'), who = chip.dataset.role, on = chip.getAttribute('aria-pressed') !== 'true';
    box.querySelectorAll('[data-role]').forEach(c => c.setAttribute('aria-pressed', on && c === chip ? 'true' : 'false'));
    box.classList.toggle('role-on', on);
    box.querySelectorAll('.dl').forEach(dl => {
      const me = on && dl.dataset.who === who; dl.classList.toggle('me', me); dl.classList.remove('seen');
      let tools = dl.querySelector('.role-t'); if (tools) tools.remove();
      if (me) { const en = dl.querySelector('.dl-en').dataset.say;
        tools = document.createElement('div'); tools.className = 'role-t';
        tools.innerHTML = `<button type="button" class="btn small rp-mic" data-rep="1">🎤 Ma réplique</button><button type="button" class="btn ghost small" data-peek="1">Voir le texte</button><div class="rp-res" aria-live="polite"></div>`;
        tools.dataset.t = en; dl.appendChild(tools); }
    });
    if (on) { const first = box.querySelector('.dl'); if (first) first.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
  }

  document.addEventListener('click', e => {
    const t = e.target;
    const rep = t.closest('[data-rep]');
    if (rep) { e.preventDefault(); const host = rep.closest('[data-t]'); listen(host.dataset.t, host.querySelector('.rp-res'), rep); return; }
    const dtb = t.closest('[data-dt]');
    if (dtb) { e.preventDefault(); check(dtb.closest('.dt')); return; }
    const ro = t.closest('[data-role]');
    if (ro) { e.preventDefault(); role(ro); return; }
    const pk = t.closest('[data-peek]');
    if (pk) { e.preventDefault(); const dl = pk.closest('.dl'); const on = !dl.classList.contains('seen'); dl.classList.toggle('seen', on); pk.textContent = on ? 'Cacher le texte' : 'Voir le texte'; return; }
  });
  document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.classList && e.target.classList.contains('dt-in')) { e.preventDefault(); check(e.target.closest('.dt')); } });
  window.lcOral = { words, match, supported: !!SR };
})();
