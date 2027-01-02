// ===== Lisân Campus · connexion avec Google et inscription par espace (Firebase)
// S'active seulement si config.js définit window.LISAN_FIREBASE (réglages du projet Firebase).
(function () {
  const CFG = window.LISAN_FIREBASE;
  if (!CFG || !CFG.apiKey) return;                       // pas de configuration : le site reste en accès libre
  const V = '10.12.2', BASE = `https://www.gstatic.com/firebasejs/${V}/`;
  const load = src => new Promise((ok, ko) => { const s = document.createElement('script'); s.src = src; s.async = false; s.onload = ok; s.onerror = ko; document.head.appendChild(s); });
  const cache = { get(k, d) { try { const v = localStorage.getItem('lc.auth.' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
                  set(k, v) { try { localStorage.setItem('lc.auth.' + k, JSON.stringify(v)); } catch (e) {} } };
  let fb = null, user = null, profile = cache.get('profile', null), timer = null, pending = true;
  const lastUser = cache.get('user', null);              // élève de la dernière visite (avant la réponse de Google)
  // La progression appartient au COMPTE : elle est enregistrée dans Firestore (users/{uid}.progress) au fur et à mesure, et l'appareil n'en
  // garde qu'une copie. Elle n'est jamais envoyée au compte avant d'avoir été lue sur le serveur (synced = uid lu), pour ne rien écraser.
  // La déconnexion ne l'efface pas. La copie de l'appareil appartient à un compte (lc.auth.owner) : si un autre compte se connecte sur cet
  // appareil, elle est mise de côté pour son propriétaire (lc.auth.bk.<uid>, réunie à son compte à sa prochaine connexion), puis l'appareil
  // repart de la progression du nouveau compte.
  let synced = null, retryN = 0, unsub = null, readAt = 0;
  const MAPS = ['done', 'quiz', 'known', 'words', 'time', 'days', 'rev', 'minis', 'xpb', 'shadow', 'perso', 'lues'];
  const PKEYS = MAPS.concat(['last', 'quest']);
  function localCopy() {                                 // la progression de l'appareil, au format du compte
    const o = {}; MAPS.forEach(k => { o[k] = state[k] || {}; });
    if (state.last && state.last.route) o.last = state.last;
    const q = store.get('quest', null); if (q && q.d) o.quest = { [q.d]: q };
    return o;
  }
  function clearLocal() { MAPS.forEach(k => { state[k] = {}; store.set(k, {}); }); state.last = null; store.set('last', null); store.set('quest', null); }
  const bkKey = uid => 'lc.auth.bk.' + uid;
  function stash(uid) {                                  // copie de côté de la progression d'un autre compte (jamais perdue)
    if (!uid) return;
    try { const prev = JSON.parse(localStorage.getItem(bkKey(uid)) || 'null'); const cur = localCopy();
      localStorage.setItem(bkKey(uid), JSON.stringify(prev ? mergeInto(prev, cur) : cur)); } catch (e) {}
  }
  let acces = cache.get('acces', null);               // parcours ouverts par l'administrateur pour cet élève (acces/{uid})
  const me = () => user || (pending ? cache.get('user', null) : null);   // élève connu, même avant la réponse de Google
  const LisanAuth = {
    enabled: true,
    likely: !!profile,                                    // connecté lors de la dernière visite (fiche gardée en mémoire)
    // avant la réponse de Google (quelques secondes au démarrage), on reprend l'élève de la dernière visite,
    // pour afficher aussitôt sa page ; la connexion réelle confirme ou corrige dès qu'elle répond.
    user: me,
    enrolled: id => !!(me() && profile && profile.spaces && profile.spaces[id] && profile.spaces[id].num),
    enrollment: id => (me() && profile && profile.spaces && profile.spaces[id] && profile.spaces[id].num) ? profile.spaces[id] : null,
    info: () => (me() && profile && profile.info) || null,
    // parcours ouvert à cet élève par l'administrateur, sans avoir réussi le parcours précédent (collection acces)
    unlocked: id => !!(me() && acces && acces.uid === (me() || {}).uid && acces.parcours && acces.parcours[id]),
    signIn() {
      if (!fb) return Promise.reject(new Error('Connexion indisponible'));
      warmNet();
      const p = new fb.auth.GoogleAuthProvider(); p.setCustomParameters({ prompt: 'select_account' });
      return fb.auth().signInWithPopup(p).catch(e => {
        if (e && /popup-blocked|operation-not-supported/.test(e.code || '')) return fb.auth().signInWithRedirect(p);
        if (e && /popup-closed|cancelled-popup/.test(e.code || '')) throw e;
        alertMsg('La connexion n’a pas abouti. Vérifiez votre connexion internet et réessayez.'); throw e;
      });
    },
    // la déconnexion ferme seulement la session : dernier envoi de la progression au compte, sans rien effacer
    // (la copie de l'appareil reste à son propriétaire ; si un autre compte se connecte ici, elle est mise de côté pour lui)
    async signOut() {
      if (!fb) return;
      if (user && synced === user.uid) {
        clearTimeout(timer); timer = null; dueAt = 0;
        await Promise.race([doc().set({ progress: progressData() }, { merge: true }).catch(() => {}), new Promise(r => setTimeout(r, 4000))]);
      }
      if (unsub) { unsub(); unsub = null; }
      await fb.auth().signOut();
    },
    // vrai tant que la progression du compte n'a pas encore été lue sur le serveur (accueil : « Récupération de votre progression… »)
    syncing: () => { const u = me(); return !!(u && synced !== u.uid); },
    enroll(id, info, reponses) {                         // fiche personnelle + inscription à un espace
      if (!user) return Promise.reject(new Error('non connecté'));
      const num = numero(id), date = new Date().toISOString();
      const data = { profile: Object.assign({}, info, { updatedAt: fb.firestore.FieldValue.serverTimestamp() }),
        spaces: { [id]: { num, date: fb.firestore.FieldValue.serverTimestamp(), reponses: reponses || {}, attestation: true, conditions: true } } };
      return within(doc().set(data, { merge: true })).then(() => {
        profile = profile || { spaces: {} }; profile.spaces = profile.spaces || {};
        profile.info = Object.assign({}, info); profile.spaces[id] = { num, date, reponses: reponses || {} };
        cache.set('profile', profile); return profile.spaces[id];
      });
    },
    saveInfo(info) {
      if (!user) return Promise.reject(new Error('non connecté'));
      return within(doc().set({ profile: Object.assign({}, info, { updatedAt: fb.firestore.FieldValue.serverTimestamp() }) }, { merge: true }))
        .then(() => { profile = profile || { spaces: {} }; profile.info = Object.assign({}, info); cache.set('profile', profile); });
    },
    unenroll(id) {
      if (!user) return Promise.resolve();
      return within(doc().update({ ['spaces.' + id]: fb.firestore.FieldValue.delete() }))
        .then(() => { if (profile && profile.spaces) delete profile.spaces[id]; cache.set('profile', profile); });
    },
    async adminList() {                                  // administration : toutes les fiches (règle Firestore réservée à l'administrateur)
      if (!user) throw Object.assign(new Error('non connecté'), { code: 'unauthenticated' });
      const snap = await fb.firestore().collection('users').get({ source: 'server' });
      return snap.docs.map(adminRow);
    },
    // administration en direct : la liste se met à jour dès qu'un élève se connecte, s'inscrit ou progresse
    // (une lecture par fiche au départ, puis une lecture par fiche modifiée) ; renvoie la fonction qui arrête l'écoute
    adminWatch(onList, onErr) {
      if (!user) { onErr(Object.assign(new Error('non connecté'), { code: 'unauthenticated' })); return () => {}; }
      return fb.firestore().collection('users').onSnapshot({ includeMetadataChanges: false },
        snap => onList(snap.docs.map(adminRow), snap.docChanges().map(c => ({ type: c.type, uid: c.doc.id })), snap.metadata.fromCache), onErr);
    },

    uid: () => user && user.uid,
    async adminRegistry() {                              // administration : numéros présents au registre des certificats
      const snap = await fb.firestore().collection('certificats').get({ source: 'server' }); return new Set(snap.docs.map(d => d.id));
    },
    adminRevoke: num => within(fb.firestore().collection('certificats').doc(num).delete()),
    certs: () => Object.values((me() && profile && profile.certs) || {}).sort((a, b) => String(b.date).localeCompare(String(a.date))),
    certFor: key => Object.values((me() && profile && profile.certs) || {}).find(c => c.key === key) || null,
    // demande de certificat (règles v11) : l'élève ne peut plus écrire au registre ; il envoie une demande (demandes/{num}),
    // que l'administration vérifie (progression réelle du compte), signe numériquement et inscrit au registre (certificats/{num})
    async requestCert(c) {
      if (!user) throw Object.assign(new Error('non connecté'), { code: 'unauthenticated' });
      const num = numFor(user.uid, c.key), db = fb.firestore();
      try { const reg = await db.collection('certificats').doc(num).get(); if (reg.exists) { const o = reg.data(), out = Object.assign({}, o, { date: iso(o.date), etat: 'signe' }); profile.certs = profile.certs || {}; profile.certs[num] = out; cache.set('profile', profile); return out; } } catch (e) {}
      const rec = { num, uid: user.uid, key: c.key, type: c.type, titre: c.titre, espace: c.espace, spaceId: c.spaceId, subjectId: c.subjectId || null,
        civilite: c.civilite || '', prenom: String(c.prenom || '').slice(0, 80), nom: String(c.nom || '').slice(0, 80), date: fb.firestore.FieldValue.serverTimestamp() };
      const mineRec = Object.assign({}, rec, { lecons: c.lecons, quiz: c.quiz, etat: 'demande' }); delete mineRec.uid;
      const batch = db.batch(); batch.set(db.collection('demandes').doc(num), rec); batch.set(doc(), { certificats: { [num]: mineRec } }, { merge: true });
      await within(batch.commit(), 15000);
      const out = Object.assign({}, mineRec, { date: new Date().toISOString() });
      profile.certs = profile.certs || {}; profile.certs[num] = out; cache.set('profile', profile); return out;
    },
    certMark(num, etat) { if (!user || !profile || !profile.certs || !profile.certs[num]) return; profile.certs[num].etat = etat; cache.set('profile', profile);
      doc().set({ certificats: { [num]: { etat } } }, { merge: true }).catch(() => {}); },
    // clé publique de vérification publiée par l'administration (cles/certificats, lue par tous)
    async certKey() { const d = await fb.firestore().collection('cles').doc('certificats').get(); return d.exists ? d.data() : null; },
    adminSetCertKey: k => fb.firestore().collection('cles').doc('certificats').set({ kid: k.kid, jwk: k.jwk, maj: fb.firestore.FieldValue.serverTimestamp() }),
    adminCertResign: (num, sig, kid) => fb.firestore().collection('certificats').doc(num).update({ sig, kid }),   // nouvelle signature, même contenu (clé remplacée)
    async adminDemandes() { const snap = await fb.firestore().collection('demandes').get({ source: 'server' }); return snap.docs.map(d => Object.assign({ id: d.id }, d.data(), { date: iso(d.data().date) })); },
    async adminCertDocs() { const snap = await fb.firestore().collection('certificats').get({ source: 'server' }); return snap.docs.map(d => Object.assign({ id: d.id }, d.data(), { date: iso(d.data().date) })); },
    adminSignCert(rec) {                                 // inscrit au registre le certificat signé et retire la demande
      const db = fb.firestore(), b = db.batch(), uid = rec._uid; rec = Object.assign({}, rec); delete rec._uid;
      b.set(db.collection('certificats').doc(rec.num), Object.assign({}, rec, { date: fb.firestore.FieldValue.serverTimestamp() }));
      if (uid) b.set(db.collection('certproprio').doc(rec.num), { uid });   // propriétaire, lu seulement par les règles (suppression du compte)
      b.delete(db.collection('demandes').doc(rec.num)); return within(b.commit(), 15000);
    },
    adminRefuseCert: num => fb.firestore().collection('demandes').doc(num).delete(),
    async getCert(num) {                                 // vérification publique d'un certificat
      if (!/^LCC-\d{4}-[A-Z0-9]{8}$/.test(num)) return null;
      const snap = await fb.firestore().collection('certificats').doc(num).get({ source: 'server' });
      if (!snap.exists) return null; const o = snap.data(); return Object.assign({}, o, { date: iso(o.date) });
    },
    // administrateurs du site (identifiants de compte), rangés dans maitre/administrateurs (administration seule) : liste reprise par
    // rulesFor() pour que des règles republiées n'écartent jamais l'autre administrateur ; l'accès réel vient des règles publiées
    // suggestions marquées traitées ou à traiter par l'administrateur (maitre/suggestions, aucune règle à republier)
    async adminSuggGet() { const d = await fb.firestore().collection('maitre').doc('suggestions').get({ source: 'server' }); return (d.exists && d.data().m) || {}; },
    adminSuggSet(k, v) { return within(fb.firestore().collection('maitre').doc('suggestions').set({ m: { [k]: +v || 0 }, maj: fb.firestore.FieldValue.serverTimestamp() }, { merge: true }), 15000); },
    async adminAdmins() { const d = await fb.firestore().collection('maitre').doc('administrateurs').get({ source: 'server' }); const x = d.exists ? d.data() : {}; return Array.isArray(x.uids) ? x.uids.filter(v => typeof v === 'string') : []; },
    async adminSetAdmins(uids) { await fb.firestore().collection('maitre').doc('administrateurs').set({ uids, maj: fb.firestore.FieldValue.serverTimestamp() }); },
    async adminProbe() {                                 // ce compte est-il l'administrateur ? (seul isAdmin() peut lister les comptes)
      if (!user) return false;
      try { await fb.firestore().collection('users').limit(1).get({ source: 'server' }); return true; }
      catch (e) { if (/permission/.test((e && (e.code || e.message)) || '')) return false; throw e; }
    },
    async certRulesOk() {                                // les règles Firestore autorisent-elles déjà les certificats ?
      try { await fb.firestore().collection('regles').doc('v11').get({ source: 'server' }); return true; }
      catch (e) { return /permission/.test((e && (e.code || e.message)) || '') ? false : null; }   // null : vérification impossible (réseau)
    },
    // classement de la semaine (collection classement/{uid}) : lu par les élèves connectés, écrit par chacun pour sa ligne
    async boardList(sem) {
      const snap = await fb.firestore().collection('classement').where('sem', '==', sem).limit(500).get();
      return snap.docs.map(d => Object.assign({ uid: d.id }, d.data()));
    },
    boardPut(rec) { if (!user) return Promise.reject(new Error('non connecté'));
      return within(fb.firestore().collection('classement').doc(user.uid).set(Object.assign({}, rec, { maj: fb.firestore.FieldValue.serverTimestamp() }))); },
    boardLeave(uid) { if (!user) return Promise.resolve(); return within(fb.firestore().collection('classement').doc(uid || user.uid).delete()); },
    sendMessage(x) {                                     // formulaire de contact : enregistré dans Firebase, lu par l'administrateur
      const rec = { nom: String(x.nom || '').slice(0, 100), email: String(x.email || '').slice(0, 150), sujet: String(x.sujet || '').slice(0, 80),
        message: String(x.message || '').slice(0, 4000), date: fb.firestore.FieldValue.serverTimestamp() };
      if (user) rec.uid = user.uid;
      return within(fb.firestore().collection('messages').add(rec), 15000);
    },
    async adminMessages() {                              // administration : messages du formulaire de contact
      const snap = await fb.firestore().collection('messages').get({ source: 'server' });
      return snap.docs.map(d => Object.assign({ id: d.id }, d.data(), { date: iso(d.data().date) })).sort((a, b) => String(b.date).localeCompare(String(a.date)));
    },
    adminDeleteMessage: id => within(fb.firestore().collection('messages').doc(id).delete()),
    // suggestions vocales (prononce.js, règles v10) : l'élève connecté envoie (prononciation, erreur, passage pas clair, idée),
    // l'administrateur seul écoute, valide (lexique en ligne ou correction à faire) et marque « corrigée »
    sendPron(x) {
      if (!user) return Promise.reject(new Error('non connecté'));
      const cat = ['pron', 'erreur', 'flou', 'idee'].includes(x.cat) ? x.cat : 'pron';
      const rec = { uid: user.uid, nom: String(user.displayName || '').slice(0, 100), cat, lieu: String(x.lieu || '').slice(0, 200), route: String(x.route || '').slice(0, 200),
        mot: String(x.mot || '').slice(0, 200), extrait: String(x.extrait || '').slice(0, 300), note: String(x.note || '').slice(0, 600), audio: String(x.audio || ''),
        mime: String(x.mime || '').slice(0, 40), dur: Math.max(0.1, Math.min(61, +x.dur || 0)), date: fb.firestore.FieldValue.serverTimestamp() };
      return within(fb.firestore().collection('prononciations').add(rec), 30000).then(r => { if (!r) throw new Error('délai'); return r; });
    },
    async adminPron() {
      const snap = await fb.firestore().collection('prononciations').get({ source: 'server' });
      return snap.docs.map(d => Object.assign({ id: d.id }, d.data(), { date: iso(d.data().date), le: iso(d.data().le) })).sort((a, b) => String(b.date).localeCompare(String(a.date)));
    },
    adminPronDone: (id, v) => within(fb.firestore().collection('prononciations').doc(id).update({ fait: !!v })),
    adminPronSet: (id, f) => fb.firestore().collection('prononciations').doc(id).update(Object.assign({}, f, f.audio === null ? { audio: fb.firestore.FieldValue.delete() } : {}, { le: fb.firestore.FieldValue.serverTimestamp() })),
    // lexique en ligne (règles v10 : lu par tous, écrit par l'administrateur) : { en: { mot: dit }, fr: { mot: dit }, maj }
    async adminLexGet() { const d = await fb.firestore().collection('lexique').doc('actif').get({ source: 'server' }); return d.exists ? d.data() : {}; },
    adminLexSet: (lang, mot, dit) => fb.firestore().collection('lexique').doc('actif').set({ [lang]: { [mot]: dit }, maj: fb.firestore.FieldValue.serverTimestamp() }, { merge: true }).then(() => loadLex(true)),
    adminLexDel: (lang, mot) => fb.firestore().collection('lexique').doc('actif').update(new fb.firestore.FieldPath(lang, mot), fb.firestore.FieldValue.delete(), 'maj', fb.firestore.FieldValue.serverTimestamp()).then(() => loadLex(true)),
    // remerciement à l'élève dont la suggestion a été prise en compte (merci/{uid} : écrit par l'administrateur, lu par l'élève)
    adminMerci: (uid, item) => fb.firestore().collection('merci').doc(uid).set({ items: fb.firestore.FieldValue.arrayUnion(item) }, { merge: true }),
    async merciGet() {
      if (!user) return [];
      try { const d = await fb.firestore().collection('merci').doc(user.uid).get(); return d.exists ? (d.data().items || []) : []; } catch (e) { return []; }
    },
    adminPronDel: id => within(fb.firestore().collection('prononciations').doc(id).delete()),
    // Livrets du maître (administrateur seul, règles v6) : le PDF est rangé dans Firestore en morceaux de 700 Ko,
    // maitre/{livre} (parts, size, name, at) et maitre/{livre}/parts/{i} (d : octets) ; il n'est jamais déposé sur le site public.
    async adminMaitreInfo() {
      const snap = await fb.firestore().collection('maitre').get({ source: 'server' });
      const out = {}; snap.docs.forEach(d => { const x = d.data() || {}; out[d.id] = { parts: x.parts || 0, size: x.size || 0, name: x.name || '', at: iso(x.at) }; }); return out;
    },
    async adminMaitreGet(id) {
      const ref = fb.firestore().collection('maitre').doc(id), m = (await ref.get({ source: 'server' })).data();
      if (!m || !m.parts) return null;
      const snaps = await Promise.all(Array.from({ length: m.parts }, (_, i) => ref.collection('parts').doc(String(i)).get({ source: 'server' })));
      const bufs = snaps.map(s => s.data().d.toUint8Array()), out = new Uint8Array(bufs.reduce((n, b) => n + b.length, 0));
      let o = 0; bufs.forEach(b => { out.set(b, o); o += b.length; }); return out;
    },
    async adminMaitrePut(id, buf, name, prog) {
      const CH = 700000, N = Math.ceil(buf.length / CH), ref = fb.firestore().collection('maitre').doc(id);
      const old = (await ref.get({ source: 'server' })).data();
      for (let i = 0; i < N; i++) {
        await within(ref.collection('parts').doc(String(i)).set({ d: fb.firestore.Blob.fromUint8Array(buf.subarray(i * CH, (i + 1) * CH)) }), 120000);
        if (prog) prog(i + 1, N);
      }
      await within(ref.set({ parts: N, size: buf.length, name: String(name || '').slice(0, 120), at: fb.firestore.FieldValue.serverTimestamp() }), 30000);
      for (let i = N; old && i < (old.parts || 0); i++) { try { await ref.collection('parts').doc(String(i)).delete(); } catch (e) {} }
      return N;
    },
    // Studio d'enregistrement de l'espace Arabe (administrateur seul, sous maitre/ : aucune règle à republier) :
    // maitre/studio-arabe (i : { <empreinte du texte> : { d, at } }) et maitre/studio-arabe/clips/<empreinte> (b : octets, m : type, t : texte, d : durée)
    async adminStudioIndex() {
      const x = (await fb.firestore().collection('maitre').doc('studio-arabe').get({ source: 'server' })).data() || {};
      const out = {}; Object.entries(x.i || {}).forEach(([h, v]) => { out[h] = { d: (v && v.d) || 0, at: iso(v && v.at) }; }); return out;
    },
    async adminStudioPut(h, u8, mime, d, t) {
      const ref = fb.firestore().collection('maitre').doc('studio-arabe');
      await within(ref.collection('clips').doc(h).set({ b: fb.firestore.Blob.fromUint8Array(u8), m: String(mime || '').slice(0, 60), t: String(t || '').slice(0, 2000), d: +d || 0, at: fb.firestore.FieldValue.serverTimestamp() }), 60000);
      await within(ref.set({ i: { [h]: { d: +d || 0, at: fb.firestore.FieldValue.serverTimestamp() } }, at: fb.firestore.FieldValue.serverTimestamp() }, { merge: true }), 30000);
    },
    async adminStudioGet(h) {
      const x = (await fb.firestore().collection('maitre').doc('studio-arabe').collection('clips').doc(h).get({ source: 'server' })).data();
      return x && x.b ? { u8: x.b.toUint8Array(), m: x.m || 'audio/webm', t: x.t || '', d: x.d || 0 } : null;
    },
    // félicitations déjà envoyées : une ligne par élève (felicitations/{uid}), une entrée par événement (ev : { 'p:<parcours>' | 'e:<espace>' : { d, via } })
    async adminFelic() {
      const snap = await fb.firestore().collection('felicitations').get({ source: 'server' });
      const out = {}; snap.docs.forEach(d => { out[d.id] = (d.data() || {}).ev || {}; }); return out;
    },
    adminSetFelic(uid, ev, val) {                        // val = { d, via } pour marquer l'envoi, null pour le retirer
      const ref = fb.firestore().collection('felicitations').doc(uid);
      return within(ref.set({ ev: { [ev]: val ? { d: +val.d || Date.now(), via: String(val.via || '').slice(0, 12) } : fb.firestore.FieldValue.delete() },
        maj: fb.firestore.FieldValue.serverTimestamp() }, { merge: true }), 15000);
    },
    async adminAcces() {                                 // administration : parcours ouverts à des élèves, par compte
      const snap = await fb.firestore().collection('acces').get({ source: 'server' });
      const out = {}; snap.docs.forEach(d => { out[d.id] = d.data() || {}; }); return out;
    },
    adminSetAcces(uid, subjectId, on, nom) {             // ouvre (ou referme) un parcours pour un seul élève
      const ref = fb.firestore().collection('acces').doc(uid);
      return within(ref.set({ parcours: { [subjectId]: on ? true : fb.firestore.FieldValue.delete() }, nom: String(nom || '').slice(0, 80),
        maj: fb.firestore.FieldValue.serverTimestamp() }, { merge: true }), 15000);
    },
    suggestions: () => Object.values((me() && profile && profile.sugg) || {}).sort((a, b) => String(b.date).localeCompare(String(a.date))),
    avisFor: key => ((me() && profile && profile.avis) || {})[key] || null,
    giveAvis(x) {                                        // avis de fin de parcours ou d'espace : une entrée par clé, dans la rubrique « suggestions »
      if (!user) return Promise.reject(new Error('non connecté'));
      const cle = String(x.cle || '').slice(0, 60), id = 'avis_' + cle.replace(/[^a-z0-9]+/gi, '_');
      const note = Math.max(1, Math.min(5, Math.round(+x.note || 0)));
      const rec = { type: 'avis', cle, titre: String(x.titre || '').slice(0, 120), espace: String(x.espace || '').slice(0, 120), note,
        impressions: String(x.impressions || '').slice(0, 1500), ameliorations: String(x.ameliorations || '').slice(0, 1500), date: fb.firestore.FieldValue.serverTimestamp() };
      return within(doc().set({ suggestions: { [id]: rec } }, { merge: true })).then(() => {
        profile = profile || { spaces: {} }; profile.avis = profile.avis || {}; profile.avis[cle] = Object.assign({}, rec, { date: new Date().toISOString() }); cache.set('profile', profile); });
    },
    suggest(x) {                                         // suggestion : enregistrée dans la fiche de l'élève, lue par l'administrateur
      if (!user) return Promise.reject(new Error('non connecté'));
      const id = 's' + Date.now().toString(36);
      const rec = { type: String(x.type || '').slice(0, 80), texte: String(x.texte || '').slice(0, 2000), contexte: String(x.contexte || '').slice(0, 200), date: fb.firestore.FieldValue.serverTimestamp() };
      return within(doc().set({ suggestions: { [id]: rec } }, { merge: true })).then(() => {
        profile = profile || { spaces: {} }; profile.sugg = profile.sugg || {}; profile.sugg[id] = Object.assign({}, rec, { date: new Date().toISOString() }); cache.set('profile', profile); });
    },
    async deleteAccount() {                              // efface la fiche, les inscriptions et la progression, puis le compte
      if (!user) return;
      for (const num of Object.keys((profile && profile.certs) || {})) { try { await within(fb.firestore().collection('certificats').doc(num).delete()); } catch (e) {} try { await within(fb.firestore().collection('demandes').doc(num).delete()); } catch (e) {} }
      await within(doc().delete());
      try { await user.delete(); }
      catch (e) {
        if (e && /requires-recent-login/.test(e.code || '')) { const p = new fb.auth.GoogleAuthProvider(); await user.reauthenticateWithPopup(p); await user.delete(); }
        else throw e;
      }
      profile = null; cache.set('profile', null); cache.set('user', null); cache.set('owner', ''); synced = null;
      clearLocal();
    },
    // progression : envoyée au compte, regroupée (3 s après une leçon, un exercice, une carte ; au plus une fois par minute pour le
    // temps d'étude), et envoyée aussitôt quand on quitte l'application : peu d'écritures, même avec beaucoup d'élèves en même temps
    onSave(k, v) {
      if (!user || synced !== user.uid || !PKEYS.includes(k)) return;   // pas encore lue sur le serveur : envoyée juste après la lecture
      const due = Date.now() + (k === 'time' || k === 'days' || k === 'last' ? 60000 : 3000);
      if (timer && due >= dueAt) return;                 // un envoi est déjà prévu plus tôt : il emportera aussi ce changement
      clearTimeout(timer); dueAt = due; timer = setTimeout(flush, due - Date.now());
    },
  };
  function adminRow(d) { const x = d.data() || {}, sp = {};
        Object.entries(x.spaces || {}).forEach(([k, v]) => { if (v && typeof v === 'object' && v.num) sp[k] = { num: v.num, date: iso(v.date), reponses: v.reponses || {} }; });
        const info = x.profile ? Object.assign({}, x.profile) : null; if (info) delete info.updatedAt;
        return { uid: d.id, name: x.name || '', email: x.email || '', createdAt: iso(x.createdAt), lastLogin: iso(x.lastLogin), seenAt: iso(x.progress && x.progress.at), info, spaces: sp,
          done: Object.keys((x.progress && x.progress.done) || {}).length,
          prog: { done: (x.progress && x.progress.done) || {}, quiz: (x.progress && x.progress.quiz) || {}, time: (x.progress && x.progress.time) || {}, days: (x.progress && x.progress.days) || {} },
          certs: Object.values(x.certificats || {}).filter(c => c && c.num).map(c => Object.assign({}, c, { date: iso(c.date) })),
          sugg: Object.entries(x.suggestions || {}).filter(([, v]) => v && v.texte && v.type !== 'avis').map(([id, v]) => Object.assign({ id }, v, { date: iso(v.date) })),
          avis: Object.values(x.suggestions || {}).filter(v => v && v.type === 'avis' && v.note).map(v => Object.assign({}, v, { date: iso(v.date) })) };
  }
  const doc = () => fb.firestore().collection('users').doc(user.uid);
  let dueAt = 0;
  function flush() { clearTimeout(timer); timer = null; dueAt = 0; if (user && fb && synced === user.uid) doc().set({ progress: progressData() }, { merge: true }).catch(() => {}); }
  // retour sur un onglet resté ouvert : la progression faite entre-temps sur un autre appareil est relue avant le prochain envoi
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') { if (timer) flush(); return; }
    if (user && fb && synced === user.uid && Date.now() - readAt > 5 * 60000) refresh();
  });
  window.addEventListener('pagehide', () => { if (timer) flush(); });
  // une écriture sans réponse du serveur au bout de 10 s (hors connexion) reste en file d'attente : on continue
  const within = (p, ms = 10000) => Promise.race([p, new Promise(r => setTimeout(r, ms))]);
  function numero(id) {                                  // numéro d'inscription stable : LC-2026-QR-4F7K2A
    const code = { droit: 'DR', ia: 'IA', arabe: 'AR', coran: 'QR', anglais: 'EN', nko: 'NK' }[id] || 'XX';
    let h = 5381; for (const c of user.uid + id) h = ((h * 33) ^ c.charCodeAt(0)) >>> 0;
    return `LC-${new Date().getFullYear()}-${code}-${h.toString(36).toUpperCase().padStart(6, '0').slice(-6)}`;
  }
  const iso = v => v && v.toDate ? v.toDate().toISOString() : (typeof v === 'string' ? v : null);
  function alertMsg(t) { const n = document.getElementById('ios-help'); if (n) { n.querySelector('.notice').textContent = t; n.hidden = false; setTimeout(() => { n.hidden = true; }, 6000); } }
  // tout ce qui suit l'élève d'un appareil à l'autre (les questions à revoir sont limitées aux 400 plus récentes)
  function progressData() {
    const rev = Object.entries(state.rev || {}).sort((a, b) => (b[1].t || 0) - (a[1].t || 0)).slice(0, 400);
    const all = { done: state.done, quiz: state.quiz, known: state.known, words: state.words, time: state.time, days: state.days, minis: state.minis, xpb: state.xpb, shadow: state.shadow || {}, perso: state.perso || {}, lues: state.lues || {}, rev: Object.fromEntries(rev) };
    if (state.last && state.last.route) all.last = state.last;                 // « Reprendre » : la dernière page de leçon et sa position
    const q = store.get('quest', null); if (q && q.d) all.quest = { [q.d]: q };   // objectifs du jour (historique jour par jour dans le compte)
    // une liste vide n'est jamais envoyée : avec « merge », elle remplacerait celle du compte (perte de la progression) ;
    // les listes non vides sont fusionnées entrée par entrée avec celles du compte
    const out = {}; Object.entries(all).forEach(([k, v]) => { if (v && typeof v === 'object' && Object.keys(v).length) out[k] = v; });
    out.at = fb.firestore.FieldValue.serverTimestamp();   // at : heure du dernier envoi (ordre de l'onglet Progression)
    return out;
  }
  // réunion de deux progressions : on garde toujours la valeur la plus avancée (leçons et cartes : l'union ; scores, temps, minutes, XP :
  // le maximum ; questions à revoir : la plus récente ; « Reprendre » : la plus récente ; objectifs du jour : le maximum, compteur par compteur)
  const maxMap = (a, b) => { const o = Object.assign({}, a || {}); Object.entries(b || {}).forEach(([k, v]) => { if (o[k] === undefined || v > o[k]) o[k] = v; }); return o; };
  function mergeInto(a, b) {
    a = a || {}; b = b || {}; const o = {};
    ['done', 'known', 'words', 'minis', 'perso'].forEach(k => { o[k] = Object.assign({}, a[k] || {}, b[k] || {}); });
    ['days', 'xpb', 'time', 'quiz', 'shadow'].forEach(k => { o[k] = maxMap(a[k], b[k]); });
    o.lues = Object.assign({}, a.lues || {}); Object.entries(b.lues || {}).forEach(([k, v]) => { if (!(Math.abs(o.lues[k] || 0) > Math.abs(v))) o.lues[k] = v; });   // actualités : la marque la plus récente
    const rv = Object.assign({}, a.rev || {}); Object.entries(b.rev || {}).forEach(([k, v]) => { if (rv[k] === undefined || (v && (v.t || 0) >= ((rv[k] && rv[k].t) || 0))) rv[k] = v; }); o.rev = rv;
    const la = a.last && a.last.route ? a.last : null, lb = b.last && b.last.route ? b.last : null;
    o.last = la && lb ? ((lb.at || 0) >= (la.at || 0) ? lb : la) : (la || lb);
    const qs = Object.assign({}, a.quest || {});
    Object.entries(b.quest || {}).forEach(([d, q]) => { const p = qs[d] || { d }; const m = Object.assign({}, p);
      ['lecon', 'mini', 'rev', 'cel'].forEach(c => { m[c] = Math.max(+p[c] || 0, +(q && q[c]) || 0); }); m.d = d; qs[d] = m; });
    o.quest = qs;
    return o;
  }
  // réunit une progression (le compte, ou une copie mise de côté) à celle de l'appareil ; vrai si l'appareil a changé
  function mergeProgress(remote) {
    if (!remote) return false;
    const before = JSON.stringify(localCopy()), m = mergeInto(remote, localCopy());
    MAPS.forEach(k => { state[k] = m[k]; store.set(k, m[k]); });
    if (m.last) { state.last = m.last; store.set('last', m.last); }
    const today = typeof dayKey === 'function' ? dayKey() : '';
    if (today && m.quest[today]) store.set('quest', m.quest[today]);
    return JSON.stringify(localCopy()) !== before;
  }
  function rerender() {
    if (typeof route === 'function' && document.body.classList.contains('ready') && !document.querySelector('#view input:focus, #view textarea:focus')) setTimeout(route, 0);
  }
  // Lecture du compte sur le serveur : le site attend la réponse du serveur aussi longtemps qu'il le faut (réseau lent : écoute Firestore,
  // sans délai coupé), en affichant entre-temps la copie gardée par l'appareil ; à la première réponse du serveur : fiche, inscriptions,
  // certificats, avis, puis progression réunie (compte + appareil + copie mise de côté) et renvoyée au compte. Rien n'est envoyé avant.
  // Lecture directe (une seule requête, API REST de Firestore) lancée en même temps que l'écoute : l'écoute doit d'abord ouvrir un canal
  // continu, ce qui peut prendre plusieurs secondes sur un réseau mobile ; la première réponse du serveur gagne, l'autre est ignorée.
  const ORIGINS = ['https://firestore.googleapis.com', 'https://identitytoolkit.googleapis.com', 'https://securetoken.googleapis.com'];
  let warmed = false;
  function warmNet() { if (warmed) return; warmed = true; ORIGINS.forEach(h => { const l = document.createElement('link'); l.rel = 'preconnect'; l.href = h; l.crossOrigin = 'anonymous'; document.head.appendChild(l); }); }
  function restVal(v) {                                  // valeur au format REST → valeur ordinaire (dates en texte ISO, comprises par iso())
    if (!v) return null;
    if ('mapValue' in v) return restMap(v.mapValue.fields);
    if ('arrayValue' in v) return (v.arrayValue.values || []).map(restVal);
    if ('integerValue' in v) return Number(v.integerValue);
    if ('doubleValue' in v) return Number(v.doubleValue);
    for (const k of ['stringValue', 'booleanValue', 'timestampValue', 'referenceValue', 'bytesValue', 'geoPointValue']) if (k in v) return v[k];
    return null;
  }
  function restMap(f) { const o = {}; Object.entries(f || {}).forEach(([k, v]) => { o[k] = restVal(v); }); return o; }
  async function quickRead(u) {
    const t = await u.getIdToken();
    const r = await fetch(`https://firestore.googleapis.com/v1/projects/${CFG.projectId}/databases/(default)/documents/users/${encodeURIComponent(u.uid)}`, { headers: { Authorization: 'Bearer ' + t }, cache: 'no-store' });
    if (!r.ok && r.status !== 404) return;               // refus ou panne : l'écoute Firestore répondra
    const j = r.ok ? await r.json() : { fields: {} };    // 404 : compte tout neuf, rien à récupérer
    if (!j || !j.fields || !user || user.uid !== u.uid || synced === u.uid) return;
    if (unsub) { unsub(); unsub = null; }
    retryN = 0; accountRead(u, restMap(j.fields));
  }
  function syncAccount(u) {
    if (unsub) { unsub(); unsub = null; }
    let shown = false;
    quickRead(u).catch(() => {});
    unsub = doc().onSnapshot({ includeMetadataChanges: true }, snap => {
      if (!user || user.uid !== u.uid) { if (unsub) { unsub(); unsub = null; } return; }
      if (snap.metadata.fromCache) {                    // copie de l'appareil : affichage seulement, en attendant le serveur
        const d = snap.exists ? (snap.data() || {}) : {};
        if (!shown && (d.progress || d.spaces || d.profile)) { shown = true; readProfile(d); if (mergeProgress(d.progress)) rerender(); }
        return;
      }
      if (unsub) { unsub(); unsub = null; }
      if (synced === u.uid) return;
      retryN = 0; accountRead(u, snap.exists ? (snap.data() || {}) : {});
    }, () => {                                          // écoute refusée ou interrompue : nouvel essai (5 s, 15 s, 30 s, 1 min, puis toutes les 2 min)
      if (unsub) { unsub(); unsub = null; }
      const wait = [5000, 15000, 30000, 60000][retryN] || 120000; retryN++;
      setTimeout(() => { if (user && user.uid === u.uid && synced !== u.uid) syncAccount(u); }, wait);
    });
  }
  function accountRead(u, d) {
    const pb = JSON.stringify(profile); readProfile(d); readAt = Date.now();
    fb.firestore().collection('acces').doc(u.uid).get().then(s => {   // parcours ouverts par l'administrateur (une lecture)
      const was = JSON.stringify(acces); acces = s.exists ? { uid: u.uid, parcours: (s.data() || {}).parcours || {} } : null;
      cache.set('acces', acces); if (JSON.stringify(acces) !== was && typeof route === 'function') route();
    }).catch(() => {});
    let bk = null; try { bk = JSON.parse(localStorage.getItem(bkKey(u.uid)) || 'null'); } catch (e) {}
    let changed = JSON.stringify(profile) !== pb;
    if (bk && mergeProgress(bk)) changed = true;        // progression de ce compte mise de côté sur cet appareil
    if (mergeProgress(d.progress)) changed = true;
    synced = u.uid; cache.set('owner', u.uid);
    doc().set({ name: u.displayName || '', email: u.email || '', photo: u.photoURL || '', lastLogin: fb.firestore.FieldValue.serverTimestamp(),
      ...(d.createdAt ? {} : { createdAt: fb.firestore.FieldValue.serverTimestamp() }),
      progress: progressData() }, { merge: true }).then(() => { if (bk) try { localStorage.removeItem(bkKey(u.uid)); } catch (e) {} }).catch(() => {});
    if (changed || /^#?(accueil)?$/.test(location.hash)) rerender();   // l'accueil retire aussi « Récupération de votre progression… »
  }
  // nouvelle lecture du compte (onglet resté ouvert pendant qu'on étudiait sur un autre appareil)
  function refresh() {
    readAt = Date.now();
    doc().get({ source: 'server' }).then(snap => {
      if (!user || synced !== user.uid || !snap.exists) return;
      const d = snap.data() || {}; readProfile(d);
      if (mergeProgress(d.progress)) rerender();
    }).catch(() => { readAt = 0; });
  }
  function readProfile(d) {
    const sp = {};
    Object.entries(d.spaces || {}).forEach(([k, v]) => { if (v && typeof v === 'object' && v.num) sp[k] = { num: v.num, date: iso(v.date) || new Date().toISOString(), reponses: v.reponses || {} }; });
    const info = d.profile ? Object.assign({}, d.profile) : null; if (info) delete info.updatedAt;
    const certs = {}; Object.entries(d.certificats || {}).forEach(([k, v]) => { if (v && v.num) certs[k] = Object.assign({}, v, { date: iso(v.date) || new Date().toISOString() }); });
    const sugg = {}, avis = {}; Object.entries(d.suggestions || {}).forEach(([k, v]) => {
      if (v && v.type === 'avis' && v.cle && v.note) avis[v.cle] = Object.assign({}, v, { date: iso(v.date) || new Date().toISOString() });
      else if (v && v.texte) sugg[k] = Object.assign({}, v, { date: iso(v.date) || new Date().toISOString() }); });
    profile = { spaces: sp, info, certs, sugg, avis }; cache.set('profile', profile);
  }
  window.LisanAuth = LisanAuth;
  LisanAuth.ready = (async () => {
    if (lastUser) warmNet();
    await Promise.all(['app', 'auth', 'firestore'].map(n => load(`${BASE}firebase-${n}-compat.js`)));   // téléchargées ensemble, exécutées dans l'ordre
    fb = window.firebase; fb.initializeApp(CFG);
    try { fb.firestore().settings({ experimentalAutoDetectLongPolling: true, merge: true }); } catch (e) {}
    try { fb.firestore().enablePersistence({ synchronizeTabs: true }).catch(() => {}); } catch (e) {}
    await fb.auth().setPersistence(fb.auth.Auth.Persistence.LOCAL).catch(() => {});
    await new Promise(res => {
      let first = true;
      fb.auth().onAuthStateChanged(async u => {
        user = u; pending = false;
        cache.set('user', u ? { uid: u.uid, displayName: u.displayName || '', email: u.email || '', photoURL: u.photoURL || '' } : null);
        if (u) {
          if (synced && synced !== u.uid) synced = null;
          const owner = cache.get('owner', '') || (lastUser && lastUser.uid) || '';
          // progression d'un autre compte sur cet appareil : mise de côté pour lui (réunie à son compte à sa prochaine connexion),
          // puis l'appareil repart de la progression du compte qui se connecte ; une progression faite sans compte est gardée et réunie à ce compte
          if (owner && owner !== u.uid) { stash(owner); clearLocal(); }
          cache.set('owner', u.uid);
          // le compte apparaît tout de suite dans l'administration, même si la suite est lente (réseau faible)
          doc().set({ name: u.displayName || '', email: u.email || '', photo: u.photoURL || '', lastLogin: fb.firestore.FieldValue.serverTimestamp() }, { merge: true }).catch(() => {});
          syncAccount(u);
        }
        else { profile = null; cache.set('profile', null); acces = null; cache.set('acces', null); synced = null; if (unsub) { unsub(); unsub = null; } }
        if (first) { first = false; res(); } else if (typeof route === 'function') route();
      });
    });
    loadLex();
  })().catch(() => { LisanAuth.enabled = false; pending = false; });
  // lexique en ligne : relu au plus toutes les 6 heures (une lecture), copie sur l'appareil, appliqué par setLexique() d'app.js
  function loadLex(force) {
    let c = null; try { c = JSON.parse(localStorage.getItem('lc.lexique') || 'null'); } catch (e) {}
    if (!force && c && c.at && Date.now() - c.at < 6 * 3600e3) return Promise.resolve(c);
    return fb.firestore().collection('lexique').doc('actif').get({ source: 'server' }).then(d => {
      const x = d.exists ? d.data() : {}, v = { at: Date.now(), en: x.en || {}, fr: x.fr || {} };
      try { localStorage.setItem('lc.lexique', JSON.stringify(v)); } catch (e) {}
      if (typeof setLexique === 'function') setLexique(v); return v;
    }).catch(() => c);
  }
})();
