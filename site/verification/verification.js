(function () {
  var D = window.DARAJAT || { iter: 200000, items: {} };
  var res = document.getElementById('res'), fn = document.getElementById('n'), fc = document.getElementById('c');
  var enc = new TextEncoder(), dec = new TextDecoder();
  function unb64(s) { var b = atob(s), a = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function ko(msg) { res.innerHTML = '<div class="card ko"><span class="badge">Non reconnu</span><p>' + esc(msg) + '</p></div>'; }
  async function check(n, c) {
    n = (n || '').trim().toUpperCase(); c = (c || '').trim().toUpperCase();
    if (!n || !c) { res.innerHTML = ''; return; }
    var it = D.items[n];
    if (!it || !window.crypto || !crypto.subtle) return ko('Ce numéro ou ce code ne correspond à aucune distinction du registre.');
    res.innerHTML = '<p class="foot">Vérification…</p>';
    try {
      var km = await crypto.subtle.importKey('raw', enc.encode(c), 'PBKDF2', false, ['deriveKey']);
      var key = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: unb64(it.s), iterations: D.iter, hash: 'SHA-256' }, km, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
      var plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(it.i), additionalData: enc.encode(n) }, key, unb64(it.c));
      var r = JSON.parse(dec.decode(plain));
      res.innerHTML = '<div class="card ok"><span class="badge">✓ Distinction authentique</span>' +
        '<p class="nm">' + esc(r.nom) + '</p><p class="ds ' + esc(r.type) + '">' + esc(r.dist) + '</p><dl><dt>Numéro</dt><dd>' + esc(n) + '</dd>' +
        '<dt>Distinction</dt><dd>Darajât · session 3T, 2026</dd>' + (r.date ? '<dt>Remise le</dt><dd>' + esc(r.date) + '</dd>' : '') + '</dl></div>';
    } catch (e) { ko('Ce numéro ou ce code ne correspond à aucune distinction du registre.'); }
  }
  document.getElementById('f').addEventListener('submit', function (e) { e.preventDefault(); check(fn.value, fc.value); });
  var q = new URLSearchParams(location.search);
  if (q.get('n')) { fn.value = q.get('n'); fc.value = q.get('c') || ''; check(fn.value, fc.value); }
})();
