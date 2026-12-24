// Pictures and card colours. No rules or money here. Works in the browser and in node (for the tests).
// Pictures are files in pics/. Card colours are a reminder of each card, not its real artwork.
(root => {
// Place id: [picture, tile colour]
const PLACE = {
  vietnam: ['noodles', '#ef6a4d'], thailand: ['elephant', '#f2a93b'], srilanka: ['tea', '#3aa676'], malaysia: ['orangutan', '#5fa84a'], bali: ['volcano', '#f08a4b'], dubai: ['cityscape', '#e8b04a'],
  singapore: ['ferris', '#e5567b'], nepal: ['snowmountain', '#5b8def'], maldives: ['fish', '#2bb3c9'], mauritius: ['dolphin', '#7fd0e6'], philippines: ['sailboat', '#4a9fe0'], kazakhstan: ['eagle', '#e0c063'],
  azerbaijan: ['fire', '#6b4bd8'], hongkong: ['dimsum', '#d9485f'], bhutan: ['dragon', '#f2b632'], japan: ['fuji', '#f59ab0'], goa: ['beach', '#35b8b0'], kashmir: ['canoe', '#8a7bea'],
  kerala: ['coconut', '#4db36a'], andaman: ['turtle', '#48b9dc'], rajasthan: ['camel', '#e8794a'], himachal: ['skis', '#8fb7f0'], ladakh: ['bike', '#c9a36a'], meghalaya: ['cloudrain', '#4f9d83'],
};
const COL = {
  'hdfc-infinia': ['#17181c', '#c9a55c'], 'hdfc-dcb-metal': ['#0a0a0a', '#a3a3a3'], 'hdfc-regalia-gold': ['#78550d', '#e2b94f'],
  'hdfc-diners-privilege': ['#1e293b', '#94a3b8'], 'hdfc-millennia': ['#1d4ed8', '#38bdf8'], 'hdfc-neu-infinity': ['#3b0764', '#db2777'],
  'hdfc-swiggy-ornge': ['#f97316', '#fed7aa'], 'hdfc-swiggy-blck': ['#141414', '#f97316'], 'hdfc-swiggy-old': ['#f26a1b', '#ffb36b'],
  'sbi-cashback': ['#5b2a86', '#e07ab4'], 'sbi-simplyclick': ['#0f7c8c', '#33c1b1'], 'sbi-elite': ['#111827', '#92703a'],
  'sbi-prime': ['#1f2937', '#64748b'], 'axis-atlas': ['#134e4a', '#0ea5e9'], 'axis-horizon': ['#0c4a6e', '#f97316'],
  'axis-magnus': ['#450a0a', '#b45309'], 'axis-select': ['#1c1917', '#a16207'], 'axis-ace': ['#374151', '#9f1239'],
  'axis-flipkart': ['#1a55c8', '#ffd23c'], 'scapia': ['#2b1d5c', '#ff8a65'], 'icici-mmt': ['#dc2626', '#1d4ed8'],
  'icici-amazon': ['#1b2733', '#f0a030'], 'icici-emeralde': ['#064e3b', '#34d399'], 'icici-times-black': ['#09090b', '#52525b'],
  'icici-sapphiro': ['#172554', '#3b82f6'], 'icici-rubyx': ['#7f1d1d', '#f43f5e'], 'icici-coral': ['#be123c', '#fb7185'],
  'hsbc-live-plus': ['#b91c1c', '#1f2937'], 'hsbc-travelone': ['#7f1d1d', '#d1d5db'], 'hsbc-premier': ['#18181b', '#ef4444'],
  'hsbc-platinum': ['#71717a', '#fecaca'], 'idfc-mayura': ['#0f3d3e', '#38bdf8'], 'idfc-ashva': ['#3b1d0f', '#d6a86a'],
  'idfc-diamond-reserve': ['#1e293b', '#a5f3fc'], 'idfc-wealth': ['#0c0a09', '#a16207'], 'idfc-select': ['#1c1917', '#9f1239'],
  'idfc-millennia': ['#9d174d', '#fb7185'], 'idfc-classic': ['#7f1d1d', '#d6d3d1'], 'idfc-wow': ['#be123c', '#fde68a'],
  'kotak-air-plus': ['#075985', '#38bdf8'], 'kotak-solitaire': ['#0a0a0a', '#a8a29e'], 'kotak-cashback-plus': ['#b91c1c', '#fb923c'],
  'indusind-tiger': ['#7c2d12', '#e8890c'], 'indusind-legend': ['#1e1b4b', '#b45309'], 'bob-eterna': ['#0f172a', '#f97316'],
  'rbl-world-safari': ['#92400e', '#fef3c7'], 'au-ixigo': ['#ea580c', '#0f172a'], 'au-zenith-plus': ['#0a0a0a', '#a855f7'],
  'amex-platinum-travel': ['#64748b', '#e2e8f0'], 'amex-mrcc': ['#0369a1', '#94a3b8'],
};
// White text stays readable on the card, and the second colour stays readable on the first.
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const lum = c => c.map(v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((t, v, i) => t + v * [.2126, .7152, .0722][i], 0);
const ratio = (x, y) => { const [h, l] = [lum(x), lum(y)].sort((p, q) => q - p); return (h + .05) / (l + .05); };
const mix = (x, y, t) => x.map((v, i) => Math.round(v + (y[i] - v) * t));
const ink = id => {
  let [a, b] = (COL[id] || ['#4b1fb8', '#ffd05c']).map(rgb);
  while (ratio(a, [255, 255, 255]) < 4.5) a = mix(a, [0, 0, 0], .05);
  while (ratio(b, a) < 4) b = mix(b, [255, 255, 255], .08);
  return [a, b];
};
// One or two lines for the card name, whichever lets the letters be larger. Sizes are a share of the card's width.
const wide = t => [...t].reduce((n, c) => n + (/[ilIj.!' ]/.test(c) ? .26 : /[mwMW]/.test(c) ? .74 : /[A-Z0-9+]/.test(c) ? .57 : .47), 0);
const fitName = name => {
  const w = name.split(' '), best = { lines: [name], size: Math.min(27, 84 / wide(name)) };
  for (let i = 1; i < w.length; i++) { const lines = [w.slice(0, i).join(' '), w.slice(i).join(' ')], size = Math.min(17.5, 84 / Math.max(...lines.map(wide))); if (size > best.size) Object.assign(best, { lines, size }); }
  return best;
};
const api = { PLACE, COL, ink, ratio, fitName };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.TripLook = api;
})(typeof window !== 'undefined' ? window : globalThis);
