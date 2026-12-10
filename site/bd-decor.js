// ===== Lisân Campus · les BD des mini-romans : décors et effets (SVG)
// Chaque décor se dessine à la taille de la case (w × h, en unités de 600 de large) : ciel et lumière, plans successifs, détails,
// trames (points) pour les ombres. Effets : lignes de vitesse, éclat, rayons, pluie, nuit, sonnerie…
// API : BDArt.bg(nom, w, h, options), BDArt.fx(nom, w, h, options)
(function () {
  'use strict';
  const A = window.BDArt, INK = A.INK;
  const st = (w = 2.2) => ` stroke="${INK}" stroke-width="${w}" stroke-linejoin="round"`;
  const R = (x, y, w, h, f, ex = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}"${ex}/>`;
  let uid = 0;
  const sky = (w, h, top, bot, id) => `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${bot}"/></linearGradient></defs>${R(0, 0, w, h, `url(#${id})`)}`;
  const tone = (id, col = INK, op = .18, sz = 6) => `<defs><pattern id="${id}" width="${sz}" height="${sz}" patternUnits="userSpaceOnUse"><circle cx="${sz / 2}" cy="${sz / 2}" r="${sz * .22}" fill="${col}" opacity="${op}"/></pattern></defs>`;
  const sun = (x, y, r, c = '#fff3b0') => `<circle cx="${x}" cy="${y}" r="${r * 1.8}" fill="${c}" opacity=".25"/><circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
  const cloud = (x, y, s = 1, c = '#fff') => `<g transform="translate(${x} ${y}) scale(${s})" fill="${c}" opacity=".9"><ellipse cx="0" cy="0" rx="40" ry="16"/><ellipse cx="22" cy="-10" rx="24" ry="16"/><ellipse cx="-18" cy="-8" rx="20" ry="13"/></g>`;
  const people = (x, y, n, s = 1, seed = 1) => { let o = ''; for (let i = 0; i < n; i++) { const cx = x + i * 26 * s + ((i * 37 + seed * 13) % 11), hh = (48 + ((i * 53 + seed) % 22)) * s, col = ['#3d5a80', '#9c4a2f', '#5c6f3a', '#7a4f8f', '#b5651d', '#2f6f6b'][(i + seed) % 6];
    o += `<g opacity=".55"><circle cx="${cx}" cy="${y - hh - 8 * s}" r="${8 * s}" fill="#3a2a22"/><path d="M${cx - 10 * s} ${y} L${cx - 9 * s} ${y - hh + 4} Q${cx} ${y - hh - 4} ${cx + 9 * s} ${y - hh + 4} L${cx + 10 * s} ${y} Z" fill="${col}"/></g>`; } return o; };
  const taxi = (x, y, s = 1, col = '#f7c613') => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-90 0 L-86 -30 L-56 -34 L-34 -62 L40 -62 L62 -34 L92 -28 L94 0 Z" fill="${col}"${st(3)}/><path d="M-28 -56 L-6 -56 L-6 -36 L-48 -36 Z M2 -56 L34 -56 L50 -36 L2 -36 Z" fill="#a9d8f0"${st(2)}/><rect x="-20" y="-76" width="34" height="14" rx="3" fill="#fff"${st(2)}/><text x="-3" y="-65" text-anchor="middle" font-family="Arial" font-weight="700" font-size="10" fill="${INK}">TAXI</text><path d="M-80 -14 h170" stroke="#1d1a26" stroke-width="2" stroke-dasharray="6 6"/><circle cx="-54" cy="0" r="16" fill="#2b2b33"${st(2.4)}/><circle cx="-54" cy="0" r="6" fill="#aaa"/><circle cx="58" cy="0" r="16" fill="#2b2b33"${st(2.4)}/><circle cx="58" cy="0" r="6" fill="#aaa"/><rect x="82" y="-24" width="10" height="7" fill="#fff6a8"/></g>`;
  const bus = (x, y, s = 1, col = '#e8692c', txt = 'ABIDJAN') => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-150" y="-110" width="300" height="100" rx="14" fill="${col}"${st(3)}/>${[-130, -82, -34, 14, 62].map(v => `<rect x="${v}" y="-96" width="40" height="34" rx="4" fill="#a9d8f0"${st(2)}/>`).join('')}<rect x="110" y="-96" width="28" height="64" rx="4" fill="#a9d8f0"${st(2)}/><rect x="-150" y="-52" width="300" height="10" fill="#fff" opacity=".7"/><text x="-40" y="-20" font-family="Arial" font-weight="700" font-size="16" fill="#fff">${txt}</text><circle cx="-90" cy="-8" r="20" fill="#2b2b33"${st(2.4)}/><circle cx="90" cy="-8" r="20" fill="#2b2b33"${st(2.4)}/><circle cx="-90" cy="-8" r="7" fill="#999"/><circle cx="90" cy="-8" r="7" fill="#999"/></g>`;
  const palm = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0 C-4 -60 6 -110 0 -160" fill="none" stroke="#7a5230" stroke-width="10"/>${[[-70, -150], [-60, -190], [0, -205], [60, -190], [74, -148]].map(([a, b]) => `<path d="M0 -160 Q${a / 2} ${b - 30} ${a} ${b}" fill="none" stroke="#2f8f4e" stroke-width="12" stroke-linecap="round"/>`).join('')}</g>`;
  const B = {
    // intérieur d'un car, la savane derrière la vitre
    bus(w, h, o) { const id = 'k' + (++uid);
      return sky(w, h, '#ffd8a8', '#ffefd2', id) + R(0, h * .12, w, h * .5, '#87c3e8') + `<path d="M0 ${h * .5} Q${w * .3} ${h * .4} ${w * .6} ${h * .48} T${w} ${h * .46} V${h * .62} H0 Z" fill="#c9b458"/>` + palm(w * .2, h * .58, .45) + palm(w * .78, h * .6, .35) + `<path d="M0 ${h * .55} H${w}" stroke="#a89643" stroke-width="3"/>`
        + `<g stroke="#ffffff" stroke-width="4" opacity=".5">${[0, 1, 2, 3, 4].map(i => `<path d="M${w * .1 + i * w * .18} ${h * .3} l60 -6"/>`).join('')}</g>`
        + R(0, 0, w, h * .12, '#c5ccd6') + R(0, h * .62, w, h * .38, '#6d7a8c') + R(w * .48, h * .1, 16, h * .54, '#b8c0cc', st(2)) + `<path d="M0 ${h * .12} H${w} M0 ${h * .62} H${w}"${st(3)}/>`
        + `<path d="M${w * .02} ${h} L${w * .06} ${h * .7} Q${w * .1} ${h * .64} ${w * .2} ${h * .66} L${w * .24} ${h}" fill="#3e6fb0"${st(2.4)}/><path d="M${w * .78} ${h} L${w * .8} ${h * .7} Q${w * .86} ${h * .64} ${w * .96} ${h * .66} L${w} ${h}" fill="#3e6fb0"${st(2.4)}/>`; },
    // la gare routière d'Adjamé : immeubles, cars, foule, chaleur
    station(w, h, o) { const id = 'k' + (++uid), t = 't' + uid;
      let s = sky(w, h, '#ffb35c', '#ffe3a3', id) + tone(t) + sun(w * .82, h * .18, 30);
      s += [[0, .35, 90, '#d9c2a3'], [80, .28, 110, '#c7a88a'], [180, .4, 80, '#e3cfa8'], [250, .25, 120, '#b9967a'], [370, .32, 100, '#d4b896'], [460, .22, 140, '#c4a284']].map(([x, y, ww, c]) => R(x * w / 600, h * y, ww * w / 600, h, c, st(2)) + [0, 1, 2].map(r => [0, 1, 2].map(q => R(x * w / 600 + 14 + q * 26, h * y + 16 + r * 34, 14, 20, '#5a6b80', ' opacity=".55"')).join('')).join('')).join('');
      s += R(w * .25, h * .3, 260 * w / 600, 34, '#2f6f4f', st(2.4)) + `<text x="${w * .25 + 130 * w / 600}" y="${h * .3 + 23}" text-anchor="middle" font-family="Arial" font-weight="700" font-size="16" fill="#fff">GARE ROUTIÈRE D’ADJAMÉ</text>`;
      s += R(0, h * .62, w, h * .38, '#9a8c7c') + R(0, h * .62, w, h * .38, `url(#${t})`) + `<path d="M0 ${h * .62} H${w}"${st(2.4)}/>`;
      s += bus(w * .3, h * .8, .7, '#2a7fbf', 'BOUAKÉ') + bus(w * .78, h * .78, .6, '#e8692c', 'YAMOUSSOUKRO') + people(10, h * .96, 9, 1.1, 2) + people(w * .55, h * .98, 8, 1.2, 5);
      s += `<g stroke="#fff" stroke-width="2.4" fill="none" opacity=".35">${[0, 1, 2, 3].map(i => `<path d="M${60 + i * 150} ${h * .58} q10 -10 0 -20 q-10 -10 0 -20"/>`).join('')}</g>`;
      return s; },
    // la rue : pharmacie (croix verte), taxi jaune
    street(w, h, o) { const id = 'k' + (++uid), t = 't' + uid;
      let s = sky(w, h, '#8fd0ff', '#e6f6ff', id) + tone(t) + cloud(w * .2, h * .14, 1) + cloud(w * .7, h * .1, .8);
      s += R(w * .05, h * .2, w * .5, h * .5, '#f3ead9', st(2.4)) + R(w * .05, h * .2, w * .5, 30, '#1aa060', st(2.4)) + `<text x="${w * .3}" y="${h * .2 + 21}" text-anchor="middle" font-family="Arial" font-weight="700" font-size="17" fill="#fff">PHARMACIE</text>`;
      s += `<g transform="translate(${w * .62} ${h * .3})"><rect x="-22" y="-22" width="44" height="44" fill="#fff"${st(2)}/><path d="M-6 -18 h12 v12 h12 v12 h-12 v12 h-12 v-12 h-12 v-12 h12 Z" fill="#1aa060"/></g>`;
      s += R(w * .1, h * .32, w * .18, h * .3, '#9fd4ec', st(2)) + R(w * .33, h * .32, w * .18, h * .3, '#9fd4ec', st(2)) + R(w * .66, h * .16, w * .3, h * .54, '#e9c7a0', st(2.4)) + [0, 1].map(r => [0, 1, 2].map(q => R(w * .69 + q * w * .09, h * .22 + r * h * .16, w * .05, h * .1, '#5a6b80', ' opacity=".5"')).join('')).join('');
      s += R(0, h * .7, w, h * .3, '#8a8f98') + R(0, h * .7, w, h * .3, `url(#${t})`) + R(0, h * .7, w, 10, '#c9c4b8', st(2)) + `<path d="M0 ${h * .88} H${w}" stroke="#fff" stroke-width="5" stroke-dasharray="40 30"/>`;
      if (!o || o.taxi !== false) s += taxi(w * .78, h * .94, .9);
      return s; },
    // gros plan sur l'écran du téléphone (photo de famille)
    phone(w, h, o) { const id = 'k' + (++uid); const cx = w / 2;
      return sky(w, h, '#ffe9c6', '#ffd29a', id) + `<g transform="translate(${cx} ${h / 2})"><rect x="-120" y="-${h * .46}" width="240" height="${h * .92}" rx="26" fill="#1f1f27"${st(3)}/><rect x="-108" y="-${h * .42}" width="216" height="${h * .84}" rx="16" fill="#cfe9ff"/>`
        + `<rect x="-108" y="-${h * .42}" width="216" height="${h * .84}" rx="16" fill="#ffe6b8"/><g transform="translate(0 ${h * .2}) scale(.55)">${A.char('fatou', { x: -120, y: -60, expr: 'happy', scale: .9 })}${A.char('seydou', { x: 120, y: -70, expr: 'happy', scale: .95, face: 'l' })}${A.char('issa', { x: 0, y: 30, expr: 'joy', scale: .75 })}</g>`
        + `<rect x="-108" y="${h * .42 - 30}" width="216" height="30" fill="#000" opacity=".25"/><text x="0" y="${h * .42 - 10}" text-anchor="middle" font-family="Arial" font-size="15" fill="#fff">Bouaké ❤</text></g>`; },
    // le pont, la lagune et les tours du Plateau, au coucher du soleil
    bridge(w, h, o) { const id = 'k' + (++uid);
      let s = sky(w, h, '#ff9a62', '#ffd9a0', id) + sun(w * .7, h * .32, 40, '#fff0b8');
      s += [[.08, .3, .07], [.17, .2, .06], [.25, .26, .08], [.36, .14, .07], [.46, .24, .06], [.56, .3, .05]].map(([x, y, ww]) => R(w * x, h * y, w * ww, h * .4, '#5c4a6e', ' opacity=".8"')).join('');
      s += R(0, h * .58, w, h * .42, '#4f7fa8') + `<g stroke="#ffd9a0" stroke-width="3" opacity=".5">${[0, 1, 2, 3, 4, 5].map(i => `<path d="M${w * .55 + (i % 2) * 30} ${h * .62 + i * 12} h${60 - i * 6}"/>`).join('')}</g>`;
      s += `<path d="M0 ${h * .6} L${w} ${h * .52} L${w} ${h * .58} L0 ${h * .66} Z" fill="#c9c4b8"${st(2.4)}/>` + [0, 1, 2, 3, 4, 5, 6].map(i => R(i * w / 6 + 10, h * .6 - i * h * .013, 8, h * .2, '#a8a398', st(1.6))).join('');
      s += Array.from({ length: 7 }, (_, i) => taxi(80 + i * 80, h * .6 - i * 8 * h / 400, .32, ['#f7c613', '#e23d3d', '#3d7bd6', '#f7c613', '#ffffff', '#2fae6b', '#f7c613'][i])).join('');
      return s; },
    // la maison, le soir : lampe, table, repas
    home(w, h, o) { const id = 'k' + (++uid), t = 't' + uid;
      let s = sky(w, h, '#ffe3b0', '#f2c98a', id) + tone(t, '#7a4a20', .2);
      s += R(0, 0, w, h * .7, '#f6d9a8') + R(0, 0, w, h * .7, `url(#${t})`) + R(w * .62, h * .12, w * .22, h * .3, '#2b3a66', st(2.4)) + `<circle cx="${w * .76}" cy="${h * .2}" r="12" fill="#fff6c8"/><path d="M${w * .73} ${h * .12} v${h * .3} M${w * .62} ${h * .27} h${w * .22}"${st(2)}/>`;
      s += `<path d="M${w * .18} ${h * .06} v40" stroke="${INK}" stroke-width="2"/><path d="M${w * .14} ${h * .06 + 40} h${w * .08} l-12 26 h-${w * .08 - 24} Z" fill="#f2a541"${st(2)}/><circle cx="${w * .18}" cy="${h * .06 + 76}" r="70" fill="#fff6c8" opacity=".35"/>`;
      s += R(0, h * .7, w, h * .3, '#b5793d') + `<path d="M0 ${h * .7} H${w}"${st(2.4)}/>` + `<path d="M${w * .2} ${h * .74} h${w * .6} l${w * .05} ${h * .1} h-${w * .7} Z" fill="#7a4a20"${st(2.4)}/><ellipse cx="${w * .38}" cy="${h * .76}" rx="40" ry="10" fill="#fff"${st(2)}/><ellipse cx="${w * .38}" cy="${h * .745}" rx="28" ry="8" fill="#f5e9b0"/><ellipse cx="${w * .6}" cy="${h * .76}" rx="34" ry="9" fill="#fff"${st(2)}/><ellipse cx="${w * .6}" cy="${h * .745}" rx="22" ry="7" fill="#d9541e"/>`;
      return s; },
    // la rue de Yopougon : maisons, boutiques, mosquée, église
    yop(w, h, o) { const id = 'k' + (++uid), t = 't' + uid;
      let s = sky(w, h, '#7ec8f2', '#dff3ff', id) + tone(t) + cloud(w * .3, h * .12, .9);
      s += `<g transform="translate(${w * .14} ${h * .62})"><rect x="-40" y="-80" width="80" height="80" fill="#f1ede2"${st(2.4)}/><path d="M-30 -80 Q0 -130 30 -80 Z" fill="#2f9e6b"${st(2.4)}/><rect x="40" y="-150" width="16" height="150" fill="#f1ede2"${st(2)}/><path d="M40 -150 l8 -14 l8 14 Z" fill="#2f9e6b"${st(1.6)}/></g>`;
      s += [[.3, '#6aa9d9'], [.48, '#f2a541'], [.66, '#e57373']].map(([x, c], i) => `<g transform="translate(${w * x} ${h * .62})"><rect x="-50" y="-90" width="100" height="90" fill="${i === 0 ? '#4f8fd0' : '#f3ead9'}"${st(2.4)}/><path d="M-58 -90 L0 -130 L58 -90 Z" fill="${c}"${st(2.4)}/><rect x="-14" y="-46" width="28" height="46" fill="#8a5a2b"${st(2)}/><rect x="-40" y="-74" width="20" height="18" fill="#a9d8f0"${st(1.6)}/></g>`).join('');
      s += `<g transform="translate(${w * .86} ${h * .62})"><rect x="-40" y="-110" width="80" height="110" fill="#f3ead9"${st(2.4)}/><path d="M-46 -110 L0 -150 L46 -110 Z" fill="#b0503a"${st(2.4)}/><path d="M0 -176 v26 M-10 -166 h20"${st(3)}/><rect x="-14" y="-50" width="28" height="50" rx="14" fill="#8a5a2b"${st(2)}/></g>`;
      s += R(0, h * .62, w, h * .38, '#c9a27a') + R(0, h * .62, w, h * .38, `url(#${t})`) + `<path d="M0 ${h * .62} H${w}"${st(2.4)}/>` + people(w * .4, h * .98, 5, 1, 3);
      return s; },
    // fonds d'émotion (manga)
    burst(w, h, o) { const c = (o && o.color) || '#ffd23f', cx = (o && o.cx) || w / 2, cy = (o && o.cy) || h / 2; let s = R(0, 0, w, h, '#fff');
      for (let i = 0; i < 36; i++) { const a = i / 36 * Math.PI * 2, b = a + Math.PI / 36; s += `<path d="M${cx} ${cy} L${cx + Math.cos(a) * w * 1.5} ${cy + Math.sin(a) * w * 1.5} L${cx + Math.cos(b) * w * 1.5} ${cy + Math.sin(b) * w * 1.5} Z" fill="${c}" opacity="${i % 2 ? .55 : .2}"/>`; } return s; },
    worry(w, h) { const id = 'k' + (++uid); let s = sky(w, h, '#7a86b8', '#c4c9e6', id);
      for (let i = 0; i < 14; i++) s += `<path d="M${(i * 47) % w} ${(i * 83) % h} q20 -10 40 0 t40 0" fill="none" stroke="#fff" stroke-width="2" opacity=".35"/>`; return s; },
    sparkle(w, h, o) { const id = 'k' + (++uid); let s = sky(w, h, (o && o.c1) || '#ffd1e8', (o && o.c2) || '#fff6d6', id);
      for (let i = 0; i < 18; i++) { const x = (i * 97) % w, y = (i * 61) % h, r = 4 + (i % 4) * 3; s += `<path d="M${x} ${y - r * 2} L${x + r * .5} ${y - r * .5} L${x + r * 2} ${y} L${x + r * .5} ${y + r * .5} L${x} ${y + r * 2} L${x - r * .5} ${y + r * .5} L${x - r * 2} ${y} L${x - r * .5} ${y - r * .5} Z" fill="#fff" opacity=".85"/>`; } return s; },
    speed(w, h, o) { let s = R(0, 0, w, h, (o && o.bg) || '#fff'); for (let i = 0; i < 40; i++) { const y = (i * 37) % h, x = (i * 71) % w; s += `<path d="M${x} ${y} h${60 + (i % 5) * 30}" stroke="${INK}" stroke-width="${1 + (i % 3)}" opacity=".35"/>`; } return s; },
    plain(w, h, o) { return R(0, 0, w, h, (o && o.c) || '#fffaf0'); },
  };
  // effets au premier plan
  const FX = {
    ring(w, h, o) { const x = (o && o.x) || w * .8, y = (o && o.y) || h * .2; return `<g transform="translate(${x} ${y}) rotate(-12)"><g stroke="${INK}" stroke-width="4" fill="none"><path d="M-80 -24 q-12 24 0 48 M-96 -36 q-18 36 0 72 M80 -24 q12 24 0 48 M96 -36 q18 36 0 72"/></g><text x="0" y="16" text-anchor="middle" font-family="Arial Black,Arial" font-weight="900" font-size="52" fill="#ffd23f" stroke="${INK}" stroke-width="4" paint-order="stroke">${(o && o.t) || 'RING!'}</text></g>`; },
    sfx(w, h, o) { return `<text x="${o.x}" y="${o.y}" transform="rotate(${o.r || -8} ${o.x} ${o.y})" text-anchor="middle" font-family="Arial Black,Arial" font-weight="900" font-size="${o.s || 38}" fill="${o.c || '#fff'}" stroke="${INK}" stroke-width="3.4" paint-order="stroke">${o.t}</text>`; },
    heat(w, h) { return `<g stroke="#ff8a3d" stroke-width="3" fill="none" opacity=".55">${[0, 1, 2, 3, 4].map(i => `<path d="M${60 + i * 120} ${h * .2} q10 -12 0 -24 q-10 -12 0 -24"/>`).join('')}</g>`; },
    vignette(w, h) { const id = 'v' + (++uid); return `<defs><radialGradient id="${id}" cx=".5" cy=".5" r=".75"><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".35"/></radialGradient></defs><rect width="${w}" height="${h}" fill="url(#${id})"/>`; },
    rain(w, h) { let s = ''; for (let i = 0; i < 60; i++) s += `<path d="M${(i * 53) % w} ${(i * 29) % h} l-8 22" stroke="#cfe6ff" stroke-width="2" opacity=".7"/>`; return s; },
    night(w, h) { return `<rect width="${w}" height="${h}" fill="#1a2350" opacity=".35"/>`; },
  };
  A.bg = (n, w, h, o) => (B[n] || B.plain)(w, h, o || {});
  A.fx = (n, w, h, o) => (FX[n] ? FX[n](w, h, o || {}) : '');
  A.BG = B; A.FXS = FX; A.parts = { taxi, bus, palm, cloud, people, sun };
})();
