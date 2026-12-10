// Illustrations vectorielles de la fiche de révision personnelle (une par matière), palette vert et or.
// Chaque fonction rend un SVG 400 × 300, sans texte de contenu (seulement des éléments décoratifs).
const G = '#0f6b42', D = '#0a3d29', O = '#c9a227', O2 = '#e8c860', C = '#fbf6e8', W = '#ffffff', S = '#7fb89a';
const frame = (inner, bg = C) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><rect width="400" height="300" rx="22" fill="${bg}"/>
  <g opacity=".08" fill="none" stroke="${G}" stroke-width="2">${[60, 200, 340].map(x => [70, 230].map(y => `<g transform="translate(${x} ${y})"><rect x="-26" y="-26" width="52" height="52"/><rect x="-26" y="-26" width="52" height="52" transform="rotate(45)"/></g>`).join('')).join('')}</g>${inner}</svg>`;
const shadow = (x, y, w) => `<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${w * 0.12}" fill="${D}" opacity=".12"/>`;
const I = {
  I: () => frame(`${shadow(200, 262, 120)}
    <rect x="186" y="80" width="28" height="170" rx="6" fill="${D}"/><rect x="140" y="242" width="120" height="18" rx="6" fill="${D}"/>
    <circle cx="200" cy="70" r="16" fill="${O}"/><rect x="80" y="86" width="240" height="10" rx="5" fill="${O}" transform="rotate(-6 200 91)"/>
    <path d="M92 104 L62 170 M92 104 L122 170" stroke="${O}" stroke-width="3"/><path d="M52 170 Q92 205 132 170 Z" fill="${O2}" stroke="${O}" stroke-width="3"/>
    <path d="M308 80 L278 146 M308 80 L338 146" stroke="${O}" stroke-width="3"/><path d="M268 146 Q308 181 348 146 Z" fill="${O2}" stroke="${O}" stroke-width="3"/>
    <g transform="translate(46 206) rotate(-8)"><rect width="92" height="22" rx="4" fill="${G}"/><rect y="-8" width="92" height="10" rx="3" fill="${W}"/><rect x="8" y="4" width="76" height="3" fill="${S}"/></g>
    <g transform="translate(272 214) rotate(18)"><rect x="0" y="-10" width="70" height="20" rx="6" fill="#8a5a2b"/><rect x="62" y="-16" width="12" height="32" rx="4" fill="#6d4420"/><rect x="-46" y="-4" width="50" height="8" rx="4" fill="#8a5a2b"/></g>`),
  II: () => frame(`${shadow(200, 266, 150)}
    <path d="M70 104 L200 44 L330 104 Z" fill="${G}"/><path d="M100 98 L200 56 L300 98 Z" fill="${S}" opacity=".5"/>
    <circle cx="200" cy="82" r="13" fill="${O}"/><path d="M188 82 h24 M200 72 v20" stroke="${W}" stroke-width="2.4"/>
    <rect x="70" y="104" width="260" height="14" fill="${D}"/>
    ${[92, 132, 172, 212, 252, 292].map(x => `<rect x="${x}" y="122" width="16" height="104" rx="3" fill="${W}" stroke="${G}" stroke-width="2"/>`).join('')}
    <rect x="62" y="226" width="276" height="12" fill="${D}"/><rect x="52" y="238" width="296" height="12" fill="${G}"/><rect x="42" y="250" width="316" height="12" fill="${D}"/>
    <rect x="330" y="40" width="4" height="60" fill="${D}"/><path d="M334 42 h22 v6 h-22 z" fill="#f18a2b"/><path d="M334 48 h22 v6 h-22 z" fill="${W}"/><path d="M334 54 h22 v6 h-22 z" fill="#1aa060"/>`),
  III: () => frame(`${shadow(200, 262, 130)}
    <g transform="rotate(-6 200 160)"><rect x="96" y="58" width="190" height="200" rx="10" fill="${W}" stroke="${G}" stroke-width="3"/>
    ${[92, 114, 136, 158, 180, 202, 224].map((y, i) => `<rect x="118" y="${y}" width="${i % 3 === 2 ? 100 : 146}" height="5" rx="2.5" fill="${i ? S : O}"/>`).join('')}</g>
    <path d="M300 250 Q330 150 360 60 Q330 110 318 160 Q308 200 300 250 Z" fill="${O}"/><path d="M300 250 L360 60" stroke="${D}" stroke-width="2"/>
    <rect x="276" y="236" width="60" height="30" rx="8" fill="${D}"/><ellipse cx="306" cy="236" rx="30" ry="7" fill="${G}"/>
    <text x="62" y="120" font-family="Georgia,serif" font-size="54" font-weight="700" fill="${G}">A</text><text x="58" y="170" font-family="Georgia,serif" font-size="40" font-style="italic" fill="${O}">a</text>`),
  IV: () => frame(`${shadow(200, 266, 140)}
    <path d="M300 250 V110 L312 96 L324 110 V250 Z" fill="${D}"/><rect x="294" y="128" width="36" height="36" rx="4" fill="${C}" stroke="${D}" stroke-width="4"/><circle cx="312" cy="146" r="11" fill="${W}" stroke="${O}" stroke-width="3"/><path d="M312 146 v-7 M312 146 h6" stroke="${D}" stroke-width="2"/><rect x="290" y="244" width="44" height="14" fill="${D}"/>
    <rect x="52" y="52" width="196" height="84" rx="22" fill="${G}"/><path d="M92 136 L82 166 L118 136 Z" fill="${G}"/>
    <text x="150" y="104" text-anchor="middle" font-family="Arial,sans-serif" font-size="34" font-weight="700" fill="${W}">Hello!</text>
    <rect x="116" y="156" width="160" height="70" rx="20" fill="${O}"/><path d="M236 226 L250 252 L214 226 Z" fill="${O}"/>
    <text x="196" y="200" text-anchor="middle" font-family="Arial,sans-serif" font-size="19" font-weight="700" fill="${D}">Nice to meet you</text>`),
  V: () => frame(`${shadow(200, 262, 150)}
    <rect x="88" y="62" width="224" height="150" rx="12" fill="${D}"/><rect x="100" y="74" width="200" height="126" rx="6" fill="#0d2a20"/>
    ${[0, 1, 2, 3, 4].map(r => `<text x="114" y="${100 + r * 22}" font-family="monospace" font-size="17" fill="${r % 2 ? O2 : S}">${['1011 0010 0110', '0110 1101 1001', '1110 0001 0111', '0101 1010 1100', '1001 0111 0010'][r]}</text>`).join('')}
    <path d="M58 214 H342 L322 246 H78 Z" fill="${G}"/><rect x="170" y="222" width="60" height="8" rx="4" fill="${D}"/>
    <g transform="translate(330 70)"><rect x="-22" y="-22" width="44" height="44" rx="6" fill="${O}"/><rect x="-12" y="-12" width="24" height="24" rx="3" fill="${D}"/>${[-14, -4, 6, 14].map(v => `<rect x="${v - 1.5}" y="-30" width="3" height="8" fill="${O}"/><rect x="${v - 1.5}" y="22" width="3" height="8" fill="${O}"/><rect x="-30" y="${v - 1.5}" width="8" height="3" fill="${O}"/><rect x="22" y="${v - 1.5}" width="8" height="3" fill="${O}"/>`).join('')}</g>`),
  VI: () => frame(`${shadow(200, 264, 140)}
    <rect x="150" y="50" width="160" height="210" rx="12" fill="${W}" stroke="${G}" stroke-width="3"/><rect x="200" y="40" width="60" height="22" rx="6" fill="${D}"/>
    ${[['I.', 90], ['A.', 118], ['B.', 146], ['II.', 182], ['A.', 210], ['B.', 238]].map(([t, y], i) => `<text x="${t.length > 2 ? 170 : 186}" y="${y}" font-family="Georgia,serif" font-size="17" font-weight="700" fill="${t.length > 2 ? G : O}">${t}</text><rect x="${t.length > 2 ? 200 : 210}" y="${y - 10}" width="${t.length > 2 ? 90 : 76}" height="6" rx="3" fill="${S}"/>`).join('')}
    <g transform="translate(96 150)"><circle r="62" fill="${O}"/><circle r="52" fill="${C}"/><path d="M0 -44 L12 0 L0 44 L-12 0 Z" fill="${G}"/><path d="M0 -44 L12 0 L-12 0 Z" fill="#c0392b"/><circle r="6" fill="${D}"/>
    ${[0, 90, 180, 270].map(a => `<rect x="-2" y="-52" width="4" height="10" fill="${D}" transform="rotate(${a})"/>`).join('')}</g>`),
  VII: () => frame(`${shadow(200, 262, 150)}
    <path d="M60 250 H350" stroke="${D}" stroke-width="4"/><path d="M60 250 V60" stroke="${D}" stroke-width="4"/>
    ${[[90, 70], [140, 110], [190, 95], [240, 150], [290, 185]].map(([x, h], i) => `<rect x="${x}" y="${250 - h}" width="34" height="${h}" rx="4" fill="${i % 2 ? O : G}"/>`).join('')}
    <path d="M92 168 L150 128 L200 146 L254 92 L318 54" fill="none" stroke="#c0392b" stroke-width="5" stroke-linecap="round"/><path d="M318 54 l-22 2 l12 18 z" fill="#c0392b"/>
    ${[0, 1, 2, 3].map(i => `<ellipse cx="348" cy="${236 - i * 12}" rx="22" ry="8" fill="${O2}" stroke="${O}" stroke-width="2"/>`).join('')}`),
  VIII: () => frame(`${shadow(200, 266, 130)}
    <path d="M120 250 V120 Q120 60 200 50 Q280 60 280 120 V250" fill="${G}" opacity=".15" stroke="${G}" stroke-width="3"/>
    <g transform="translate(200 112)" fill="none" stroke="${O}" stroke-width="3"><rect x="-30" y="-30" width="60" height="60"/><rect x="-30" y="-30" width="60" height="60" transform="rotate(45)"/><circle r="14"/></g>
    <path d="M130 250 L200 196 L270 250" fill="none" stroke="#8a5a2b" stroke-width="10" stroke-linecap="round"/><path d="M130 196 L270 250 M270 196 L130 250" stroke="#6d4420" stroke-width="8" stroke-linecap="round"/>
    <path d="M120 200 Q160 182 200 196 Q240 182 280 200 L280 186 Q240 168 200 182 Q160 168 120 186 Z" fill="${W}" stroke="${G}" stroke-width="3"/><path d="M200 182 V196" stroke="${G}" stroke-width="2"/>`),
  IX: () => frame(`${shadow(200, 264, 150)}
    <rect x="70" y="130" width="140" height="120" rx="10" fill="${G}"/><rect x="70" y="130" width="140" height="22" rx="8" fill="${D}"/><rect x="104" y="136" width="72" height="8" rx="4" fill="${C}"/>
    <g transform="translate(140 118) rotate(-8)"><rect x="-26" y="-34" width="52" height="40" rx="3" fill="${W}" stroke="${O}" stroke-width="3"/><path d="M-26 -34 L0 -14 L26 -34" fill="none" stroke="${O}" stroke-width="2"/></g>
    <g transform="translate(286 150) rotate(6)"><rect x="-62" y="-96" width="124" height="180" rx="8" fill="${W}" stroke="${D}" stroke-width="3"/><rect x="-62" y="-96" width="124" height="34" rx="8" fill="${O}"/>
    ${[-44, -28, -12, 4, 20, 36, 52].map((y, i) => `<rect x="-46" y="${y}" width="${i % 3 === 2 ? 60 : 92}" height="5" rx="2.5" fill="${S}"/>`).join('')}
    <g transform="translate(36 66)"><path d="M-10 0 h7 v14 h-7 z" fill="#f18a2b"/><path d="M-3 0 h7 v14 h-7 z" fill="${W}" stroke="#ddd" stroke-width=".5"/><path d="M4 0 h7 v14 h-7 z" fill="#1aa060"/></g></g>`),
  X: () => frame(`${shadow(200, 264, 120)}
    <rect x="110" y="56" width="180" height="200" rx="10" fill="${W}" stroke="${G}" stroke-width="3"/>${[76, 100, 124, 148, 172, 196, 220].map(y => `<path d="M126 ${y + 16} H276" stroke="${S}" stroke-width="2"/>`).join('')}
    ${[80, 108, 136, 164, 192, 220].map(y => `<circle cx="110" cy="${y}" r="7" fill="${C}" stroke="${D}" stroke-width="3"/>`).join('')}
    <g transform="translate(300 70)"><rect x="-38" y="-24" width="76" height="62" rx="8" fill="${O}"/><rect x="-38" y="-24" width="76" height="20" rx="8" fill="${D}"/><text x="0" y="-9" text-anchor="middle" font-family="Arial" font-size="13" font-weight="700" fill="${W}">OCT</text><text x="0" y="28" text-anchor="middle" font-family="Georgia" font-size="26" font-weight="700" fill="${D}">26</text></g>
    <path d="M250 250 L330 120" stroke="${D}" stroke-width="10" stroke-linecap="round"/><path d="M330 120 l6 -12" stroke="${O}" stroke-width="10" stroke-linecap="round"/>`),
  XI: () => I.X().replace('>OCT<', '>NOV<').replace('>26<', '>06<'),
  XII: () => frame(`${shadow(200, 262, 110)}
    <path d="M140 70 H260 V120 Q260 180 200 186 Q140 180 140 120 Z" fill="${O}"/><path d="M140 86 Q100 86 104 116 Q108 146 146 150" fill="none" stroke="${O}" stroke-width="10"/><path d="M260 86 Q300 86 296 116 Q292 146 254 150" fill="none" stroke="${O}" stroke-width="10"/>
    <rect x="188" y="184" width="24" height="34" fill="${O}"/><rect x="150" y="216" width="100" height="22" rx="6" fill="${D}"/><rect x="138" y="236" width="124" height="16" rx="6" fill="${G}"/>
    <path d="M172 118 l18 18 l36 -40" fill="none" stroke="${W}" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>
    ${[[70, 80], [330, 70], [86, 200], [320, 196], [200, 40]].map(([x, y]) => `<path d="M${x} ${y - 12} l4 8 l9 1 l-7 6 l2 9 l-8 -5 l-8 5 l2 -9 l-7 -6 l9 -1 z" fill="${O2}"/>`).join('')}`),
};
module.exports = { I, PAL: { G, D, O, O2, C, S } };
