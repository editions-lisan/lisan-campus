// ===== Lisân Campus · les BD des mini-romans (espace « Parler anglais ») : le lecteur
// Chaque chapitre d'un mini-roman s'ouvre sur son épisode en bande dessinée (bloc { comic: '<chapitre>' } de data/anglais.js).
// Scénarios dans data/bd.js (window.BD, chargé à la demande), produits par outils/anglais/bd/ ; dessin dans bd-art.js et bd-decor.js.
// Lecture verticale, case après case (comme un webtoon) ; certaines rangées ont deux cases côte à côte.
// Toucher une bulle la fait entendre (enregistrement, voix du personnage) ; « Écouter l'épisode » lit toutes les bulles à la suite
// en suivant la case ; « Traduction » affiche le français sous chaque bulle.
(function () {
  'use strict';
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const mdi = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\*(.+?)\*/g, '<i>$1</i>');
  const frt = s => mdi(s).replace(/ ([!?:;»])/g, '\u00a0$1');           // français : espace insécable avant ! ? : ;
  let loading = null;
  function load() {
    if (window.BD) return Promise.resolve(window.BD);
    if (loading) return loading;
    loading = new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'data/bd.js'; s.onload = () => res(window.BD); s.onerror = rej; document.head.appendChild(s); });
    return loading;
  }
  // une case : le dessin (SVG) et les bulles (HTML, pour que le texte reste net, lisible et cliquable)
  function panel(p, k, ep) {
    const w = p.w || 600, h = p.h || 400, A = window.BDArt;
    // case illustrée (image dessinée, img/bd/<fichier>) ; sinon, dessin vectoriel de bd-art.js
    const pic = p.img ? `<img class="bdi" src="img/bd/${esc(p.img)}" alt="" loading="lazy" decoding="async"${p.pos ? ` style="object-position:${esc(p.pos)}"` : ''}>` : '';
    const art = pic ? '' : A.bg(p.bg, w, h, p.bgo) + (p.chars || []).map(c => A.char(c.id, c)).join('') + (p.fx || []).map(f => A.fx(f[0], w, h, f[1])).join('');
    const bubbles = (p.b || []).map((b, j) => {
      const kind = b.k || (b.who ? 'say' : 'cap'), who = b.who ? (ep.names && ep.names[b.who]) || b.who : '';
      const st = `left:${b.x}%;${b.yb != null ? `bottom:${b.yb}%` : `top:${b.y}%`};${b.w ? `width:${b.w}%;` : ''}`;
      return `<button type="button" class="bb bb-${kind}${b.tail ? ' t-' + b.tail : ''}" style="${st}" data-bsay="${esc(b.t)}" data-who="${esc(b.who || 'narr')}" data-n="${k}-${j}"${who ? ` aria-label="${esc(who)} : ${esc(b.t)}"` : ''}>
        <span class="bt">${mdi(b.t)}</span>${b.fr ? `<span class="bf">${frt(b.fr)}</span>` : ''}</button>`;
    }).join('');
    return `<figure class="bdp${p.half ? ' half' : ''}${p.tilt ? ' tilt' : ''}" style="aspect-ratio:${w}/${h}" data-p="${k}">${pic || `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${art}</svg>`}${bubbles}</figure>`;
  }
  function episode(id, ep) {
    const rows = []; let k = 0;
    for (let i = 0; i < ep.panels.length; i++) {
      const p = ep.panels[i];
      if (p.half && ep.panels[i + 1] && ep.panels[i + 1].half) { rows.push(`<div class="bdr two">${panel(p, k++, ep)}${panel(ep.panels[i + 1], k++, ep)}</div>`); i++; }
      else rows.push(`<div class="bdr">${panel(p, k++, ep)}</div>`);
    }
    return `<div class="bd-ep" data-ep="${esc(id)}"><header class="bd-cover"><span class="bd-lvl">${esc(ep.level)}</span><span class="bd-no">${esc(ep.no)}</span><h3>${esc(ep.title)}</h3>${ep.tag ? `<p>${esc(ep.tag)}</p>` : ''}</header>
      <div class="bd-tools"><button type="button" class="btn small" data-bdplay="1">▶ Écouter l’épisode</button><button type="button" class="chip" data-bdtr="1" aria-pressed="false">Traduction</button><span class="meta">Touchez une bulle pour l’entendre.</span></div>
      <div class="bd-strip">${rows.join('')}</div>${ep.next ? `<p class="bd-next">${mdi(ep.next)}</p>` : ''}</div>`;
  }
  // traduction affichée : les bulles, plus hautes, ne se recouvrent pas (celle du dessous descend juste ce qu'il faut)
  function espace(ep) {
    ep.querySelectorAll('.bdp').forEach(fig => {
      const L = [...fig.querySelectorAll('.bb')].filter(b => !b.style.bottom); L.forEach(b => { b.style.marginTop = ''; });
      if (!ep.classList.contains('tr')) return;
      const m = L.map(b => ({ b, x: b.offsetLeft, w: b.offsetWidth, y: b.offsetTop, h: b.offsetHeight })).sort((a, c) => a.y - c.y);
      m.forEach((c, i) => { let d = 0; m.slice(0, i).forEach(a => { if (a.x < c.x + c.w && c.x < a.x + a.w && c.y + d < a.y + a.h + 6) d = a.y + a.h + 6 - c.y; }); if (d) { c.b.style.marginTop = d + 'px'; c.y += d; } });
    });
  }
  let rz; window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => document.querySelectorAll('.bd-ep.tr').forEach(espace), 150); });
  // ---------- écoute : une bulle, ou tout l'épisode à la suite
  const player = new Audio(); let seq = null;
  function stop() { if (seq) seq.on = false; seq = null; try { player.pause(); } catch (e) {} try { if (window.speechSynthesis) speechSynthesis.cancel(); } catch (e) {} document.querySelectorAll('.bb.on').forEach(x => x.classList.remove('on')); const b = document.querySelector('[data-bdplay].playing'); if (b) { b.classList.remove('playing'); b.textContent = '▶ Écouter l’épisode'; } }
  function say(btn) {
    return new Promise(res => {
      const t = btn.dataset.bsay, rec = typeof recFor === 'function' ? recFor(t) : null;
      document.querySelectorAll('.bb.on').forEach(x => x.classList.remove('on')); btn.classList.add('on');
      try { if (typeof stopAudio === 'function') stopAudio(); } catch (e) {}
      const done = () => { btn.classList.remove('on'); res(); };
      // sortie audio ouverte avant de jouer (lcWarm, app.js) : la première lettre de la bulle n'est pas avalée
      if (rec) { player.src = rec.f; player.playbackRate = +(state && state.rate) || 1; player.onended = done; player.onerror = done; (window.lcWarm ? window.lcWarm() : Promise.resolve()).then(() => { if (btn.classList.contains('on')) player.play().catch(done); else done(); }); return; }
      if (window.speechSynthesis) { const u = new SpeechSynthesisUtterance(typeof enSay === 'function' ? enSay(t) : t); u.lang = 'en-US'; u.onend = done; u.onerror = done; speechSynthesis.cancel(); (window.lcWarm ? window.lcWarm() : Promise.resolve()).then(() => { if (btn.classList.contains('on')) speechSynthesis.speak(u); else done(); }); return; }
      done();
    });
  }
  async function playAll(ep, btn) {
    if (seq) { stop(); return; }
    const me = seq = { on: true }; btn.classList.add('playing'); btn.textContent = '■ Arrêter';
    for (const b of ep.querySelectorAll('.bb')) {
      if (!me.on) return;
      const fig = b.closest('.bdp'); const r = fig.getBoundingClientRect();
      if (r.top < 60 || r.bottom > innerHeight - 40) fig.scrollIntoView({ behavior: 'smooth', block: 'center' });
      await say(b); if (!me.on) return; await new Promise(z => setTimeout(z, 260));
    }
    stop();
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('.bb'); if (b) { e.preventDefault(); if (seq) stop(); say(b); return; }
    const p = e.target.closest('[data-bdplay]'); if (p) { e.preventDefault(); playAll(p.closest('.bd-ep'), p); return; }
    const t = e.target.closest('[data-bdtr]'); if (t) { const on = t.getAttribute('aria-pressed') !== 'true'; t.setAttribute('aria-pressed', on ? 'true' : 'false'); t.closest('.bd-ep').classList.toggle('tr', on); espace(t.closest('.bd-ep')); }
  });
  window.addEventListener('hashchange', stop);
  // montage dans la page : les blocs <div class="bd" data-bd="…"> rendus par renderBlock()
  function mount(root) {
    const els = (root || document).querySelectorAll('.bd[data-bd]:not(.ok)'); if (!els.length) return;
    load().then(BD => els.forEach(el => { const ep = BD && BD[el.dataset.bd]; if (!ep) { el.remove(); return; } el.classList.add('ok'); el.innerHTML = episode(el.dataset.bd, ep); }))
      .catch(() => els.forEach(el => { el.innerHTML = '<p class="notice">La BD n’a pas pu être chargée : vérifiez la connexion, puis rechargez la page.</p>'; }));
  }
  window.lcBD = { mount, episode, load, stop };
})();
