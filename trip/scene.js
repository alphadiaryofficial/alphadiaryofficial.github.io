// The illustrated scene for each place, drawn as separate layers so each one can move cheaply.
// Works in the browser and in node (for the tests).
(root => {
// Place id: [kind of land, sky, extra]. Extras: snow, rain, petals, lake, palms, terraces, or a skyline's landmark.
const SCENE = {
  vietnam: ['karst', 'dawn'], thailand: ['karst', 'sunset', 'palms'], philippines: ['karst', 'day', 'palms'],
  maldives: ['sea', 'day', 'palms'], mauritius: ['sea', 'dawn', 'palms'], andaman: ['sea', 'day', 'palms'], goa: ['sea', 'sunset', 'palms'], bali: ['sea', 'sunset', 'palms'],
  nepal: ['peaks', 'dawn', 'snow'], bhutan: ['peaks', 'mist'], kazakhstan: ['peaks', 'day'], kashmir: ['peaks', 'dawn', 'lake'], himachal: ['peaks', 'day', 'snow'], ladakh: ['peaks', 'sunset'],
  srilanka: ['hills', 'dawn', 'terraces'], kerala: ['hills', 'day', 'palms'], meghalaya: ['hills', 'mist', 'rain'], japan: ['hills', 'dawn', 'petals'],
  rajasthan: ['dunes', 'sunset'],
  dubai: ['city', 'sunset', 'spire'], singapore: ['city', 'night', 'deck'], hongkong: ['city', 'night', 'blocks'], malaysia: ['city', 'dawn', 'twins'], azerbaijan: ['city', 'sunset', 'flames'],
};
const SKY = { day: ['#3f9df0', '#d3f0ff', '#fff4c2'], sunset: ['#6a35c9', '#ffb27d', '#ffe39c'], night: ['#160d3d', '#6a3fb5', '#fdf3d0'], dawn: ['#7f83ee', '#ffd8c4', '#fff0c9'], mist: ['#6f9cbd', '#e2efe9', '#f6fbf2'] };
const W = 440, H = 340, f = n => +n.toFixed(1);
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), mix = (a, b, t) => '#' + hex(a).map((v, i) => Math.round(v + (hex(b)[i] - v) * t).toString(16).padStart(2, '0')).join('');
const path = (d, fill, x = '') => `<path d="${d}" fill="${fill}" ${x}/>`;
const layer = (depth, body) => `<svg class="lay" style="--d:${depth}" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${body}</svg>`;

// Light comes from the upper right, so every left side is in shade.
function peak(x, y, w, lit, dark, cap) {
  const h = H - y, p = (a, b) => `${f(x + a * w)} ${f(y + b * h)}`;
  return path(`M${p(-1, 1)}L${p(-.52, .5)}L${p(-.4, .43)}L${p(0, 0)}L${p(.3, .3)}L${p(.42, .36)}L${p(1, 1)}Z`, lit) + path(`M${p(-1, 1)}L${p(-.52, .5)}L${p(-.4, .43)}L${p(0, 0)}L${p(.05, .22)}L${p(-.07, .4)}L${p(.08, .62)}L${p(-.04, 1)}Z`, dark)
    + (cap ? path(`M${p(-.27, .29)}L${p(0, 0)}L${p(.27, .27)}L${p(.17, .25)}L${p(.11, .34)}L${p(.03, .25)}L${p(-.06, .36)}L${p(-.14, .27)}Z`, '#fff') + path(`M${p(-.27, .29)}L${p(0, 0)}L${p(.05, .22)}L${p(.03, .25)}L${p(-.06, .36)}L${p(-.14, .27)}Z`, '#cfd6f7') : '');
}
const tower = (x, w, top, lit, dark, base = 250) => path(`M${x} ${base}C${x - 5} ${top + 50} ${f(x + w * .08)} ${top + 4} ${f(x + w * .42)} ${top}S${f(x + w * .98)} ${top + 34} ${x + w + 5} ${base}Z`, lit) + path(`M${x} ${base}C${x - 5} ${top + 50} ${f(x + w * .08)} ${top + 4} ${f(x + w * .42)} ${top}C${f(x + w * .3)} ${top + 40} ${f(x + w * .55)} ${top + 60} ${f(x + w * .36)} ${base}Z`, dark);
function palm(x, y, h, c, lean = 12) {
  const tx = x + lean, ty = y - h, leaf = (dx, dy, up) => path(`M${tx} ${ty}Q${f(tx + dx * .5)} ${f(ty - up)} ${f(tx + dx)} ${f(ty + dy)}Q${f(tx + dx * .45)} ${f(ty - up * .3)} ${tx} ${ty}`, c);
  return path(`M${x - 3} ${y}Q${x} ${f(y - h * .5)} ${tx - 1.5} ${ty}L${tx + 1.5} ${ty}Q${x + 4} ${f(y - h * .5)} ${x + 4} ${y}Z`, c) + `<g class="sway" style="transform-origin:${tx}px ${ty}px">${leaf(-34, 14, 20)}${leaf(34, 14, 20)}${leaf(-24, 28, 12)}${leaf(25, 27, 12)}${leaf(-20, -10, 20)}${leaf(22, -9, 20)}</g>`;
}
const rise = (y, amp, c, k = 0) => path(`M0 ${H}V${y}C${60 + k} ${y - amp} ${130 + k} ${y - amp} ${200} ${y}S${350 - k} ${y + amp * .6} ${W} ${y - amp * .5}V${H}Z`, c);
const water = (y, a, b) => `<linearGradient id="wt${a.slice(1)}" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient><rect y="${y}" width="${W}" height="${H - y}" fill="url(#wt${a.slice(1)})"/><g fill="#fff" opacity=".5">${[[250, 6, 90], [285, 16, 60], [238, 27, 46], [300, 38, 80], [90, 14, 34], [60, 32, 50]].map(([x, d, w]) => `<rect x="${x}" y="${y + d}" width="${w}" height="2" rx="1"/>`).join('')}</g>`;
function skyline(seed, base, min, max, c, win, lit) {
  let s = '', x = -8, r = seed; const rnd = () => (r = (r * 9301 + 49297) % 233280) / 233280;
  while (x < W) { const w = 22 + Math.round(rnd() * 20), h = min + Math.round(rnd() * (max - min)), y = base - h; s += `<rect x="${x}" y="${y}" width="${w}" height="${H - y}" fill="${c}"/><rect x="${x}" y="${y}" width="${Math.round(w * .35)}" height="${H - y}" fill="#0d0630" opacity=".16"/>`;
    if (win) for (let a = y + 8; a < base - 4; a += 11) for (let b = x + 5; b < x + w - 5; b += 8) if (rnd() < lit) s += `<rect x="${b}" y="${a}" width="4" height="5" rx="1" fill="${win}"/>`; x += w + 3; }
  return s;
}
const MARK = {
  spire: (c, d) => path('M214 250V150L219 146V112L224 108V74L228 20L232 74V108L238 112V146L243 150V250Z', c) + path('M214 250V150L219 146V112L224 108V74L228 20V250Z', d) + path('M120 250C120 190 134 160 158 142V250Z', d),
  deck: (c, d) => [130, 178, 226].map(x => path(`M${x} 250L${x + 5} 128H${x + 27}L${x + 34} 250Z`, c) + path(`M${x} 250L${x + 5} 128H${x + 13}L${x + 11} 250Z`, d)).join('') + path('M112 126Q114 116 130 116H272Q292 116 300 108Q296 130 268 130H130Q114 130 112 126Z', mix(c, '#ffffff', .35)),
  twins: (c, d) => [158, 216].map(x => path(`M${x} 250V128L${x + 5} 122V92L${x + 10} 86V64L${x + 17} 28L${x + 24} 64V86L${x + 29} 92V122L${x + 34} 128V250Z`, c) + path(`M${x} 250V128L${x + 5} 122V92L${x + 10} 86V64L${x + 17} 28V250Z`, d)).join('') + `<rect x="190" y="150" width="28" height="7" fill="${c}"/>`,
  flames: (c, d) => [[120, 104], [172, 62], [226, 92]].map(([x, y]) => path(`M${x} 250C${x - 8} 190 ${x + 6} ${y + 50} ${x + 30} ${y}C${x + 34} ${y + 40} ${x + 50} 180 ${x + 44} 250Z`, c) + path(`M${x} 250C${x - 8} 190 ${x + 6} ${y + 50} ${x + 30} ${y}C${x + 20} ${y + 60} ${x + 24} 190 ${x + 16} 250Z`, d)).join(''),
  blocks: (c, d) => path('M150 250V92L170 74L190 92V250Z', c) + path('M150 250V92L170 74V250Z', d) + path('M210 250V56H238V250Z', c) + path('M210 250V56H220V250Z', d) + `<rect x="222" y="30" width="3" height="28" fill="${c}"/>`,
};
// Rock in light, rock in shade, [far peaks, near peaks] as [x, top, half width, snow cap], ground colours, tree colour.
const RANGE = {
  nepal: ['#6673c4', '#454f9f', [[[90, 96, 150], [372, 110, 150]], [[232, 44, 190, 1]]], ['#6f8fc9', '#4f6cb0'], ''],
  bhutan: ['#5d9a86', '#3c7268', [[[250, 84, 170]], [[96, 130, 150, 0], [350, 146, 150, 0]]], ['#3f8f74', '#2c7461'], '#1d5b52'],
  kazakhstan: ['#7f8fd0', '#5a69b3', [[[60, 120, 130], [200, 84, 140], [340, 100, 130]], [[130, 128, 120, 1], [292, 116, 130, 1]]], ['#a7b857', '#7f9a45'], ''],
  kashmir: ['#7a80cf', '#565ba8', [[[220, 88, 180]], [[84, 116, 150, 1], [366, 124, 150, 1]]], ['#3f8f74', '#2c7461'], '#2a6a58'],
  himachal: ['#5f86c9', '#3f619f', [[[300, 74, 170]], [[130, 78, 170, 1], [390, 150, 120, 1]]], ['#eef4ff', '#cfdcf7'], '#1f5a55'],
  ladakh: ['#c08763', '#875345', [[[340, 90, 170]], [[190, 96, 170, 0], [40, 140, 130, 0], [400, 170, 110, 0]]], ['#d9a273', '#b97a55'], ''],
};
const LAND = {
  sea: (k, x) => [layer(5, tower(20, 74, 176, k('#3f9c7d', .55), k('#2f7a6d', .55), 214) + tower(76, 60, 190, k('#3f9c7d', .55), k('#2f7a6d', .55), 214) + water(212, k('#29b6d1', .25), '#1579b8')),
    layer(14, path(`M0 ${H}V266C70 250 120 258 180 274S330 300 ${W} 262V${H}Z`, k('#ffdf9e', .12)) + path(`M0 ${H}V278C80 262 130 272 190 288S330 312 ${W} 280V${H}Z`, k('#f2c274', .1))) + (x === 'palms' ? layer(22, palm(92, 288, 132, k('#1f6b52', .06), 20) + palm(70, 292, 96, k('#185843', .04), -10)) : '')],
  karst: (k, x) => [layer(4, tower(150, 56, 132, k('#4b9a86', .68), k('#3a7f78', .68)) + tower(286, 74, 116, k('#4b9a86', .68), k('#3a7f78', .68)) + tower(352, 60, 150, k('#4b9a86', .68), k('#3a7f78', .68))),
    layer(9, tower(6, 78, 104, k('#3a9272', .32), k('#24695f', .32)) + tower(72, 58, 146, k('#3a9272', .32), k('#24695f', .32)) + tower(226, 64, 154, k('#3a9272', .32), k('#24695f', .32)) + water(232, k('#2fb3ad', .3), '#157a8c')), x === 'palms' ? layer(20, palm(82, 296, 124, k('#1c5f4c', .05), 16)) : ''],
  peaks: (k, x, night, id) => {
    const [lit, dark, back, front, trees] = RANGE[id] || RANGE.nepal, g = k(front[0], .12), g2 = k(front[1], .06);
    return [layer(4, back[0].map(([px, y, w]) => peak(px, y, w, k(lit, .55), k(dark, .55), 1)).join('')), layer(9, back[1].map(([px, y, w, cap]) => peak(px, y, w, k(lit, .16), k(dark, .16), cap)).join('')),
      layer(16, (x === 'lake' ? water(240, k('#6cc3de', .2), '#2b7bb0') : rise(258, 22, g) + rise(284, 14, g2, 40)) + (trees ? [70, 94, 118, 340, 364, 388].map((a, i) => { const y = 262 + (i % 3) * 8, h = 50 + (i % 2) * 16; return path(`M${a} ${y - h}L${a + 14} ${y - h * .4}H${a + 7}L${a + 18} ${y}H${a - 18}L${a - 7} ${y - h * .4}H${a - 14}Z`, k(trees, .06)); }).join('') : ''))];
  },
  hills: (k, x) => [layer(4, rise(186, 46, k('#5fae87', .62)) + rise(206, 34, k('#4c9f78', .5), 60)), layer(9, rise(226, 38, k('#3f9a6c', .28), 20) + (x === 'terraces' ? [0, 1, 2, 3, 4].map(i => `<path d="M0 ${246 + i * 13}C80 ${208 + i * 13} 150 ${208 + i * 13} 200 ${244 + i * 13}S360 ${268 + i * 13} ${W} ${224 + i * 13}" fill="none" stroke="${k('#2a7a54', .2)}" stroke-width="4"/>`).join('') : '')),
    layer(17, rise(276, 22, k('#2b7d58', .08), 50) + (x === 'palms' ? palm(84, 286, 134, k('#1b5f47', .05), 18) + palm(124, 284, 96, k('#1b5f47', .05), -10) + palm(362, 282, 150, k('#1b5f47', .05), 10) : x === 'petals' ? [[88, 236, 44], [134, 256, 28], [372, 214, 40]].map(([a, y, r]) => `<rect x="${a - 3}" y="${y}" width="7" height="80" fill="#6b3f56"/><circle cx="${a}" cy="${y - 8}" r="${r}" fill="#f58fb4"/><circle cx="${a + r * .3}" cy="${y - 8 - r * .25}" r="${f(r * .62)}" fill="#ffb9d0"/>`).join('') : ''))],
  dunes: k => [layer(4, `<g>${path('M70 226V168H84V158H96V168H118V140H124Q138 116 152 140H158V168H196V150H208V168H232V226Z', k('#c8683f', .4))}${path('M70 226V168H84V158H90V226Z', k('#8f3f3a', .35))}${[104, 134, 172, 216].map(a => path(`M${a} 226V206Q${a + 7} 194 ${a + 14} 206V226Z`, k('#8f3f3a', .3))).join('')}</g>` + rise(222, 22, k('#f0a35e', .35))),
    layer(10, path(`M0 ${H}V250Q90 196 200 246T${W} 226V${H}Z`, k('#ee9450', .14)) + path(`M0 ${H}V250Q90 196 150 226Q110 262 150 ${H}Z`, k('#b95a3c', .14))), layer(18, path(`M0 ${H}V292Q140 292 240 268T${W} 262V${H}Z`, '#dd7a3f') + path(`M150 ${H}Q250 300 240 268Q330 250 ${W} 262V${H}Z`, '#f6a65c'))],
  city: (k, x, night) => { const win = night ? '#ffd873' : '#fff1c4', c = k('#5a4bb0', .3), d = k('#3d3190', .3); return [layer(4, skyline(7, 250, 40, 108, k('#6d5fc4', .58), night ? '#ffe7a8' : '', .3)), layer(9, MARK[x](c, d)), layer(15, skyline(31, 286, 34, 74, k('#352a80', .08), win, night ? .55 : .3) + `<rect y="282" width="${W}" height="60" fill="${k('#2a2068', .05)}"/>`)]; },
};
const bits = (cls, n) => `<div class="fall ${cls}">${Array.from({ length: n }, (_, i) => `<i style="--x:${(i * 37 + 11) % 100};--s:${.6 + (i * 7 % 5) / 6};--l:${-(i * 1.37 % 7).toFixed(2)}s"></i>`).join('')}</div>`;
const cloud = (i, y, s, o) => `<svg class="cloud" style="--i:${i};top:${y}%;width:${s}px;opacity:${o}" viewBox="0 0 100 44" aria-hidden="true"><path d="M18 42a16 16 0 0 1-1-32A24 24 0 0 1 62 8a17 17 0 0 1 21 10 12 12 0 0 1-1 24z" fill="#fff"/></svg>`;
const wave = (i, c) => `<svg class="wave" style="--i:${i}" viewBox="0 0 800 40" preserveAspectRatio="none" aria-hidden="true"><path d="M0 14${Array.from({ length: 8 }, () => 'q25-14 50 0t50 0').join('')}V40H0Z" fill="${c}"/></svg>`;
function draw(id) {
  const [kind, sky, x] = SCENE[id] || ['hills', 'day'], [top, low, sun] = SKY[sky], k = (c, t) => mix(c, low, t), night = sky === 'night', land = LAND[kind](k, x, night, id);
  const wet = kind === 'sea' || kind === 'karst';
  return `<div class="sky" style="background:linear-gradient(${top},${low} 72%)"></div>${night ? `<div class="stars">${Array.from({ length: 22 }, (_, i) => `<i style="left:${(i * 53 + 7) % 100}%;top:${(i * 29 + 3) % 52}%;--l:${-(i * .61 % 4).toFixed(2)}s"></i>`).join('')}</div>` : ''}<div class="sun${night ? ' moon' : ''}" style="--c:${sun}"></div>${cloud(0, 10, 92, night ? .16 : .9)}${cloud(1, 27, 62, night ? .12 : .7)}${land[0]}${land[1] || ''}${wet ? wave(0, 'rgb(255 255 255/.22)') + wave(1, 'rgb(255 255 255/.16)') : ''}${land[2] || ''}${x === 'snow' ? bits('snow', 16) : x === 'rain' ? bits('rain', 18) : x === 'petals' ? bits('petals', 12) : ''}`;
}
const api = { SCENE, draw };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.TripScene = api;
})(typeof window !== 'undefined' ? window : globalThis);
