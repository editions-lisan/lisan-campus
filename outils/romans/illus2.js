// Illustrations du roman « The Locked Door » (Legal Stories from Abidjan, Book Two) :
// couverture, pages de partie et vignettes de chapitre, dans le style du livre 1.
// node outils/romans/illus2.js  → écrit les SVG dans site/img/romans/ (door.svg, d_part1-3.svg, v_door0-11.svg)
const fs = require('fs'), path = require('path');
const { palm, blob, person, svg, R } = require('./illus.js');
const OUT = path.join(__dirname, '../../site/img/romans');

// pluie : traits obliques pseudo-aléatoires
function rain(W, H, n, seed, col = '#bcd4f2', op = .35, len = 46) {
  let k = seed, s = ''; const rnd = () => (k = (k * 9301 + 49297) % 233280) / 233280;
  for (let i = 0; i < n; i++) { const x = rnd() * (W + 200) - 100, y = rnd() * H, l = len * (.6 + rnd() * .8); s += `<path d="M${R(x)} ${R(y)} l${R(-l * .28)} ${R(l)}" stroke="${col}" stroke-width="${R(1.4 + rnd() * 2)}" stroke-linecap="round" opacity="${R(op * (.5 + rnd()))}"/>`; }
  return s;
}
// tôles ondulées d'un toit (bande entre y0 et y1)
function sheets(x0, x1, y0, y1, col, line, step = 26) {
  let s = `<path d="M${x0} ${y0} L${x1} ${y0} L${x1} ${y1} L${x0} ${y1} Z" fill="${col}"/>`;
  for (let x = x0 + step / 2; x < x1; x += step) s += `<path d="M${R(x)} ${y0} V${y1}" stroke="${line}" stroke-width="${R(step * .22)}" opacity=".55"/>`;
  return s;
}
// trousseau : deux petites clés argentées sur un anneau rouge
function keys(x, y, s, rot = 0) {
  const key = (dx, a) => `<g transform="translate(${dx} 0) rotate(${a})"><circle cx="0" cy="0" r="${12 * s}" fill="none" stroke="#c9ced6" stroke-width="${6 * s}"/><rect x="${-3 * s}" y="${10 * s}" width="${6 * s}" height="${44 * s}" rx="${2 * s}" fill="#c9ced6"/><path d="M${3 * s} ${38 * s} h${9 * s} v${5 * s} h${-9 * s} M${3 * s} ${48 * s} h${7 * s} v${5 * s} h${-7 * s}" fill="#c9ced6" stroke="#c9ced6" stroke-width="${2 * s}"/></g>`;
  return `<g transform="translate(${x} ${y}) rotate(${rot})"><circle cx="0" cy="${-14 * s}" r="${16 * s}" fill="none" stroke="#c0392b" stroke-width="${5 * s}"/>${key(-8 * s, 18)}${key(8 * s, -14)}</g>`;
}

// ---------- couverture ----------
function cover(withText) {
  const W = 1480, H = 2100;
  let b = `<defs>
<linearGradient id="dsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b1326"/><stop offset=".55" stop-color="#1b2c52"/><stop offset="1" stop-color="#2c4475"/></linearGradient>
<radialGradient id="dbulb" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffd98a" stop-opacity=".95"/><stop offset=".35" stop-color="#f6b45a" stop-opacity=".45"/><stop offset="1" stop-color="#f6b45a" stop-opacity="0"/></radialGradient>
<linearGradient id="dwall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c98a52"/><stop offset="1" stop-color="#8a5532"/></linearGradient>
<linearGradient id="dlock" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff1b8"/><stop offset=".45" stop-color="#e8b23e"/><stop offset="1" stop-color="#9a6a12"/></linearGradient>
</defs>
<rect width="${W}" height="${H}" fill="url(#dsky)"/>`;
  b += rain(W, 1000, 170, 11);
  // toit de tôle et gouttière, gouttes qui tombent
  b += `<path d="M-20 1040 L${W + 20} 960 L${W + 20} 1010 L-20 1090 Z" fill="#4e5866"/>`;
  for (let i = 0; i < 40; i++) { const x = i * 38; b += `<path d="M${x} ${R(1088 - i * 2.1)} L${x} ${R(1040 - i * 2.1)}" stroke="#39424e" stroke-width="7"/>`; }
  b += `<path d="M-20 1090 L${W + 20} 1010 L${W + 20} 1032 L-20 1112 Z" fill="#2b323c"/>`;
  [[300, 1150, 9], [520, 1210, 7], [1120, 1100, 8], [1300, 1180, 6]].forEach(([x, y, r]) => b += `<path d="M${x} ${y - r * 2.4} Q${x + r} ${y} ${x} ${y + r} Q${x - r} ${y} ${x} ${y - r * 2.4} Z" fill="#a9c8ee" opacity=".8"/>`);
  // mur éclairé
  b += `<rect x="0" y="1100" width="${W}" height="${H - 1100}" fill="url(#dwall)"/>`;
  b += `<path d="M0 1120 L${W} 1040 L${W} 1100 L0 1180 Z" fill="#7a4a2c" opacity=".55"/>`;
  b += `<circle cx="740" cy="1190" r="430" fill="url(#dbulb)"/>`;
  b += `<path d="M740 1110 V1150" stroke="#2b323c" stroke-width="6"/><circle cx="740" cy="1168" r="20" fill="#fff4cf"/>`;
  // la porte
  b += `<rect x="520" y="1240" width="440" height="790" rx="6" fill="#3d2416"/><rect x="545" y="1262" width="390" height="768" rx="4" fill="#6b3f24"/>`;
  b += `<rect x="580" y="1300" width="320" height="300" rx="6" fill="none" stroke="#54301b" stroke-width="12"/><rect x="580" y="1650" width="320" height="330" rx="6" fill="none" stroke="#54301b" stroke-width="12"/>`;
  b += `<path d="M545 1262 h390" stroke="#8a5632" stroke-width="5" opacity=".6"/>`;
  // la serrure neuve, brillante
  b += `<rect x="842" y="1560" width="62" height="140" rx="10" fill="url(#dlock)" stroke="#7a520e" stroke-width="3"/><circle cx="873" cy="1610" r="11" fill="#3a2206"/><path d="M868 1614 h10 l-3 26 h-4 Z" fill="#3a2206"/><path d="M852 1572 v54" stroke="#fffbe6" stroke-width="5" stroke-linecap="round" opacity=".85"/>`;
  b += `<rect x="826" y="1716" width="64" height="18" rx="9" fill="url(#dlock)"/>`;
  [[873, 1530, -60], [925, 1560, -25], [935, 1630, 10]].forEach(([x, y, a]) => b += `<path d="M${x} ${y} l${R(Math.cos(a * Math.PI / 180) * 34)} ${R(Math.sin(a * Math.PI / 180) * 34)}" stroke="#fff2c0" stroke-width="5" stroke-linecap="round" opacity=".75"/>`);
  // le mot cloué sur la porte
  b += `<g transform="translate(600 1340) rotate(-4)"><rect x="0" y="0" width="210" height="150" fill="#f6f0e2"/><circle cx="105" cy="12" r="7" fill="#5b5b5b"/>`;
  for (let i = 0; i < 5; i++) b += `<path d="M22 ${42 + i * 20} q${30} -6 ${60} 0 t${i === 4 ? 40 : 86} 0" stroke="#3a3a6a" stroke-width="4" fill="none" stroke-linecap="round"/>`;
  b += `<path d="M120 128 q20 -16 40 0 q10 8 26 -6" stroke="#b03a2e" stroke-width="5" fill="none" stroke-linecap="round"/></g>`;
  // sol, flaque, sac d'ignames, valise bleue, ancien trousseau
  b += `<rect x="0" y="2030" width="${W}" height="70" fill="#3c2a22"/><path d="M0 2030 h${W}" stroke="#5a4033" stroke-width="6"/>`;
  b += `<ellipse cx="720" cy="2068" rx="250" ry="16" fill="#a9c8ee" opacity=".25"/>`;
  b += `<g transform="translate(150 1820)"><path d="M10 210 Q-10 90 40 40 Q90 0 150 6 Q215 10 240 70 Q270 150 250 210 Z" fill="#a8844f"/><path d="M60 40 Q120 24 190 36" stroke="#6e5530" stroke-width="10" fill="none"/>`;
  [[70, 20, -20], [130, 8, 8], [190, 18, 30]].forEach(([x, y, a]) => b += `<ellipse cx="${x}" cy="${y}" rx="30" ry="62" transform="rotate(${a} ${x} ${y})" fill="#6a4426"/><ellipse cx="${x - 6}" cy="${y - 20}" rx="8" ry="14" transform="rotate(${a} ${x} ${y})" fill="#8d6038" opacity=".7"/>`);
  b += `</g>`;
  b += `<g transform="translate(1040 1700)"><rect x="0" y="40" width="250" height="300" rx="22" fill="#2f5d9a"/><rect x="0" y="40" width="250" height="300" rx="22" fill="none" stroke="#1d3f6d" stroke-width="8"/><path d="M80 40 V10 h90 v30" fill="none" stroke="#1d3f6d" stroke-width="14"/><path d="M0 130 h250 M0 250 h250" stroke="#25507f" stroke-width="10"/><circle cx="40" cy="350" r="14" fill="#1c2430"/><circle cx="210" cy="350" r="14" fill="#1c2430"/></g>`;
  b += keys(640, 2046, 1.9, 78);
  b += rain(W, H, 60, 5, '#d6e6fb', .12, 60);
  if (withText) {
    b += `<text x="740" y="250" text-anchor="middle" font-family="Literata, Georgia, serif" font-size="40" letter-spacing="10" fill="#f0c877">LEGAL STORIES FROM ABIDJAN</text>`;
    b += `<text x="740" y="560" text-anchor="middle" font-family="Literata, Georgia, serif" font-style="italic" font-size="190" fill="#fbf1dc">The Locked</text><text x="740" y="760" text-anchor="middle" font-family="Literata, Georgia, serif" font-style="italic" font-size="190" fill="#fbf1dc">Door</text>`;
    b += `<text x="740" y="900" text-anchor="middle" font-family="Literata, Georgia, serif" font-size="52" letter-spacing="14" fill="#f0c877">BOOK TWO</text>`;
  }
  return svg(W, H, b, withText ? 'role="img" aria-label="The Locked Door — couverture"' : 'aria-hidden="true"');
}

// ---------- Partie 1 : le studio sous la pluie ----------
function part1() {
  const W = 1000, H = 1150;
  let b = `<defs><linearGradient id="p1w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a3550"/><stop offset="1" stop-color="#1a2236"/></linearGradient>
<radialGradient id="p1l" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffe3a0" stop-opacity=".8"/><stop offset="1" stop-color="#ffe3a0" stop-opacity="0"/></radialGradient></defs>
<rect width="${W}" height="${H}" fill="url(#p1w)"/>`;
  // plafond et tache sombre
  b += `<rect x="0" y="0" width="${W}" height="120" fill="#3a4663"/><path d="M0 120 h${W}" stroke="#4b587a" stroke-width="6"/>`;
  b += `<path d="M520 40 Q600 10 660 50 Q720 70 690 110 Q640 140 580 118 Q510 120 500 84 Q490 55 520 40 Z" fill="#141a26" opacity=".8"/>`;
  // fenêtre et pluie
  b += `<rect x="90" y="200" width="300" height="360" rx="6" fill="#0d1424"/>`;
  let rr = rain(300, 360, 60, 3, '#9ec0ee', .5, 40); b += `<svg x="90" y="200" width="300" height="360">${rr}</svg>`;
  b += `<rect x="90" y="200" width="300" height="360" rx="6" fill="none" stroke="#5b6886" stroke-width="12"/><path d="M240 200 v360 M90 380 h300" stroke="#5b6886" stroke-width="8"/>`;
  // gouttes et seau
  [[600, 170], [600, 260], [600, 360], [600, 470]].forEach(([x, y], i) => b += `<path d="M${x} ${y - 22} Q${x + 10} ${y} ${x} ${y + 10} Q${x - 10} ${y} ${x} ${y - 22} Z" fill="#9ec0ee" opacity="${.9 - i * .12}"/>`);
  b += `<path d="M520 640 L680 640 L660 820 L540 820 Z" fill="#c0392b"/><ellipse cx="600" cy="640" rx="80" ry="18" fill="#8e2a20"/><ellipse cx="600" cy="644" rx="66" ry="12" fill="#6d9fd8"/><path d="M528 650 Q600 600 672 650" stroke="#e05a48" stroke-width="5" fill="none"/>`;
  b += `<ellipse cx="600" cy="644" rx="30" ry="5" fill="none" stroke="#cfe2fa" stroke-width="3"/>`;
  // sol
  b += `<rect x="0" y="820" width="${W}" height="${H - 820}" fill="#2b2420"/><path d="M0 820 h${W}" stroke="#3d332d" stroke-width="5"/><ellipse cx="560" cy="860" rx="190" ry="20" fill="#6d9fd8" opacity=".25"/>`;
  // table, lampe, ordinateur, livres
  b += `<circle cx="215" cy="700" r="260" fill="url(#p1l)"/>`;
  b += `<rect x="40" y="740" width="350" height="22" rx="4" fill="#7a5232"/><rect x="60" y="762" width="18" height="230" fill="#5e3e25"/><rect x="352" y="762" width="18" height="230" fill="#5e3e25"/>`;
  b += `<path d="M120 740 L132 690 L196 690 L208 740 Z" fill="#c9ced6"/><rect x="126" y="640" width="76" height="52" rx="4" fill="#20304a"/><rect x="132" y="646" width="64" height="40" fill="#79a7e0"/><path d="M140 656 h40 M140 666 h48 M140 676 h30" stroke="#e8f1ff" stroke-width="3"/>`;
  b += `<path d="M300 740 v-90 l-40 -40" stroke="#333" stroke-width="7" fill="none"/><path d="M232 590 l62 8 l-30 40 Z" fill="#e8b23e"/>`;
  [[230, 724, '#2f7a4a'], [236, 708, '#b5532f'], [228, 692, '#3d6fa8']].forEach(([x, y, c]) => b += `<rect x="${x}" y="${y}" width="58" height="16" rx="2" fill="${c}"/>`);
  // lit à droite
  b += `<rect x="760" y="700" width="260" height="70" rx="10" fill="#e9e3d6"/><rect x="760" y="760" width="260" height="60" fill="#6b4a2e"/><rect x="790" y="670" width="90" height="40" rx="14" fill="#fbf8f1"/><path d="M760 730 h260" stroke="#3d6fa8" stroke-width="20" opacity=".6"/>`;
  return svg(W, H, b, 'role="img" aria-label="Le studio la nuit : la pluie, une fuite au plafond et un seau"');
}

// ---------- Partie 2 : le cabinet du Plateau ----------
function part2() {
  const W = 1000, H = 1150;
  let b = `<defs><linearGradient id="p2s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6fa8d6"/><stop offset="1" stop-color="#d6eaf5"/></linearGradient></defs>
<rect width="${W}" height="${H}" fill="#efe6d6"/>`;
  // grande fenêtre sur les tours du Plateau et la lagune
  b += `<rect x="90" y="80" width="820" height="520" rx="8" fill="url(#p2s)"/>`;
  [[120, 330, 90, '#8fa6b8'], [230, 230, 110, '#5f7d96'], [360, 300, 80, '#9db3c4'], [460, 180, 120, '#4e6b85'], [600, 270, 100, '#7d97ab'], [720, 210, 90, '#5f7d96'], [820, 320, 80, '#9db3c4']].forEach(([x, y, w, c]) => {
    b += `<rect x="${x}" y="${y}" width="${w}" height="${600 - y}" fill="${c}"/>`;
    for (let yy = y + 20; yy < 560; yy += 34) for (let xx = x + 12; xx < x + w - 14; xx += 24) b += `<rect x="${xx}" y="${yy}" width="12" height="18" fill="#dbe9f3" opacity=".55"/>`;
  });
  b += `<rect x="90" y="540" width="820" height="60" fill="#5d8fae"/><path d="M90 560 q60 -8 120 0 t120 0 t120 0 t120 0 t120 0 t120 0 t100 0" stroke="#bcd8ea" stroke-width="4" fill="none"/>`;
  b += `<rect x="90" y="80" width="820" height="520" rx="8" fill="none" stroke="#5a3d28" stroke-width="18"/><path d="M500 80 v520" stroke="#5a3d28" stroke-width="12"/>`;
  // bureau et pièces numérotées
  b += `<rect x="0" y="690" width="${W}" height="${H - 690}" fill="#6b4328"/><path d="M0 690 h${W}" stroke="#8a5a36" stroke-width="10"/>`;
  [[80, 760, -6, '1'], [230, 740, 4, '2'], [380, 770, -3, '3'], [530, 745, 5, '4'], [680, 765, -4, '5']].forEach(([x, y, a, n]) => {
    b += `<g transform="translate(${x} ${y}) rotate(${a})"><rect x="0" y="0" width="130" height="170" fill="#fbf8f1" stroke="#d7cbbb" stroke-width="2"/>`;
    for (let i = 0; i < 6; i++) b += `<path d="M16 ${40 + i * 20} h${i === 5 ? 60 : 98}" stroke="#9a8c7c" stroke-width="5" stroke-linecap="round"/>`;
    if (n === '3') b += `<rect x="16" y="34" width="98" height="60" fill="#cfe2f3"/><path d="M16 94 L50 60 L76 82 L94 66 L114 94 Z" fill="#7fa3c4"/>`;
    b += `<circle cx="112" cy="18" r="16" fill="#9a4325"/><text x="112" y="25" text-anchor="middle" font-family="Georgia, serif" font-size="20" font-weight="700" fill="#fff">${n}</text></g>`;
  });
  // enveloppe scellée et tasse de thé
  b += `<g transform="translate(810 880) rotate(8)"><rect x="0" y="0" width="160" height="104" rx="4" fill="#f4e6c4"/><path d="M0 0 L80 58 L160 0" fill="none" stroke="#c9b48a" stroke-width="4"/><circle cx="80" cy="62" r="18" fill="#a3262a"/></g>`;
  b += `<g transform="translate(120 990)"><ellipse cx="60" cy="58" rx="74" ry="16" fill="#e9e3d6"/><path d="M14 0 h92 v38 a46 22 0 0 1 -92 0 Z" fill="#fbf8f1"/><ellipse cx="60" cy="0" rx="46" ry="10" fill="#9a5a2a"/><path d="M106 10 q26 2 20 22 q-6 14 -22 12" stroke="#fbf8f1" stroke-width="8" fill="none"/><path d="M40 -14 q-6 -20 6 -34 M66 -16 q-6 -18 6 -30" stroke="#ffffff" stroke-width="4" fill="none" opacity=".7"/></g>`;
  b += `<path d="M420 1010 L640 960" stroke="#1d1d1d" stroke-width="10" stroke-linecap="round"/><path d="M640 960 l18 -4" stroke="#c9a23a" stroke-width="10" stroke-linecap="round"/>`;
  return svg(W, H, b, 'role="img" aria-label="Le cabinet du Plateau : les pièces numérotées du dossier, une mise en demeure scellée, une tasse de thé"');
}

// ---------- Partie 3 : le nouveau toit ----------
function part3() {
  const W = 1000, H = 1150;
  let b = `<defs><linearGradient id="p3s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5da4d8"/><stop offset=".7" stop-color="#d8eef7"/></linearGradient></defs>
<rect width="${W}" height="${H}" fill="url(#p3s)"/><circle cx="830" cy="150" r="72" fill="#fff0b0"/>`;
  // arc-en-ciel après la pluie
  ['#e45b4a', '#f0a33a', '#f3d24a', '#5fb35a', '#4a8fd6', '#7a5cc0'].forEach((c, i) => b += `<path d="M${60 + i * 14} 560 A${380 - i * 14} ${380 - i * 14} 0 0 1 ${820 - i * 14} 560" stroke="${c}" stroke-width="14" fill="none" opacity=".45"/>`);
  b += palm(70, 700, 330, 20, '#3e6332', .9) + palm(950, 720, 360, -25, '#3e6332', 1);
  // l'immeuble de deux étages, toit neuf
  b += `<rect x="200" y="420" width="600" height="420" fill="#e8c792"/><rect x="200" y="620" width="600" height="14" fill="#c9a06a"/>`;
  b += sheets(170, 830, 380, 430, '#c3ccd6', '#8996a5', 24) + `<path d="M170 430 h660" stroke="#7d8896" stroke-width="10"/><path d="M180 380 h640" stroke="#eef3f7" stroke-width="5"/>`;
  for (let f = 0; f < 2; f++) for (let i = 0; i < 3; i++) {
    const x = 250 + i * 190, y = 460 + f * 200;
    b += `<rect x="${x}" y="${y}" width="100" height="${f ? 150 : 130}" rx="4" fill="${i === 1 && f === 1 ? '#6b3f24' : '#3d5266'}"/>`;
    if (!(i === 1 && f === 1)) b += `<path d="M${x + 50} ${y} v${f ? 150 : 130} M${x} ${y + 60} h100" stroke="#e8c792" stroke-width="5"/>`;
  }
  b += `<circle cx="532" cy="740" r="5" fill="#e8b23e"/>`;
  // échelle et couvreur sur le toit
  b += `<path d="M830 840 L760 380 M870 840 L800 380" stroke="#8a5a2a" stroke-width="10"/>`;
  for (let i = 1; i < 9; i++) { const t = i / 9; b += `<path d="M${R(830 - 70 * t)} ${R(840 - 460 * t)} h40" stroke="#8a5a2a" stroke-width="8"/>`; }
  b += person(640, 384, 1.3, '#e3a52f', '#2e1a12') + `<path d="M624 300 h32" stroke="#e3a52f" stroke-width="8"/><path d="M662 340 l40 -24" stroke="#555" stroke-width="7" stroke-linecap="round"/>`;
  // rue, parasol jaune de Mama Adjoua, poignée de main
  b += `<rect x="0" y="840" width="${W}" height="${H - 840}" fill="#c99a62"/><path d="M0 860 Q500 850 1000 872" stroke="#b5874f" stroke-width="6" fill="none"/>`;
  b += `<path d="M90 820 Q170 740 250 820 Z" fill="#f3c623"/><path d="M170 760 v190" stroke="#555" stroke-width="6"/><rect x="110" y="900" width="120" height="16" fill="#7a5232"/><ellipse cx="150" cy="896" rx="26" ry="8" fill="#e9e3d6"/><ellipse cx="196" cy="896" rx="22" ry="7" fill="#d9a93a"/>`;
  b += person(110, 1030, 1.4, '#7a2f3a', '#2e1a12');
  b += person(470, 1060, 1.7, '#9aa3ad', '#2e1a12') + person(600, 1060, 1.65, '#c0612e', '#2e1a12') + `<path d="M490 990 Q535 975 580 990" stroke="#2e1a12" stroke-width="12" fill="none" stroke-linecap="round"/>`;
  return svg(W, H, b, 'role="img" aria-label="L’immeuble au toit neuf, le couvreur, le parasol jaune et la poignée de main"');
}

// ---------- vignettes de chapitre (trait d’encre, une couleur) ----------
const INK = '#3a2a20', OCH = '#d79a3b', TER = '#b5532f', BLU = '#2f5d8a', GRN = '#5b7a3a';
const V = body => svg(240, 140, `<g fill="none" stroke="${INK}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round">${body}</g>`, 'aria-hidden="true"');
const VIG = {
  // Prologue : les deux clés sur l'anneau
  door0: V(`<circle cx="120" cy="36" r="22" stroke="${TER}" stroke-width="5"/><g transform="rotate(-24 104 58)"><circle cx="104" cy="66" r="12" fill="${OCH}" fill-opacity=".45"/><path d="M104 78 v42 M104 104 h10 M104 114 h8"/></g><g transform="rotate(24 136 58)"><circle cx="136" cy="66" r="12" fill="${OCH}" fill-opacity=".45"/><path d="M136 78 v42 M136 104 h10 M136 114 h8"/></g>`),
  // Ch. 1 : la goutte et le seau
  door1: V(`<path d="M40 18 h160" /><path d="M110 18 Q120 8 132 18" /><path d="M120 30 Q128 42 120 48 Q112 42 120 30 Z" fill="${BLU}" fill-opacity=".5"/><path d="M120 60 Q126 70 120 74 Q114 70 120 60 Z" fill="${BLU}" fill-opacity=".5"/><path d="M84 88 L156 88 L148 128 L92 128 Z" fill="${TER}" fill-opacity=".45"/><path d="M84 88 Q120 76 156 88"/><path d="M104 96 q16 6 32 0" stroke="${BLU}"/>`),
  // Ch. 2 : le téléphone et le message « dernier avertissement »
  door2: V(`<rect x="80" y="12" width="70" height="120" rx="10" fill="#eef1f3"/><path d="M104 22 h22"/><rect x="88" y="36" width="54" height="30" rx="8" fill="${TER}" fill-opacity=".45"/><path d="M96 46 h38 M96 56 h24"/><path d="M178 40 v34 M178 86 v2" stroke="${TER}" stroke-width="6"/>`),
  // Ch. 3 : la porte, la serrure neuve, le mot cloué
  door3: V(`<rect x="76" y="10" width="88" height="124" rx="3" fill="#f4ead2"/><rect x="86" y="22" width="68" height="48" rx="2"/><rect x="92" y="78" width="40" height="30" fill="#fff" transform="rotate(-6 112 92)"/><path d="M98 88 h26 M98 96 h20"/><rect x="144" y="74" width="12" height="26" rx="3" fill="${OCH}"/><circle cx="150" cy="82" r="2.5" fill="${INK}"/><path d="M170 66 l10 -8 M172 84 h12 M170 100 l10 8" stroke="${OCH}"/>`),
  // Ch. 4 : la balance de la justice
  door4: V(`<path d="M120 22 V118 M84 126 h72 M100 118 h40"/><path d="M60 40 Q120 30 180 40"/><circle cx="120" cy="18" r="4" fill="${OCH}"/><path d="M60 40 L40 84 M60 40 L80 84 M180 40 L160 84 M180 40 L200 84"/><path d="M36 84 Q60 104 84 84 Z" fill="${OCH}" fill-opacity=".5"/><path d="M156 84 Q180 104 204 84 Z" fill="${OCH}" fill-opacity=".5"/><path d="M52 70 l16 0 M50 74 h4" stroke="${INK}" stroke-width="0"/>`),
  // Ch. 5 : la mise en demeure scellée et la plume
  door5: V(`<rect x="44" y="30" width="152" height="90" rx="5" fill="#f4ead2"/><path d="M44 34 L120 84 L196 34"/><circle cx="120" cy="88" r="14" fill="${TER}" fill-opacity=".8"/><path d="M196 18 L150 64 L144 76 L156 70 L202 24 Z" fill="${BLU}" fill-opacity=".4"/>`),
  // Ch. 6 : les pièces numérotées du dossier
  door6: V(`${[[34, 30, -6, '1'], [92, 22, 2, '2'], [150, 30, 7, '3']].map(([x, y, a, n]) => `<g transform="rotate(${a} ${x + 28} ${y + 40})"><rect x="${x}" y="${y}" width="56" height="80" fill="#fbf8f1"/><path d="M${x + 8} ${y + 26} h40 M${x + 8} ${y + 38} h40 M${x + 8} ${y + 50} h28"/><circle cx="${x + 46}" cy="${y + 10}" r="8" fill="${TER}" fill-opacity=".7" stroke-width="2.5"/></g>`).join('')}<path d="M40 128 h160"/>`),
  // Ch. 7 : l'ordinateur retrouvé, batterie à 1 %
  door7: V(`<rect x="62" y="22" width="116" height="76" rx="6" fill="#eef1f3"/><rect x="72" y="32" width="96" height="56" fill="${BLU}" fill-opacity=".25"/><path d="M40 106 h160 l-12 16 H52 Z" fill="#f4ead2"/><rect x="92" y="48" width="44" height="22" rx="3"/><rect x="136" y="54" width="5" height="10" fill="${INK}"/><rect x="96" y="52" width="4" height="14" fill="${TER}" stroke="none"/>`),
  // Ch. 8 : dix heures, et un verre d'eau
  door8: V(`<circle cx="92" cy="70" r="48" fill="#f4ead2"/><path d="M92 70 V36 M92 70 L64 54"/><circle cx="92" cy="70" r="4" fill="${INK}"/>${[0, 1, 2, 3].map(i => { const a = i * Math.PI / 2; return `<path d="M${R(92 + Math.cos(a) * 40)} ${R(70 + Math.sin(a) * 40)} L${R(92 + Math.cos(a) * 46)} ${R(70 + Math.sin(a) * 46)}"/>`; }).join('')}<path d="M162 50 L198 50 L192 122 L168 122 Z" fill="${BLU}" fill-opacity=".2"/><path d="M164 70 h32" stroke="${BLU}"/>`),
  // Ch. 9 : l'accord signé, deux signatures
  door9: V(`<rect x="62" y="12" width="116" height="120" rx="4" fill="#fbf8f1"/><path d="M78 30 h84 M78 44 h84 M78 58 h84 M78 72 h60"/><path d="M76 106 q8 -14 16 0 t16 0" stroke="${BLU}"/><path d="M132 106 q6 -16 12 -2 q6 12 16 -4" stroke="${TER}"/><path d="M74 116 h42 M128 116 h42"/>`),
  // Ch. 10 : le toit neuf, l'échelle et le soleil
  door10: V(`<path d="M30 70 L120 26 L210 70" fill="#c3ccd6" fill-opacity=".6"/><path d="M60 56 v14 M90 42 v28 M120 28 v42 M150 42 v28 M180 56 v14"/><rect x="50" y="70" width="140" height="58" fill="#f4ead2"/><rect x="104" y="94" width="30" height="34" fill="${TER}" fill-opacity=".5"/><path d="M196 128 L178 50 M214 128 L196 50 M190 106 h20 M186 86 h18 M182 66 h16"/><circle cx="40" cy="24" r="12" fill="${OCH}" fill-opacity=".6"/>`),
  // Épilogue : le téléphone qui sonne dans la nuit
  door11: V(`<path d="M168 22 a26 26 0 1 0 22 40 a20 20 0 1 1 -22 -40 Z" fill="${OCH}" fill-opacity=".45"/><path d="M70 40 Q60 40 56 52 L52 64 Q50 74 60 84 L96 120 Q106 130 116 128 L128 124 Q140 120 140 110 L140 100 Q140 94 134 92 L118 86 Q112 84 108 90 L102 98 Q84 90 74 72 L82 66 Q88 62 86 56 L80 42 Q78 40 70 40 Z" fill="${GRN}" fill-opacity=".35"/><path d="M152 92 q14 10 10 26 M164 82 q22 16 16 44" stroke="${TER}"/>`),
};

if (require.main === module) {
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, 'door.svg'), cover(true));
  fs.writeFileSync(path.join(OUT, 'd_part1.svg'), part1());
  fs.writeFileSync(path.join(OUT, 'd_part2.svg'), part2());
  fs.writeFileSync(path.join(OUT, 'd_part3.svg'), part3());
  for (const [k, v] of Object.entries(VIG)) fs.writeFileSync(path.join(OUT, 'v_' + k + '.svg'), v);
  console.log('ok', Object.keys(VIG).length + 4, 'fichiers');
}
module.exports = { cover, part1, part2, part3, VIG };
