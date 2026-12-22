// Reward rules for Konsa Card. Edit this file when a bank changes a card, then update CHECKED.
//
// A card has points or cashback:
//   pv      ₹ value of one point (leave out for cashback cards)
//   base    what every other spend earns: {pct} for cashback, or {pts, per} = pts points on every ₹per
//   rules   special rates, first match wins. Match on places, cats and/or online (true/false).
//           cap    most this rule pays, in ₹ (cashback) or points; capPer 'month' or 'quarter'
//           grp    rules with the same grp share one cap
//           after  rate once the cap is used up: 'base' or 'none' (default)
//           min    smallest payment that earns this rate
//   none    categories that earn nothing
//   seen    'page'   = the bank's own page or terms PDF was opened and read
//           'search' = taken from search extracts of the bank's own pages (HDFC's site blocks automated
//                      reading), so open the link and confirm before relying on it
(function (root) {
  const CHECKED = '22 Dec 2026';

  const CATS = {
    food: 'Food delivery', dining: 'Restaurants', grocery: 'Groceries', shopping: 'Shopping', fashion: 'Fashion',
    electronics: 'Electronics', dept: 'Department store', movies: 'Movies', cab: 'Cabs', flight: 'Flights',
    hotel: 'Hotels', ota: 'Travel sites', rail: 'Trains', pharmacy: 'Medicines', fuel: 'Fuel', utility: 'Bills',
    telecom: 'Recharge', insurance: 'Insurance', rent: 'Rent', education: 'School fees', jewellery: 'Jewellery',
    govt: 'Tax and government', wallet: 'Wallet load', other: 'Everything else',
  };

  // [id, name, category, online]
  const PLACES = [
    ['swiggy', 'Swiggy', 'food', 1], ['zomato', 'Zomato', 'food', 1], ['dominos', "Domino's", 'food', 1],
    ['amazon', 'Amazon', 'shopping', 1], ['flipkart', 'Flipkart', 'shopping', 1], ['myntra', 'Myntra', 'fashion', 1],
    ['nykaa', 'Nykaa', 'fashion', 1], ['ajio', 'AJIO', 'fashion', 1], ['meesho', 'Meesho', 'shopping', 1],
    ['tatacliq', 'Tata CLiQ', 'shopping', 1], ['tataneu', 'Tata Neu', 'shopping', 1],
    ['blinkit', 'Blinkit', 'grocery', 1], ['zepto', 'Zepto', 'grocery', 1], ['bigbasket', 'BigBasket', 'grocery', 1],
    ['jiomart', 'JioMart', 'grocery', 1], ['croma', 'Croma', 'electronics', 1], ['reldigital', 'Reliance Digital', 'electronics', 1],
    ['uber', 'Uber', 'cab', 1], ['ola', 'Ola', 'cab', 1], ['bookmyshow', 'BookMyShow', 'movies', 1],
    ['district', 'District movies', 'movies', 1], ['pvr', 'PVR', 'movies', 1],
    ['cleartrip', 'Cleartrip', 'ota', 1], ['yatra', 'Yatra', 'ota', 1], ['makemytrip', 'MakeMyTrip', 'ota', 1],
    ['airline', 'Airline website', 'flight', 1], ['hoteldirect', 'Hotel, paid direct', 'hotel', 1], ['irctc', 'IRCTC trains', 'rail', 1],
    ['apollo', 'Apollo 24|7', 'pharmacy', 1], ['netmeds', 'Netmeds', 'pharmacy', 1], ['cultfit', 'cult.fit', 'other', 1],
    ['online', 'Any other website or app', 'other', 1],
    ['restaurant', 'Restaurant or café', 'dining', 0], ['supermarket', 'Supermarket', 'grocery', 0],
    ['relsmart', 'Reliance Smart store', 'grocery', 0], ['deptstore', 'Department store', 'dept', 0],
    ['shop', 'Any other shop', 'other', 0], ['jeweller', 'Jewellery shop', 'jewellery', 0],
    ['hpcl', 'HPCL petrol pump', 'fuel', 0], ['pump', 'Other petrol pump', 'fuel', 0],
    ['billgpay', 'Bills on Google Pay', 'utility', 1], ['billairtel', 'Bills on Airtel Thanks', 'utility', 1],
    ['bill', 'Bills anywhere else', 'utility', 1], ['recairtel', 'Airtel recharge on Airtel Thanks', 'telecom', 1],
    ['recgpay', 'Recharge on Google Pay', 'telecom', 1], ['recharge', 'Recharge anywhere else', 'telecom', 1],
    ['insurance', 'Insurance premium', 'insurance', 1], ['rent', 'Rent', 'rent', 1], ['school', 'School or college fees', 'education', 1],
    ['tax', 'Tax or government', 'govt', 1], ['wallet', 'Wallet load', 'wallet', 1],
  ].map(([id, name, cat, online]) => ({ id, name, cat, online: !!online }));

  const AX = 'https://www.axis.bank.in/cards/credit-card/', SB = 'https://www.sbicard.com/en/personal/credit-cards/',
    IC = 'https://www.icici.bank.in/personal-banking/cards/credit-card/', HD = 'https://www.hdfc.bank.in/credit-cards/';
  const AXNONE = ['utility', 'telecom', 'education', 'rent', 'wallet', 'govt', 'insurance', 'jewellery', 'fuel'];
  const CODED = 'Only if the bank sees the payment as this category.';

  const CARDS = [
    // ---- SBI Card ----
    { id: 'sbi-cashback', bank: 'SBI Card', name: 'Cashback', col: ['#5b2a86', '#a4508b'], seen: 'page', url: SB + 'cashback-sbi-card.html',
      fee: 999, waive: 200000, none: ['fuel', 'wallet', 'rent', 'jewellery', 'education', 'utility', 'telecom', 'insurance', 'rail', 'govt'],
      rules: [{ grp: 'online', online: true, pct: 5, cap: 2000 }, { grp: 'offline', online: false, pct: 1, cap: 2000 }], base: { pct: 1 } },
    { id: 'sbi-simplyclick', bank: 'SBI Card', name: 'SimplyCLICK', col: ['#0f7c8c', '#33c1b1'], seen: 'page', url: SB + 'simplyclick-sbi-card.html',
      fee: 499, waive: 100000, pv: 0.25, none: ['fuel', 'wallet', 'rent', 'govt'],
      rules: [{ grp: 'ten', places: ['apollo', 'bookmyshow', 'cleartrip', 'dominos', 'myntra', 'netmeds', 'swiggy', 'yatra', 'tatacliq'], pts: 10, per: 100 },
        { grp: 'five', online: true, pts: 5, per: 100, cap: 10000, after: 'base' }], base: { pts: 1, per: 100 } },
    { id: 'sbi-simplysave', bank: 'SBI Card', name: 'SimplySAVE', col: ['#c2410c', '#f59e0b'], seen: 'page', url: SB + 'simplysave-sbi-card.html',
      fee: 499, waive: 100000, pv: 0.25, none: ['fuel', 'wallet', 'rent', 'govt'],
      rules: [{ grp: 'ten', cats: ['dining', 'food', 'movies', 'grocery', 'dept'], pts: 10, per: 150, cap: 5000, after: 'base', note: CODED }], base: { pts: 1, per: 150 } },
    { id: 'sbi-prime', bank: 'SBI Card', name: 'PRIME', col: ['#1f2937', '#64748b'], seen: 'page', url: SB + 'sbi-card-prime.html',
      fee: 2999, waive: 300000, pv: 0.25, none: ['fuel', 'wallet', 'rent', 'govt'],
      rules: [{ grp: 'ten', cats: ['dining', 'food', 'movies', 'grocery', 'dept'], pts: 10, per: 100, note: CODED + ' A monthly limit may apply.' }], base: { pts: 2, per: 100 } },
    { id: 'sbi-elite', bank: 'SBI Card', name: 'ELITE', col: ['#111827', '#92703a'], seen: 'page', url: SB + 'sbi-card-elite.html',
      fee: 4999, waive: 1000000, pv: 0.25, none: ['fuel', 'wallet', 'rent', 'govt'],
      rules: [{ grp: 'five', cats: ['dining', 'food', 'grocery', 'dept'], pts: 10, per: 100, note: CODED + ' A monthly limit may apply.' }], base: { pts: 2, per: 100 } },

    // ---- HDFC Bank ----
    { id: 'hdfc-millennia', bank: 'HDFC Bank', name: 'Millennia', col: ['#1d4ed8', '#38bdf8'], seen: 'search', url: HD + 'millennia-credit-card',
      fee: 1000, waive: 100000, none: ['fuel', 'wallet', 'rent', 'govt'],
      rules: [{ grp: 'five', places: ['amazon', 'bookmyshow', 'cultfit', 'flipkart', 'myntra', 'swiggy', 'tatacliq', 'uber', 'zomato'], pct: 5, cap: 1000 },
        { grp: 'one', pct: 1, cap: 1000 }], base: { pct: 1 } },
    { id: 'hdfc-moneyback', bank: 'HDFC Bank', name: 'MoneyBack+', col: ['#0f766e', '#5eead4'], seen: 'search', url: HD + 'moneyback-plus-credit-card',
      fee: 500, waive: 50000, pv: 0.2, none: ['fuel', 'wallet', 'rent', 'govt'],
      rules: [{ grp: 'ten', places: ['amazon', 'bigbasket', 'flipkart', 'relsmart', 'swiggy'], pts: 20, per: 200, cap: 2500 },
        { grp: 'groc', cats: ['grocery'], pts: 2, per: 200, cap: 1000 }, { grp: 'util', cats: ['utility'], pts: 2, per: 200, cap: 2000 }], base: { pts: 2, per: 200 } },
    { id: 'hdfc-swiggy', bank: 'HDFC Bank', name: 'Swiggy', col: ['#ea580c', '#fdba74'], seen: 'search', url: HD + 'swiggy-hdfc-bank-credit-card',
      fee: 500, waive: 200000, none: ['fuel', 'wallet', 'rent', 'govt', 'jewellery'],
      rules: [{ grp: 'swiggy', places: ['swiggy'], pct: 10, cap: 1500, min: 249 },
        { grp: 'shop', cats: ['shopping', 'fashion'], online: true, pct: 5, cap: 1500, min: 100, note: 'Only for shopping types on the bank’s list.' },
        { grp: 'one', pct: 1, cap: 500, min: 100 }], base: { pct: 1 } },
    { id: 'hdfc-tataneu', bank: 'HDFC Bank', name: 'Tata Neu Infinity', col: ['#3b0764', '#db2777'], seen: 'search', url: HD + 'tata-neu-infinity-hdfc-bank-credit-card',
      fee: 1499, waive: 300000, none: ['fuel', 'wallet', 'rent', 'govt'],
      rules: [{ grp: 'tata', places: ['tataneu', 'croma'], pct: 5, note: 'Paid as NeuCoins.' }, { grp: 'groc', cats: ['grocery'], pct: 1.5, cap: 2000 },
        { grp: 'util', cats: ['utility'], pct: 1.5, cap: 2000 }, { grp: 'tel', cats: ['telecom'], pct: 1.5, cap: 2000 },
        { grp: 'ins', cats: ['insurance'], pct: 1.5, cap: 2000 }], base: { pct: 1.5 } },
    { id: 'hdfc-regalia-gold', bank: 'HDFC Bank', name: 'Regalia Gold', col: ['#78550d', '#e2b94f'], seen: 'search', url: HD + 'regalia-gold-credit-card',
      fee: 2500, waive: 400000, pv: 0.5, pvNote: '₹0.50 for flights and hotels, about ₹0.15 as statement credit.', none: ['fuel', 'wallet', 'rent', 'govt'],
      rules: [{ grp: 'fivex', places: ['myntra', 'nykaa', 'reldigital'], pts: 25, per: 200, cap: 5000, after: 'base' },
        { grp: 'groc', cats: ['grocery'], pts: 5, per: 200, cap: 2000 }, { grp: 'util', cats: ['utility'], pts: 5, per: 200, cap: 2000 },
        { grp: 'ins', cats: ['insurance'], pts: 5, per: 200, cap: 2000 }], base: { pts: 5, per: 200 } },
    { id: 'hdfc-infinia', bank: 'HDFC Bank', name: 'Infinia Metal', col: ['#0b1220', '#475569'], seen: 'search', url: HD + 'infinia-credit-card',
      fee: 12500, waive: 1000000, pv: 1, pvNote: '₹1 for flights and hotels on SmartBuy, about ₹0.30 as statement credit.', none: ['fuel', 'wallet', 'rent', 'govt'],
      rules: [{ grp: 'groc', cats: ['grocery'], pts: 5, per: 150, cap: 2000 }, { grp: 'util', cats: ['utility'], pts: 5, per: 150, cap: 2000 },
        { grp: 'ins', cats: ['insurance'], pts: 5, per: 150, cap: 10000 }], base: { pts: 5, per: 150 } },

    // ---- ICICI Bank ----
    { id: 'icici-amazon', bank: 'ICICI Bank', name: 'Amazon Pay', col: ['#1f2937', '#f59e0b'], seen: 'page', url: IC + 'amazon-pay-credit-card',
      fee: 0, none: ['fuel', 'rent', 'govt'], opt: { key: 'prime', type: 'bool', def: true, label: 'I have Amazon Prime' },
      rules: [{ grp: 'amz', places: ['amazon'], when: ['prime', true], pct: 5 }, { grp: 'amz', places: ['amazon'], pct: 3 }], base: { pct: 1 } },
    { id: 'icici-platinum', bank: 'ICICI Bank', name: 'Platinum Chip', col: ['#64748b', '#cbd5e1'], seen: 'page', url: IC + 'platinum-chip-credit-card',
      fee: 0, pv: 0.25, none: ['fuel', 'rent', 'wallet'], rules: [{ grp: 'low', cats: ['utility', 'insurance', 'govt'], pts: 1, per: 100 }], base: { pts: 2, per: 100 } },
    { id: 'icici-coral', bank: 'ICICI Bank', name: 'Coral', col: ['#be123c', '#fb7185'], seen: 'page', url: IC + 'coral-credit-card',
      fee: 500, waive: 150000, pv: 0.25, none: ['fuel', 'rent', 'wallet'], rules: [{ grp: 'low', cats: ['utility', 'insurance', 'govt'], pts: 1, per: 100 }], base: { pts: 2, per: 100 } },
    { id: 'icici-sapphiro', bank: 'ICICI Bank', name: 'Sapphiro', col: ['#172554', '#3b82f6'], seen: 'page', url: IC + 'sapphiro-card',
      fee: 3500, waive: 600000, pv: 0.25, none: ['fuel', 'rent', 'wallet'], rules: [{ grp: 'low', cats: ['utility', 'insurance', 'govt'], pts: 1, per: 100 }], base: { pts: 2, per: 100 } },
    { id: 'icici-hpcl', bank: 'ICICI Bank', name: 'HPCL Super Saver', col: ['#1e3a8a', '#dc2626'], seen: 'page', url: IC + 'hpcl-super-saver',
      fee: 500, waive: 150000, pv: 0.25, none: ['fuel', 'rent', 'wallet'],
      rules: [{ grp: 'fuel', places: ['hpcl'], pct: 4, cap: 200 },
        { grp: 'daily', cats: ['grocery', 'dept', 'utility', 'telecom', 'govt'], pts: 20, per: 100, cap: 400, note: CODED }], base: { pts: 2, per: 100 } },

    // ---- Axis Bank ----
    { id: 'axis-flipkart', bank: 'Axis Bank', name: 'Flipkart', col: ['#1e40af', '#facc15'], seen: 'page', url: AX + 'flipkart-axisbank-credit-card',
      fee: 500, waive: 350000, none: AXNONE,
      rules: [{ grp: 'myntra', places: ['myntra'], pct: 7.5, cap: 4000, capPer: 'quarter' }, { grp: 'flipkart', places: ['flipkart'], pct: 5, cap: 4000, capPer: 'quarter' },
        { grp: 'cleartrip', places: ['cleartrip'], pct: 5, cap: 4000, capPer: 'quarter' }, { grp: 'four', places: ['swiggy', 'uber', 'pvr'], pct: 4 }], base: { pct: 1 } },
    { id: 'axis-ace', bank: 'Axis Bank', name: 'ACE', col: ['#374151', '#9f1239'], seen: 'page', url: AX + 'axis-bank-ace-credit-card',
      fee: 499, waive: 200000, none: AXNONE,
      rules: [{ grp: 'fast', places: ['billgpay', 'recgpay'], pct: 5, cap: 500, note: 'Google Pay on Android only.' }, { grp: 'fast', places: ['swiggy', 'zomato', 'ola'], pct: 4, cap: 500 }], base: { pct: 1.5 } },
    { id: 'axis-airtel', bank: 'Axis Bank', name: 'Airtel', col: ['#991b1b', '#ef4444'], seen: 'page', url: AX + 'airtel-axis-bank-credit-card',
      fee: 500, waive: 200000, none: AXNONE, opt: { key: 'usual', type: 'money', def: 10000, label: 'Your usual other spend on this card each month (it sets the bill cashback limit)' },
      rules: [{ grp: 'airtel', places: ['recairtel'], pct: 25, capBase: 2 }, { grp: 'bills', places: ['billairtel'], pct: 10, capBase: 1 },
        { grp: 'zomato', places: ['zomato'], pct: 10, cap: 200, min: 499, note: 'Apply the coupon. Paid into your Zomato wallet.' },
        { grp: 'blinkit', places: ['blinkit'], pct: 10, cap: 200, min: 499, note: 'Apply the coupon. Paid into your Blinkit wallet.' },
        { grp: 'district', places: ['district'], pct: 10, cap: 200, note: 'Apply the coupon. Paid into your District wallet.' }], base: { pct: 1 } },
    { id: 'axis-atlas', bank: 'Axis Bank', name: 'Atlas', col: ['#134e4a', '#0ea5e9'], seen: 'page', url: AX + 'axis-bank-atlas-credit-card',
      fee: 5000, pv: 1, none: ['utility', 'telecom', 'rent', 'wallet', 'govt', 'insurance', 'jewellery', 'fuel'],
      rules: [{ grp: 'travel', places: ['airline', 'hoteldirect'], pts: 5, per: 100, cap: 10000, after: 'base' }], base: { pts: 2, per: 100 } },
    { id: 'axis-myzone', bank: 'Axis Bank', name: 'MY ZONE', col: ['#7e22ce', '#f472b6'], seen: 'page', url: AX + 'axis-bank-my-zone-credit-card',
      fee: 0, feeNote: 'No fee on Visa for now (limited offer).', pv: 0.2, none: [...AXNONE, 'movies'], rules: [], base: { pts: 4, per: 200 } },
  ];

  const data = { CHECKED, CATS, PLACES, CARDS };
  if (typeof module !== 'undefined') module.exports = data; else root.KC_DATA = data;
})(this);
