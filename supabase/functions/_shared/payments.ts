// Razorpay payment logic shared by the create-order, verify-payment and razorpay-webhook functions.
// Plain JavaScript inside a .ts file, so it also runs in Node for tests. Each handler takes the
// request and a `deps` object (environment, database calls, fetch), which index.ts files provide.

// Prices are decided here, on the server, never by the browser. Amounts are in paise (₹199 = 19900).
// Keep the prices shown in the app (config.js → plans) the same as these.
export const PLANS = {
  monthly: { amount: 19900, days: 30, label: 'Pro · 1 month' },
  yearly: { amount: 149900, days: 365, label: 'Pro · 1 year' },
};

export function cors(origin) {
  return {
    'Access-Control-Allow-Origin': origin || '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Vary': 'Origin',
  };
}

function allowedOrigin(req, env) {
  const list = (env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean);
  const o = req.headers.get('origin') || '';
  if (!list.length) return '*';
  return list.includes(o) ? o : list[0];
}

function json(body, status, headers) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', ...headers } });
}

export async function hmacHex(secret, message) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(message));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

// Compare without leaking timing
export function safeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

// POST {plan} with the user's login token → a Razorpay order for that plan's price
export async function createOrder(req, deps) {
  const h = cors(allowedOrigin(req, deps.env));
  if (req.method === 'OPTIONS') return new Response('ok', { headers: h });
  if (req.method !== 'POST') return json({ error: 'Use POST' }, 405, h);
  const user = await deps.getUser(req);
  if (!user) return json({ error: 'Sign in first' }, 401, h);
  let body = {};
  try { body = await req.json(); } catch (_) { /* empty */ }
  const plan = PLANS[body.plan];
  if (!plan) return json({ error: 'Unknown plan' }, 400, h);
  const { RAZORPAY_KEY_ID: id, RAZORPAY_KEY_SECRET: secret } = deps.env;
  if (!id || !secret) return json({ error: 'Payments are not set up yet' }, 500, h);
  const r = await deps.fetch('https://api.razorpay.com/v1/orders', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Basic ' + btoa(id + ':' + secret) },
    body: JSON.stringify({
      amount: plan.amount,
      currency: 'INR',
      receipt: ('tj_' + user.id.slice(0, 8) + '_' + Date.now()).slice(0, 40),
      notes: { user_id: user.id, plan: body.plan },
    }),
  });
  const order = await r.json().catch(() => ({}));
  if (!r.ok || !order.id) return json({ error: order?.error?.description || 'Could not create the order' }, 502, h);
  await deps.insertPayment({ user_id: user.id, order_id: order.id, plan: body.plan, amount: plan.amount, currency: 'INR', days: plan.days });
  return json({ order_id: order.id, amount: plan.amount, currency: 'INR', key_id: id, plan: body.plan, label: plan.label, email: user.email }, 200, h);
}

// POST {order_id, payment_id, signature} from Razorpay Checkout → check the signature, credit the plan
export async function verifyPayment(req, deps) {
  const h = cors(allowedOrigin(req, deps.env));
  if (req.method === 'OPTIONS') return new Response('ok', { headers: h });
  if (req.method !== 'POST') return json({ error: 'Use POST' }, 405, h);
  const user = await deps.getUser(req);
  if (!user) return json({ error: 'Sign in first' }, 401, h);
  let b = {};
  try { b = await req.json(); } catch (_) { /* empty */ }
  if (!b.order_id || !b.payment_id || !b.signature) return json({ error: 'Missing payment details' }, 400, h);
  const expected = await hmacHex(deps.env.RAZORPAY_KEY_SECRET || '', b.order_id + '|' + b.payment_id);
  if (!safeEqual(expected, b.signature)) return json({ error: 'Payment signature does not match' }, 400, h);
  const row = await deps.getPayment(b.order_id);
  if (!row || row.user_id !== user.id) return json({ error: 'Unknown order' }, 404, h);
  const until = await deps.creditPayment(b.order_id, b.payment_id);
  return json({ ok: true, pro_until: until, plan: row.plan }, 200, h);
}

// Razorpay → POST event (set the webhook to send payment.captured and order.paid).
// Credits the plan even if the buyer closed the page before verify-payment ran.
export async function razorpayWebhook(req, deps) {
  if (req.method !== 'POST') return new Response('Use POST', { status: 405 });
  const raw = await req.text();
  const expected = await hmacHex(deps.env.RAZORPAY_WEBHOOK_SECRET || '', raw);
  if (!deps.env.RAZORPAY_WEBHOOK_SECRET || !safeEqual(expected, req.headers.get('x-razorpay-signature') || '')) {
    return new Response('Bad signature', { status: 400 });
  }
  let ev = {};
  try { ev = JSON.parse(raw); } catch (_) { return new Response('Bad JSON', { status: 400 }); }
  if (ev.event !== 'payment.captured' && ev.event !== 'order.paid') return new Response('ignored', { status: 200 });
  const pay = ev.payload?.payment?.entity || {};
  const orderId = pay.order_id || ev.payload?.order?.entity?.id;
  if (!orderId || !pay.id) return new Response('ignored', { status: 200 });
  const row = await deps.getPayment(orderId);
  if (!row) return new Response('unknown order', { status: 200 }); // not ours: don't make Razorpay retry
  if (pay.amount != null && Number(pay.amount) !== Number(row.amount)) return new Response('amount mismatch', { status: 200 });
  await deps.creditPayment(orderId, pay.id);
  return new Response('ok', { status: 200 });
}
