const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const L = require('./look.js'), { CARDS } = require('./cards.js'), { PLACES } = require('./places.js');
const has = n => fs.existsSync(path.join(__dirname, 'pics', n + '.webp')), html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
test('every place has its own picture', () => {
  for (const p of PLACES) { assert.ok(L.PLACE[p.id], p.id); assert.ok(has(L.PLACE[p.id][0]), p.id); }
  assert.equal(new Set(PLACES.map(p => L.PLACE[p.id][0])).size, PLACES.length);
});
test('every picture named in the page exists', () => { for (const m of html.matchAll(/pics\/(\w+)\.webp/g)) assert.ok(has(m[1]), m[1]); });
test('every card has readable colours', () => {
  for (const c of CARDS) { assert.ok(L.COL[c.id], c.id); const [a, b] = L.ink(c.id); assert.ok(L.ratio(a, [255, 255, 255]) >= 4.5 && L.ratio(a, b) >= 4, c.id); }
});
test('every place has a scene that draws cleanly', () => {
  const { SCENE, draw } = require('./scene.js');
  for (const p of PLACES) { assert.ok(SCENE[p.id], p.id); const s = draw(p.id); assert.ok(s.length > 800 && !/NaN|undefined|null/.test(s), p.id); }
});
