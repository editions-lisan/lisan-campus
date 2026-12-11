// ===== Lisân Campus · signature numérique des certificats (compte d'administration seulement)
// Chaque certificat est signé par la clé des Éditions Lisân (ECDSA P-256, SHA-256, WebCrypto du navigateur).
// La clé privée est créée sur l'appareil de l'administrateur et rangée dans le navigateur (IndexedDB) comme clé
// « non exportable » : aucun script ne peut la lire, seulement s'en servir pour signer. Une sauvegarde chiffrée
// (phrase secrète → PBKDF2 310 000 tours → AES-GCM 256) est téléchargée à la création ; elle sert à installer la clé
// sur un autre appareil. La clé publique est publiée dans Firestore (cles/certificats, lue par tous, écrite par
// l'administrateur) et peut être fixée dans le code (CERT_KEYS de certificats.js) : la page #verifier ne fait alors
// confiance qu'à elle. Rien de secret n'est jamais envoyé au serveur ni déposé dans le dépôt.
(function () {
  const S = window.crypto && window.crypto.subtle; if (!S) { window.lcSign = { ready: false }; return; }
  const ALG = { name: 'ECDSA', namedCurve: 'P-256' }, SIG = { name: 'ECDSA', hash: 'SHA-256' }, ITER = 310000;
  const enc = s => new TextEncoder().encode(s);
  const b64 = u8 => btoa(String.fromCharCode(...new Uint8Array(u8)));
  const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const b64u = u8 => b64(u8).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  // ---------- rangement de la clé dans le navigateur (IndexedDB)
  const db = () => new Promise((res, rej) => { const r = indexedDB.open('lc-cles', 1); r.onupgradeneeded = () => r.result.createObjectStore('k'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  const idb = (mode, fn) => db().then(d => new Promise((res, rej) => { const t = d.transaction('k', mode), st = t.objectStore('k'), q = fn(st); t.oncomplete = () => res(q && q.result); t.onerror = () => rej(t.error); }));
  const getKey = () => idb('readonly', st => st.get('certificats'));
  const putKey = v => idb('readwrite', st => st.put(v, 'certificats'));
  let cur = null;                                         // { priv, jwk (publique), kid }
  async function load() { if (cur) return cur; try { cur = await getKey() || null; } catch (e) { cur = null; } return cur; }
  // empreinte de la clé publique : 16 caractères hexadécimaux du SHA-256 de ses coordonnées
  async function kidOf(jwk) { const h = new Uint8Array(await S.digest('SHA-256', enc(jwk.x + '.' + jwk.y))); return [...h.slice(0, 8)].map(b => b.toString(16).padStart(2, '0')).join('').toUpperCase(); }
  async function derive(pass, salt) {
    const base = await S.importKey('raw', enc(pass), 'PBKDF2', false, ['deriveKey']);
    return S.deriveKey({ name: 'PBKDF2', salt, iterations: ITER, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  }
  const pubOnly = j => ({ kty: j.kty, crv: j.crv, x: j.x, y: j.y });
  async function install(privJwk, backup) {               // la clé privée devient non exportable dans ce navigateur
    const priv = await S.importKey('jwk', privJwk, ALG, false, ['sign']), jwk = pubOnly(privJwk), kid = await kidOf(jwk);
    cur = { priv, jwk, kid, at: new Date().toISOString(), backup: backup || null }; await putKey(cur); return cur;
  }
  // création : nouvelle clé, sauvegarde chiffrée téléchargée, clé installée
  async function create(pass) {
    if (String(pass || '').length < 12) throw new Error('La phrase secrète doit avoir au moins 12 caractères.');
    const kp = await S.generateKey(ALG, true, ['sign', 'verify']), privJwk = await S.exportKey('jwk', kp.privateKey);
    const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
    const ct = await S.encrypt({ name: 'AES-GCM', iv }, await derive(pass, salt), enc(JSON.stringify(privJwk)));
    const kid = await kidOf(pubOnly(privJwk)), at = new Date().toISOString();
    const backup = JSON.stringify({ format: 'lisan-cle-certificats', v: 1, kid, cree: at, pub: pubOnly(privJwk), kdf: { alg: 'PBKDF2-SHA256', iter: ITER, salt: b64(salt) }, aes: { alg: 'AES-GCM-256', iv: b64(iv) }, ct: b64(ct) }, null, 1);
    const k = await install(privJwk, backup);             // la sauvegarde (chiffrée) reste aussi sur l'appareil, pour la télécharger ou la partager à nouveau
    try { download(fileName(k), backup); } catch (e) {}
    return k;
  }
  async function restore(text, pass) {
    let b; try { b = JSON.parse(text); } catch (e) { throw new Error('Ce fichier n’est pas une sauvegarde de clé.'); }
    if (!b || b.format !== 'lisan-cle-certificats') throw new Error('Ce fichier n’est pas une sauvegarde de clé Lisân Campus.');
    let jwk; try { const pt = await S.decrypt({ name: 'AES-GCM', iv: unb64(b.aes.iv) }, await derive(pass, unb64(b.kdf.salt)), unb64(b.ct)); jwk = JSON.parse(new TextDecoder().decode(pt)); }
    catch (e) { throw new Error('Phrase secrète incorrecte.'); }
    return install(jwk, text);
  }
  const fileName = k => `cle-certificats-lisan-${k.kid}.json`;
  function download(name, text) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' })); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); }
  async function sign(payload) { const k = await load(); if (!k) throw new Error('Aucune clé de signature sur cet appareil.');
    return { sig: b64u(await S.sign(SIG, k.priv, enc(payload))), kid: k.kid }; }
  // sauvegarde chiffrée gardée sur l'appareil : téléchargement, partage (Drive, e-mail…) ou copie, par un geste de l'administrateur
  async function backupFile() { const k = await load(); if (!k || !k.backup) return null; return { name: fileName(k), text: k.backup }; }
  window.lcSign = { ready: true, load, create, restore, sign, kidOf, backupFile, download, forget: () => { cur = null; return idb('readwrite', st => st.delete('certificats')); } };
})();
