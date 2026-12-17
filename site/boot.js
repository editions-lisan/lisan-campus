// ===== Lisân Campus · démarrage : liste des matières et lecture hors connexion
const SUBJECTS = [M_INTRO, M_DC, M_DM, M_OJ, M_CONST, M_METHO, M_TEE, M_EN, M_INFO, M_ECO, M_LIT, M_LIT2, M_IA, M_IAP, M_IAE, M_IAEN, M_IAT, M_IAJ, M_IAETH, M_IAPR, M_A0, M_A1, M_A2, M_A3, M_QR, M_QR2, M_IS1, M_IS2, ...ANGLAIS, ...NKO];
// Logo de l'en-tête : retour à l'accueil ; s'il existe une nouvelle version, elle s'installe et l'accueil se recharge.
window.lcCheckUpdate = () => {};
if ('serviceWorker' in navigator) {
  // Nouvelle version : juste après l'ouverture, la page se recharge aussitôt (sur la même page) ; sinon la mise à
  // jour n'interrompt jamais l'élève : elle s'applique quand il quitte l'application, à la prochaine ouverture
  // ou quand il touche le logo (retour à l'accueil). Il retrouve toujours la page et la position où il était.
  const hadSW = !!navigator.serviceWorker.controller, t0 = Date.now(); let pending = false;
  // garde-fou contre une boucle de rechargements (au plus un rechargement automatique toutes les 15 secondes)
  const doReload = () => { try { const last = +sessionStorage.getItem('lc-sw-reload') || 0; if (Date.now() - last < 15000) return; sessionStorage.setItem('lc-sw-reload', String(Date.now())); } catch (e) {}
    pending = false; location.reload(); };
  // une écoute en cours (leçon, récitation), même en pause sur l'écran verrouillé, n'est jamais coupée par une mise à
  // jour : écran éteint ou application quittée, la page ne se recharge qu'une fois l'écoute terminée (lcAudioIdle)
  const busy = () => { try { return !!(window.lcAudioBusy && window.lcAudioBusy()); } catch (e) { return false; } };
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (!hadSW) return; if (Date.now() - t0 < 4000 && !busy()) doReload(); else pending = true; });
  document.addEventListener('visibilitychange', () => { if (pending && document.visibilityState === 'hidden' && !busy()) doReload(); });
  window.lcAudioIdle = () => { if (pending && document.visibilityState === 'hidden' && !busy()) doReload(); };
  const reg = new Promise(res => window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').then(r => {
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') r.update().catch(() => {}); }); res(r); }).catch(() => res(null))));
  // tirer pour actualiser : existe-t-il une nouvelle version ? (lcSWNew) ; attendre qu'elle soit installée (lcSWReady)
  let swTook = false; navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadSW) swTook = true; });
  window.lcSWNew = () => reg.then(r => r ? r.update().then(() => !!(r.installing || r.waiting) || swTook || pending) : false).catch(() => false);
  window.lcSWReady = () => new Promise(res => { if (swTook) return res(true);
    navigator.serviceWorker.addEventListener('controllerchange', () => res(true), { once: true });
    reg.then(r => { if (!r || !(r.installing || r.waiting)) res(false); }); });
  window.lcCheckUpdate = () => {
    const go = () => { if ((location.hash && location.hash !== '#accueil') || busy()) { pending = true; return; }   // l'élève est déjà reparti : la mise à jour attendra
      try { sessionStorage.setItem('lc-sw-reload', String(Date.now())); } catch (e) {} location.reload(); };
    if (pending) { go(); return; }
    reg.then(r => r && r.update().then(() => { if (r.installing || r.waiting) navigator.serviceWorker.addEventListener('controllerchange', go, { once: true }); })).catch(() => {});
  };
}
