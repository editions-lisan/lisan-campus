// ===== Lisân Campus · les BD des mini-romans (espace « Parler anglais ») : le dessin
// Personnages, décors et effets dessinés en vectoriel (SVG), dans un style inspiré du manga : grands yeux expressifs, aplats de
// couleur et ombres franches (cel shading), trames et effets graphiques. Chaque personnage est construit à partir d'un seul modèle
// (CAST : peau, coiffure, yeux, tenue, accessoires), si bien qu'il reste identique d'une case à l'autre.
// API : window.BDArt = { char(id, opts), bg(name, w, h, opts), fx(name, opts), CAST }
(function () {
  'use strict';
  const INK = '#1d1a26';
  // ---------- les personnages : un modèle par personne (identité visuelle fixe)
  const CAST = {
    awa: { skin: '#8d5a3b', shade: '#6e4128', hair: 'puff', hc: '#1b1412', hi: '#4a3326', iris: '#5a3218', top: 'blouse', tc: '#f2a541', ts: '#d4842a', acc: '#0f6b42', ear: 'gold', body: 'f', h: 1 },
    grace: { skin: '#6e4530', shade: '#553321', hair: 'braids', hc: '#191216', hi: '#3d2a2a', iris: '#3c2416', top: 'tee', tc: '#5b4fc4', ts: '#4538a3', acc: '#f7d046', ear: 'hoop', body: 'f', h: 1.02 },
    koffi: { skin: '#7a4a2e', shade: '#5c3520', hair: 'flat', hc: '#17110f', hi: '#3a2a22', iris: '#4a2a14', top: 'shirt', tc: '#2f7dd1', ts: '#2262a8', acc: '#ffffff', body: 'm', h: 1.06 },
    yao: { skin: '#6b4128', shade: '#52301c', hair: 'crop', hc: '#2a2420', hi: '#7d7470', iris: '#3a2210', top: 'shirt', tc: '#e9e3d0', ts: '#c9c0a8', acc: '#7a5a2a', mous: 1, body: 'm', age: 'adult', h: 1.1, jaw: 1 },
    adjo: { skin: '#7d4c2f', shade: '#603820', hair: 'wrap', hc: '#18120f', iris: '#3f2412', top: 'pagne', tc: '#d9481e', ts: '#b23612', acc: '#1e8a4d', ear: 'gold', body: 'f', age: 'adult', h: 1 },
    ama: { skin: '#8a573a', shade: '#6b3f26', hair: 'kidpuffs', hc: '#1b1412', hi: '#4a3326', iris: '#5a3218', top: 'tee', tc: '#ff7aa8', ts: '#e2568a', acc: '#ffd23f', body: 'f', age: 'child', h: .72 },
    moussa: { skin: '#5f3a24', shade: '#482a18', hair: 'short', hc: '#120d0b', hi: '#2e2420', iris: '#3a2210', top: 'polo', tc: '#2f9e6b', ts: '#237b52', acc: '#ffffff', glasses: 1, body: 'm', h: 1.04 },
    boy: { skin: '#6d432a', shade: '#52301c', hair: 'cap', hc: '#15100e', iris: '#3a2210', top: 'tee', tc: '#e23d3d', ts: '#b82c2c', acc: '#1d1d1d', body: 'm', h: 1 },
    fatou: { skin: '#7d4c2f', shade: '#603820', hair: 'wrap', hc: '#18120f', iris: '#3f2412', top: 'pagne', tc: '#2f8f5b', ts: '#23704a', acc: '#f2c14e', body: 'f', age: 'adult', h: 1 },
    seydou: { skin: '#5f3a24', shade: '#482a18', hair: 'kufi', hc: '#2a2420', iris: '#3a2210', top: 'boubou', tc: '#f4f1e6', ts: '#d9d3c0', acc: '#c9a227', beard: 'short', body: 'm', age: 'adult', h: 1.06 },
    issa: { skin: '#8a573a', shade: '#6b3f26', hair: 'short', hc: '#1b1412', hi: '#4a3326', iris: '#5a3218', top: 'tee', tc: '#38a3e0', ts: '#2a83b8', acc: '#fff', body: 'm', age: 'child', h: .7 },
    tom: { skin: '#f1c7a6', shade: '#d9a585', hair: 'messy', hc: '#c8743a', hi: '#e39a5c', iris: '#3d7bb8', top: 'tee', tc: '#7cc6b0', ts: '#5aa891', acc: '#fff', freckle: 1, body: 'm', h: 1.08 },
    adjoua: { skin: '#7a4a2e', shade: '#5c3520', hair: 'beads', hc: '#17110f', hi: '#3a2a22', iris: '#4a2a14', top: 'tee', tc: '#ffb020', ts: '#de8f00', acc: '#2fb5a5', body: 'f', age: 'child', h: .8 },
    driver: { skin: '#6b4128', shade: '#52301c', hair: 'crop', hc: '#1c1714', hi: '#5a524e', iris: '#3a2210', top: 'shirt', tc: '#8a9bb0', ts: '#6e7f93', acc: '#3a3a3a', mous: 1, body: 'm', age: 'adult', h: 1.06 },
    asante: { skin: '#5e3a26', shade: '#472a1a', hair: 'twa', hc: '#15100e', hi: '#3a2a22', iris: '#3a2210', top: 'blazer', tc: '#1f6f6b', ts: '#175552', acc: '#f2e6c9', glasses: 1, ear: 'gold', body: 'f', age: 'adult', h: 1.02 },
    sekou: { skin: '#5a3722', shade: '#432817', hair: 'short', hc: '#120d0b', hi: '#2e2420', iris: '#3a2210', top: 'shirt', tc: '#6aa84f', ts: '#53893c', acc: '#fff', glasses: 1, beard: 'short', body: 'm', h: 1.08 },
    ehui: { skin: '#5c3824', shade: '#442816', hair: 'hat', hc: '#9a948c', iris: '#3a2210', top: 'boubou', tc: '#3a6ea5', ts: '#2c5785', acc: '#e0c06a', beard: 'grey', body: 'm', age: 'old', h: 1.02 },
    clarke: { skin: '#efc9ad', shade: '#d6a98a', hair: 'side', hc: '#9c9a98', hi: '#c9c7c4', iris: '#4b6f9c', top: 'suit', tc: '#2c3550', ts: '#1f2740', acc: '#a8343a', body: 'm', age: 'adult', h: 1.1 },
    brou: { skin: '#5f3a24', shade: '#482a18', hair: 'bald', hc: '#120d0b', iris: '#3a2210', top: 'suit', tc: '#3b3b44', ts: '#2a2a31', acc: '#c9a227', mous: 1, body: 'm', age: 'adult', h: 1.04, jaw: 1, round: 1 },
    journalist: { skin: '#7d4c2f', shade: '#603820', hair: 'pony', hc: '#1b1412', hi: '#4a3326', iris: '#4a2a14', top: 'blazer', tc: '#c23b6e', ts: '#9e2d58', acc: '#fff', ear: 'hoop', body: 'f', h: 1 },
  };
  const g = (inner, t) => `<g${t ? ` transform="${t}"` : ''}>${inner}</g>`;
  const P = (d, f, extra) => `<path d="${d}" fill="${f}"${extra || ''}/>`;
  const stroke = (w) => ` stroke="${INK}" stroke-width="${w || 2.2}" stroke-linejoin="round" stroke-linecap="round"`;

  // ---------- la tête (vue de trois quarts, tournée vers la droite ; repère : centre du visage)
  function face(c, ex) {
    const kid = c.age === 'child', old = c.age === 'old', jaw = c.jaw ? 6 : 0, rnd = c.round ? 6 : 0;
    const F = `M-44 -30 C-46 ${6 + rnd} ${-34 - rnd} ${34 + jaw} ${8} ${kid ? 54 : 62 + jaw} C${26 + rnd} ${50 + jaw} ${44 + rnd} ${26 + jaw} 46 -10 C46 -42 28 -64 0 -64 C-30 -64 -44 -52 -44 -30 Z`;
    let s = '';
    s += P('M-13 44 L-13 92 L15 92 L15 44 Z', c.skin, stroke(2)) + P('M-13 52 L15 58 L15 70 L-13 62 Z', c.shade);       // cou
    s += `<ellipse cx="-43" cy="4" rx="9" ry="13" fill="${c.skin}"${stroke(2)}/><path d="M-45 -2 q-4 6 0 12" fill="none" stroke="${c.shade}" stroke-width="2.4"/>`; // oreille
    if (c.ear === 'gold') s += `<circle cx="-44" cy="20" r="3.6" fill="#f2c94c" stroke="#a07a10" stroke-width="1.2"/>`;
    if (c.ear === 'hoop') s += `<circle cx="-44" cy="26" r="7" fill="none" stroke="#f2c94c" stroke-width="2.6"/>`;
    s += P(F, c.skin, stroke(2.4));
    s += P(`M-44 -30 C-47 ${10 + rnd} ${-32 - rnd} ${42 + jaw} 6 ${kid ? 52 : 58 + jaw} C-14 ${40 + jaw} -30 18 -32 -6 C-34 -24 -28 -40 -20 -50 C-34 -48 -44 -40 -44 -30 Z`, c.shade, ' opacity=".55"');  // ombre (cel shading)
    if (old) s += `<path d="M-30 -30 q8 -4 16 0 M14 -32 q8 -4 16 0 M24 30 q6 4 10 0" fill="none" stroke="${c.shade}" stroke-width="2"/>`;
    if (c.freckle) s += [[16, 22], [22, 26], [28, 21], [-12, 24], [-6, 28]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.4" fill="#c98a62"/>`).join('');
    // yeux
    const E = EXPR[ex] || EXPR.neutral, ey = kid ? 8 : 6, big = kid ? 1.22 : 1.12;
    const eye = (x, w, far) => {
      const rx = 11 * w * big, ry = 14 * big, top = ey - ry * .95;
      if (E.eyes === 'closed') return `<path d="M${x - rx} ${ey + 2} q${rx} ${-11 * big} ${rx * 2} 0" fill="none" stroke="${INK}" stroke-width="3.2" stroke-linecap="round"/>`;
      if (E.eyes === 'happy') return `<path d="M${x - rx} ${ey + 4} q${rx} ${-14 * big} ${rx * 2} 0" fill="none" stroke="${INK}" stroke-width="3.4" stroke-linecap="round"/>`;
      const sq = E.eyes === 'narrow' ? .55 : E.eyes === 'wide' ? 1.12 : 1;
      let o = `<ellipse cx="${x}" cy="${ey}" rx="${rx}" ry="${ry * sq}" fill="#fff"/>`;
      const irx = rx * .72, iry = ry * .82 * sq, ix = x + (E.look || 0) * 2 + (far ? -1 : 1.5);
      o += `<ellipse cx="${ix}" cy="${ey + 1}" rx="${irx}" ry="${iry}" fill="${c.iris}"/><path d="M${ix - irx} ${ey + 1} A${irx} ${iry} 0 0 0 ${ix + irx} ${ey + 1} Q${ix} ${ey + iry * .2} ${ix - irx} ${ey + 1} Z" fill="#fff" opacity=".22"/>`;
      o += `<ellipse cx="${ix}" cy="${ey + 2}" rx="${irx * .5}" ry="${iry * .58}" fill="${INK}"/><path d="M${ix - irx} ${ey - iry * .2} A${irx} ${iry} 0 0 1 ${ix + irx} ${ey - iry * .2} Q${ix} ${ey - iry * .55} ${ix - irx} ${ey - iry * .2} Z" fill="${INK}" opacity=".35"/>`;
      if (E.eyes !== 'dazed') o += `<ellipse cx="${ix - irx * .32}" cy="${ey - iry * .32}" rx="${4.2 * big}" ry="${5 * big}" fill="#fff"/><circle cx="${ix + irx * .42}" cy="${ey + iry * .38}" r="${2 * big}" fill="#fff"/>`;
      else o += `<path d="M${ix - 4} ${ey - 2} q4 6 8 0 q-4 -6 -8 0" fill="none" stroke="#fff" stroke-width="1.6"/>`;
      o += `<path d="M${x - rx - 2} ${ey - ry * sq * .5} Q${x - rx * .2} ${top - (E.eyes === 'narrow' ? -4 : 4)} ${x + rx + 3} ${ey - ry * sq * .68}" fill="none" stroke="${INK}" stroke-width="${4.6 * big}" stroke-linecap="round"/>`;
      o += `<path d="M${x + rx + 2} ${ey - ry * sq * .68} l${c.body === 'f' ? 7 : 4} ${c.body === 'f' ? -5 : -2}" stroke="${INK}" stroke-width="${c.body === 'f' ? 3 : 2.4}" stroke-linecap="round"/>`;
      o += `<path d="M${x - rx * .7} ${ey + ry * sq * .92} Q${x} ${ey + ry * sq * 1.08} ${x + rx * .6} ${ey + ry * sq * .9}" fill="none" stroke="${INK}" stroke-width="1.4" opacity=".7"/>`;
      return o;
    };
    s += eye(-17, .8, 1) + eye(22, 1);
    // nez, joues, bouche
    s += `<path d="M10 22 q5 6 0 9" fill="none" stroke="${c.shade}" stroke-width="2.6" stroke-linecap="round"/>`;
    if (E.blush) s += `<ellipse cx="-22" cy="26" rx="8" ry="4" fill="#ff6f7d" opacity=".35"/><ellipse cx="30" cy="26" rx="9" ry="4" fill="#ff6f7d" opacity=".35"/>`;
    s += mouth(E.mouth, c);
    if (c.mous) s += `<path d="M-4 36 q10 -8 24 -2 q-4 6 -12 4 q-6 2 -12 -2 Z" fill="${c.hc}"/>`;
    if (c.beard === 'short') s += `<path d="M-30 20 C-28 46 -6 ${62} 8 62 C26 56 40 36 44 18 C40 40 26 52 8 54 C-10 54 -24 40 -30 20 Z" fill="${c.hc}" opacity=".85"/>`;
    if (c.beard === 'grey') s += `<path d="M-32 18 C-30 56 -8 80 8 82 C30 76 44 46 46 16 C40 40 28 48 8 50 C-12 50 -26 38 -32 18 Z" fill="#d9d6cf" stroke="${INK}" stroke-width="2"/><path d="M-4 38 q10 -7 22 -1" fill="none" stroke="#bdb8ae" stroke-width="5"/>`;
    if (c.glasses) s += `<g fill="none" stroke="${INK}" stroke-width="2.6"><rect x="-30" y="-6" width="28" height="22" rx="8"/><rect x="6" y="-7" width="32" height="24" rx="8"/><path d="M-2 4 h8 M-30 2 l-12 -3"/></g><path d="M10 -2 l8 -3" stroke="#fff" stroke-width="2" opacity=".7"/>`;
    return s;
  }
  function brows(c, ex) {
    const E = EXPR[ex] || EXPR.neutral, bw = E.brow || [0, 0], col = ['hat', 'kufi', 'wrap', 'cap'].includes(c.hair) || c.hair === 'bald' ? c.hc : INK;
    return `<path d="M-30 ${-18 + bw[0]} q12 ${-6 - bw[1]} 24 ${-2 + bw[1] * 1.4}" fill="none" stroke="${col}" stroke-width="4.4" stroke-linecap="round"/>`
      + `<path d="M8 ${-20 + bw[1] * 1.4} q14 ${-6 - bw[1]} 30 ${2 + bw[0]}" fill="none" stroke="${col}" stroke-width="4.4" stroke-linecap="round"/>`;
  }
  function mouth(m, c) {
    const L = 'stroke-linecap="round" stroke-linejoin="round"';
    switch (m) {
      case 'smile': return `<path d="M-4 38 q12 10 24 0" fill="none" stroke="${INK}" stroke-width="3" ${L}/>`;
      case 'grin': return `<path d="M-6 35 q14 2 28 -1 q-4 16 -14 16 q-10 0 -14 -15 Z" fill="#7a2230" stroke="${INK}" stroke-width="2.6" ${L}/><path d="M-4 36 q12 2 24 -1 l-1 4 q-11 2 -22 0 Z" fill="#fff"/><path d="M2 46 q6 -5 12 0" fill="#ff8a8a"/>`;
      case 'open': return `<ellipse cx="8" cy="42" rx="7" ry="8" fill="#7a2230" stroke="${INK}" stroke-width="2.6"/><ellipse cx="8" cy="46" rx="4" ry="3" fill="#ff8a8a"/>`;
      case 'o': return `<ellipse cx="8" cy="42" rx="4.5" ry="5.5" fill="#7a2230" stroke="${INK}" stroke-width="2.4"/>`;
      case 'frown': return `<path d="M-2 44 q10 -8 20 0" fill="none" stroke="${INK}" stroke-width="3" ${L}/>`;
      case 'wavy': return `<path d="M-4 42 q4 -4 8 0 t8 0 t8 0" fill="none" stroke="${INK}" stroke-width="2.6" ${L}/>`;
      case 'shout': return `<path d="M-6 34 l30 -2 l-6 18 l-18 2 Z" fill="#7a2230" stroke="${INK}" stroke-width="2.6" ${L}/><path d="M-4 35 l26 -2 l-1 4 l-24 1 Z" fill="#fff"/>`;
      case 'flat': return `<path d="M0 41 h16" stroke="${INK}" stroke-width="3" ${L}/>`;
      case 'smirk': return `<path d="M-2 40 q12 4 22 -6" fill="none" stroke="${INK}" stroke-width="3" ${L}/>`;
      default: return `<path d="M0 40 q8 5 16 0" fill="none" stroke="${INK}" stroke-width="2.8" ${L}/>`;
    }
  }
  const EXPR = {
    neutral: { mouth: 'neutral' }, happy: { mouth: 'smile', blush: 1, brow: [0, 2] }, joy: { mouth: 'grin', eyes: 'happy', blush: 1, brow: [-2, 3] },
    laugh: { mouth: 'grin', eyes: 'closed', blush: 1, brow: [-2, 3] }, surprised: { mouth: 'o', eyes: 'wide', brow: [-6, 6] }, shock: { mouth: 'open', eyes: 'wide', brow: [-8, 8] },
    worried: { mouth: 'wavy', brow: [4, -6], look: -1 }, sad: { mouth: 'frown', brow: [5, -7], look: -1 }, angry: { mouth: 'shout', eyes: 'narrow', brow: [-2, -10] },
    think: { mouth: 'flat', look: 1, brow: [2, -2], eyes: 'narrow' }, shy: { mouth: 'smile', blush: 1, look: -1, brow: [2, -3] }, sure: { mouth: 'smirk', brow: [0, -3], eyes: 'narrow' },
    talk: { mouth: 'open', brow: [0, 2] }, calm: { mouth: 'smile', eyes: 'closed' }, tired: { mouth: 'flat', eyes: 'narrow', brow: [3, -4] }, dazed: { mouth: 'o', eyes: 'dazed' },
  };

  // ---------- coiffures (couche arrière : avant le visage ; couche avant : après)
  function hairBack(c) {
    const h = c.hc, hi = c.hi || h;
    switch (c.hair) {
      case 'puff': return `<circle cx="-10" cy="-92" r="40" fill="${h}"${stroke(2.4)}/><path d="M-36 -104 q8 -18 22 -24 M-20 -88 q10 -18 26 -20" fill="none" stroke="${hi}" stroke-width="4" stroke-linecap="round" opacity=".8"/>`;
      case 'braids': return [-50, -42, -34, 36, 44, 52].map((x, i) => `<path d="M${x} -30 C${x - 3} 30 ${x + 2} 80 ${x - 2} ${120 + (i % 3) * 8}" fill="none" stroke="${h}" stroke-width="10" stroke-linecap="round"/><path d="M${x} -10 v100" stroke="${hi}" stroke-width="2" stroke-dasharray="6 8" opacity=".7"/>`).join('');
      case 'pony': return `<path d="M-40 -50 C-80 -40 -90 10 -70 70 C-60 30 -50 0 -34 -20 Z" fill="${h}"${stroke(2.2)}/>`;
      case 'wrap': return '';
      case 'beads': return [-46, -36, 38, 48].map(x => `<path d="M${x} -26 C${x - 2} 10 ${x} 40 ${x} 56" fill="none" stroke="${h}" stroke-width="8" stroke-linecap="round"/><circle cx="${x}" cy="60" r="5" fill="${c.acc}" stroke="${INK}" stroke-width="1.5"/>`).join('');
      default: return '';
    }
  }
  function hairFront(c) {
    const h = c.hc, hi = c.hi || h;
    const sh = ['wrap', 'hat', 'bald', 'kufi', 'cap'].includes(c.hair) ? '' : `<path d="M-46 -28 C-30 -46 20 -48 48 -24 L48 -12 C24 -34 -28 -32 -46 -16 Z" fill="${c.shade}" opacity=".6"/>`;
    return sh + hairFrontShape(c);
  }
  function hairFrontShape(c) {
    const h = c.hc, hi = c.hi || h;
    switch (c.hair) {
      case 'puff': return `<path d="M-47 -26 C-50 -60 -24 -74 2 -72 C30 -72 50 -56 48 -20 C40 -40 26 -50 10 -46 C-6 -54 -26 -46 -38 -36 Z" fill="${h}"${stroke(2.4)}/><path d="M-20 -60 q20 -8 40 0" fill="none" stroke="${hi}" stroke-width="3" opacity=".7"/><rect x="-26" y="-74" width="30" height="9" rx="4" fill="${c.acc}" transform="rotate(-14 -11 -70)"${stroke(1.6)}/>`;
      case 'braids': return `<path d="M-48 -18 C-54 -62 -22 -76 2 -74 C32 -74 54 -58 50 -16 C44 -36 30 -48 8 -52 L4 -40 L-2 -52 C-24 -48 -40 -36 -48 -18 Z" fill="${h}"${stroke(2.4)}/><path d="M2 -72 L4 -42" stroke="${c.skin}" stroke-width="2"/>`;
      case 'flat': return `<path d="M-47 -20 C-52 -50 -48 -70 -40 -80 C-34 -96 -20 -98 -12 -92 C-6 -104 10 -104 16 -94 C26 -102 42 -96 44 -82 C54 -72 54 -46 49 -18 C42 -40 28 -50 8 -48 C-12 -52 -34 -42 -47 -20 Z" fill="${h}"${stroke(2.4)}/>` + [[-34, -80], [-18, -88], [0, -92], [18, -88], [34, -80], [-26, -66], [-8, -74], [10, -76], [28, -68], [42, -60]].map(([x, y]) => `<path d="M${x - 5} ${y + 4} q5 -9 10 0" fill="none" stroke="${hi}" stroke-width="2.6" stroke-linecap="round"/>`).join('');
      case 'crop': return `<path d="M-45 -20 C-48 -58 -22 -72 2 -71 C30 -71 48 -54 47 -20 C42 -40 28 -48 8 -48 C-14 -50 -36 -40 -45 -20 Z" fill="${h}"${stroke(2.2)}/><path d="M-30 -58 q14 -8 30 -6 M10 -64 q14 2 24 10" stroke="${hi}" stroke-width="2.6" fill="none" opacity=".8"/>`;
      case 'short': return `<path d="M-46 -22 C-50 -62 -22 -78 4 -76 C34 -76 50 -56 48 -18 C42 -42 28 -50 8 -50 C-6 -58 -30 -48 -46 -22 Z" fill="${h}"${stroke(2.4)}/><path d="M-26 -64 q14 -10 34 -6" fill="none" stroke="${hi}" stroke-width="3" opacity=".6"/>`;
      case 'messy': return `<path d="M-48 -14 L-52 -40 L-40 -38 L-44 -64 L-26 -56 L-20 -80 L-4 -64 L8 -84 L18 -64 L36 -76 L34 -54 L54 -56 L46 -36 L52 -16 C42 -34 28 -46 8 -44 C-14 -48 -36 -36 -48 -14 Z" fill="${h}"${stroke(2.2)}/><path d="M-20 -60 l10 8 M10 -66 l6 10" stroke="${hi}" stroke-width="3"/>`;
      case 'side': return `<path d="M-46 -18 C-50 -60 -18 -74 6 -72 C34 -72 50 -54 48 -14 C40 -36 20 -56 -6 -54 C-22 -50 -38 -36 -46 -18 Z" fill="${h}"${stroke(2.2)}/><path d="M-10 -70 C10 -60 30 -50 44 -30" fill="none" stroke="${hi}" stroke-width="3"/>`;
      case 'twa': return `<path d="M-48 -18 C-54 -64 -20 -80 4 -78 C36 -78 54 -58 50 -14 C44 -34 30 -46 8 -48 C-12 -50 -34 -40 -48 -18 Z" fill="${h}"${stroke(2.4)}/>` + [[-30, -60], [-14, -68], [4, -70], [22, -66], [36, -54], [-38, -44]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" fill="${hi}" opacity=".7"/>`).join('');
      case 'kidpuffs': return `<circle cx="-46" cy="-50" r="20" fill="${h}"${stroke(2.2)}/><circle cx="44" cy="-54" r="20" fill="${h}"${stroke(2.2)}/><path d="M-44 -22 C-48 -60 -20 -72 2 -70 C28 -70 46 -56 46 -20 C40 -40 26 -48 8 -46 C-8 -52 -28 -44 -44 -22 Z" fill="${h}"${stroke(2.2)}/><circle cx="-34" cy="-46" r="5" fill="${c.acc}"/><circle cx="32" cy="-50" r="5" fill="${c.acc}"/>`;
      case 'beads': return `<path d="M-46 -20 C-50 -62 -20 -76 4 -74 C32 -74 50 -56 48 -18 C42 -40 26 -48 8 -48 C-10 -52 -30 -42 -46 -20 Z" fill="${h}"${stroke(2.4)}/><path d="M-20 -72 v30 M0 -74 v28 M20 -72 v28" stroke="${hi}" stroke-width="2" opacity=".6"/>`;
      case 'pony': return `<path d="M-46 -18 C-52 -62 -20 -76 4 -74 C34 -74 52 -56 48 -16 C40 -38 24 -52 0 -50 C-20 -48 -38 -38 -46 -18 Z" fill="${h}"${stroke(2.4)}/><circle cx="-44" cy="-46" r="6" fill="${c.acc}" stroke="${INK}" stroke-width="1.5"/>`;
      case 'wrap': return `<path d="M-50 -20 C-60 -70 -30 -110 10 -112 C50 -112 64 -80 54 -24 C46 -44 30 -54 8 -52 C-14 -56 -36 -44 -50 -20 Z" fill="${c.tc}"${stroke(2.4)}/><path d="M-40 -60 C-10 -76 26 -78 52 -60 M-30 -86 C0 -100 30 -98 48 -84" fill="none" stroke="${c.ts}" stroke-width="5"/>` + [[-24, -70], [8, -76], [36, -70], [-6, -94], [24, -96]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="${c.acc}"/>`).join('') + `<path d="M40 -100 C64 -118 80 -96 62 -82 C56 -96 48 -100 40 -100 Z" fill="${c.tc}"${stroke(2)}/>`;
      case 'cap': return `<path d="M-48 -20 C-52 -64 -20 -80 6 -78 C34 -78 52 -60 48 -20 C40 -40 26 -48 8 -48 C-10 -52 -32 -42 -48 -20 Z" fill="${c.acc}"${stroke(2.4)}/><path d="M-48 -34 C-70 -36 -84 -30 -88 -22 C-70 -20 -58 -22 -46 -24 Z" fill="${c.acc}"${stroke(2)}/><path d="M-10 -76 q10 -2 18 0" stroke="#e23d3d" stroke-width="5"/>`;
      case 'kufi': return `<path d="M-44 -34 C-44 -76 44 -78 46 -34 Z" fill="${c.acc}"${stroke(2.4)}/><path d="M-40 -44 h84 M-30 -60 q30 -10 62 0" fill="none" stroke="#8a6d1a" stroke-width="2.4"/><path d="M-44 -34 C-46 -20 -44 -12 -42 -6 M44 -34 C46 -20 46 -10 44 -4" stroke="${c.hc}" stroke-width="4"/>`;
      case 'hat': return `<path d="M-80 -40 C-60 -56 60 -60 84 -40 C60 -34 -60 -32 -80 -40 Z" fill="#d8b56a"${stroke(2.2)}/><path d="M-40 -42 C-40 -88 44 -90 44 -42 Z" fill="#e0c27a"${stroke(2.2)}/><path d="M-40 -50 h84" stroke="#8a5a2b" stroke-width="5"/><path d="M-44 -30 q-2 10 0 18 M46 -30 q2 10 0 18" stroke="${c.hc}" stroke-width="5"/>`;
      case 'bald': return `<path d="M-30 -58 q10 -6 22 -4" fill="none" stroke="#fff" stroke-width="4" opacity=".25"/><path d="M-46 -12 q-2 -14 2 -24 M46 -14 q2 -12 -2 -22" stroke="${c.hc}" stroke-width="6" stroke-linecap="round"/>`;
      default: return '';
    }
  }

  // ---------- le buste et les mains
  function torso(c) {
    const f = c.body === 'f', w = (f ? 70 : 82) * (c.age === 'child' ? .82 : 1), col = c.tc, sh = c.ts;
    let s = `<path d="M${-w} 160 C${-w} 124 ${-w + 4} 104 -20 92 L22 92 C${w - 4} 104 ${w} 124 ${w} 160 Z" fill="${col}"${stroke(3)}/><path d="M${-w + 14} 120 C${-w + 18} 132 ${-w + 18} 146 ${-w + 16} 160 M${w - 14} 120 C${w - 18} 132 ${w - 18} 146 ${w - 16} 160" fill="none" stroke="${INK}" stroke-width="1.6" opacity=".45"/>`;
    s += `<path d="M${-w} 160 C${-w} 124 ${-w + 4} 104 -20 92 L-12 98 C-30 112 -40 140 -42 160 Z" fill="${sh}" opacity=".9"/>`;
    switch (c.top) {
      case 'shirt': s += `<path d="M-14 90 L1 116 L16 90" fill="${c.acc === '#ffffff' ? '#fff' : col}"${stroke(2)}/><path d="M-22 90 L-10 108 L1 96 M24 90 L12 108 L1 96" fill="none"${stroke(2)}/><path d="M1 116 v44" stroke="${INK}" stroke-width="1.6"/><circle cx="4" cy="126" r="2" fill="${INK}"/><circle cx="4" cy="142" r="2" fill="${INK}"/>`; break;
      case 'polo': s += `<path d="M-18 90 L1 104 L20 90 L12 98 L1 108 L-10 98 Z" fill="#fff"${stroke(2)}/>`; break;
      case 'tee': s += `<path d="M-16 90 q17 14 34 0" fill="none"${stroke(2.2)}/>`; break;
      case 'blouse': s += `<path d="M-18 90 q19 22 38 0" fill="${c.skin}"${stroke(2.2)}/><path d="M-30 120 q30 12 62 0" fill="none" stroke="${c.acc}" stroke-width="5"/><path d="M-26 132 q26 10 54 0" fill="none" stroke="${c.acc}" stroke-width="3" opacity=".7"/>`; break;
      case 'pagne': s += `<path d="M-18 90 q19 20 38 0" fill="${c.skin}"${stroke(2.2)}/>` + [[-40, 124], [-14, 140], [12, 122], [36, 140], [-30, 150], [26, 154]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7" fill="${c.acc}" opacity=".9"/><circle cx="${x}" cy="${y}" r="3" fill="${col}"/>`).join(''); break;
      case 'boubou': s += `<path d="M-14 90 q15 26 30 0" fill="${c.skin}"${stroke(2)}/><path d="M-20 100 q21 40 42 0" fill="none" stroke="${c.acc}" stroke-width="4"/><path d="M-12 112 q13 24 26 0" fill="none" stroke="${c.acc}" stroke-width="2.4"/>`; break;
      case 'blazer': s += `<path d="M-16 90 L1 132 L18 90" fill="${c.acc}"${stroke(2)}/><path d="M-22 90 L-6 136 L-26 112 Z M24 90 L8 136 L28 112 Z" fill="${sh}"${stroke(2)}/>`; break;
      case 'suit': s += `<path d="M-16 90 L1 132 L18 90" fill="#fff"${stroke(2)}/><path d="M-2 96 L4 96 L6 140 L1 148 L-4 140 Z" fill="${c.acc}"${stroke(1.6)}/><path d="M-22 90 L-6 140 L-26 114 Z M24 90 L8 140 L28 114 Z" fill="${sh}"${stroke(2)}/>`; break;
    }
    return s;
  }
  const hand = (x, y, r, col, sk) => `<g transform="translate(${x} ${y}) rotate(${r})"><path d="M-10 -12 C-14 -2 -12 12 0 14 C12 14 14 2 12 -10 C8 -16 -6 -18 -10 -12 Z" fill="${sk}"${stroke(2)}/><path d="M10 -6 C18 -10 20 -2 14 4" fill="${sk}"${stroke(2)}/><path d="M-6 -8 v8 M0 -10 v9 M6 -9 v8" stroke="${INK}" stroke-width="1.2" opacity=".5"/></g>`;
  const arm = (x1, y1, x2, y2, col, w = 22) => `<path d="M${x1} ${y1} L${x2} ${y2}" stroke="${INK}" stroke-width="${w + 4}" stroke-linecap="round"/><path d="M${x1} ${y1} L${x2} ${y2}" stroke="${col}" stroke-width="${w}" stroke-linecap="round"/>`;
  function arms(c, pose) {
    const k = c.skin, col = c.tc;
    switch (pose) {
      case 'wave': return arm(52, 118, 78, 30, col) + hand(84, 6, -10, col, k);
      case 'phone': return arm(-58, 124, -66, 44, col) + `<rect x="-70" y="-22" width="18" height="36" rx="4" fill="#222" transform="rotate(-10 -61 -4)"${stroke(1.6)}/>` + hand(-62, 14, 20, col, k);
      case 'point': return arm(40, 122, 108, 86, col) + `<g transform="translate(118 82) rotate(-14)"><path d="M-12 -8 C-14 6 -6 12 4 10 L4 2 L22 0 C26 -1 26 -6 22 -7 L2 -8 C-2 -14 -10 -14 -12 -8 Z" fill="${k}"${stroke(2)}/></g>`;
      case 'chin': return arm(40, 130, 30, 66, col) + hand(22, 58, 160, col, k);
      case 'cheer': return arm(-50, 118, -78, 20, col) + hand(-82, 0, 10, col, k) + arm(52, 118, 80, 20, col) + hand(84, 0, -10, col, k);
      case 'look': return arm(-40, 130, -10, 118, col) + arm(42, 130, 14, 116, col) + `<rect x="-24" y="88" width="38" height="56" rx="6" fill="#222" transform="rotate(-10 -5 116)"${stroke(1.6)}/><rect x="-20" y="93" width="30" height="44" rx="3" fill="#8fd0ff" transform="rotate(-10 -5 116)"/>` + hand(-10, 122, 20, col, k) + hand(14, 120, -20, col, k);
      case 'hips': return '';
      case 'shrug': return arm(-56, 124, -88, 92, col) + hand(-96, 84, -40, col, k) + arm(58, 124, 90, 92, col) + hand(98, 84, 40, col, k);
      case 'mic': return arm(46, 130, 30, 70, col) + `<rect x="20" y="40" width="14" height="40" rx="5" fill="#333"${stroke(1.6)}/><circle cx="27" cy="34" r="12" fill="#555"${stroke(1.6)}/>` + hand(26, 68, -6, col, k);
      case 'hold': return arm(-46, 130, -20, 120, col) + arm(48, 130, 20, 120, col) + hand(-14, 118, 20, col, k) + hand(16, 118, -20, col, k);
      default: return '';
    }
  }
  // en pied : buste jusqu'aux hanches, jambes, robe ou pagne pour les femmes, bras le long du corps ou en action
  function fullBody(c, o, head) {
    const f = c.body === 'f', kid = c.age === 'child', w = (f ? 66 : 76) * (kid ? .82 : 1), L = kid ? 120 : 175, col = c.tc, sh = c.ts, k = c.skin;
    const dress = f && (c.top === 'pagne' || c.top === 'blouse' || o.dress), dc = o.dress || col;
    const pants = c.top === 'suit' || c.top === 'blazer' ? sh : c.body === 'f' ? '#3b4a7a' : '#2c3550';
    const st = o.pose === 'walk' ? 16 : o.pose === 'run' ? 30 : 0, hip = 236;
    let s = '';
    // jambes
    const leg = (x, dx, c2) => `<path d="M${x - 15} ${hip - 6} L${x - 13 + dx} ${hip + L - 8} L${x + 11 + dx} ${hip + L - 8} L${x + 15} ${hip - 6} Z" fill="${c2}"${stroke(2.6)}/><path d="M${x - 17 + dx} ${hip + L - 10} h34 c4 0 8 6 8 12 h-44 Z" fill="${INK}"/>`;
    s += leg(-20, -st, dress ? k : pants) + leg(20, st, dress ? k : pants);
    // buste jusqu'à la taille
    s += `<path d="M${-w} 150 C${-w} 120 ${-w + 4} 104 -20 92 L22 92 C${w - 4} 104 ${w} 120 ${w} 150 L${w * .72} 214 L${w * .78} ${hip} L${-w * .78} ${hip} L${-w * .72} 214 Z" fill="${col}"${stroke(3)}/>`;
    s += `<path d="M${-w} 150 C${-w} 120 ${-w + 4} 104 -20 92 L-12 98 C-30 116 -34 170 -30 ${hip} L${-w * .78} ${hip} L${-w * .72} 214 Z" fill="${sh}" opacity=".9"/>`;
    if (dress) s += `<path d="M${-w * .72} 206 L${-w * 1.25} ${hip + L * .62} L${w * 1.25} ${hip + L * .62} L${w * .72} 206 Z" fill="${dc}"${stroke(2.8)}/><path d="M${-w * .72} 206 L${-w * 1.25} ${hip + L * .62} L${-w * .45} ${hip + L * .62} L-10 206 Z" fill="${INK}" opacity=".12"/>` + (c.top === 'pagne' ? [[-40, 270], [0, 300], [40, 268], [-20, 330], [30, 330]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="8" fill="${c.acc}" opacity=".9"/>`).join('') : '');
    else s += `<path d="M${-w * .78} ${hip - 8} h${w * 1.56}" stroke="${INK}" stroke-width="5"/>`;
    s += torsoDeco(c);
    // bras
    const A = o.pose;
    if (A === 'suitcase') s += `<rect x="${w + 10}" y="${hip - 20}" width="64" height="86" rx="10" fill="#b5651d"${stroke(2.6)}/><rect x="${w + 30}" y="${hip - 34}" width="24" height="16" rx="4" fill="none"${stroke(3.4)}/><path d="M${w + 18} ${hip + 4} h48 M${w + 18} ${hip + 40} h48" stroke="#8a4b12" stroke-width="3"/>` + arm(w - 10, 112, w + 30, hip - 30, col) + hand(w + 40, hip - 30, 0, col, k) + arm(-w + 10, 112, -w - 6, 222, col) + hand(-w - 8, 232, 0, col, k);
    else if (A && A !== 'walk' && A !== 'run' && A !== 'stand') s += arms(c, A) + (['wave', 'phone', 'point', 'chin', 'mic'].includes(A) ? arm(-w + 10, 112, -w - 6, 222, col) + hand(-w - 8, 232, 0, col, k) : '');
    else s += arm(-w + 10, 112, -w - 8 - st * .4, 222, col) + hand(-w - 10 - st * .4, 232, 0, col, k) + arm(w - 10, 112, w + 8 + st * .4, 222, col) + hand(w + 10 + st * .4, 232, 0, col, k);
    return s + head;
  }
  function torsoDeco(c) {
    switch (c.top) {
      case 'shirt': return `<path d="M-14 90 L1 116 L16 90" fill="#fff"${stroke(2)}/><path d="M1 116 v110" stroke="${INK}" stroke-width="1.6"/>`;
      case 'polo': return `<path d="M-18 90 L1 104 L20 90 L12 98 L1 108 L-10 98 Z" fill="#fff"${stroke(2)}/>`;
      case 'blouse': return `<path d="M-18 90 q19 22 38 0" fill="${c.skin}"${stroke(2.2)}/><path d="M-30 124 q30 12 62 0" fill="none" stroke="${c.acc}" stroke-width="5"/>`;
      case 'pagne': return `<path d="M-18 90 q19 20 38 0" fill="${c.skin}"${stroke(2.2)}/>` + [[-36, 130], [-6, 150], [22, 128], [34, 170], [-28, 186]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7" fill="${c.acc}" opacity=".9"/>`).join('');
      case 'boubou': return `<path d="M-14 90 q15 26 30 0" fill="${c.skin}"${stroke(2)}/><path d="M-20 100 q21 40 42 0" fill="none" stroke="${c.acc}" stroke-width="4"/>`;
      case 'blazer': case 'suit': return `<path d="M-16 90 L1 140 L18 90" fill="${c.top === 'suit' ? '#fff' : c.acc}"${stroke(2)}/>` + (c.top === 'suit' ? `<path d="M-2 96 L4 96 L6 150 L1 158 L-4 150 Z" fill="${c.acc}"${stroke(1.6)}/>` : '');
      default: return `<path d="M-16 90 q17 14 34 0" fill="none"${stroke(2.2)}/>`;
    }
  }
  // un personnage : cadrage « bust » (tête et buste) ou « full » (en pied) ; face : 'r' (regarde à droite) ou 'l'
  function char(id, o) {
    o = o || {}; const c = CAST[id]; if (!c) return '';
    const flip = o.face === 'l' ? 'scale(-1 1)' : '';
    const head = g(hairBack(c) + face(c, o.expr || 'neutral') + hairFront(c) + brows(c, o.expr || 'neutral') + fxHead(o.fxh, c), o.tilt ? `rotate(${o.tilt} 0 40)` : '');
    let s;
    if (o.frame === 'full') s = fullBody(c, o, head);
    else s = torso(c) + head + arms(c, o.pose);
    const sc = (o.scale || 1) * (o.frame === 'full' ? c.h : 1);
    return `<g transform="translate(${o.x || 0} ${o.y || 0}) scale(${sc}) ${flip}">${s}</g>`;
  }
  // petits signes autour de la tête (manga) : goutte de sueur, colère, idée, cœur, étoiles, interrogation
  function fxHead(k, c) {
    switch (k) {
      case 'sweat': return `<path d="M58 -40 q10 14 0 22 q-10 -8 0 -22 Z" fill="#9fd8ff" stroke="${INK}" stroke-width="1.8"/>`;
      case 'anger': return `<g transform="translate(52 -64)" stroke="#e2304a" stroke-width="4" fill="none"><path d="M-8 -2 q4 -6 8 0 M2 -8 q6 4 0 8 M8 2 q-4 6 -8 0 M-2 8 q-6 -4 0 -8"/></g>`;
      case 'idea': return `<g transform="translate(60 -92)"><circle r="12" fill="#ffe066" stroke="${INK}" stroke-width="2"/><rect x="-5" y="10" width="10" height="7" fill="#bbb" stroke="${INK}" stroke-width="1.6"/><path d="M0 -26 v-8 M18 -18 l6 -6 M-18 -18 l-6 -6" stroke="#ffbf00" stroke-width="3"/></g>`;
      case 'heart': return `<path d="M60 -70 c-10 -14 -28 -2 -14 14 l14 12 l14 -12 c14 -16 -4 -28 -14 -14 Z" fill="#ff5d7a" stroke="${INK}" stroke-width="2"/>`;
      case 'q': return `<text x="54" y="-60" font-family="Arial Black,Arial" font-weight="900" font-size="44" fill="#fff" stroke="${INK}" stroke-width="3" paint-order="stroke">?</text>`;
      case 'ex': return `<text x="56" y="-60" font-family="Arial Black,Arial" font-weight="900" font-size="48" fill="#ffd23f" stroke="${INK}" stroke-width="3" paint-order="stroke">!</text>`;
      case 'sparkle': return [[-70, -70, 1], [64, -84, .8], [74, -20, .6]].map(([x, y, s]) => `<path d="M${x} ${y - 14 * s} L${x + 4 * s} ${y - 4 * s} L${x + 14 * s} ${y} L${x + 4 * s} ${y + 4 * s} L${x} ${y + 14 * s} L${x - 4 * s} ${y + 4 * s} L${x - 14 * s} ${y} L${x - 4 * s} ${y - 4 * s} Z" fill="#fff6a8" stroke="${INK}" stroke-width="1.4"/>`).join('');
      case 'gloom': return `<path d="M-40 -78 v18 M-20 -84 v20 M0 -86 v20 M20 -84 v20 M40 -78 v18" stroke="#5b5b8a" stroke-width="3" opacity=".6"/>`;
      default: return '';
    }
  }
  window.BDArt = { char, CAST, EXPR, INK, fxHead };
})();
