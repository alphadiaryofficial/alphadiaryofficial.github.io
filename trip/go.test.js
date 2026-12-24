// Run: node --test trip/*.test.js
const test = require('node:test'), assert = require('node:assert');
const G = require('./go.js'), { PLACES, NEAR } = require('./places.js'), P = id => PLACES.find(p => p.id === id);
const t = o => ({ people: 4, days: 5, date: '2027-03-03', style: 'budget', ...o });

test('every place has what the page needs', () => {
  for (const p of PLACES) {
    for (const r of [p.fare, p.day, p.tours]) assert.ok(r[0] > 0 && r[0] <= r[1], p.id);
    for (const [from, to] of Object.entries(p.direct)) { assert.ok(from in NEAR, from); assert.ok(p.plan[to], `${p.id} has no plan for ${to}`); }
    assert.ok(p.plan[p.hub] && p.visa('2027-03-03').link.startsWith('https://'));
  }
  for (const hubs of Object.values(NEAR)) for (const [h] of hubs) assert.ok(h in NEAR, h);
});
test('everyone gets at least one way, for every pair', () => { for (const p of PLACES) for (const c in NEAR) assert.ok(G.ways(p, c, NEAR, 2).length >= 1); });
test('Pune goes by land to Mumbai for a direct flight', () => assert.deepEqual(G.ways(P('vietnam'), 'Pune', NEAR, 2).map(w => w.id), ['hub-Mumbai', 'stop']));
test('the train fare counts when ways are compared', () => {
  const f = x => G.ways(P('vietnam'), 'Pune', NEAR, 4, { 'hub-Mumbai': 20000, stop: x }).find(w => w.cheapest).id;
  assert.equal(f(20900), 'stop'); assert.equal(f(21100), 'hub-Mumbai');
});
test('Malaysia needs an eVISA from 1 January 2027', () => { assert.equal(P('malaysia').visa('2026-12-31').fee, 0); assert.ok(P('malaysia').visa('2027-01-01').fee > 0); });
test('costs add up and typed fares replace the estimate', () => {
  const p = P('vietnam'), w = G.ways(p, 'Delhi', NEAR, 4, { direct: 21000 })[0], c = G.cost(p, t(), w);
  assert.deepEqual(c.total, [21000 + 12500 + 6000 + 2400 + 800, 21000 + 20000 + 8000 + 2400 + 1500]);
  assert.equal(G.fits(c.total, 60000), 'yes'); assert.equal(G.fits(c.total, 45000), 'tight'); assert.equal(G.fits(c.total, 30000), 'no');
});
test('warnings follow the dates', () => {
  assert.match(G.warnings(P('vietnam'), t({ date: '2027-01-31' }))[0], /Tet/);
  assert.ok(!G.warnings(P('vietnam'), t({ date: '2027-02-11' })).some(x => /Tet/.test(x)));
  assert.ok(!G.warnings(P('vietnam'), t({ date: '2027-01-30' })).some(x => /Tet/.test(x)));
});
test('the day plan is as long as the trip', () => { for (const p of PLACES) for (const n of [2, 5, 10]) assert.equal(G.days(p, t({ days: n }), p.hub).length, n); });
test('steps are in date order and never in the past', () => { for (const p of PLACES) { const s = G.steps(p, t({ date: '2026-12-28' }), '2026-12-24').map(x => x[0]); assert.deepEqual(s, [...s].sort()); assert.ok(s[0] >= '2026-12-24'); } });
test('dates cross months and leap days', () => { assert.equal(G.add('2028-02-28', 1), '2028-02-29'); assert.equal(G.add('2027-01-01', -1), '2026-12-31'); });
test('nightly fees follow the number of nights', () => {
  assert.equal(P('bhutan').visa('2027-03-03', 5).fee, 4800); assert.equal(P('bhutan').visa('2027-03-03', 2).fee, 1200);
  assert.equal(G.cost(P('bhutan'), t({ days: 6 })).parts[3][1][0], 6000);
  for (const p of PLACES) for (const n of [2, 5, 14]) assert.ok(Number.isFinite(p.visa('2027-03-03', n).fee), p.id);
});
test('steps match each country\'s rules', () => {
  const s = id => G.steps(P(id), t(), '2026-12-24').map(x => x[1]).join('|');
  assert.match(s('nepal'), /voter ID/); assert.doesNotMatch(s('nepal'), /Apply|arrival form/);
  assert.match(s('singapore'), /Apply.*arrival form/); assert.match(s('thailand'), /arrival form/); assert.doesNotMatch(s('dubai'), /arrival form/);
});
test('ids are unique and notes always show', () => {
  assert.equal(new Set(PLACES.map(p => p.id)).size, PLACES.length);
  for (const p of PLACES) if (p.note) assert.equal(G.warnings(p, t())[0], p.note);
});
test('trips within India: trains, locals, no passport or forex steps', () => {
  const w = (id, from) => G.ways(P(id), from, NEAR, 4).map(x => x.id);
  assert.deepEqual(w('goa', 'Mumbai'), ['direct', 'train']); assert.deepEqual(w('goa', 'Goa'), ['local']); assert.deepEqual(w('kerala', 'Kochi'), ['local']);
  assert.deepEqual(w('kerala', 'Coimbatore'), ['train', 'stop']); assert.deepEqual(w('kashmir', 'Jaipur'), ['hub-Delhi', 'stop']);
  assert.deepEqual(G.cost(P('goa'), t(), G.ways(P('goa'), 'Goa', NEAR, 4)[0]).parts[0][1], [0, 0]);
  assert.deepEqual(G.cost(P('kerala'), t(), G.ways(P('kerala'), 'Coimbatore', NEAR, 4)[0]).parts[0][1], [400, 1600]);
  for (const p of PLACES.filter(p => p.india)) {
    assert.doesNotMatch(G.steps(p, t(), '2026-12-24').map(x => x[1]).join('|'), /passport|foreign|Apply/i); assert.ok(p.visa('2027-03-03', 5).fee <= 600);
    for (const c in p.train || {}) assert.ok(c in NEAR && p.train[c][1] <= p.train[c][2], c);
  }
});
test('short trains come first, and a place without an airport uses buses', () => {
  const w = (id, from) => G.ways(P(id), from, NEAR, 4);
  assert.deepEqual(w('rajasthan', 'Delhi').map(x => x.id), ['train', 'direct']); assert.deepEqual(w('rajasthan', 'Jaipur').map(x => x.id), ['local']);
  assert.deepEqual(w('himachal', 'Delhi').map(x => x.id), ['bus']); assert.deepEqual(w('himachal', 'Mumbai').map(x => x.id), ['via']);
  assert.deepEqual(G.cost(P('himachal'), t(), w('himachal', 'Mumbai')[0]).parts[0][1], [8500, 17500]);
  assert.deepEqual(G.cost(P('himachal'), t(), w('himachal', 'Delhi')[0]).parts[0][1], [2400, 5000]);
  assert.deepEqual(w('ladakh', 'Jaipur').map(x => x.id), ['hub-Delhi', 'stop']); assert.deepEqual(w('meghalaya', 'Kolkata').map(x => x.id), ['direct', 'train']);
  assert.match(G.days(P('ladakh'), t(), 'Leh')[1], /Rest/);
});
test('the comparison filter combines place and budget', () => {
  const rows = [{ x: { india: true }, t: [10, 20] }, { x: { india: true }, t: [10, 50] }, { x: {}, t: [10, 30] }, { x: {}, t: [40, 60] }], n = (...a) => G.shown(rows, ...a).map(r => rows.indexOf(r));
  assert.deepEqual(n('all', false, 30), [0, 1, 2, 3]); assert.deepEqual(n('india', false, 30), [0, 1]); assert.deepEqual(n('abroad', false, 30), [2, 3]);
  assert.deepEqual(n('all', true, 30), [0, 2]); assert.deepEqual(n('india', true, 30), [0]); assert.deepEqual(n('all', true, 5), []);
  assert.deepEqual(n('all', true, 0), [0, 1, 2, 3]);   // no budget typed, so nothing to filter by
});
