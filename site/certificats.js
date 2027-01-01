// ===== Lisân Campus · certificats (parcours et espace complet), vérification publique, suggestions
// Utilise app.js (esc, crumbs, space, spaceOf, subj, SUBJECTS, state, subjectProgress, AUTH, route) et inscription.js (prenomFmt, dateFr).

const CERT_QUIZ = 80;                                    // score minimal à l'évaluation pour obtenir un certificat
// L'évaluation du certificat (#q-…) est enregistrée sous « parcours@eval » ; un quiz réussi à 70 % avant le
// 30 octobre 2026 (ancienne formule, clé « parcours ») reste valable.
const LEGACY_QUIZ = 70, EVAL_KEY = id => id + '@eval';
const quizBest = s => { const e = state.quiz[EVAL_KEY(s.id)], o = state.quiz[s.id]; return e === undefined ? o : (o !== undefined && o >= LEGACY_QUIZ && o > e ? o : e); };
const quizOk = s => (state.quiz[EVAL_KEY(s.id)] || 0) >= CERT_QUIZ || (state.quiz[s.id] || 0) >= LEGACY_QUIZ;
const SITE_URL = 'https://lisan-campus.pages.dev/';
const verifUrl = num => `${SITE_URL}#verifier-${num}`;

// ---------- conditions
function parcoursStatus(s) {
  const p = subjectProgress(s), q = quizBest(s), needQuiz = !!(s.quiz && s.quiz.length), qok = quizOk(s);
  return { p, q, qok, needQuiz, ok: p.n > 0 && p.d === p.n && (!needQuiz || qok) };
}
function spaceStatus(sp) {
  const ss = SUBJECTS.filter(s => spaceOf(s) === sp.id), st = ss.map(parcoursStatus);
  return { ss, st, ok: ss.length > 0 && st.every(x => x.ok), done: st.filter(x => x.ok).length };
}
const myCerts = A => (A && A.user() && A.certs ? A.certs() : []);
const myCertFor = (A, k) => (A && A.user() && A.certFor ? A.certFor(k) : null);
const singleSpace = sp => SUBJECTS.filter(s => spaceOf(s) === sp.id).length === 1;

// ---------- signature numérique (ECDSA P-256) : clés publiques de confiance
// CERT_KEYS : clés publiques fixées dans le code ({ kid, jwk }) ; tant qu'il est vide, la clé publiée par l'administration
// (Firestore cles/certificats) fait foi. Une fois fixée ici, seule une clé de cette liste est acceptée par #verifier.
const CERT_KEYS = [
  { kid: '38A66AD85C371A0F', jwk: { kty: 'EC', crv: 'P-256', x: 'wx5V8ccOrPVy3SbI7o4QBt8O1ptBySoahppR-Kgwa24', y: 'oV4UhViEs4g7icUjaA2Nm6f1RID8seitT_kKRABSh88' } },   // clé des Éditions Lisân (11 décembre 2026), sauvegardée
  { kid: 'B8B4B94EC5C03A32', jwk: { kty: 'EC', crv: 'P-256', x: 'LA848zKvNSwtQCFqLATyUGu-4fe8CNlvnW-hwkdCsDY', y: 'mnS9TUeFLUKNSrJNkF3du7bZ8q9AOPBEz4dIoqsXexY' } },   // première clé, remplacée le même jour (clé privée effacée : ne peut plus signer) ; gardée pour les certificats qu'elle aurait signés
];
const CERT_V = 2;                                        // certificats signés ; v1 (ou sans v) : inscrits au registre avant la signature
// numéro du certificat : tiré du compte et du parcours (le même pour toujours), recalculé par l'administration avant de signer
function numFor(uid, key, year) {
  let h = 5381; for (const ch of uid + '|' + key) h = ((h * 33) ^ ch.charCodeAt(0)) >>> 0;
  let h2 = 52711; for (const ch of key + '|' + uid) h2 = ((h2 * 31) ^ ch.charCodeAt(0)) >>> 0;
  return `LCC-${year || new Date().getFullYear()}-${(h.toString(36) + h2.toString(36)).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8).padEnd(8, '0')}`;
}
const mentionFor = q => q === null || q === undefined ? '' : q >= 95 ? 'Excellent' : q >= 90 ? 'Très bien' : q >= 85 ? 'Bien' : q >= 80 ? 'Assez bien' : 'Passable';
const bestOf = (quiz, id) => { const e = quiz[EVAL_KEY(id)], o = quiz[id]; const v = [e, o >= LEGACY_QUIZ ? o : undefined].filter(x => typeof x === 'number'); return v.length ? Math.max(...v) : undefined; };
const dureeFr = min => { const h = Math.floor(min / 60), m = min % 60; return h ? `${h} h${m ? ' ' + String(m).padStart(2, '0') : ''}` : `${m} min`; };
// Contenu d'un certificat, calculé à partir de la progression réelle (celle de l'élève, ou celle de son compte lue par
// l'administration au moment de signer) : leçons, meilleur score de chaque évaluation, volume de formation, mention.
// Le meilleur score est toujours celui retenu : un sans-faute donne 100 %, jamais moins.
function certCompute(kind, id, prog) {
  const P = { done: prog.done || {}, quiz: prog.quiz || {}, time: prog.time || {} }, why = [];
  const ss = kind === 'parcours' ? [subj(id)].filter(Boolean) : SUBJECTS.filter(s => spaceOf(s) === id);
  if (!ss.length) return { ok: false, why: ['parcours inconnu'] };
  const sp = space(spaceOf(ss[0])), notes = []; let lecons = 0, minutes = 0, slow = 0;
  ss.forEach(s => { const miss = s.lessons.filter(l => !P.done[s.id + '/' + l.id]).length;
    lecons += s.lessons.length; minutes += Math.round(s.lessons.reduce((a, l) => a + needFor(l), 0) / 60);
    slow += s.lessons.filter(l => (P.time[s.id + '/' + l.id] || 0) < needFor(l) - 3).length;
    if (miss) why.push(`${s.title} : ${miss} leçon${miss > 1 ? 's' : ''} non terminée${miss > 1 ? 's' : ''}`);
    if (s.quiz && s.quiz.length) { const q = bestOf(P.quiz, s.id); notes.push([s.title, q === undefined ? null : q]);
      if (q === undefined || (q < CERT_QUIZ && !(P.quiz[s.id] >= LEGACY_QUIZ))) why.push(`${s.title} : évaluation ${q === undefined ? 'pas encore passée' : 'à ' + q + ' % (seuil ' + CERT_QUIZ + ' %)'}`); } });
  const qs = notes.map(n => n[1]).filter(x => typeof x === 'number'), quiz = qs.length ? Math.round(qs.reduce((a, b) => a + b, 0) / qs.length) : null;
  const one = kind === 'espace' && ss.length === 1;
  return { ok: !why.length, why, slow, type: kind, titre: kind === 'parcours' || one ? ss[0].title : sp.title, espace: sp.title, spaceId: sp.id, subjectId: kind === 'parcours' || one ? ss[0].id : null,
    lecons, minutes, quiz, notes: kind === 'espace' && !one ? notes : [], mention: mentionFor(kind === 'parcours' || one ? (notes[0] ? notes[0][1] : null) : quiz) };
}
function certData(kind, obj) {                           // demande de certificat envoyée par l'élève (l'administration recalcule tout avant de signer)
  const A = AUTH(), i = A.info() || {}, u = A.user();
  const name = i.prenom ? { civilite: i.civilite || '', prenom: prenomFmt(i.prenom), nom: String(i.nom || '').toUpperCase() } : (() => { const n = splitName(u.displayName); return { civilite: '', prenom: prenomFmt(n.prenom), nom: n.nom }; })();
  const id = kind === 'parcours' ? obj.id : obj.id, c = certCompute(kind, id, state);
  return Object.assign({ key: (kind === 'parcours' ? 'p:' : 'e:') + id, type: kind, titre: c.titre, espace: c.espace, spaceId: c.spaceId, subjectId: c.subjectId || null, lecons: c.lecons, quiz: c.quiz }, name);
}
// ---------- vérification : texte signé, empreintes, clés
const certPayload = c => JSON.stringify(['LCC2', c.num, c.type, c.titre, c.espace, c.spaceId, c.subjectId || '', c.civilite || '', c.prenom, c.nom,
  Number(c.lecons) || 0, c.quiz === null || c.quiz === undefined ? '' : Number(c.quiz), (c.notes || []).map(n => [n[0], n[1]]), Number(c.minutes) || 0, c.mention || '', c.jour, c.uidh || '']);
const sha = async t => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].map(b => b.toString(16).padStart(2, '0')).join('').toUpperCase();
const unb64u = s => Uint8Array.from(atob(String(s).replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(String(s).length / 4) * 4, '=')), ch => ch.charCodeAt(0));
let certKeysP = null;
function certKeys() {                                    // clés publiques de confiance (fixées dans le code, sinon publiées par l'administration)
  if (certKeysP) return certKeysP;
  const imp = list => Promise.all(list.filter(k => k && k.jwk).map(k => crypto.subtle.importKey('jwk', k.jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']).then(key => ({ kid: k.kid, key })).catch(() => null))).then(r => r.filter(Boolean));
  certKeysP = (CERT_KEYS.length ? imp(CERT_KEYS) : (AUTH() && AUTH().certKey ? AUTH().certKey().then(k => imp(k ? [k] : [])) : Promise.resolve([]))).catch(() => { certKeysP = null; return []; });
  return certKeysP;
}
// état d'un certificat du registre : ok (signature valide), faux (document modifié), ancien (inscrit avant la signature), cle (clé inconnue)
async function certVerify(c) {
  if (!c) return { st: 'absent' };
  if (!c.sig) return { st: c.v >= CERT_V ? 'faux' : 'ancien', ctrl: certCode(c) };
  if (!(window.crypto && crypto.subtle)) return { st: 'cle' };
  const ctrl = (await sha(c.sig)).slice(0, 16).match(/.{4}/g).join('-');
  const keys = await certKeys(), k = keys.find(x => x.kid === c.kid); if (!k) return { st: 'cle', ctrl };
  let ok = false; try { ok = await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, k.key, unb64u(c.sig), new TextEncoder().encode(certPayload(c))); } catch (e) {}
  return { st: ok ? 'ok' : 'faux', ctrl };
}
// empreinte visuelle : une rosace unique, tirée du code de contrôle (deux certificats n'ont jamais la même)
function certPrint(ctrl) {
  const hx = String(ctrl || '0').replace(/[^0-9A-F]/g, '').padEnd(16, '0'), d = i => parseInt(hx[i % hx.length], 16);
  const cols = ['#1e2a5a', '#b8892b', '#0f6b5c', '#7a1f35'], n = 8 + (d(0) % 5) * 2; let g = '';
  for (let r = 0; r < 4; r++) { const R = 30 - r * 6.5, w = 3 + d(r + 3) / 3, off = d(r + 7) * 7;
    for (let k = 0; k < n; k++) g += `<ellipse cx="40" cy="${40 - R / 2}" rx="${(w / 2).toFixed(1)}" ry="${(R / 2).toFixed(1)}" transform="rotate(${(360 / n * k + off).toFixed(1)} 40 40)" fill="none" stroke="${cols[(r + d(r)) % 4]}" stroke-width=".7" opacity=".85"/>`; }
  return `<svg class="cert-fp" viewBox="0 0 80 80" role="img" aria-label="Empreinte visuelle du certificat">${g}<circle cx="40" cy="40" r="3.2" fill="${cols[d(15) % 4]}"/></svg>`;
}

// ---------- bandeaux sur la page d'un parcours et d'un espace
function certPanelSubject(s) {
  const A = AUTH(); if (!A) return '';
  const sp = space(spaceOf(s));
  if (singleSpace(sp)) return certPanelSpace(sp);
  const st = parcoursStatus(s), mine = myCertFor(A, 'p:' + s.id);
  if (mine) return `<div class="cert-panel ok"><span class="cp-ic" aria-hidden="true">🎓</span><div><b>${mine.etat === 'demande' ? 'Votre certificat est en cours de validation.' : 'Votre certificat de réussite est prêt.'}</b><small>N° ${esc(mine.num)} · ${mine.etat === 'demande' ? 'demandé' : 'délivré'} le ${dateFr(mine.date)}</small>${avisLine('p:' + s.id)}</div><a class="btn small" href="#certificat-${mine.num}">Voir mon certificat</a></div>`;
  if (st.ok) return `<div class="cert-panel ok"><span class="cp-ic" aria-hidden="true">🎓</span><div><b>Félicitations ! Vous avez terminé ce parcours.</b><small>Votre certificat de réussite vous attend.${avisAsk('p:' + s.id)}</small>${avisLine('p:' + s.id)}</div>${issueBtn('parcours', s.id, sp)}</div>`;
  return `<div class="cert-panel"><span class="cp-ic" aria-hidden="true">🎓</span><div><b>Certificat de réussite</b><ul class="cp-list">
    <li class="${st.p.d === st.p.n ? 'ok' : ''}">Terminer les ${st.p.n} leçons <span>(${st.p.d} / ${st.p.n})</span></li>
    ${st.needQuiz ? `<li class="${st.qok ? 'ok' : ''}">Réussir l’évaluation avec au moins ${CERT_QUIZ} % <span>(${st.q === undefined ? 'pas encore fait' : 'meilleur score : ' + st.q + ' %'})</span></li>` : ''}</ul></div></div>`;
}
function certPanelSpace(sp) {
  const A = AUTH(); if (!A) return '';
  const st = spaceStatus(sp), mine = myCertFor(A, 'e:' + sp.id), one = singleSpace(sp);
  const title = one ? 'Certificat de réussite' : 'Grand certificat de l’espace';
  if (mine) return `<div class="cert-panel ok gold"><span class="cp-ic" aria-hidden="true">🏅</span><div><b>${mine.etat === 'demande' ? 'Votre ' + title.toLowerCase() + ' est en cours de validation.' : 'Votre ' + title.toLowerCase() + ' est prêt.'}</b><small>N° ${esc(mine.num)} · ${mine.etat === 'demande' ? 'demandé' : 'délivré'} le ${dateFr(mine.date)}</small>${avisLine('e:' + sp.id)}</div><a class="btn small" href="#certificat-${mine.num}">Voir mon certificat</a></div>`;
  if (st.ok) return `<div class="cert-panel ok gold"><span class="cp-ic" aria-hidden="true">🏅</span><div><b>Bravo ! Vous avez terminé ${one ? 'ce parcours' : 'toutes les leçons de cet espace'}.</b><small>Votre ${title.toLowerCase()} vous attend.${avisAsk('e:' + sp.id)}</small>${avisLine('e:' + sp.id)}</div>${issueBtn('espace', sp.id, sp)}</div>`;
  if (one) { const s = st.ss[0], ps = st.st[0];
    return `<div class="cert-panel"><span class="cp-ic" aria-hidden="true">🎓</span><div><b>${title}</b><ul class="cp-list">
      <li class="${ps.p.d === ps.p.n ? 'ok' : ''}">Terminer les ${ps.p.n} leçons <span>(${ps.p.d} / ${ps.p.n})</span></li>
      ${ps.needQuiz ? `<li class="${ps.qok ? 'ok' : ''}">Réussir l’évaluation avec au moins ${CERT_QUIZ} % <span>(${ps.q === undefined ? 'pas encore fait' : 'meilleur score : ' + ps.q + ' %'})</span></li>` : ''}</ul></div></div>`; }
  return `<div class="cert-panel gold"><span class="cp-ic" aria-hidden="true">🏅</span><div><b>${title}</b><small>Il récompense celui qui termine toutes les leçons de l’espace et réussit chaque évaluation (au moins ${CERT_QUIZ} %) : ${st.done} parcours réussi${st.done > 1 ? 's' : ''} sur ${st.ss.length}.</small></div></div>`;
}
function issueBtn(kind, id, sp) {
  const A = AUTH();
  if (!A.user()) return `<button type="button" class="btn small" data-auth="signin">Se connecter pour l’obtenir</button>`;
  if (!A.enrolled(sp.id)) return `<a class="btn small" href="#inscription-${sp.id}">M’inscrire pour l’obtenir</a>`;
  return `<button type="button" class="btn small" data-cert="${kind}:${id}">Obtenir mon certificat</button>`;
}

// ---------- le certificat
function qrSvg(text) {
  if (!window.qrcode) return '';
  const q = qrcode(0, 'M'); q.addData(text); q.make();
  const n = q.getModuleCount(); let d = '';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c} ${r}h1v1h-1z`;
  return `<svg viewBox="-2 -2 ${n + 4} ${n + 4}" role="img" aria-label="Code QR de vérification"><rect x="-2" y="-2" width="${n + 4}" height="${n + 4}" fill="#fff"/><path d="${d}" fill="#141c2e"/></svg>`;
}
// ---------- éléments de sécurité du certificat
// Code d'authenticité : empreinte des données du registre (numéro, titulaire, parcours, résultats).
// Recalculé sur la page de vérification à partir du registre : un document modifié n'a plus le même code.
function certCode(c) {
  const str = [c.num, String(c.prenom || '').trim().toLowerCase(), String(c.nom || '').trim().toUpperCase(), c.type, c.titre, c.espace, Number(c.lecons) || 0, c.quiz === null || c.quiz === undefined ? '-' : Number(c.quiz)].join('|');
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
  for (let i = 0; i < str.length; i++) { const ch = str.charCodeAt(i); h1 = Math.imul(h1 ^ ch, 2654435761); h2 = Math.imul(h2 ^ ch, 1597334677); }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  const hex = ((h2 >>> 0).toString(16).padStart(8, '0') + (h1 >>> 0).toString(16).padStart(8, '0')).toUpperCase().slice(0, 12);
  return hex.match(/.{4}/g).join('-');
}
// fond guilloché (comme sur les billets de banque) : rosace et ondes très fines, difficiles à reproduire à la photocopieuse
const GUIL = (() => {
  let g = '';
  for (let k = 0; k < 48; k++) g += `<ellipse cx="500" cy="372" rx="330" ry="118" transform="rotate(${(k * 3.75).toFixed(2)} 500 372)"/>`;
  for (let k = 0; k < 24; k++) g += `<ellipse cx="500" cy="372" rx="190" ry="62" transform="rotate(${(k * 7.5).toFixed(2)} 500 372)"/>`;
  let w = '';
  for (let r = 0; r < 34; r++) { const y0 = 20 + r * 20; let d = `M0 ${y0}`;
    for (let x = 0; x <= 1000; x += 10) d += ` L${x} ${(y0 + 6 * Math.sin(x / 38 + r * .7) + 3 * Math.sin(x / 11 + r)).toFixed(1)}`;
    w += `<path d="${d}"/>`; }
  return `<g class="g-waves">${w}</g><g class="g-rose">${g}</g>`;
})();
const STAR8 = (cx, cy, r) => { let d = ''; for (let k = 0; k < 16; k++) { const a = Math.PI / 8 * k - Math.PI / 2, rr = k % 2 ? r * .62 : r; d += (k ? 'L' : 'M') + (cx + rr * Math.cos(a)).toFixed(1) + ' ' + (cy + rr * Math.sin(a)).toFixed(1); } return d + 'Z'; };
const CORNER = `<svg class="cert-corner" viewBox="0 0 100 100" aria-hidden="true"><path d="M4 96V30Q4 4 30 4H96" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M12 96V36Q12 12 36 12H96" fill="none" stroke="currentColor" stroke-width=".9"/>
  <path d="${STAR8(34, 34, 16)}" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="34" cy="34" r="4.2" fill="currentColor"/></svg>`;
// le sceau doré, façon autocollant à bord festonné, avec ses rubans
function sticker(id, year, grand) {
  const R1 = 92, R2 = 84, N = 36; let d = '';
  for (let k = 0; k <= N; k++) { const a = 2 * Math.PI * k / N, b = 2 * Math.PI * (k - .5) / N;
    const x = 100 + R1 * Math.cos(a), y = 100 + R1 * Math.sin(a), qx = 100 + (R2 - 6) * Math.cos(b), qy = 100 + (R2 - 6) * Math.sin(b);
    d += k ? ` Q${qx.toFixed(1)} ${qy.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}` : `M${x.toFixed(1)} ${y.toFixed(1)}`; }
  const rib = grand ? '#7a1f35' : '#1e2a5a';
  return `<svg class="cert-sticker" viewBox="0 0 200 250" role="img" aria-label="Sceau d’authenticité de Lisân Campus">
  <defs><linearGradient id="${id}-g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fbe7a1"/><stop offset=".28" stop-color="#d9a842"/><stop offset=".5" stop-color="#fff2c2"/><stop offset=".72" stop-color="#c38f2c"/><stop offset="1" stop-color="#f3d27a"/></linearGradient>
    <linearGradient id="${id}-s" x1="0" y1="0" x2="1" y2="0" gradientTransform="rotate(35)"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".45" stop-color="#fff" stop-opacity=".55"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <path id="${id}-c" d="M100 100m-60 0a60 60 0 1 1 120 0a60 60 0 1 1-120 0"/>
    <filter id="${id}-f" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="3" stdDeviation="3" flood-color="#3b2a05" flood-opacity=".35"/></filter></defs>
  <path d="M62 150L40 240L66 222L80 248L98 160Z" fill="${rib}"/><path d="M138 150L160 240L134 222L120 248L102 160Z" fill="${rib}"/>
  <path d="M62 150L40 240L66 222L80 248L98 160Z" fill="none" stroke="#e6b450" stroke-width="2"/><path d="M138 150L160 240L134 222L120 248L102 160Z" fill="none" stroke="#e6b450" stroke-width="2"/>
  <g filter="url(#${id}-f)"><path d="${d}Z" fill="url(#${id}-g)" stroke="#a87a22" stroke-width="1.2"/></g>
  <circle cx="100" cy="100" r="74" fill="none" stroke="#8a6214" stroke-width="1.4" stroke-dasharray="2 2.4"/>
  <circle cx="100" cy="100" r="70" fill="${rib}"/><circle cx="100" cy="100" r="66" fill="none" stroke="#e6b450" stroke-width="1.6"/>
  <circle cx="100" cy="100" r="44" fill="none" stroke="#e6b450" stroke-width="1"/>
  <text font-size="11.2" font-weight="700" letter-spacing="1.6" fill="#f5d48a" font-family="Atkinson Hyperlegible, sans-serif"><textPath href="#${id}-c">AUTHENTIQUE · LISÂN CAMPUS · VÉRIFIABLE EN LIGNE ·</textPath></text>
  <path d="${STAR8(100, 84, 22)}" fill="#e6b450"/><circle cx="100" cy="84" r="8" fill="${rib}"/>
  <text x="100" y="121" text-anchor="middle" font-size="14" font-weight="700" letter-spacing="2" fill="#f5d48a" font-family="Atkinson Hyperlegible, sans-serif">${grand ? 'GRAND' : 'CERTIFIÉ'}</text>
  <text x="100" y="135" text-anchor="middle" font-size="10" letter-spacing="1.5" fill="#f5d48a" font-family="Atkinson Hyperlegible, sans-serif">${esc(year)}</text>
  <path d="${d}Z" fill="url(#${id}-s)" opacity=".9" pointer-events="none"/></svg>`;
}
const gq = t => `« ${esc(t)} »`;   // espaces insécables à l'intérieur des guillemets
const certName = c => `${c.civilite === 'Madame' ? 'Madame ' : c.civilite === 'Monsieur' ? 'Monsieur ' : ''}${prenomFmt(c.prenom)} ${String(c.nom || '').toUpperCase()}`.trim();
const VS_LABEL = { ok: ['ok', '✓ Signature numérique valide'], ancien: ['old', 'Inscrit au registre (avant la signature numérique)'], attente: ['wait', 'En cours de validation'], faux: ['bad', '✗ Document modifié : signature invalide'], cle: ['old', 'Signature à vérifier en ligne'] };
// le certificat : recto (l'attestation) et verso (relevé de formation) ; vs = état de vérification { st, ctrl }
function certHTML(c, vs) {
  vs = vs || { st: 'attente' };
  const name = certName(c), one = SUBJECTS.filter(s => spaceOf(s) === c.spaceId).length === 1;
  const grand = c.type === 'espace' && !one, signed = vs.st === 'ok', pending = vs.st === 'attente';
  const what = c.type === 'espace' ? (one ? `a suivi avec succès le parcours ${gq(c.titre)}` : `a suivi avec succès l’ensemble des parcours de l’espace ${gq(c.espace)}`)
    : `a suivi avec succès le parcours ${gq(c.titre)} de l’espace ${gq(c.espace)}`;
  const id = 'k' + String(c.num || 'x').replace(/[^A-Za-z0-9]/g, ''), year = String(c.jour || c.date || '').slice(0, 4) || String(new Date().getFullYear());
  const ctrl = vs.ctrl || certCode(c), mention = c.mention || mentionFor(c.quiz), mins = Number(c.minutes) || 0;
  const micro = `LISÂN CAMPUS · CERTIFICAT N° ${c.num} · ${name.toUpperCase()} · CONTRÔLE ${ctrl} · `.repeat(14);
  const res = c.quiz !== null && c.quiz !== undefined ? (grand ? `moyenne des évaluations : ${Number(c.quiz)} %` : `évaluation finale : ${Number(c.quiz)} %`) : '';
  const issued = c.jour || c.date;
  const recto = `<article class="cert${grand ? ' grand' : ''}${pending ? ' pending' : ''}" id="cert" aria-label="Certificat ${esc(c.num)}">
    <div class="cert-in">
      <svg class="cert-guil" viewBox="0 0 1000 744" preserveAspectRatio="none" aria-hidden="true">${GUIL}</svg>
      <svg class="cert-micro" viewBox="0 0 1000 744" preserveAspectRatio="none" aria-hidden="true"><path id="${id}-m" d="M14 14H986V730H14Z" fill="none"/>
        <text font-size="6.2" letter-spacing=".4" font-family="Atkinson Hyperlegible, sans-serif"><textPath href="#${id}-m">${esc(micro)}</textPath></text></svg>
      <img class="cert-wm" src="logo.png" alt="">
      ${CORNER}${CORNER.replace('cert-corner', 'cert-corner tr')}${CORNER.replace('cert-corner', 'cert-corner bl')}${CORNER.replace('cert-corner', 'cert-corner br')}
      ${pending ? '<div class="cert-stamp" aria-hidden="true">En cours de validation · non valable</div>' : ''}
      <header class="cert-head"><img src="logo.png" alt="" width="96" height="96"><div><b>Éditions Lisân</b><span>Lisân Campus · formation en ligne · Abidjan, Côte d’Ivoire</span></div></header>
      <p class="cert-kicker">${grand ? 'Grand certificat' : 'Certificat de réussite'}</p>
      <p class="cert-ar" lang="ar" dir="rtl">${grand ? 'الشهادة الكبرى' : 'شهادة نجاح'}</p>
      <p class="cert-lead">Les Éditions Lisân attestent que</p>
      <h2 class="cert-name">${esc(name)}</h2>
      <p class="cert-text">${what} sur Lisân Campus.</p>
      <ul class="cert-facts"><li><b>${Number(c.lecons) || 0}</b><span>leçons terminées, chacune validée par un exercice réussi sans faute</span></li>
        ${res ? `<li><b>${Number(c.quiz)} %</b><span>${grand ? 'moyenne des évaluations finales' : 'à l’évaluation finale'}</span></li>` : ''}
        ${mention ? `<li><b>${esc(mention)}</b><span>mention</span></li>` : ''}</ul>
      <svg class="cert-orn" viewBox="0 0 240 16" aria-hidden="true"><path d="M0 8H96M144 8H240" stroke="currentColor" stroke-width="1.2"/><path d="${STAR8(120, 8, 7.5)}" fill="currentColor"/><circle cx="104" cy="8" r="2.2" fill="currentColor"/><circle cx="136" cy="8" r="2.2" fill="currentColor"/></svg>
      <footer class="cert-foot">
        <div class="cert-meta"><span>Fait à Abidjan, le</span><b>${issued ? dateFr(issued) : '—'}</b><span>Certificat n°</span><b>${esc(c.num)}</b><span>Code de contrôle</span><b class="cert-code">${esc(ctrl)}</b></div>
        <div class="cert-seal">${sticker(id, year, grand)}</div>
        <div class="cert-sign"><b>Mouhamadou CISSEMA</b><span>Fondateur des Éditions Lisân</span>${signed ? '<i>Signé numériquement</i>' : ''}</div>
        <div class="cert-qr">${qrSvg(verifUrl(c.num))}<span>Scannez pour vérifier</span></div>
      </footer>
      <p class="cert-check">Vérification : lisan-campus.pages.dev/#verifier — le numéro, le nom, les résultats et le code de contrôle doivent correspondre exactement.</p>
    </div></article>`;
  const rows = grand ? (c.notes || []).map(n => `<tr><td>${esc(n[0])}</td><td>${n[1] === null || n[1] === undefined ? '—' : Number(n[1]) + ' %'}</td><td>${esc(mentionFor(n[1]))}</td></tr>`).join('') : '';
  const verso = `<article class="cert cert-verso${grand ? ' grand' : ''}${pending ? ' pending' : ''}" aria-label="Relevé de formation ${esc(c.num)}">
    <div class="cert-in">
      <svg class="cert-guil" viewBox="0 0 1000 744" preserveAspectRatio="none" aria-hidden="true">${GUIL}</svg>
      ${pending ? '<div class="cert-stamp" aria-hidden="true">En cours de validation · non valable</div>' : ''}
      <header class="cv-head"><b>Relevé de formation</b><span>Certificat n° ${esc(c.num)} · ${esc(name)}</span></header>
      <div class="cv-grid">
        <section><h3>La formation</h3><dl>
          <dt>${c.type === 'espace' && !one ? 'Espace' : 'Parcours'}</dt><dd>${esc(c.type === 'espace' && !one ? c.espace : c.titre)}</dd>
          ${c.type === 'parcours' ? `<dt>Espace</dt><dd>${esc(c.espace)}</dd>` : ''}
          <dt>Leçons</dt><dd>${Number(c.lecons) || 0} leçons terminées${mins ? ` · durée d’écoute des leçons : ${dureeFr(mins)}` : ''}</dd>
          <dt>Validation</dt><dd>chaque leçon : mini-exercice réussi sans faute et temps d’étude complet ; ${grand ? 'chaque parcours' : 'le parcours'} : évaluation finale de 20 questions tirées au sort, réussie à ${CERT_QUIZ}&nbsp;% au moins</dd>
          ${res ? `<dt>Résultat</dt><dd>${esc(res)}${mention ? ` · mention ${esc(mention)}` : ''} (meilleur score obtenu)</dd>` : ''}
          <dt>Délivré le</dt><dd>${issued ? dateFr(issued) : '—'}, à Abidjan</dd></dl>
          ${rows ? `<h3>Résultats par parcours</h3><table class="cv-t"><thead><tr><th>Parcours</th><th>Évaluation</th><th>Mention</th></tr></thead><tbody>${rows}</tbody></table>` : ''}
          <p class="cv-scale">Mentions : Excellent (95 % et plus), Très bien (90 %), Bien (85 %), Assez bien (80 %).</p></section>
        <section class="cv-sec"><h3>Authenticité</h3>
          <div class="cv-auth">${certPrint(ctrl)}<div><b class="cv-st ${VS_LABEL[vs.st] ? VS_LABEL[vs.st][0] : 'old'}">${esc((VS_LABEL[vs.st] || VS_LABEL.cle)[1])}</b>
            <small>${signed ? `Ce certificat est signé par la clé des Éditions Lisân (ECDSA P-256, empreinte de la clé ${esc(c.kid || '')}). Le moindre changement d’une lettre, d’un chiffre ou d’une date rend la signature invalide.` : pending ? 'Ce certificat sera signé numériquement par les Éditions Lisân après vérification de la progression.' : 'Inscrit au registre public de Lisân Campus.'}</small></div></div>
          <dl><dt>Code de contrôle</dt><dd class="cert-code">${esc(ctrl)}</dd><dt>Registre</dt><dd>lisan-campus.pages.dev/#verifier-${esc(c.num)}</dd></dl>
          <div class="cv-qr">${qrSvg(verifUrl(c.num))}<span>Vérifier en ligne</span></div>
          <p class="cv-legal">Certificat délivré par les Éditions Lisân (Lisân Campus), organisme privé de formation en ligne. Il atteste le suivi et la réussite d’un parcours de formation ; il ne constitue pas un diplôme d’État. Toute modification de ce document le rend invalide.</p></section>
      </div></div></article>`;
  return `<div class="cert-wrap">${recto}${verso}</div>`;
}
const certActions = c => `<div class="actions cert-actions"><button type="button" class="btn" data-cert-print="1">Imprimer ou enregistrer en PDF</button>
  <button type="button" class="btn ghost" data-cert-share="${esc(c.num)}">Partager le lien de vérification</button></div>
  <p class="meta" id="cert-msg" aria-live="polite">Pour un fichier PDF : touchez « Imprimer », puis choisissez « Enregistrer au format PDF » (deux pages : le certificat et son relevé).</p>`;
const vsBanner = (vs, c) => vs.st === 'ok' ? `<p class="notice ok verify-ok"><b>✓ Certificat authentique.</b> Signature numérique des Éditions Lisân valide : délivré le ${dateFr(c.jour || c.date)} à ${esc(certName(c))}. Code de contrôle <b class="cert-code">${esc(vs.ctrl)}</b>. Le document présenté doit porter exactement les mêmes informations et le même code.</p>`
  : vs.st === 'ancien' ? `<p class="notice ok verify-ok"><b>✓ Certificat inscrit au registre.</b> Délivré le ${dateFr(c.date)} à ${esc(certName(c))}, avant la mise en place de la signature numérique. Code d’authenticité <b class="cert-code">${esc(vs.ctrl)}</b>.</p>`
  : vs.st === 'faux' ? `<p class="notice bad-n"><b>✗ Certificat non authentique.</b> Les informations ne correspondent pas à la signature des Éditions Lisân : le document a été modifié.</p>`
  : vs.st === 'cle' ? `<p class="notice bad-n"><b>La signature n’a pas pu être vérifiée</b> (clé de vérification indisponible). Réessayez avec une connexion internet.</p>` : '';

// ---------- page d'un certificat : le registre fait foi ; tant que la demande n'est pas signée, aperçu marqué « en cours de validation »
function viewCert(num) {
  const A = AUTH(); if (!A) return null;
  return `${crumbs(['Mon compte', 'compte'], ['Certificat'])}<div class="cert-page" id="cert-page"><p class="lead">Chargement du certificat…</p></div>`;
}
function bindCert(num) {
  const box = document.getElementById('cert-page'); if (!box) return;
  const A = AUTH(), mine = myCerts(A).find(c => c.num === num);
  A.getCert(num).then(async c => {
    if (c) { const vs = await certVerify(c); if (location.hash !== '#certificat-' + num) return;
      box.innerHTML = `<h1>${mine ? 'Mon certificat' : 'Certificat'}</h1>${vsBanner(vs, c)}${certHTML(c, vs)}${certActions(c)}`;
      if (mine && vs.st === 'ok' && mine.etat !== 'signe' && A.certMark) A.certMark(num, 'signe'); return; }
    if (mine) { const p = Object.assign({}, mine, certCompute(mine.type, mine.subjectId || mine.spaceId, state), { num, jour: null });
      box.innerHTML = `<h1>Mon certificat</h1><p class="notice"><b>⏳ Demande reçue : votre certificat est en cours de validation.</b> Les Éditions Lisân vérifient votre progression, puis signent numériquement le certificat. Il sera alors valable et vérifiable par tous à cette adresse. Voici son aperçu.</p>${certHTML(p, { st: 'attente' })}`; return; }
    box.innerHTML = '<h1>Certificat introuvable</h1><p class="notice bad-n">Aucun certificat ne correspond à ce numéro.</p>';
  }).catch(() => { box.innerHTML = '<p class="notice bad-n">Le certificat n’a pas pu être chargé. Vérifiez votre connexion internet.</p>'; });
}

// ---------- distinctions Darajât (session 3T) : registre chiffré dans /verification/data.js, déchiffré dans le navigateur avec le code de contrôle
// (le dépôt étant public, aucun nom n'y figure en clair : sans le bon code, rien ne sort du registre). Numéro 3T-S26-NN + code de 4 caractères.
let darajatData = null;
const darajatLoad = () => darajatData || (darajatData = new Promise((ok, ko) => { if (window.DARAJAT) return ok(window.DARAJAT);
  const sc = document.createElement('script'); sc.src = '/verification/data.js'; sc.onload = () => window.DARAJAT ? ok(window.DARAJAT) : ko(); sc.onerror = () => { darajatData = null; ko(); }; document.head.appendChild(sc); }));
async function darajatCheck(n, code, out) {
  const bad = m => { out.innerHTML = `<p class="notice bad-n"><b>✗ Non reconnu.</b> ${m}</p>`; };
  code = String(code || '').trim().toUpperCase();
  if (!code) { out.innerHTML = '<p class="notice">Pour une distinction Darajât, saisissez aussi le code de contrôle de 4 caractères imprimé sur le certificat (à côté du code QR).</p>'; return; }
  if (!window.crypto || !crypto.subtle) return bad('Ce navigateur ne permet pas la vérification.');
  out.innerHTML = '<p class="meta">Vérification…</p>';
  let D; try { D = await darajatLoad(); } catch (e) { return out.innerHTML = '<p class="notice bad-n">Le registre n’a pas pu être chargé. Vérifiez votre connexion internet et réessayez.</p>'; }
  const it = D.items && D.items[n]; if (!it) return bad('Ce numéro ou ce code ne correspond à aucune distinction du registre.');
  const enc = new TextEncoder(), un = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  try {
    const km = await crypto.subtle.importKey('raw', enc.encode(code), 'PBKDF2', false, ['deriveKey']);
    const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: un(it.s), iterations: D.iter, hash: 'SHA-256' }, km, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
    const r = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: un(it.i), additionalData: enc.encode(n) }, key, un(it.c))));
    out.innerHTML = `<p class="notice ok verify-ok"><b>✓ Distinction authentique.</b> Distinction Darajât de la session 3T (2026), décernée à titre personnel par l’Oustaz de la session :</p>
      <section class="panel"><h2>${esc(r.nom)}</h2><p><b>${esc(r.dist)}</b></p><p class="meta">Numéro ${esc(n)}${r.date ? ' · remise le ' + esc(r.date) : ''}. Le document présenté doit porter ce même numéro et ce même nom.</p></section>`;
  } catch (e) { bad('Ce numéro ou ce code ne correspond à aucune distinction du registre.'); }
}

// ---------- vérification publique
function viewVerify(num) {
  const A = AUTH();
  return `${crumbs(['Vérifier un certificat'])}<div class="cert-page"><h1>Vérifier un certificat</h1>
    <p class="lead">Chaque certificat de Lisân Campus porte un numéro, un code de contrôle et un code QR. Saisissez le numéro : la page lit le registre des Éditions Lisân et vérifie la signature numérique du certificat. Les distinctions Darajât de la session 3T se vérifient ici aussi, avec leur numéro et leur code de contrôle.</p>
    <form class="form verify-form" id="verify-form"><label>Numéro du certificat ou de la distinction<input name="num" value="${esc(String(num || '').split('~')[0])}" placeholder="LCC-2026-XXXXXXXX ou 3T-S26-00" autocomplete="off" autocapitalize="characters" required></label>
      <label>Code de contrôle <span class="meta">(distinction Darajât seulement)</span><input name="code" value="${esc(String(num || '').split('~')[1] || '')}" placeholder="4 caractères" maxlength="8" autocomplete="off" autocapitalize="characters"></label>
      <div class="actions"><button type="submit" class="btn">Vérifier</button></div></form>
    <div id="verify-out" aria-live="polite">${A ? '' : '<p class="notice">La vérification n’est pas disponible sur cet aperçu : ouvrez lisan-campus.pages.dev.</p>'}</div>
    <section class="panel"><h2>Comment le certificat est protégé</h2><ul>
      <li><b>Signature numérique</b> : chaque certificat est signé par la clé des Éditions Lisân (ECDSA P-256). Cette page recalcule la signature à partir du nom, du parcours, des résultats et de la date : le moindre changement est détecté.</li>
      <li><b>Registre</b> : seul un certificat vérifié et signé par l’administration entre au registre ; aucun élève ne peut y écrire.</li>
      <li><b>Sur le papier</b> : code de contrôle et empreinte visuelle propres à chaque certificat, code QR, micro-texte au nom du titulaire, fond guilloché et sceau.</li></ul></section></div>`;
}
function bindVerify(num) {
  const f = document.getElementById('verify-form'), out = document.getElementById('verify-out'), A = AUTH();
  const check = (n, code) => { n = String(n || '').trim().toUpperCase().replace(/\s+/g, '');
    if (/^3T-S26-\d\d$/.test(n)) { darajatCheck(n, code, out); return; }
    if (!A) return; if (!/^LCC-\d{4}-[A-Z0-9]{8}$/.test(n)) { out.innerHTML = '<p class="notice bad-n">Ce numéro n’a pas le bon format : il ressemble à LCC-2026-AB12CD34.</p>'; return; }
    out.innerHTML = '<p class="meta">Vérification de la signature…</p>';
    A.getCert(n).then(async c => { if (!c) { out.innerHTML = `<p class="notice bad-n"><b>✗ Aucun certificat ne porte le numéro ${esc(n)}.</b> Vérifiez le numéro, ou écrivez-nous depuis la page Contact.</p>`; return; }
      const vs = await certVerify(c); out.innerHTML = vsBanner(vs, c) + (vs.st === 'faux' ? '' : certHTML(c, vs)); })
      .catch(() => { out.innerHTML = '<p class="notice bad-n">La vérification n’a pas abouti. Vérifiez votre connexion internet et réessayez.</p>'; }); };
  f.addEventListener('submit', e => { e.preventDefault(); const n = f.elements.num.value.trim().toUpperCase(), c = f.elements.code.value.trim().toUpperCase(); history.replaceState(null, '', '#verifier-' + n + (c ? '~' + c : '')); check(n, c); });
  if (num) { const [n, c] = String(num).toUpperCase().split('~'); check(n, c); }
}

// ---------- avis des élèves : à la fin de chaque parcours (clé « p:<parcours> ») et de chaque espace (clé « e:<espace> »)
// Une note de 1 à 5 étoiles, des impressions et des suggestions d'amélioration ; enregistrés dans la fiche de l'élève
// (rubrique « suggestions », type « avis », une entrée par parcours ou espace, modifiable) et lus dans l'onglet Avis de #admin.
// AVIS_POUR_CERTIFICAT : 'non' = avis toujours facultatif ; 'note' = la note en étoiles est demandée avant la délivrance
// d'un certificat (impressions et suggestions facultatives) ; 'complet' = note et impressions demandées.
const AVIS_POUR_CERTIFICAT = 'note';
const AVIS_NOTES = ['', 'Décevant', 'Moyen', 'Bien', 'Très bien', 'Excellent'];
const avisHash = key => '#avis-' + key.replace(':', '~');
const myAvis = key => { const A = AUTH(); return A && A.user() && A.avisFor ? A.avisFor(key) : null; };
const starsTxt = n => '★'.repeat(n) + '☆'.repeat(5 - n);
let avisNext = null;                                     // certificat à délivrer juste après l'avis : { kind, id }
function avisTarget(key) {
  const [t, id] = String(key).split(':');
  if (t === 'p') { const s = subj(id); if (!s) return null; const sp = space(spaceOf(s)); return { kind: 'parcours', obj: s, titre: s.title, sp, ok: parcoursStatus(s).ok, back: '#m-' + s.id }; }
  if (t === 'e') { const sp = space(id); if (!sp) return null; return { kind: 'espace', obj: sp, titre: sp.title, sp, ok: spaceStatus(sp).ok, back: '#espace-' + sp.id }; }
  return null;
}
function avisLine(key) {                                 // dans les bandeaux de fin de parcours ou d'espace
  const A = AUTH(); if (!A || !A.user()) return '';
  const a = myAvis(key);
  return a ? `<small class="avis-done">Votre avis : <span class="st" aria-label="${a.note} étoile${a.note > 1 ? 's' : ''} sur 5">${starsTxt(a.note)}</span> · <a href="${avisHash(key)}">modifier</a></small>`
    : `<a class="avis-cta" href="${avisHash(key)}"><span aria-hidden="true">⭐</span> Donner mon avis sur ${key[0] === 'e' ? 'cet espace' : 'ce parcours'}</a>`;
}
const avisAsk = key => AVIS_POUR_CERTIFICAT !== 'non' && !myAvis(key) && !(AUTH() && AUTH().certFor && AUTH().user() && AUTH().certFor(key)) ? ' Avant de le recevoir, vous donnerez votre avis en quelques secondes.' : '';
function viewAvis(key) {
  const A = AUTH(), T = avisTarget(key), head = T ? crumbs([T.sp.title, 'espace-' + T.sp.id], ['Votre avis']) : crumbs(['Votre avis']);
  if (!T) return `${head}<div class="enroll"><h1>Votre avis</h1><p>Ce parcours n’existe pas.</p></div>`;
  if (!A) return `${head}<div class="enroll"><h1>Votre avis</h1><p>Écrivez-nous depuis la page <a href="#contact">Contact</a>.</p></div>`;
  if (!A.user()) return `${head}<div class="gate"><span class="sp-icon" aria-hidden="true">⭐</span><h1>Votre avis</h1><p class="lead">Connectez-vous pour donner votre avis sur « ${esc(T.titre)} ».</p>
    <div class="actions"><button type="button" class="btn" data-auth="signin">Se connecter avec Google</button></div></div>`;
  if (!T.ok) return `${head}<div class="enroll"><h1>Votre avis sur « ${esc(T.titre)} »</h1><p class="lead">Vous pourrez donner votre avis une fois ${T.kind === 'espace' ? 'cet espace terminé' : 'ce parcours terminé (toutes les leçons et l’évaluation réussie)'}.</p>
    <div class="actions"><a class="btn" href="${T.back}">Revenir ${T.kind === 'espace' ? 'à l’espace' : 'au parcours'}</a></div></div>`;
  const a = myAvis(key) || {}, gate = !!(avisNext && avisHash(avisNext.kind === 'parcours' ? 'p:' + avisNext.id : 'e:' + avisNext.id) === avisHash(key));
  const needImp = AVIS_POUR_CERTIFICAT === 'complet' && gate;
  const what = T.kind === 'espace' ? 'cet espace' : 'ce parcours';
  return `${head}<div class="enroll avis"><span class="eyebrow">Votre avis compte</span><h1>Votre avis sur « ${esc(T.titre)} »</h1>
    <p class="lead">${gate ? 'Avant la délivrance de votre certificat, dites-nous en quelques secondes ce que vous avez pensé de ' + what + '. Votre note n’a aucune incidence sur le certificat : elle sert seulement à améliorer les cours.' : 'Votre note et vos remarques aident les Éditions Lisân à améliorer chaque leçon. Quelques secondes suffisent.'}</p>
    <form class="form enroll-form" id="avis-form" novalidate>
      <fieldset class="group"><legend>Votre note <span class="req" aria-hidden="true">*</span></legend>
        <div class="stars" role="radiogroup" aria-label="Note de 1 à 5 étoiles">${[1, 2, 3, 4, 5].map(n => `<label class="star${a.note >= n ? ' on' : ''}"><input type="radio" name="note" value="${n}"${a.note === n ? ' checked' : ''}><span class="si" aria-hidden="true">★</span><span class="sr">${n} étoile${n > 1 ? 's' : ''} : ${AVIS_NOTES[n]}</span></label>`).join('')}</div>
        <p class="star-l" id="star-l" aria-live="polite">${a.note ? AVIS_NOTES[a.note] : 'Touchez une étoile'}</p><small class="err" id="avis-err" hidden></small></fieldset>
      <fieldset class="group"><legend>Vos impressions${needImp ? ' <span class="req" aria-hidden="true">*</span>' : ' <small>(facultatif)</small>'}</legend>
        <label class="fld"><span class="lbl sr">Vos impressions</span><textarea name="impressions" rows="4" maxlength="1500" placeholder="Ce que vous avez aimé, ce qui vous a été le plus utile, ce qui vous a gêné…">${esc(a.impressions || '')}</textarea></label></fieldset>
      <fieldset class="group"><legend>Vos suggestions d’amélioration <small>(facultatif)</small></legend>
        <label class="fld"><span class="lbl sr">Vos suggestions d’amélioration</span><textarea name="ameliorations" rows="4" maxlength="1500" placeholder="Une leçon à expliquer autrement, un exercice à ajouter, une erreur repérée, une idée…">${esc(a.ameliorations || '')}</textarea></label></fieldset>
      <div class="actions"><button type="submit" class="btn">${gate ? 'Envoyer et recevoir mon certificat' : a.note ? 'Mettre à jour mon avis' : 'Envoyer mon avis'}</button>${gate ? '' : `<a class="btn ghost" href="${T.back}">Plus tard</a>`}</div>
      <p class="meta" id="avis-msg" aria-live="polite"></p></form></div>`;
}
function bindAvis(key) {
  const f = document.getElementById('avis-form'); if (!f) return;
  const T = avisTarget(key), labs = [...f.querySelectorAll('.star')], lab = document.getElementById('star-l'), err = document.getElementById('avis-err');
  const paint = n => labs.forEach((l, i) => l.classList.toggle('on', i < n));
  f.querySelectorAll('[name=note]').forEach(r => r.addEventListener('change', () => { const n = +r.value; paint(n); lab.textContent = AVIS_NOTES[n]; err.hidden = true; }));
  f.addEventListener('submit', e => { e.preventDefault();
    const n = +((f.querySelector('[name=note]:checked') || {}).value || 0);
    const imp = f.elements.impressions.value.trim(), am = f.elements.ameliorations.value.trim();
    const gate = !!(avisNext && (avisNext.kind === 'parcours' ? 'p:' : 'e:') + avisNext.id === key);
    if (!n) { err.textContent = 'Choisissez une note de 1 à 5 étoiles.'; err.hidden = false; return; }
    if (gate && AVIS_POUR_CERTIFICAT === 'complet' && imp.length < 10) { err.textContent = 'Écrivez vos impressions en quelques mots.'; err.hidden = false; return; }
    const m = document.getElementById('avis-msg'), b = f.querySelector('button[type=submit]'); b.disabled = true; m.textContent = 'Envoi…';
    const next = () => {
      if (gate) { const nx = avisNext; avisNext = null; m.textContent = 'Merci ! Délivrance du certificat…'; issueCertFor(nx.kind, nx.kind === 'parcours' ? subj(nx.id) : space(nx.id), b, m); return; }
      m.textContent = 'Merci ! Votre avis a bien été transmis aux Éditions Lisân.'; setTimeout(() => { if (location.hash === avisHash(key)) location.hash = T.back; }, 1600); };
    AUTH().giveAvis({ cle: key, titre: T.titre, espace: T.sp.title, note: n, impressions: imp, ameliorations: am })
      .then(next)
      .catch(er => { if (gate && er && /permission/.test(er.code || er.message || '')) return next();   // l'avis ne doit jamais bloquer le certificat
        b.disabled = false; m.textContent = 'L’envoi n’a pas abouti. Vérifiez votre connexion internet et réessayez.'; });
  });
}
function issueCertFor(kind, obj, btn, msgEl) {           // demande de certificat (vérifiée puis signée par l'administration), puis aperçu
  btn.disabled = true; btn.textContent = 'Envoi de la demande…';
  AUTH().requestCert(certData(kind, obj)).then(c => { location.hash = '#certificat-' + c.num; })
    .catch(err => { btn.disabled = false; btn.textContent = 'Obtenir mon certificat';
      const msg = err && /permission/.test(err.code || err.message || '') ? 'La délivrance des certificats est en cours d’activation. Réessayez un peu plus tard.' : 'La demande n’a pas pu être envoyée. Vérifiez votre connexion internet et réessayez.';
      if (msgEl) msgEl.textContent = msg; else btn.insertAdjacentHTML('afterend', `<small class="err">${msg}</small>`); });
}

// ---------- suggestions
let suggestCtx = '';
const SUGG_TYPES = ['Un nouveau cours ou un nouveau livre', 'Une amélioration d’une leçon', 'Une erreur à corriger', 'Une idée pour le site', 'Autre'];
function viewSuggest() {
  const A = AUTH(), head = crumbs(['Suggérer une idée']);
  const intro = `<p class="lead">Une idée de cours, une amélioration, une erreur repérée ? Les Éditions Lisân lisent chaque suggestion pour faire grandir le Campus.</p>`;
  if (!A) return `${head}<div class="enroll"><h1>Suggérer une idée</h1>${intro}<p>Écrivez-nous depuis la page <a href="#contact">Contact</a>.</p></div>`;
  if (!A.user()) return `${head}<div class="gate"><span class="sp-icon" aria-hidden="true">💡</span><h1>Suggérer une idée</h1>${intro}
    <div class="actions"><button type="button" class="btn" data-auth="signin">Se connecter avec Google</button><a class="btn ghost" href="#contact">Écrire sans compte</a></div></div>`;
  const mine = (A.suggestions ? A.suggestions() : []).slice(0, 5);
  return `${head}<div class="enroll"><h1>Suggérer une idée</h1>${intro}
    <form class="form enroll-form" id="sugg-form" novalidate><fieldset class="group"><legend>Votre suggestion</legend>
      ${suggestCtx ? `<p class="meta">À propos de : <b>${esc(suggestCtx)}</b></p>` : ''}
      ${fieldRadio('type', 'Il s’agit de', SUGG_TYPES, suggestCtx ? SUGG_TYPES[1] : '', { req: 1 })}
      <label class="fld" data-f="texte"><span class="lbl">Votre message <span class="req" aria-hidden="true">*</span></span>
        <textarea name="texte" rows="6" maxlength="2000" required placeholder="Décrivez votre idée le plus précisément possible."></textarea><small class="hint" id="sugg-count">0 / 2000</small><small class="err" hidden></small></label>
    </fieldset><div class="actions"><button type="submit" class="btn">Envoyer ma suggestion</button></div><p class="meta" id="sugg-msg" aria-live="polite"></p></form>
    ${window.lcPron ? `<section class="panel sugg-voice"><h2>🎙️ Vous préférez parler ?</h2><p>Enregistrez votre suggestion de vive voix (une minute au plus) : une prononciation à corriger, une erreur dans un cours, un passage pas clair ou une idée.</p><div class="actions">${lcPron.voice(suggestCtx || 'Boîte à idées', 'suggestion', 'idee').replace('linkbtn sugg-link', 'btn')}</div></section>` : ''}
    ${mine.length ? `<section class="panel"><h2>Mes dernières suggestions</h2>${mine.map(x => `<div class="sugg-item"><small>${dateFr(x.date)} · ${esc(x.type)}${x.contexte ? ' · ' + esc(x.contexte) : ''}</small><p>${esc(x.texte)}</p></div>`).join('')}</section>` : ''}</div>`;
}
function bindSuggest() {
  const f = document.getElementById('sugg-form'); if (!f) return;
  const ta = f.elements.texte, cnt = document.getElementById('sugg-count');
  ta.addEventListener('input', () => { cnt.textContent = `${ta.value.length} / 2000`; });
  f.addEventListener('submit', e => { e.preventDefault(); if (!validate(f)) return;
    if (ta.value.trim().length < 10) { const w = f.querySelector('[data-f="texte"]'); w.classList.add('bad'); const er = w.querySelector('.err'); er.textContent = 'Écrivez au moins quelques mots (10 caractères).'; er.hidden = false; return; }
    const m = document.getElementById('sugg-msg'), b = f.querySelector('button[type=submit]'); b.disabled = true; m.textContent = 'Envoi…';
    AUTH().suggest({ type: (f.querySelector('[name=type]:checked') || {}).value, texte: ta.value.trim(), contexte: suggestCtx })
      .then(() => { suggestCtx = ''; route(); setTimeout(() => { const mm = document.getElementById('sugg-msg'); if (mm) mm.textContent = 'Merci ! Votre suggestion a bien été transmise aux Éditions Lisân.'; }, 30); })
      .catch(() => { b.disabled = false; m.textContent = 'L’envoi n’a pas abouti. Vérifiez votre connexion internet et réessayez.'; }); });
}

// ---------- Mon compte : mes certificats
function certAccountPanel(A) {
  const cs = myCerts(A);
  return `<section class="panel"><h2>Mes certificats</h2>${cs.length ? cs.map(c => `<div class="ins-row"><div><b>${c.type === 'espace' ? '🏅' : '🎓'} ${esc(c.titre)}</b><small>N° ${esc(c.num)} · ${c.etat === 'demande' ? 'en cours de validation, demandé' : 'délivré'} le ${dateFr(c.date)}</small></div>
    <div class="actions"><a class="btn small" href="#certificat-${c.num}">Voir</a></div></div>`).join('')
    : `<p>Terminez toutes les leçons d’un parcours et réussissez son évaluation (au moins ${CERT_QUIZ} %) : votre certificat de réussite sera délivré ici. En terminant tout un espace, vous obtenez son grand certificat.</p>`}
    <p class="meta"><a href="#verifier">Vérifier un certificat</a></p></section>`;
}

// ---------- actions
document.addEventListener('click', e => {
  const sg = e.target.closest('[data-suggest]');
  if (sg) { suggestCtx = sg.dataset.suggest || ''; location.hash = '#suggestion'; return; }
  const ci = e.target.closest('[data-cert]');
  if (ci && AUTH()) { const [kind, id] = ci.dataset.cert.split(':'); const obj = kind === 'parcours' ? subj(id) : space(id); if (!obj) return;
    const st = kind === 'parcours' ? parcoursStatus(obj) : spaceStatus(obj); if (!st.ok) return;
    const key = (kind === 'parcours' ? 'p:' : 'e:') + id;
    if (AVIS_POUR_CERTIFICAT !== 'non' && !myAvis(key)) { avisNext = { kind, id }; location.hash = avisHash(key); return; }
    issueCertFor(kind, obj, ci);
    return; }
  // impression : polices du certificat (calligraphie du titre arabe comprise) chargées avant d'imprimer
  if (e.target.closest('[data-cert-print]')) { const go = () => { certSheets(); const ua = navigator.userAgent || ''; document.body.classList.toggle('cert-port', /Android|iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)); document.body.classList.add('printing-cert'); window.print(); };
    const f = document.fonts; if (f && f.load) Promise.race([Promise.all(['700 40px "Aref Ruqaa"', '800 40px Literata', '600 40px Literata'].map(x => f.load(x, 'شهادة نجاح Certificat'))), new Promise(r => setTimeout(r, 2500))]).then(go, go); else go(); return; }
  const sh = e.target.closest('[data-cert-share]');
  if (sh) { const url = verifUrl(sh.dataset.certShare), m = document.getElementById('cert-msg');
    if (navigator.share) navigator.share({ title: 'Mon certificat Lisân Campus', text: 'Mon certificat de réussite Lisân Campus, vérifiable en ligne :', url }).catch(() => {});
    else if (navigator.clipboard) navigator.clipboard.writeText(url).then(() => { m.textContent = 'Lien de vérification copié : ' + url; }, () => { m.textContent = url; });
    else m.textContent = url; }
});
// chaque page du certificat dans sa feuille A4 : en paysage telle quelle ; si le téléphone imprime en portrait (Android ignore souvent
// l'orientation demandée par la page), la feuille est tournée d'un quart de tour pour remplir la page, une page par feuille
function certSheets() { document.querySelectorAll('.cert-wrap > .cert').forEach(c => { const s = document.createElement('div'), r = document.createElement('div'); s.className = 'cert-sheet'; r.className = 'cert-rot'; c.before(s); s.appendChild(r); r.appendChild(c); }); }
window.addEventListener('afterprint', () => document.body.classList.remove('printing-cert'));
window.addEventListener('hashchange', () => document.body.classList.remove('printing-cert'));
