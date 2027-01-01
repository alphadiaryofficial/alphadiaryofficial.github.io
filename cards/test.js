// Run: node cards/test.js
const assert = require('assert'), D = require('./rates.js'), { earn, rank, own } = require('./engine.js');
const C = (id) => D.CARDS.find((c) => c.id === id), P = (id) => D.PLACES.find((p) => p.id === id), shop = (id) => ({ ...P(id), online: false }), now = new Date('2026-12-22T12:00');
const v = (c, p, a, x = {}) => +earn(C(c), P(p), a, { now, ...x }).value.toFixed(2);
const T = {
  'data is consistent'() {
    const ids = new Set(D.PLACES.map((p) => p.id));
    assert.equal(new Set(D.CARDS.map((c) => c.id)).size, D.CARDS.length); assert.equal(ids.size, D.PLACES.length);
    assert.equal(new Set(D.CARDS.map((c) => c.bank + c.name)).size, D.CARDS.length);
    for (const p of D.PLACES) assert(D.CATS[p.cat] && [0, 1, 2].includes(p.where), p.id);
    for (const c of D.CARDS) {
      for (const k of c.none) assert(D.CATS[k], c.id + ' ' + k);
      for (const r of [...c.rules, c.base]) {
        (r.places || []).forEach((p) => assert(ids.has(p), c.id + ' ' + p)); (r.cats || []).forEach((k) => assert(D.CATS[k], c.id + ' ' + k));
        assert(r.pct != null || (r.pts && r.per && c.pv), c.id); assert(r.online == null || typeof r.online === 'boolean', c.id);
        // No card gives more than 25% (Airtel recharges); anything higher is a typing mistake
        assert((r.pct != null ? r.pct : r.pts * c.pv / r.per * 100) <= 25, c.id + ' rate');
      }
      assert(/^https:/.test(c.url) && ['page', 'search'].includes(c.seen), c.id);
      for (const q of D.PLACES) for (const p of q.where === 2 ? [q, { ...q, online: false }] : [q]) for (const a of [1, 99, 500, 1e6]) { const x = earn(c, p, a, { now }); assert(x.value >= 0 && x.value <= a, c.id + ' ' + p.id); }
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
  'a shop that sells both ways follows the Online / In a shop switch'() {
    const e = (c, p) => +earn(C(c), p, 1000, { now }).value.toFixed(2);
    assert.equal(e('sbi-cashback', P('croma')), 50); assert.equal(e('sbi-cashback', shop('croma')), 10);
    assert.equal(e('sbi-titan', shop('titan')), 75); assert.equal(e('sbi-titan', P('titan')), 15);
    assert.equal(e('sbi-simplyclick', P('dominos')), 25); assert.equal(e('sbi-simplyclick', shop('dominos')), 2.5);
  },
  'bank figures for the new cards'() {
    assert.equal(v('sbi-flipkart', 'myntra', 1000), 75); assert.equal(v('sbi-flipkart', 'flipkart', 2999), 149.95); assert.equal(v('sbi-flipkart', 'flipkart', 200000), 4000);
    assert.equal(v('sbi-bpcl', 'bpcl', 4000), 130); assert.equal(v('sbi-bpcl-octane', 'bpcl', 4000), 250); assert.equal(v('sbi-bpcl', 'hpcl', 4000), 0);
    assert.equal(v('sbi-phonepe-black', 'billphonepe', 1000), 100); assert.equal(v('sbi-phonepe-black', 'bill', 1000), 0);
    assert.equal(v('kotak-indianoil', 'iocl', 7500), 300); assert.equal(v('rbl-indianoil-xtra', 'iocl', 1000), 75);
    assert.equal(v('hsbc-live', 'supermarket', 20000), 1200); assert.equal(v('idfc-wealth', 'restaurant', 2000), 25); assert.equal(v('idfc-wealth', 'bill', 2000), 2.5);
    assert.equal(v('axis-shoppersstop', 'shop', 150000), 750); assert.equal(v('amex-smartearn', 'zomato', 500), 25);
  },
  'limit per payment'() { assert.equal(v('rbl-jalsa', 'zepto', 500), 25); assert.equal(v('rbl-jalsa', 'zepto', 5000), 50); },
  'a site you typed in uses its type'() {
    const site = { id: 'site-1', name: 'My shop', cat: 'grocery', where: 2, online: true };
    assert.equal(earn(C('kotak-cashback'), site, 1000, { now }).value, 50); assert.equal(earn(C('kotak-cashback'), { ...site, online: false }, 1000, { now }).value, 5);
  },
  'a card you typed in'() {
    const c = own({ id: 'own-1', name: 'X', bank: '', online: 2, shop: 1, cap: 100, bills: false, extra: [{ place: 'zepto', pct: 5 }] }), e = (p, a, log = []) => earn(c, P(p), a, { now, log }).value;
    assert.equal(e('zepto', 1000), 50); assert.equal(e('zepto', 9000), 100); assert.equal(e('amazon', 1000), 20); assert.equal(e('shop', 1000), 10); assert.equal(e('bill', 1000), 0); assert.equal(e('pump', 1000), 0);
  },
};
let bad = 0;
for (const [n, f] of Object.entries(T)) { try { f(); console.log('ok   ' + n); } catch (e) { bad++; console.log('FAIL ' + n + '\n     ' + e.message.split('\n').slice(0, 6).join(' ')); } }
process.exit(bad ? 1 : 0);
