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
    let s = String(t).toLowerCase().replace(/[’‘`´]/g, "'").replace(/[«»"“”]/g, ' ').replace(/(\d),(\d{3})/g, '$1$2')
      // heures : le micro écrit « 7:00 » pour « seven o'clock », « 7:30 » pour « seven thirty »
      .replace(/\b(\d{1,2}):00\b(\s*(a\.?m\.?|p\.?m\.?))?/g, " $1 o'clock ").replace(/\b(\d{1,2}):(\d{2})\b/g, ' $1 $2 ').replace(/\bo'\s*clock\b/g, 'oclock');
    CONTR.forEach(([a, b]) => { s = s.replace(a, b); });
    s = s.replace(/\d+/g, d => ' ' + numWords(d) + ' ').replace(/-/g, ' ').replace(/[^a-z' ]+/g, ' ').replace(/'/g, '');
    // à l'oral, ce qui se prononce pareil compte pareil (« its » / « it’s », « gonna » / « going to »…)
    if (loose) s = s.replace(/\bits\b/g, 'it is').replace(/\bgonna\b/g, 'going to').replace(/\bwanna\b/g, 'want to').replace(/\bmr\b/g, 'mister').replace(/\bmrs\b/g, 'missus').replace(/\bdr\b/g, 'doctor');
    return s.split(/\s+/).filter(Boolean).map(w => w === 'ok' ? 'okay' : w === 'mr' ? 'mister' : w === 'mrs' ? 'missus' : w === 'dr' ? 'doctor' : w);
  }
  // mots de la phrase attendue retrouvés, dans l'ordre, dans ce qui a été dit ou écrit (plus longue sous-suite commune)
  // noms propres (ivoiriens surtout : Gnagne, Yopougon…) : la reconnaissance anglaise ne les connaît pas et écrit autre chose
  // (« Young ») ; à l'oral, ils comptent juste dès qu'un mot a été dit à leur place
  const FUNC = new Set('a an the to of and or in on at by for with from is are was were be been am he she it i you we they me him her us them my your his its our their this that these those not no yes so but if do does did has have had will would can could'.split(' '));
  function nameIdx(target) {
    const out = new Set(), toks = String(target).split(/\s+/), names = typeof EN_NAMES !== 'undefined' ? EN_NAMES : {}; let k = 0, prevEnd = true;
    toks.forEach(tok => { const n = words(tok).length, bare = tok.replace(/^[^\p{L}]+|[^\p{L}’'-]+$/gu, '');
      const cap = /^\p{Lu}/u.test(bare) && !prevEnd && !/^(I|Mr|Mrs|Ms|Dr|Prof|St)$/.test(bare.replace(/\.$/, ''));
      if (n && (cap || names[bare])) for (let q = 0; q < n; q++) out.add(k + q);
      k += n; if (tok.trim()) prevEnd = /[.!?:]["”’)]*$/.test(tok); });
    return out;
  }
  function match(target, said, loose) {
    const a = words(target, loose), b = words(said, loose), n = a.length, m = b.length, L = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
    const nm = loose ? nameIdx(target) : new Set(), eq = (i, j) => a[i] === b[j] || (nm.has(i) && b[j].length >= 2 && !FUNC.has(b[j]) && !a.includes(b[j]));
    for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = eq(i, j) ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
    const ok = new Array(n).fill(false); let i = 0, j = 0;
    while (i < n && j < m) { if (eq(i, j) && L[i][j] === L[i + 1][j + 1] + 1) { ok[i] = true; i++; j++; } else if (L[i + 1][j] >= L[i][j + 1]) i++; else j++; }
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

  // ---------- micro : écoute patiente
  // L'élève peut marquer des pauses, reprendre son souffle : l'écoute continue (reconnaissance « continue », relancée si le
  // navigateur la coupe au premier silence, comme Chrome sur Android) et réunit tous les morceaux entendus. Le site ne juge
  // qu'une fois l'élève vraiment arrivé au bout : sur « J'ai fini », dès que tout le texte a été dit jusqu'au dernier mot, ou
  // après un long silence (5 s pour une phrase, 7 s pour un paragraphe ; le double si la fin du texte n'a pas encore été dite).
  let live = null;   // écoute en cours : { stop() }
  function listenLong(target, o) {
    o = o || {};
    return new Promise(res => {
      if (!SR) { res({ err: 'nosr' }); return; }
      if (live) live.stop(true);
      const tw = words(target, true), nW = tw.length, SIL = o.silence || (nW > 22 ? 7000 : 5000), MAX = o.max || Math.min(300000, 30000 + nW * 2000);
      const T0 = performance.now(); let prev = [], sessF = [], sessI = '', alts = null, t0 = 0, tLast = 0, sp = 0, spStart = 0, r = null, stopping = false, done = false, err = null, restarts = 0;
      const text = () => prev.concat(sessF, sessI ? [sessI] : []).join(' ').replace(/\s+/g, ' ').trim();
      const fatal = e => ['not-allowed', 'service-not-allowed', 'audio-capture', 'network', 'language-not-supported'].includes(e);
      const end = () => { if (done) return; done = true; clearInterval(tick); if (live === me) live = null;
        if (spStart) { sp += performance.now() - spStart; spStart = 0; }
        const said = text(); if (!said) { res({ err: err && err !== 'aborted' ? err : 'no-speech' }); return; }
        const cands = [said].concat(prev.length + sessF.length <= 1 && alts ? alts : []);
        let best = { score: -1 }, bs = said; cands.forEach(t => { const m = match(target, t, true); if (m.score > best.score) { best = m; bs = t; } });
        res({ m: best, said: bs, dur: (sp || (tLast > t0 ? tLast - t0 : 0)) / 1000 }); };
      const startOne = () => {
        const x = new SR(); r = x; x.lang = o.lang || 'en-US'; x.continuous = true; x.interimResults = true; x.maxAlternatives = 3; sessF = []; sessI = '';
        x.onspeechstart = () => { if (!t0) t0 = performance.now(); spStart = performance.now(); tLast = performance.now(); };
        x.onspeechend = () => { if (spStart) { sp += performance.now() - spStart; spStart = 0; } };
        x.onresult = e => { const f = [], it = []; for (let i = 0; i < e.results.length; i++) { const t = e.results[i][0].transcript.trim(); if (e.results[i].isFinal) f.push(t); else it.push(t); }
          sessF = f; sessI = it.join(' '); if (e.results.length === 1 && e.results[0].isFinal) alts = Array.from(e.results[0]).map(y => y.transcript);
          const now = performance.now(); if (!t0) t0 = now; tLast = now; if (o.onlive) o.onlive(text()); };
        x.onerror = e => { if (e.error !== 'no-speech' && e.error !== 'aborted') err = e.error; };
        x.onend = () => { if (r !== x) return; prev = prev.concat(sessF, sessI ? [sessI] : []); sessF = []; sessI = '';
          if (stopping || done || (err && fatal(err)) || ++restarts > 40) { end(); return; }
          try { startOne(); } catch (e2) { end(); } };
        x.start();
      };
      const me = { stop(abort) { if (stopping) return; stopping = true; try { abort ? r.abort() : r.stop(); } catch (e) {} setTimeout(end, 1500); } };
      live = me;
      const tick = setInterval(() => { if (stopping) return; const now = performance.now(), said = text();
        if (now - T0 > MAX) { me.stop(); return; }
        if (!said) { if (now - T0 > 10000) me.stop(); return; }                                            // rien entendu en 10 s
        // un long silence ; si les derniers mots du texte n'ont pas encore été dits, l'élève n'a pas fini : on attend deux fois plus
        if (now - tLast > SIL) { const m = match(target, said, true), tail = m.ok.slice(-Math.min(3, nW)); if (tail.some(Boolean) || now - tLast > SIL * 2) { me.stop(); return; } }
        if (now - tLast > 1000 && match(target, said, true).score >= 0.999) me.stop(); }, 250);               // tout le texte a été dit
      try { startOne(); if (o.onstart) o.onstart(); } catch (e) { clearInterval(tick); live = null; res({ err: 'start' }); }
    });
  }
  const stopListen = () => { if (live) live.stop(); };
  const ERRMSG = { 'not-allowed': 'Le micro n’est pas autorisé : autorisez-le pour ce site dans votre navigateur, puis réessayez.', 'service-not-allowed': 'La reconnaissance de la voix n’est pas autorisée sur cet appareil (sur iPhone, activez la dictée dans Réglages > Général > Clavier).',
    'no-speech': 'Je n’ai rien entendu : touchez 🎤 et parlez juste après.', 'audio-capture': 'Aucun micro n’a été trouvé.', network: 'La reconnaissance de la voix a besoin d’Internet.' };
  async function listen(target, res, btn) {
    if (!SR) { res.innerHTML = '<p class="notice">Votre navigateur ne sait pas reconnaître la voix. Utilisez <b>Chrome</b> (Android, ordinateur) ou <b>Safari</b> (iPhone, avec la dictée activée). En attendant, écoutez la phrase et répétez-la à voix haute.</p>'; return; }
    if (btn.classList.contains('listening')) { stopListen(); return; }                                      // « J'ai fini »
    stopAll();
    const label = btn.innerHTML; btn.classList.add('listening'); btn.innerHTML = '■ J’ai fini'; res.innerHTML = '<p class="meta sh-live">🎙️ Je vous écoute… Prenez votre temps, faites des pauses : je juge quand vous avez fini (ou touchez « J’ai fini »).</p>';
    const out = await listenLong(target, { onlive: t => { res.innerHTML = `<p class="meta sh-live">🎙️ J’entends : « ${esc(t)} »</p>`; } });
    btn.classList.remove('listening'); btn.innerHTML = label;
    if (out.err) { res.innerHTML = out.err === 'aborted' ? '' : `<p class="notice">${ERRMSG[out.err] || 'La reconnaissance de la voix n’a pas fonctionné : réessayez.'}</p>`; return; }
    const [cls, msg] = verdict(out.m.score);
    res.innerHTML = `<p class="rp-say">${colored(target, out.m.ok)}</p><p class="rp-v ${cls}"><b>${msg}</b> <span class="meta">· ${Math.round(out.m.score * 100)} %</span></p><p class="meta">J’ai entendu : « ${esc(out.said)} »</p>`;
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
  window.lcOral = { words, match, colored, listenLong, stopListen, supported: !!SR };
})();
