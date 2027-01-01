// Works out what a card earns on one payment. No page code here, so it can be tested with node (cards/test.js).
(function (root) {
  const EPS = 1e-9;
  const raw = (r, amt, pv) => (r.pct != null ? amt * r.pct / 100 : Math.floor(amt / r.per + EPS) * r.pts * pv);
  const rateOf = (r, pv) => (r.pct != null ? r.pct : r.pts * pv / r.per * 100);

  function periodStart(per, now) {
    return new Date(now.getFullYear(), per === 'quarter' ? Math.floor(now.getMonth() / 3) * 3 : now.getMonth(), 1);
  }
  // log: [{card, grp, special, base, date}] where special = ₹ earned under grp's cap, base = ₹ earned at the base rate
  function sum(log, card, now, per, pick) {
    const from = periodStart(per, now), to = new Date(from.getFullYear(), from.getMonth() + (per === 'quarter' ? 3 : 1), 1);
    return log.reduce((s, e) => {
      const d = new Date(e.date + 'T00:00');
      return e.card === card.id && d >= from && d < to ? s + pick(e) : s;
    }, 0);
  }

  function matches(r, place, opts) {
    if (r.places && !r.places.includes(place.id)) return false;
    if (r.cats && !r.cats.includes(place.cat)) return false;
    if (r.online != null && r.online !== place.online) return false;
    if (r.when && opts[r.when[0]] !== r.when[1]) return false;
    return true;
  }

  function earn(card, place, amount, { opts = {}, log = [], now = new Date() } = {}) {
    const o = { ...(card.opt ? { [card.opt.key]: card.opt.def } : {}), ...opts };
    const pv = o.pv != null ? o.pv : (card.pv || 1);
    const out = { card, value: 0, special: 0, base: 0, rate: 0, grp: '', cap: null, capLeft: null, capPer: 'month', why: '', note: '' };
    if (!(amount > 0)) return out;
    let tooSmall = null;
    // A rate for a named place beats the no-reward list (ACE pays on bills through Google Pay)
    let rule = card.rules.find((r) => {
      if (!matches(r, place, o)) return false;
      if (card.none.includes(place.cat) && !r.places) return false;
      if (r.min && amount < r.min) { tooSmall = tooSmall || r; return false; }
      return true;
    });
    if (!rule) {
      if (card.none.includes(place.cat)) return { ...out, why: 'none' };
      // Every rate on the card has a minimum and this payment is below all of them
      if (tooSmall && card.rules.some((r) => r.min && r.pct === card.base.pct && matches(r, place, o))) return { ...out, why: 'min', min: tooSmall.min };
      rule = card.base;
    }
    let full = raw(rule, amount, pv);
    if (rule.tx) full = Math.min(full, rule.tx * (rule.pct != null ? 1 : pv));
    out.rate = rateOf(rule, pv);
    out.note = rule.note || '';
    if (tooSmall) out.min = tooSmall.min;
    if (rule === card.base) return { ...out, value: full, base: full, why: tooSmall ? 'min' : 'base' };

    out.grp = rule.grp;
    out.capPer = rule.capPer || 'month';
    if (rule.capBase) out.cap = rule.capBase * Math.max(raw(card.base, o.usual || 0, pv), sum(log, card, now, 'month', (e) => e.base || 0));
    else if (rule.cap != null) out.cap = rule.cap * (rule.pct != null ? 1 : pv);
    if (out.cap == null) return { ...out, value: full, special: full, why: 'special' };

    const used = sum(log, card, now, out.capPer, (e) => (e.grp === rule.grp ? e.special || 0 : 0));
    out.capLeft = Math.max(0, out.cap - used);
    if (full <= out.capLeft + EPS) return { ...out, value: full, special: full, why: 'special' };
    const left = full > 0 ? amount * (1 - out.capLeft / full) : 0;
    const extra = rule.after === 'base' ? raw(card.base, left, pv) : 0;
    return { ...out, value: out.capLeft + extra, special: out.capLeft, base: extra, why: 'capped' };
  }

  // Best first. Ties: the card with more of its limit left, then the cheaper one.
  function rank(cards, place, amount, ctx = {}) {
    return cards.map((c) => earn(c, place, amount, { ...ctx, opts: (ctx.opts || {})[c.id] }))
      .sort((a, b) => (Math.abs(b.value - a.value) > 0.005 ? b.value - a.value : (b.capLeft ?? Infinity) - (a.capLeft ?? Infinity) || (a.card.fee || 0) - (b.card.fee || 0)) || 0);
  }

  // Turns a card the person typed in ({id, bank, name, online, shop, cap, bills, extra: [{places, pct}]}) into a rate card
  function own(d) {
    const cap = d.cap > 0 ? { cap: d.cap } : {};
    return {
      id: d.id, bank: d.bank || 'My card', name: d.name, col: ['#3f3f46', '#a1a1aa'], seen: 'you', fee: 0, own: d,
      none: ['fuel', 'rent', 'wallet', 'govt', ...(d.bills ? [] : ['utility', 'telecom', 'insurance', 'education'])],
      rules: [...(d.extra || []).map((x) => ({ grp: 'extra', places: [x.place], pct: x.pct, ...cap })), { grp: 'online', online: true, pct: d.online }],
      base: { pct: d.shop },
    };
  }

  const api = { earn, rank, own };
  if (typeof module !== 'undefined') module.exports = api; else root.KC = api;
})(this);
