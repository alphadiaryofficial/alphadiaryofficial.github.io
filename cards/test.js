// Run: node cards/test.js
const assert = require('assert'), D = require('./rates.js'), { earn, rank } = require('./engine.js');
const C = (id) => D.CARDS.find((c) => c.id === id), P = (id) => D.PLACES.find((p) => p.id === id), now = new Date('2026-12-22T12:00');
const v = (c, p, a, x = {}) => +earn(C(c), P(p), a, { now, ...x }).value.toFixed(2);
const T = {
  'data is consistent'() {
    const ids = new Set(D.PLACES.map((p) => p.id));
    assert.equal(new Set(D.CARDS.map((c) => c.id)).size, D.CARDS.length);
    for (const c of D.CARDS) {
      for (const k of c.none) assert(D.CATS[k], c.id + ' ' + k);
      for (const r of [...c.rules, c.base]) {
        (r.places || []).forEach((p) => assert(ids.has(p), c.id + ' ' + p)); (r.cats || []).forEach((k) => assert(D.CATS[k], c.id + ' ' + k));
        assert(r.pct != null || (r.pts && r.per && c.pv), c.id);
      }
      for (const p of D.PLACES) for (const a of [1, 99, 500, 1e6]) { const x = earn(c, p, a, { now }); assert(x.value >= 0 && x.value <= a, c.id + ' ' + p.id); }
    }
  },
  'SBI Cashback: 5% online, 1% in shops, ₹2,000 limit each, nothing on bills'() {
    assert.equal(v('sbi-cashback', 'zepto', 1000), 50); assert.equal(v('sbi-cashback', 'shop', 1000), 10);
    assert.equal(v('sbi-cashback', 'online', 100000), 2000); assert.equal(v('sbi-cashback', 'bill', 1000), 0); assert.equal(v('sbi-cashback', 'irctc', 1000), 0);
  },
  'points come in blocks'() { assert.equal(v('hdfc-infinia', 'shop', 299), 5); assert.equal(v('hdfc-infinia', 'shop', 149), 0); assert.equal(v('hdfc-moneyback', 'amazon', 399), 4); },
  'SimplyCLICK drops to 1 point after 10,000 points'() { assert.equal(v('sbi-simplyclick', 'zomato', 300000), 2500 + 250); },
  'ACE: bank example, 5% and 4% share ₹500'() {
    const log = [{ card: 'axis-ace', grp: 'fast', special: 250, date: '2026-12-05' }];
    assert.equal(v('axis-ace', 'billgpay', 5000), 250); assert.equal(v('axis-ace', 'swiggy', 10000, { log }), 250); assert.equal(v('axis-ace', 'shop', 15000), 225);
    assert.equal(v('axis-ace', 'bill', 5000), 0);
  },
  'Airtel: bank example, bill cashback limited by base cashback'() {
    const opts = { usual: 25000 };
    assert.equal(v('axis-airtel', 'recairtel', 2500, { opts }), 500); assert.equal(v('axis-airtel', 'billairtel', 4000, { opts }), 250);
    assert.equal(v('axis-airtel', 'recairtel', 2500, { opts: { usual: 0 } }), 0);
  },
  'Flipkart Axis: bank example, quarterly limit'() {
    const log = [{ card: 'axis-flipkart', grp: 'flipkart', special: 3000, date: '2026-10-20' }];
    assert.equal(v('axis-flipkart', 'flipkart', 30000, { log }), 1000);
    assert.equal(v('axis-flipkart', 'flipkart', 30000, { log: [{ ...log[0], date: '2026-09-20' }] }), 1500);
  },
  'last month does not use up this month'() {
    const log = [{ card: 'hdfc-millennia', grp: 'five', special: 1000, date: '2026-11-30' }];
    assert.equal(v('hdfc-millennia', 'amazon', 1000, { log }), 50); assert.equal(v('hdfc-millennia', 'amazon', 1000, { log: [{ ...log[0], date: '2026-12-01' }] }), 0);
  },
  'minimum order'() { assert.equal(v('hdfc-swiggy', 'swiggy', 248), 2.48); assert.equal(v('hdfc-swiggy', 'swiggy', 249), 24.9); assert.equal(v('hdfc-swiggy', 'swiggy', 99), 0); assert.equal(v('axis-airtel', 'zomato', 400), 4); },
  'Amazon Prime switch'() { assert.equal(v('icici-amazon', 'amazon', 1000), 50); assert.equal(v('icici-amazon', 'amazon', 1000, { opts: { prime: false } }), 30); },
  'HPCL: fuel only at HPCL, ₹200 and 400-point limits'() { assert.equal(v('icici-hpcl', 'hpcl', 10000), 200); assert.equal(v('icici-hpcl', 'pump', 1000), 0); assert.equal(v('icici-hpcl', 'supermarket', 5000), 100); },
  'your own point value'() { assert.equal(v('hdfc-infinia', 'shop', 1500, { opts: { pv: 0.3 } }), 15); },
  'the best card changes when its limit runs out'() {
    const w = ['hdfc-millennia', 'axis-flipkart'].map(C);
    assert.equal(rank(w, P('swiggy'), 1000, { now })[0].card.id, 'hdfc-millennia');
    const log = [{ card: 'hdfc-millennia', grp: 'five', special: 980, date: '2026-12-02' }];
    assert.equal(rank(w, P('swiggy'), 1000, { now, log })[0].card.id, 'axis-flipkart');
  },
};
let bad = 0;
for (const [n, f] of Object.entries(T)) { try { f(); console.log('ok   ' + n); } catch (e) { bad++; console.log('FAIL ' + n + '\n     ' + e.message.split('\n').slice(0, 6).join(' ')); } }
process.exit(bad ? 1 : 0);
