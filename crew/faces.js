// Twelve original characters, drawn in code. Light always comes from the upper left.
const FACES = [
  { id: 'wren', name: 'Wren', skin: '#f3c9ab', hair: '#dfe3ea', look: 'long', top: 'coat', c: '#5a6fd6', c2: '#f4efe6', legs: '#2c3152', bg: '#5260a8', add: 'phones' },
  { id: 'kofi', name: 'Kofi', skin: '#7a4a30', hair: '#241a1c', look: 'flat', top: 'suit', c: '#27406f', c2: '#f5f1ea', legs: '#1c2d50', bg: '#3c6795', add: 'glasses' },
  { id: 'mei', name: 'Mei', skin: '#f6d2b0', hair: '#25222e', look: 'bob', top: 'coat', c: '#1f8f8a', c2: '#ffe3b8', legs: '#253a44', bg: '#2b7776' },
  { id: 'bram', name: 'Bram', skin: '#f5c6a5', hair: '#cf5f2a', look: 'quiff', top: 'knit', c: '#3f7d4e', c2: '#dfe8c8', legs: '#4a3c34', bg: '#4b7c55', add: 'beard' },
  { id: 'pia', name: 'Pia', skin: '#eab88f', hair: '#5b3426', look: 'beret', top: 'stripe', c: '#f6efe4', c2: '#c8344a', legs: '#2b3350', bg: '#a63e52', hat: '#d33c50' },
  { id: 'juno', name: 'Juno', skin: '#d99a6c', hair: '#f07fa8', look: 'buns', top: 'bib', c: '#4b79c9', c2: '#fff1d6', legs: '#4b79c9', bg: '#b65f88' },
  { id: 'ravi', name: 'Ravi', skin: '#b87a4e', hair: '#2a2022', look: 'turban', top: 'vest', c: '#6b4a86', c2: '#f7ecdb', legs: '#3b3040', bg: '#b9702c', hat: '#f29a38', add: 'beard' },
  { id: 'nia', name: 'Nia', skin: '#8d5638', hair: '#332022', look: 'curls', top: 'hoodie', c: '#f0b23e', c2: '#fff3d6', legs: '#4c5b7a', bg: '#b07f2e' },
  { id: 'otto', name: 'Otto', skin: '#f2c4a2', hair: '#6a4b3a', look: 'beanie', top: 'hoodie', c: '#6c7686', c2: '#e8ebf0', legs: '#333a49', bg: '#56657c', hat: '#e0523f', add: 'glasses' },
  { id: 'iris', name: 'Iris', skin: '#e2ab80', hair: '#a893dd', look: 'scarf', top: 'coat', c: '#7c66bd', c2: '#efe6ff', legs: '#473a70', bg: '#7766ad', hat: '#b7a3ea' },
  { id: 'sol', name: 'Sol', skin: '#c98a5c', hair: '#3a2a24', look: 'bucket', top: 'bib', c: '#8a9a4e', c2: '#f3e9d0', legs: '#8a9a4e', bg: '#7d8a48', hat: '#e9dcae' },
  { id: 'taro', name: 'Taro', skin: '#f4cda8', hair: '#2b2a36', look: 'cap', top: 'knit', c: '#e8743b', c2: '#ffe2c9', legs: '#3b4358', bg: '#b85c36', hat: '#2f6fd0' },
];
let faceN = 0;
function face(id, full) {
  const f = FACES.find(x => x.id === id) || FACES[0], n = ++faceN;
  const mix = (h = '#888888', t, k) => '#' + [1, 3, 5].map(i => Math.round(parseInt(h.slice(i, i + 2), 16) * (1 - k) + t * k).toString(16).padStart(2, '0')).join('');
  const dk = (h, k = .25) => mix(h, 20, k), lt = (h, k = .25) => mix(h, 255, k);
  const defs = [], g = c => { const k = `g${n}${defs.length}`; defs.push(`<radialGradient id="${k}" cx=".34" cy=".24" r=".95"><stop stop-color="${lt(c, .28)}"/><stop offset=".45" stop-color="${c}"/><stop offset="1" stop-color="${dk(c, .42)}"/></radialGradient>`); return `url(#${k})`; };
  const skin = g(f.skin), hair = g(f.hair), c = g(f.c), c2 = g(f.c2), legs = g(f.legs), hat = f.hat && g(f.hat), p = (d, fill, x = '') => `<path d="${d}" fill="${fill}" ${x}/>`;
  const line = (d, s, w = 2, x = '') => `<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${x}/>`, o = (x, y, rx, ry, fill) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}"/>`;
  // body
  const torso = 'M76 146C62 150 58 164 56 184L53 212Q100 224 147 212L144 184C142 164 138 150 124 146Q100 156 76 146Z';
  const arm = f.top === 'vest' || f.top === 'bib' ? c2 : c, sleeves = p('M70 150C52 154 43 176 41 196Q41 206 50 207Q59 207 61 197L70 172Z', arm) + p('M130 150C148 154 157 176 159 196Q159 206 150 207Q141 207 139 197L130 172Z', arm);
  const hands = o(50, 207, 8.5, 8, skin) + o(150, 207, 8.5, 8, skin), trousers = p('M64 205H97V240H68Z', legs) + p('M103 205H136L132 240H103Z', legs);
  const shoes = p('M62 238H97V246Q97 250 92 250H62Q56 250 57 245Q58 239 62 238Z', dk(f.c2, .15)) + p('M103 238H138Q142 239 143 245Q144 250 138 250H108Q103 250 103 246Z', dk(f.c2, .15));
  const tops = {
    coat: p(torso, c) + p('M88 149L100 176L112 149Q100 154 88 149Z', c2) + line('M100 176V216', dk(f.c, .45)) + p('M84 147L74 166L90 172L100 178L88 150Z', lt(f.c, .2)) + p('M116 147L126 166L110 172L100 178L112 150Z', lt(f.c, .12)) + o(107, 190, 2.4, 2.4, f.c2) + o(107, 203, 2.4, 2.4, f.c2) + line('M66 194H82M118 194H134', dk(f.c, .4), 2.5),
    suit: p(torso, c) + p('M86 148L100 186L114 148Q100 155 86 148Z', c2) + p('M96 156H104L107 180L100 188L93 180Z', '#e2683c') + p('M84 147L72 168L100 192L88 150Z', lt(f.c, .16)) + p('M116 147L128 168L100 192L112 150Z', lt(f.c, .1)) + line('M100 192V216', dk(f.c, .5)) + p('M120 176H134V180H120Z', f.c2),
    knit: p(torso, c) + line('M62 176Q100 188 138 176M58 196Q100 208 142 196', lt(f.c, .28), 3, 'stroke-dasharray="1 7"') + line('M60 186Q100 198 140 186', f.c2, 4) + line('M54 211Q100 222 146 211', dk(f.c, .3), 5) + p('M78 144Q100 158 122 144V152Q100 166 78 152Z', lt(f.c, .15)),
    stripe: p(torso, c) + line('M64 168Q100 178 136 168M59 181Q100 191 141 181M57 194Q100 204 143 194M55 207Q100 217 145 207', f.c2, 4.5) + p('M80 146Q100 160 120 146L114 160L100 166L86 160Z', f.c2),
    bib: p(torso, c2) + p('M76 168H124L130 196L147 212Q100 224 53 212L70 196Z', c) + line('M80 170L74 148M120 170L126 148', f.c, 6) + o(80, 171, 3, 3, '#f4d27a') + o(120, 171, 3, 3, '#f4d27a') + p('M86 180H114V192Q114 197 109 197H91Q86 197 86 192Z', dk(f.c, .18)),
    vest: p(torso, c2) + p('M78 147C66 152 60 166 58 184L54 212Q78 219 98 218L98 190L82 148Z', c) + p('M122 147C134 152 140 166 142 184L146 212Q122 219 102 218L102 190L118 148Z', c) + o(94, 196, 2.2, 2.2, '#f4d27a') + o(95, 207, 2.2, 2.2, '#f4d27a'),
    hoodie: p(torso, c) + p('M70 148Q100 176 130 148Q126 140 100 140Q74 140 70 148Z', lt(f.c, .14)) + p('M82 148Q100 162 118 148Q100 152 82 148Z', c2) + line('M90 160V178M110 160V176', f.c2, 3) + p('M74 190H126L134 208Q100 216 66 208Z', dk(f.c, .15)),
  };
  // hair behind and in front of the head
  const back = { long: p('M42 92C34 40 72 22 100 22C130 22 166 40 158 92L166 168Q150 178 138 164L62 164Q48 178 34 168Z', hair), bob: p('M40 96C34 40 70 24 100 24C132 24 166 40 160 96L160 132Q146 146 132 138H68Q52 146 40 132Z', hair), curls: [[52, 60], [78, 36], [110, 32], [140, 46], [156, 76], [42, 92], [158, 108], [44, 122], [152, 128]].map(([x, y]) => o(x, y, 25, 24, hair)).join(''), beret: p('M44 90C40 50 70 30 100 30C132 30 160 52 156 92L160 128Q146 138 138 126H62Q52 138 40 128Z', hair), buns: o(56, 36, 21, 20, hair) + o(144, 36, 21, 20, hair), scarf: p('M38 92C34 42 68 22 100 22C134 22 166 44 162 92C162 126 152 158 128 164Q100 172 72 164C48 158 38 126 38 92Z', hat) }[f.look] || '';
  const fringe = { long: 'M44 92C42 50 70 30 100 30C132 30 158 50 156 92C150 74 140 62 118 56C96 74 62 72 44 92Z', bob: 'M44 90C42 50 70 30 100 30C132 30 158 50 156 90L150 76H50Z', flat: 'M47 82L46 40Q48 26 62 25L140 24Q154 26 155 40L153 82C150 68 142 62 130 61H70C58 62 50 68 47 82Z', quiff: 'M46 84C38 52 56 28 84 30C96 12 136 12 146 34C158 46 158 66 154 84C150 70 142 60 128 58C104 64 82 62 64 58C54 64 50 72 46 84Z', curls: '', beret: 'M46 92C44 62 66 46 100 46C134 46 156 62 154 92C144 76 128 66 104 64C84 80 62 76 46 92Z', buns: 'M44 88C42 50 70 32 100 32C132 32 158 50 156 88C146 70 126 60 102 48C80 62 56 70 44 88Z' }[f.look];
  const front = (fringe ? p(fringe, hair) + line('M66 50Q80 38 98 38', lt(f.hair, .45), 4, 'opacity=".55"') : '') + ({
    curls: [[62, 56], [82, 47], [104, 45], [126, 49], [142, 62]].map(([x, y]) => o(x, y, 15, 14, hair)).join(''),
    beret: p('M40 62C36 34 74 14 112 18C150 22 170 42 156 60C130 48 72 46 40 62Z', hat) + line('M112 18Q114 10 120 9', f.hat, 5) + line('M44 62Q100 42 154 61', dk(f.hat, .35), 5),
    turban: p('M42 78C32 40 64 16 100 16C138 16 168 42 158 78C146 62 124 56 100 62C76 56 54 62 42 78Z', hat) + line('M44 68Q80 30 140 24M50 48Q92 34 156 62M100 61Q112 40 148 34', dk(f.hat, .28), 3) + o(100, 50, 6, 8, '#fbe8b0'),
    beanie: p('M44 76C38 36 66 16 100 16C136 16 162 36 156 76Z', hat) + o(100, 15, 12, 11, '#f5efe6') + `<rect x="40" y="58" width="120" height="23" rx="11" fill="${lt(f.hat, .12)}"/>` + line('M58 62V77M74 62V77M90 62V77M106 62V77M122 62V77M138 62V77', dk(f.hat, .28), 2.5),
    scarf: p('M38 92C34 42 68 22 100 22C134 22 166 44 162 92C162 126 152 150 128 160C148 138 152 118 150 96C148 62 128 50 100 50C72 50 52 62 50 96C48 118 52 138 72 160C48 150 38 126 38 92Z', hat) + line('M56 54Q76 34 110 36', lt(f.hat, .5), 4, 'opacity=".6"') + p('M62 150Q100 176 138 150Q144 166 130 174Q100 184 70 174Q56 166 62 150Z', hat),
    bucket: p('M44 84Q50 74 58 72V62H142V72Q150 74 156 84V92L150 78H50L44 92Z', hair) + p('M58 66L66 26Q68 18 78 18H122Q132 18 134 26L142 66Z', hat) + p('M56 60Q100 50 144 60L170 82Q100 62 30 82Z', lt(f.hat, .12)) + line('M60 56Q100 46 140 56', dk(f.hat, .35), 5),
    cap: p('M44 90L46 66H154L156 90Q148 74 140 72H60Q52 74 44 90Z', hair) + p('M44 70C40 36 68 20 100 20C134 20 160 36 156 70Q100 56 44 70Z', hat) + p('M50 66Q100 48 176 74Q174 84 160 80Q104 62 50 70Z', dk(f.hat, .2)) + o(100, 21, 5, 3.5, lt(f.hat, .3)) + o(100, 43, 9, 8, '#f6f1e6'),
  }[f.look] || '');
  // face
  const ears = f.look === 'scarf' ? '' : o(45, 98, 8, 11, skin) + o(155, 98, 8, 11, skin), head = p('M46 90C46 56 68 40 100 40C132 40 154 56 154 90C154 124 134 146 100 146C66 146 46 124 46 90Z', skin);
  const eyes = [78, 122].map(x => o(x, 99, 5.6, 7.8, '#1e1719') + o(x - 1.8, 96, 1.9, 2.3, '#fff')).join(''), brow = line('M69 85Q77 80 86 84M114 84Q123 80 131 85', f.look === 'long' || f.look === 'buns' ? dk(f.hair, .35) : f.hat && f.look !== 'beret' ? '#3a2a26' : dk(f.hair, .2), 3);
  const beard = f.add === 'beard' ? p('M47 100C50 112 62 112 74 113Q100 104 126 113C138 112 150 112 153 100C154 132 132 154 100 154C68 154 46 132 47 100Z', hair) : '', cheeks = [66, 134].map(x => `<ellipse cx="${x}" cy="112" rx="8" ry="5" fill="#f0605a" opacity=".24"/>`).join('');
  const mouth = line('M91 121Q100 129 109 121', f.add === 'beard' ? '#fbe4d6' : dk(f.skin, .62), 3), nose = line('M98 108Q101 111 104 108', dk(f.skin, .35), 2.6);
  const extra = f.add === 'glasses' ? `<g fill="#fff" fill-opacity=".14" stroke="#1d1a22" stroke-width="3.4"><rect x="62" y="86" width="33" height="27" rx="12"/><rect x="105" y="86" width="33" height="27" rx="12"/></g>` + line('M95 97Q100 93 105 97', '#1d1a22', 3.4) : f.add === 'phones' ? line('M42 96C34 22 166 22 158 96', '#33384a', 8) + `<rect x="31" y="82" width="20" height="35" rx="10" fill="#ff8a5c"/><rect x="149" y="82" width="20" height="35" rx="10" fill="#e06b40"/>` : '';
  const art = back + trousers + shoes + sleeves + hands + `<rect x="88" y="138" width="24" height="18" rx="8" fill="${dk(f.skin, .25)}"/>` + tops[f.top] + ears + head + cheeks + eyes + brow + nose + beard + mouth + front + extra;
  return `<svg viewBox="${full ? '14 0 172 254' : '16 0 168 168'}" aria-hidden="true" focusable="false"><defs>${defs.join('')}</defs>${full ? '<ellipse cx="100" cy="248" rx="58" ry="6" fill="#000" opacity=".35"/>' : ''}${art}</svg>`;
}
if (typeof module !== 'undefined') module.exports = { FACES, face };
