// ===== Lisân Campus · le shadowing (espaces « Parler anglais » et « Anglais juridique »)
// L'élève écoute un paragraphe ou un dialogue enregistré, phrase par phrase, et le redit : juste après (« Écouter puis
// répéter ») ou en même temps que la voix, avec des écouteurs (« En même temps »). La reconnaissance vocale du navigateur
// (en-US) transcrit ce qu'il dit ; chaque mot attendu s'affiche en vert (reconnu) ou en rouge (à retravailler), avec le
// pourcentage et le rythme (durée de sa phrase comparée à celle du modèle). Rien n'est enregistré : comme pour « Écouter et
// répéter » (oral.js), le site ne reçoit que le texte reconnu et le compare sur l'appareil. Meilleur score par paragraphe :
// state.shadow (synchronisé avec le compte, auth.js).
// Pages : #shadowing-anglais, #shadowing-droit (la liste) et #shadowing~<parcours>.<leçon> (l'entraînement).
(function () {
  const SPACES_SH = { anglais: ['anglais'], droit: ['en', 'lit', 'lit2'] };       // espace → parcours (anglais : tout l'espace)
  const subjOf = sp => SUBJECTS.filter(s => sp === 'anglais' ? spaceOf(s) === 'anglais' : SPACES_SH.droit.includes(s.id));
  // même découpage en phrases que les enregistrements (outils/audio/extract.js, sent())
  const sent = t => { const u = String(t).replace(/\*\*|\*/g, '').replace(/\b(Mr|Mrs|Ms|Dr|Prof|St)\./g, '$1§');
    return (u.match(/[^.!?]+[.!?]+["”]?|[^.!?]+$/g) || [u]).map(x => x.trim().replace(/§/g, '.')).filter(Boolean); };
  const clean = t => String(t).replace(/\*\*|\*/g, '');
  // les textes à travailler d'une leçon : paragraphes de récit (une phrase = un segment) et dialogues (une réplique = un segment)
  function items(s, l) {
    const out = [];
    l.body.forEach((b, i) => {
      if (b.enstory) b.enstory.forEach(([en, fr], k) => { const rec = recFor(en); const seg = sent(en);
        if (rec && rec.t && rec.t.length === seg.length) out.push({ key: `${s.id}/${l.id}~${i}-${k}`, kind: 'p', rec, seg: seg.map(x => ({ en: x })), fr }); });
      if (b.endialog) { const L = b.endialog.lines, rec = recFor(L.map(x => x[2]).join(' '));
        if (rec && rec.t && rec.t.length === L.length) out.push({ key: `${s.id}/${l.id}#${i}`, kind: 'd', rec, situ: b.endialog.situation,
          seg: L.map(x => ({ who: x[0], col: x[1], en: x[2], fr: x[3] })) }); }
    });
    return out;
  }
  const lessonsWith = s => s.lessons.map((l, i) => ({ l, i, n: items(s, l).length })).filter(x => x.n);
  const best = k => (state.shadow || {})[k] || 0;
  const open = (s, i) => !!state.done[s.id + '/' + s.lessons[i].id] || access(s, i) === 'ok';
  const lockMsg = (s, i) => ({ prev: 'Réussissez d’abord le parcours précédent.', login: 'Connectez-vous pour continuer.', enroll: 'Inscrivez-vous à l’espace pour continuer.', order: 'Terminez d’abord les leçons précédentes.' })[access(s, i)] || '';

  function is(h) { return /^shadowing(-(anglais|droit)|~.+)$/.test(h); }

  function viewIndex(sp) {
    const S = space(sp), subs = subjOf(sp).filter(s => lessonsWith(s).length);
    return `${crumbs([S.title, 'espace-' + sp], ['Shadowing'])}
      <section class="sh-head c-${S.color}"><span class="eyebrow">${esc(S.title)} · Pratique de l’oral</span><h1>Le shadowing</h1>
        <p class="lead">Écoutez une voix anglaise et redites ce qu’elle dit, phrase par phrase : juste après elle, ou en même temps qu’elle. C’est la méthode des interprètes pour prendre l’accent, le rythme et l’intonation. Le site vous écoute et vérifie chaque mot.</p>
        <ol class="sh-how"><li><b>Écoutez</b> la phrase une ou deux fois, en lisant le texte.</li><li><b>Répétez</b> juste après (🎤), en imitant la mélodie et les liaisons.</li><li><b>Passez en même temps</b> (🎧, avec des écouteurs) quand la phrase devient facile, puis cachez le texte.</li></ol></section>
      ${subs.map(s => `<section class="sh-sub c-${s.color}"><h2>${esc(s.title)}</h2><div class="sh-list">${lessonsWith(s).map(({ l, i, n }) => {
        const ks = items(s, l).map(x => x.key), sc = ks.map(best), done = sc.filter(x => x >= 80).length, ok = open(s, i);
        return `<a class="sh-row${ok ? '' : ' locked'}" href="#shadowing~${s.id}.${l.id}"><span class="sh-n">${ok ? (done === n ? '✓' : '🎧') : '🔒'}</span><span class="sh-t"><b>${esc(l.title)}</b><small>${n} texte${n > 1 ? 's' : ''} · ${done} réussi${done > 1 ? 's' : ''} à 80 % ou plus</small></span><span class="sh-go" aria-hidden="true">→</span></a>`; }).join('')}</div></section>`).join('')}`;
  }

  function viewPractice(key) {
    const f = findLesson(key); if (!f) return viewIndex('anglais');
    const { s, l, i } = f, sp = spaceOf(s), S = space(sp), its = items(s, l);
    const head = crumbs([S.title, 'espace-' + sp], ['Shadowing', 'shadowing-' + sp], [l.title]);
    if (!open(s, i)) return `${head}<div class="gate"><span class="sp-icon" aria-hidden="true">🔒</span><h1>${esc(l.title)}</h1><p>${esc(lockMsg(s, i))}</p><div class="actions"><a class="btn" href="#l-${s.id}.${l.id}">Ouvrir la leçon</a><a class="btn ghost" href="#shadowing-${sp}">Retour au shadowing</a></div></div>`;
    const SR = !!(window.lcOral && window.lcOral.supported);
    return `${head}<section class="sh-head c-${s.color}"><span class="eyebrow">${esc(s.title)} · Shadowing</span><h1>${esc(l.title)}</h1>
      <div class="sh-opts" role="group" aria-label="Réglages"><button type="button" class="chip" data-shopt="hide" aria-pressed="false">Cacher le texte</button><button type="button" class="chip" data-shopt="fr" aria-pressed="false">Traduction</button><button type="button" class="chip" data-shopt="slow" aria-pressed="false">Voix ralentie</button></div>
      ${SR ? '' : '<p class="notice">Votre navigateur ne sait pas reconnaître la voix : utilisez <b>Chrome</b> (Android, ordinateur) ou <b>Safari</b> (iPhone, avec la dictée activée). Vous pouvez quand même écouter et répéter à voix haute.</p>'}
      <p class="meta">🎤 : écoutez, puis répétez quand la voix s’arrête. 🎧 : la voix et vous en même temps, <b>avec des écouteurs</b> (sinon le micro entend la voix du téléphone).</p></section>
      <div class="sh-items">${its.map((it, n) => `<article class="sh-it" data-sh="${n}" id="sh-${n}"><header><span class="eyebrow">${it.kind === 'd' ? 'Dialogue' : 'Paragraphe'} ${n + 1} / ${its.length}</span><span class="sh-best" data-best>${best(it.key) ? 'Meilleur score : ' + best(it.key) + ' %' : ''}</span></header>
        ${it.situ ? `<p class="situ">${md(it.situ)}</p>` : ''}
        <ol class="sh-segs">${it.seg.map((g, j) => `<li class="sh-seg" data-j="${j}">${g.who ? `<b class="sh-who" style="color:${esc(g.col || '')}">${esc(g.who)}</b>` : ''}<span class="sh-en">${esc(clean(g.en))}</span>${g.fr ? `<span class="sh-fr">${md(g.fr)}</span>` : ''}
          <span class="sh-act"><button type="button" class="ib" data-shplay="${j}" aria-label="Écouter cette phrase">▶</button><button type="button" class="ib" data-shrep="${j}" aria-label="Écouter puis répéter">🎤</button><button type="button" class="ib" data-shsim="${j}" aria-label="En même temps que la voix (écouteurs)">🎧</button></span><div class="sh-res" aria-live="polite"></div></li>`).join('')}</ol>
        ${it.fr ? `<p class="sh-fr sh-frp">${md(it.fr)}</p>` : ''}
        <div class="actions"><button type="button" class="btn small" data-shall="rep">🎤 Tout le texte, phrase par phrase</button><button type="button" class="btn ghost small" data-shall="sim">🎧 Tout le texte en même temps</button><button type="button" class="btn ghost small" data-shall="stop" hidden>■ Arrêter</button></div>
        ${window.lcPron ? lcPron.button(`Shadowing · ${s.title} · ${l.title} · ${it.kind === 'd' ? 'dialogue' : 'paragraphe'} ${n + 1}`) : ''}
        <p class="sh-sum" data-sum></p></article>`).join('')}</div>
      <div class="actions"><a class="btn ghost" href="#l-${s.id}.${l.id}">Revenir à la leçon</a><a class="btn ghost" href="#shadowing-${sp}">Tous les textes</a></div>`;
  }

  function view(h) { return h.startsWith('shadowing~') ? viewPractice(decodeURIComponent(h.slice(10))) : viewIndex(h.slice(10)); }

  // ---------- lecture d'un segment d'enregistrement (entre deux repères)
  const audio = new Audio(); audio.preload = 'auto';
  let segEnd = 0, segDone = null, raf = 0;
  // le fichier entier est chargé une fois en mémoire : on peut alors se placer à n'importe quelle phrase, même chez un hébergeur
  // qui ne sert pas les fichiers par morceaux (requêtes « Range »)
  const BLOB = {};
  const blobUrl = f => BLOB[f] || (BLOB[f] = fetch(f).then(r => r.ok ? r.blob() : Promise.reject(new Error(r.status))).then(b => URL.createObjectURL(b)).catch(e => { delete BLOB[f]; throw e; }));
  function playSeg(rec, j, rate) {
    return new Promise(res => {
      try { if (typeof stopAudio === 'function') stopAudio(); if (window.speechSynthesis) speechSynthesis.cancel(); } catch (e) {}
      cancelAnimationFrame(raf); if (segDone) segDone(false);
      const t = rec.t, a = t[j], b = j + 1 < t.length ? t[j + 1] - 0.12 : rec.d;
      segEnd = b; const me = segDone = ok => { if (segDone !== me) return; segDone = null; cancelAnimationFrame(raf); audio.pause(); res(ok); };
      const tick = () => { if (segDone !== me) return; if (audio.currentTime >= segEnd || audio.ended) { me(true); return; } raf = requestAnimationFrame(tick); };
      const go = () => { if (segDone !== me) return; audio.playbackRate = rate || 1; audio.currentTime = a; audio.play().then(tick, () => me(false)); };
      blobUrl(rec.f).then(u => { if (segDone !== me) return; if (audio.src !== u) { audio.src = u; audio.addEventListener('loadedmetadata', go, { once: true }); } else go(); }, () => me(false));
    });
  }
  const stopSeg = () => { if (segDone) segDone(false); };

  // ---------- micro : une phrase
  const SRC = window.SpeechRecognition || window.webkitSpeechRecognition || null;
  let rec0 = null;
  function hear(target, opts) {
    return new Promise(res => {
      if (!SRC) { res({ err: 'nosr' }); return; }
      if (rec0) try { rec0.abort(); } catch (e) {}
      const r = new SRC(); rec0 = r; r.lang = 'en-US'; r.interimResults = false; r.maxAlternatives = 5; r.continuous = false;
      let t0 = 0, t1 = 0, alts = null, err = null;
      r.onspeechstart = () => { t0 = performance.now(); };
      r.onspeechend = () => { t1 = performance.now(); };
      r.onresult = e => { alts = Array.from(e.results[0] || []).map(x => x.transcript); if (!t1) t1 = performance.now(); };
      r.onerror = e => { err = e.error; };
      r.onend = () => { if (rec0 === r) rec0 = null;
        if (!alts) { res({ err: err || 'no-speech' }); return; }
        let bestM = { score: -1 }, said = ''; alts.forEach(t => { const m = window.lcOral.match(target, t, true); if (m.score > bestM.score) { bestM = m; said = t; } });
        res({ m: bestM, said, dur: t0 && t1 > t0 ? (t1 - t0) / 1000 : 0 }); };
      try { r.start(); if (opts && opts.onstart) opts.onstart(); } catch (e) { res({ err: 'start' }); }
    });
  }
  const stopHear = () => { if (rec0) try { rec0.stop(); } catch (e) {} };

  const ERR = { 'not-allowed': 'Le micro n’est pas autorisé : autorisez-le pour ce site dans votre navigateur.', 'service-not-allowed': 'La reconnaissance de la voix n’est pas autorisée sur cet appareil (sur iPhone : Réglages › Général › Clavier › Dictée).',
    'no-speech': 'Je n’ai rien entendu : parlez juste après le signal, un peu plus fort.', 'audio-capture': 'Aucun micro n’a été trouvé.', network: 'La reconnaissance de la voix a besoin d’Internet.', nosr: 'Votre navigateur ne sait pas reconnaître la voix.', start: 'Le micro n’a pas pu démarrer : réessayez.' };
  function rhythm(dur, model) {
    if (!dur || !model) return '';
    const r = dur / model;
    return r < 0.7 ? '<span class="sh-r mid">Rythme : trop rapide, posez les mots.</span>' : r > 1.45 ? '<span class="sh-r mid">Rythme : un peu lent, enchaînez les mots comme la voix.</span>' : '<span class="sh-r ok">Rythme : proche de la voix ✓</span>';
  }
  function showRes(li, g, out, model) {
    const box = li.querySelector('.sh-res');
    if (out.err) { box.innerHTML = `<p class="notice">${ERR[out.err] || 'La reconnaissance de la voix n’a pas fonctionné : réessayez.'}</p>`; return null; }
    const s = out.m.score, pct = Math.round(s * 100), v = s >= 0.999 ? ['ok', 'Parfait !'] : s >= 0.8 ? ['ok', 'Très bien !'] : s >= 0.5 ? ['mid', 'Presque : réécoutez les mots en rouge.'] : ['no', 'Recommencez, plus lentement.'];
    const words = String(clean(g.en)).split(/\s+/); let k = 0;
    const col = words.map(tok => { const n = window.lcOral.words(tok).length; if (!n) return esc(tok); const good = out.m.ok.slice(k, k + n).every(Boolean); k += n; return `<span class="${good ? 'w-ok' : 'w-no'}">${esc(tok)}</span>`; }).join(' ');
    box.innerHTML = `<p class="rp-say">${col}</p><p class="rp-v ${v[0]}"><b>${v[1]}</b> <span class="meta">· ${pct} %</span> ${rhythm(out.dur, model)}</p><p class="meta">J’ai entendu : « ${esc(out.said)} »</p>`;
    li.classList.toggle('sh-ok', s >= 0.8); li.classList.toggle('sh-no', s < 0.8);
    return pct;
  }

  // ---------- un segment : écouter puis répéter (rep) ou en même temps (sim)
  let run = 0;
  async function doSeg(art, it, j, mode, gen) {
    const li = art.querySelectorAll('.sh-seg')[j], g = it.seg[j], rate = art.closest('.sh-page') && document.querySelector('[data-shopt="slow"][aria-pressed="true"]') ? 0.8 : 1;
    const model = ((j + 1 < it.rec.t.length ? it.rec.t[j + 1] : it.rec.d) - it.rec.t[j]) / rate;
    art.querySelectorAll('.sh-seg').forEach(x => x.classList.toggle('sh-cur', x === li)); li.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    const box = li.querySelector('.sh-res');
    if (mode === 'rep') {
      box.innerHTML = '<p class="meta">🔊 Écoutez…</p>';
      const ok = await playSeg(it.rec, j, rate); if (!ok || gen !== run) return null;
      box.innerHTML = '<p class="meta sh-live">🎙️ À vous : répétez la phrase.</p>';
      const out = await hear(g.en); if (gen !== run) return null; return showRes(li, g, out, model);
    }
    box.innerHTML = '<p class="meta sh-live">🎧 Parlez en même temps que la voix…</p>';
    const pH = hear(g.en); await new Promise(r => setTimeout(r, 250)); if (gen !== run) return null;
    await playSeg(it.rec, j, rate); setTimeout(stopHear, 900);
    const out = await pH; if (gen !== run) return null; return showRes(li, g, out, model);
  }
  function saveBest(it, art, pcts) {
    const got = pcts.filter(x => x != null); if (!got.length) return;
    const pct = Math.round(got.reduce((a, b) => a + b, 0) / it.seg.length);
    state.shadow = state.shadow || {}; if (pct > (state.shadow[it.key] || 0)) { state.shadow[it.key] = pct; save('shadow'); }
    const sum = art.querySelector('[data-sum]'); if (got.length === it.seg.length) sum.innerHTML = `Texte entier : <b>${pct} %</b>${pct >= 80 ? ' · réussi ✓' : ' · objectif : 80 %'}`;
    const b = art.querySelector('[data-best]'); if (b && best(it.key)) b.textContent = 'Meilleur score : ' + best(it.key) + ' %';
  }

  function bind(h) {
    const page = document.querySelector('.sh-items'); if (!page) return;
    page.parentElement.classList.add('sh-page');
    const f = findLesson(decodeURIComponent(h.slice(10))); if (!f) return;
    const its = items(f.s, f.l), view = document.getElementById('view');
    view.querySelectorAll('[data-shopt]').forEach(c => c.addEventListener('click', () => {
      const on = c.getAttribute('aria-pressed') !== 'true'; c.setAttribute('aria-pressed', on ? 'true' : 'false');
      if (c.dataset.shopt === 'hide') page.classList.toggle('sh-hide', on);
      if (c.dataset.shopt === 'fr') page.classList.toggle('sh-trad', on);
    }));
    const stopAll = art => { run++; stopSeg(); stopHear(); (art ? [art] : page.querySelectorAll('.sh-it')).forEach(a => { const st = a.querySelector('[data-shall="stop"]'); if (st) st.hidden = true; a.querySelectorAll('.sh-cur').forEach(x => x.classList.remove('sh-cur')); }); };
    page.addEventListener('click', async e => {
      const art = e.target.closest('.sh-it'); if (!art) return; const it = its[+art.dataset.sh];
      const p = e.target.closest('[data-shplay]'), r = e.target.closest('[data-shrep]'), m = e.target.closest('[data-shsim]'), all = e.target.closest('[data-shall]');
      if (p) { stopAll(); playSeg(it.rec, +p.dataset.shplay, document.querySelector('[data-shopt="slow"][aria-pressed="true"]') ? 0.8 : 1); return; }
      if (r || m) { stopAll(); const gen = run; const j = +(r || m).dataset[r ? 'shrep' : 'shsim']; const pct = await doSeg(art, it, j, r ? 'rep' : 'sim', gen);
        art.querySelectorAll('.sh-seg')[j].classList.remove('sh-cur'); if (pct != null) { art._p = art._p || []; art._p[j] = pct; saveBest(it, art, art._p); } return; }
      if (all) {
        if (all.dataset.shall === 'stop') { stopAll(art); return; }
        stopAll(); const gen = run, st = art.querySelector('[data-shall="stop"]'); st.hidden = false; art._p = [];
        for (let j = 0; j < it.seg.length; j++) { const pct = await doSeg(art, it, j, all.dataset.shall, gen); if (gen !== run) return; art._p[j] = pct; if (pct == null) break; await new Promise(z => setTimeout(z, 400)); }
        st.hidden = true; art.querySelectorAll('.sh-cur').forEach(x => x.classList.remove('sh-cur')); saveBest(it, art, art._p);
      }
    });
    window.addEventListener('hashchange', () => stopAll(), { once: true });
  }
  // lien depuis une leçon qui contient des textes à travailler
  const lessonLink = (s, l) => SPACES_SH.droit.includes(s.id) || spaceOf(s) === 'anglais' ? (items(s, l).length ? `<a class="btn ghost small" href="#shadowing~${s.id}.${l.id}">🎧 Shadowing : répéter ces textes</a>` : '') : '';
  const spaceCard = sp => SPACES_SH[sp] ? `<a class="lib-link sh-card" href="#shadowing-${sp}"><span aria-hidden="true">🎧</span><span><b>Shadowing</b><small>Écouter, répéter en même temps que la voix, et faire vérifier sa prononciation</small></span></a>` : '';
  window.lcShadow = { is, view, bind, lessonLink, spaceCard, items };
})();
