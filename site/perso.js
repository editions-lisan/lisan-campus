// ===== Lisân Campus · espace de révision personnel, réservé au compte d'administration
// Le contenu (fiche de révision de Licence 1, notes de cours personnelles) n'est JAMAIS dans les fichiers du site, qui sont publics :
// il est déposé une fois par l'administrateur depuis cette page (fichier perso-espace.json), rangé dans Firestore comme les livrets
// du maître (maitre/perso-espace, en morceaux, lecture et écriture réservées à isAdmin()), puis gardé sur son appareil (lc.persoContenu).
// La fiche illustrée (PDF) suit le même chemin (maitre/perso-fiche) : ligne de la bibliothèque et lecteur #lire-perso-fiche~maitre.
// Pages : #perso (les matières), #perso-<matière> (les fiches), #perso-<matière>.<fiche> (une fiche). Fiches revues : state.perso.
(function () {
  const KEY = 'lc.persoContenu', ID = 'perso-espace', FICHE = 'perso-fiche';
  // romans juridiques en arabe : un second fichier (perso-romans.json), déposé à part pour ne jamais toucher à la fiche de révision ;
  // ses matières (« tomes », id p9xx) s'ajoutent à celles de la fiche ; chaque tome a son livre PDF (maitre/perso-roman-<n>, champ « pdf »)
  const RKEY = 'lc.persoRomans', RID = 'perso-romans';
  let P = null, R = null, loading = null, rloading = null, err = '', upMsg = '', tried = false, rtried = false;
  try { const t = localStorage.getItem(KEY); if (t) P = JSON.parse(t); } catch (e) {}
  try { const t = localStorage.getItem(RKEY); if (t) R = JSON.parse(t); } catch (e) {}
  const adm = () => typeof libAdmin === 'function' && libAdmin();
  const subjects = () => ((P && P.subjects) || []).concat((R && R.subjects) || []);
  const sub = id => subjects().find(s => s.id === id);
  const seen = (s, l) => !!(state.perso || {})[s.id + '/' + l.id];
  const prog = s => { const n = s.lessons.length, d = s.lessons.filter(l => seen(s, l)).length; return { n, d, pct: n ? Math.round(100 * d / n) : 0 }; };
  function load() {
    if (loading) return loading;
    const A = typeof AUTH === 'function' ? AUTH() : null; if (!A || !A.adminMaitreGet) return Promise.resolve(null);
    loading = A.adminMaitreGet(ID).then(buf => {
      if (!buf) { err = 'vide'; return null; }
      const txt = new TextDecoder().decode(buf); P = JSON.parse(txt); err = ''; try { localStorage.setItem(KEY, txt); } catch (e) {} return P;
    }).catch(e => { err = /permission/i.test((e && (e.code || e.message)) || '') ? 'rules' : 'net'; return null; })
      .then(x => { loading = null; return x; });
    return loading;
  }
  function rload() {
    if (rloading) return rloading;
    const A = typeof AUTH === 'function' ? AUTH() : null; if (!A || !A.adminMaitreGet) return Promise.resolve(null);
    rloading = A.adminMaitreGet(RID).then(buf => { if (!buf) return null; const txt = new TextDecoder().decode(buf); R = JSON.parse(txt); try { localStorage.setItem(RKEY, txt); } catch (e) {} return R; })
      .catch(() => null).then(x => { rloading = null; return x; });
    return rloading;
  }
  const is = h => h === 'perso' || /^perso-p\d+(\.l\d+)?$/.test(h);
  const lock = `<div class="gate"><span class="sp-icon" aria-hidden="true">🔐</span><h1>Espace réservé</h1><p class="lead">Cette page est réservée au compte d’administration.</p><div class="actions"><a class="btn" href="#accueil">Retour à l’accueil</a></div></div>`;

  const upload = (label, accept, id) => `<label class="btn ghost small lib-up">${label}<input type="file" accept="${accept}" data-perso-up="${id}" hidden></label>`;
  function head() {
    const all = subjects().reduce((a, s) => { const p = prog(s); a.n += p.n; a.d += p.d; return a; }, { n: 0, d: 0 });
    return `<header class="perso-head"><span class="perso-lock" aria-hidden="true">🔐</span><span class="eyebrow">Espace personnel · visible seulement par le compte d’administration</span>
      <h1>${esc((P && P.title) || 'Ma révision')}</h1><p class="lead">${esc((P && P.sub) || 'Votre fiche de révision, matière par matière.')}</p>
      ${P ? `<div class="bar"><i style="width:${all.n ? Math.round(100 * all.d / all.n) : 0}%"></i></div><p class="meta">${all.d} / ${all.n} fiches revues</p>` : ''}
      <div class="actions"><a class="btn small" href="#lire-${FICHE}~maitre">📕 La fiche illustrée (PDF)</a><a class="btn ghost small" href="#bibliotheque">Bibliothèque</a></div></header>`;
  }
  function viewIndex() {
    if (!R && !rloading && !rtried) { rtried = true; rload().then(x => { if (x && location.hash === '#perso') route(); }); }
    if (!P && !loading && !tried) { tried = true; load().then(() => { if (location.hash === '#perso') route(); }); }
    if (!P && !R) {
      return `${crumbs(['Ma révision'])}${head()}<section class="perso-up"><h2>Déposer le contenu de l’espace</h2>
        <p>${err === 'rules' ? 'Publiez d’abord les nouvelles règles Firebase (page Administration, bandeau rouge), puis revenez ici.' : err === 'vide' || err === 'net' ? 'Choisissez le fichier <b>perso-espace.json</b> reçu avec la fiche : il sera rangé dans votre compte, invisible pour les élèves, puis gardé sur cet appareil.' : 'Recherche du contenu dans votre compte…'}</p>
        <div class="actions">${upload('Déposer perso-espace.json', 'application/json,.json', ID)}${upload('Déposer les romans (perso-romans.json)', 'application/json,.json', RID)}${err === 'net' ? '<button type="button" class="btn ghost small" data-perso-reload="1">Réessayer</button>' : ''}</div><p class="meta" id="perso-msg" aria-live="polite">${esc(upMsg)}</p></section>`; }
    return `${crumbs(['Ma révision'])}${head()}<div class="perso-grid">${subjects().map(s => { const p = prog(s);
      if (isNov(s)) return `<a class="perso-card nv-card" href="#perso-${s.id}" dir="rtl" lang="ar"><span class="nv-cse">${esc(s.series || '')} · ${esc(s.num)}</span><b>${esc(s.title)}</b><small>رواية قانونية · قرأتَ ${p.d} من ${p.n}</small><span class="bar"><i style="width:${p.pct}%"></i></span></a>`;
      return `<a class="perso-card c-${s.color}" href="#perso-${s.id}"><span class="perso-num">${esc(s.num)}</span><span class="perso-ic" aria-hidden="true">${s.icon}</span>
        <b>${esc(s.title)}</b><small>${p.d} / ${p.n} fiches revues</small><span class="bar"><i style="width:${p.pct}%"></i></span></a>`; }).join('')}</div>
      <section class="perso-up"><h2>Mettre à jour</h2><p class="meta">Quand la fiche change, déposez le nouveau fichier : il remplace l’ancien sur tous vos appareils.</p>
        <div class="actions">${upload('Remplacer perso-espace.json', 'application/json,.json', ID)}${upload('Déposer les romans (perso-romans.json)', 'application/json,.json', RID)}<button type="button" class="btn ghost small" data-perso-reload="1">Recharger depuis le compte</button></div><p class="meta" id="perso-msg" aria-live="polite">${esc(upMsg)}</p></section>`;
  }
  // ---------- romans juridiques en arabe (fichier perso-romans.json, v2 : leçons à champ « nov ») : page du livre et page de lecture
  const NV_STAR = (px = 14) => `<svg class="nv-star" width="${px}" height="${px}" viewBox="0 0 30 30" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><polygon points="26,15 15,26 4,15 15,4"/><polygon points="22.8,22.8 7.2,22.8 7.2,7.2 22.8,7.2"/></g><circle cx="15" cy="15" r="3" fill="currentColor"/></svg>`;
  const nvRich = t => esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/﴿([^﴾]+)﴾/g, '<span class="nv-qv">﴿$1﴾</span>')
    .replace(/\[([^\]]+)\]\((#[\w.~-]+)\)/g, '<a href="$2">$1</a>');
  const isNov = s => !!(s && s.novel && s.lessons.some(l => l.nov));
  const nvNotes = arr => arr.map(b => b.p ? `<p>${nvRich(b.p)}</p>` : b.table ? `<div class="nv-tbw"><table class="nv-tb"><thead><tr>${b.table.head.map(x => `<th>${nvRich(x)}</th>`).join('')}</tr></thead><tbody>${b.table.rows.map(r => `<tr>${r.map(x => `<td>${nvRich(x)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`
    : b.link ? `<a class="nv-lk" href="${esc(b.link[1])}">${NV_STAR(11)} درس المنصّة: ${esc(b.link[0])}</a>` : '').join('');
  const nvSec = (title, inner, open) => `<details class="nv-sec"${open ? ' open' : ''}><summary>${NV_STAR(13)}<span>${title}</span></summary><div class="nv-sec-b">${inner}</div></details>`;
  function novelHome(s) {
    const p = prog(s), firstNew = s.lessons.find(l => !seen(s, l)) || s.lessons[0];
    const started = s.lessons.some(l => seen(s, l));
    const item = l => { const n = l.nov || {}; return `<li><a href="#perso-${s.id}.${l.id}" class="${seen(s, l) ? 'done' : ''}"><span class="nv-tl">${esc(n.label || '')}</span><span class="nv-tn">${esc(n.name || l.title)}</span><span class="nv-tc" aria-hidden="true">${seen(s, l) ? '✓' : ''}</span></a></li>`; };
    const parts = (s.parts || []).map(x => ({ ...x, i: s.lessons.findIndex(l => l.id === x.first) })).filter(x => x.i > 0);
    let toc = '', from = 0;
    const cut = parts.map(x => x.i).concat([s.lessons.length - 1]);
    toc += `<ol class="nv-list">${s.lessons.slice(0, cut[0]).map(item).join('')}</ol>`;
    parts.forEach((x, k) => { toc += `<h3 class="nv-ph"><span>${esc(x.label)}</span>${esc(x.title)}</h3><ol class="nv-list">${s.lessons.slice(x.i, k + 1 < parts.length ? parts[k + 1].i : cut[cut.length - 1]).map(item).join('')}</ol>`; });
    toc += `<h3 class="nv-ph"><span>ملحق</span>في آخر الجزء</h3><ol class="nv-list">${s.lessons.slice(cut[cut.length - 1]).map(item).join('')}</ol>`;
    return `${crumbs(['Ma révision', 'perso'], [s.title])}<article class="nov nv-home" dir="rtl" lang="ar">
      <header class="nv-cover"><p class="nv-se">${esc(s.series || '')}</p><p class="nv-vol">${esc(s.num)}</p><h1>${esc(s.title)}</h1><div class="nv-rule">${NV_STAR(16)}</div><p class="nv-ge">رواية قانونية</p></header>
      <div class="nv-acts"><a class="nv-btn" href="#perso-${s.id}.${firstNew.id}">${started ? 'تابِع القراءة' : 'ابدأ القراءة'}<small>${esc((firstNew.nov && (firstNew.nov.label + (firstNew.nov.name ? ' · ' + firstNew.nov.name : ''))) || firstNew.title)}</small></a>${s.pdf ? `<a class="nv-btn ghost" href="#lire-${esc(s.pdf)}~maitre">الكتاب مطبوعًا<small>PDF · للقراءة والتنزيل</small></a>` : ''}</div>
      <div class="nv-prog"><span>قرأتَ ${p.d} من ${p.n}</span><i style="--w:${p.pct}%"></i></div>
      <nav class="nv-toc" aria-label="الفهرس"><h2>الفهرس</h2>${toc}</nav></article>`;
  }
  function novelPage(s, i) {
    const l = s.lessons[i], n = l.nov, prev = s.lessons[i - 1], next = s.lessons[i + 1], d = seen(s, l);
    const lab = x => x ? esc((x.nov && x.nov.label) || x.title) : '';
    let main = '';
    if (n.kind === 'front') {
      main = `<header class="nv-ch"><p class="nv-cl">${esc(n.label)}</p><h1>${esc(n.name)}</h1><div class="nv-orn">${NV_STAR(18)}</div></header>
        ${n.epigraph ? `<p class="nv-epi"><span class="nv-qv">${esc(n.epigraph.t)}</span><small>${esc(n.epigraph.src)}</small></p>` : ''}
        <div class="nv-txt">${n.preface.map((t, k) => `<p class="${k ? '' : 'first'}">${nvRich(t)}</p>`).join('')}<p class="nv-sig">منشورات لسان</p></div>
        <h2 class="nv-h2">الشخصيات</h2><dl class="nv-cast">${n.cast.map(([a, b]) => `<div><dt>${esc(a)}</dt><dd>${nvRich(b)}</dd></div>`).join('')}</dl><p class="nv-fic">${esc(n.fiction)}</p>`;
    } else if (n.kind === 'map') {
      main = `<header class="nv-ch"><p class="nv-cl">${esc(n.label)}</p><h1>${esc(n.name)}</h1><div class="nv-orn">${NV_STAR(18)}</div></header><p class="nv-intro">ما يجمعه هذا الجزء من دروس السنة الأولى، وأين تجده في الرواية.</p>${nvNotes([{ table: n.table }])}`;
    } else {
      const txt = n.text.map((t, k) => { let h = nvRich(t); if (!k) { const w = h.split(' '); h = `<span class="nv-lead">${w.slice(0, 3).join(' ')}</span> ${w.slice(3).join(' ')}`; } return `<p class="${k ? '' : 'first'}${t.startsWith('—') ? ' dlg' : ''}">${h}</p>`; }).join('');
      let ap = '';
      if (n.gloss.length) ap += nvSec(`المصطلحات <em>${n.gloss.length}</em>`, `<dl class="nv-gl">${n.gloss.map(g => `<div><dt>${esc(g.ar)}</dt><dd>${nvRich(g.d)}<span class="nv-fr" dir="ltr" lang="fr">${esc(g.fr)}</span></dd></div>`).join('')}</dl>`);
      if (n.qanun.length) ap += nvSec('القاعدة القانونية', `<div class="nv-law">${nvNotes(n.qanun)}</div>`);
      if (n.fiqh.length) ap += nvSec('النظر الفقهي', `<div class="nv-fq">${nvNotes(n.fiqh)}</div>`);
      if (n.q.length) ap += nvSec(`أسئلة المراجعة <em>${n.q.length}</em>`, `<ol class="nv-q">${n.q.map(x => `<li><p>${nvRich(x.q)}</p><details class="nv-ans"><summary>الجواب</summary><p>${nvRich(x.a)}</p></details></li>`).join('')}</ol>`);
      main = `${n.part ? `<div class="nv-part"><span>${esc(n.part.label)}</span><b>${esc(n.part.title)}</b><small>${esc(n.part.sub)}</small></div>` : ''}
        <header class="nv-ch"><p class="nv-cl">${esc(n.label)}</p>${n.name ? `<h1>${esc(n.name)}</h1>` : ''}<div class="nv-orn">${NV_STAR(18)}</div></header>
        <div class="nv-txt">${txt}</div>
        ${ap ? `<section class="nv-ap"><h2 class="nv-aph"><span>في هامش ${n.label === 'تمهيد' ? 'التمهيد' : n.label === 'خاتمة' ? 'الخاتمة' : esc(n.label)}</span></h2>${ap}</section>` : ''}`;
    }
    return `${crumbs(['Ma révision', 'perso'], [s.title, 'perso-' + s.id], [(n.label || l.title)])}
      <article class="nov nv-read" dir="rtl" lang="ar"><p class="nv-run"><a href="#perso-${s.id}">${esc(s.series || '')} · ${esc(s.title)}</a><span>${i + 1} / ${s.lessons.length}</span></p>${main}
      <footer class="nv-foot"><button type="button" class="nv-done" data-perso-done="${s.id}/${l.id}" data-on="✓ قرأتُ هذا" data-off="علِّم بأنّي قرأتُه" aria-pressed="${d}">${d ? '✓ قرأتُ هذا' : 'علِّم بأنّي قرأتُه'}</button>
        <div class="nv-nav">${prev ? `<a href="#perso-${s.id}.${prev.id}" rel="prev"><small>السابق</small>${lab(prev)}</a>` : '<span></span>'}${next ? `<a href="#perso-${s.id}.${next.id}" rel="next"><small>التالي</small>${lab(next)}</a>` : `<a href="#perso-${s.id}"><small>انتهى الجزء</small>الفهرس</a>`}</div></footer></article>`;
  }
  function viewSubject(s) {
    if (isNov(s)) return novelHome(s);
    const p = prog(s);
    return `${crumbs(['Ma révision', 'perso'], [s.title])}<section class="subject-head c-${s.color}"><span class="eyebrow">${esc(s.num)} · Ma révision</span><h1>${s.icon} ${esc(s.title)}</h1>
      <div class="bar"><i style="width:${p.pct}%"></i></div><p class="meta">${p.d} / ${p.n} fiches revues</p>${s.pdf ? `<div class="actions"><a class="btn small" href="#lire-${esc(s.pdf)}~maitre">📕 Le livre (PDF)</a></div>` : ''}${s.sub ? `<p class="lead${s.dir === 'rtl' ? ' perso-ar' : ''}"${s.dir === 'rtl' ? ' dir="rtl" lang="ar"' : ''}>${esc(s.sub)}</p>` : ''}</section>
      <ol class="perso-list${s.dir === 'rtl' ? ' perso-ar' : ''}"${s.dir === 'rtl' ? ' dir="rtl" lang="ar"' : ''}>${s.lessons.map((l, i) => `<li><a href="#perso-${s.id}.${l.id}" class="${seen(s, l) ? 'done' : ''}"><span>${seen(s, l) ? '✓' : i + 1}</span>${esc(l.title)}</a></li>`).join('')}</ol>`;
  }
  const block = (b, s) => b.imgdata ? (/^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(b.imgdata) ? `<figure class="perso-fig"><img src="${b.imgdata}" alt="" loading="lazy"></figure>` : '') : renderBlock(b, s);
  function viewLesson(s, i) {
    if (s.lessons[i].nov) return novelPage(s, i);
    const l = s.lessons[i], prev = s.lessons[i - 1], next = s.lessons[i + 1], d = seen(s, l), text = lessonSpeech(l);
    const fake = { id: 'perso-' + s.id, color: s.color, title: s.title };
    return `${crumbs(['Ma révision', 'perso'], [s.title, 'perso-' + s.id], [`Fiche ${i + 1} / ${s.lessons.length}`])}
      <article class="lesson read c-${s.color} perso-lesson"><span class="eyebrow">${esc(s.num)} · ${esc(s.title)} · fiche ${i + 1} / ${s.lessons.length}</span>
      ${s.dir === 'rtl' ? `<div class="perso-ar" dir="rtl" lang="ar"><h1>${esc(l.title)}</h1>${l.body.map(b => block(b, fake)).join('')}</div>` : `<h1>${esc(l.title)}</h1>
      <div class="actions"><button type="button" class="btn ghost small" data-say="${esc(text)}" data-lang="fr">${typeof ICON === 'string' ? ICON : '▶ '}Écouter la fiche</button></div>
      ${l.body.map(b => block(b, fake)).join('')}`}
      <div class="lesson-foot"><button type="button" class="btn done-toggle" data-perso-done="${s.id}/${l.id}" aria-pressed="${d}">${d ? '✓ Fiche revue' : 'Marquer comme revue'}</button>
        <div class="actions">${prev ? `<a class="btn ghost small" href="#perso-${s.id}.${prev.id}">← Précédente</a>` : ''}<a class="btn small" href="${next ? `#perso-${s.id}.${next.id}` : '#perso-' + s.id}">${next ? 'Suivante →' : 'Retour à la matière'}</a></div></div></article>`;
  }
  function view(h) {
    if (!adm()) return lock;
    if (h === 'perso' || (!P && !R)) return viewIndex();
    const [sid, lid] = h.slice(6).split('.'), s = sub(sid); if (!s) return viewIndex();
    if (!lid) return viewSubject(s);
    const i = s.lessons.findIndex(l => l.id === lid); return i < 0 ? viewSubject(s) : viewLesson(s, i);
  }
  function bind() {}
  document.addEventListener('click', e => {
    const d = e.target.closest('[data-perso-done]');
    if (d) { const k = d.dataset.persoDone, on = d.getAttribute('aria-pressed') !== 'true'; state.perso = state.perso || {};
      if (on) state.perso[k] = 1; else delete state.perso[k]; save('perso'); d.setAttribute('aria-pressed', on ? 'true' : 'false'); d.textContent = on ? (d.dataset.on || '✓ Fiche revue') : (d.dataset.off || 'Marquer comme revue'); return; }
    if (e.target.closest('[data-perso-reload]')) { P = null; R = null; tried = false; rtried = false; err = ''; try { localStorage.removeItem(KEY); localStorage.removeItem(RKEY); } catch (x) {} route(); }
  });
  document.addEventListener('change', e => {
    const inp = e.target.closest('[data-perso-up]'); if (!inp || !inp.files || !inp.files[0]) return;
    const f = inp.files[0], A = AUTH(), msg = () => document.getElementById('perso-msg'), slot = inp.dataset.persoUp === RID ? RID : ID;
    f.arrayBuffer().then(ab => { const u8 = new Uint8Array(ab), txt = new TextDecoder().decode(u8); const data = JSON.parse(txt);
      if (!data || !Array.isArray(data.subjects)) throw new Error('format');
      upMsg = 'Envoi…'; if (msg()) msg().textContent = upMsg;
      if (slot === RID && !data.subjects.every(x => /^p9\d+$/.test(x.id))) throw new Error('format');
      return A.adminMaitrePut(slot, u8, f.name, (i, n) => { upMsg = `Envoi : ${i} / ${n}`; if (msg()) msg().textContent = upMsg; }).then(() => { if (slot === RID) { R = data; try { localStorage.setItem(RKEY, txt); } catch (x) {} upMsg = 'Romans déposés ✓'; } else { P = data; try { localStorage.setItem(KEY, txt); } catch (x) {} upMsg = 'Contenu déposé ✓'; } route(); }); })
      .catch(x => { upMsg = x && x.message === 'format' ? (slot === RID ? 'Ce fichier n’est pas celui des romans (perso-romans.json).' : 'Ce fichier n’est pas le contenu de l’espace (perso-espace.json).') : /permission/i.test((x && (x.code || x.message)) || '') ? 'Envoi refusé : publiez d’abord les nouvelles règles Firebase (page Administration).' : 'L’envoi n’a pas abouti : réessayez.'; if (msg()) msg().textContent = upMsg; });
  });
  // bibliothèque (administration) : la fiche illustrée, rangée comme un livret du maître
  const libRow = () => adm() && typeof maitreRow === 'function' ? `<section class="lib-sec perso-lib" id="lib-perso"><h2>🔐 Ma révision · réservé à l’administration</h2><article class="lib-book lib-docs"><div class="lib-info">
      ${maitreRow({ book: FICHE, name: 'Ma fiche de révision illustrée · Licence 1 Droit', k: 'maitre' })}${((R && R.subjects) || []).filter(x => x.pdf).map(x => maitreRow({ book: x.pdf, name: x.num + ' · ' + x.title, k: 'maitre' })).join('')}<p class="meta"><a href="#perso">Ouvrir mon espace de révision →</a></p></div></article></section>` : '';
  const card = () => adm() ? `<a class="esp-row perso-row" href="#perso"><span class="esp-ic" aria-hidden="true">🔐</span><span class="esp-t"><span class="eyebrow">Espace personnel · administration</span><b>Ma révision</b><small>${P ? subjects().length + ' matières' : 'Contenu à déposer'}</small></span><span class="esp-go" aria-hidden="true">→</span></a>` : '';
  window.lcPerso = { is, view, bind, libRow, card, FICHE, adm };
})();
