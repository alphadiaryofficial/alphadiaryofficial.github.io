// Connects the payment handlers to Supabase. Secrets come from `supabase secrets set …`
// (SUPABASE_URL, SUPABASE_ANON_KEY and SUPABASE_SERVICE_ROLE_KEY are provided automatically).
import { createClient } from 'npm:@supabase/supabase-js@2';

export function makeDeps() {
  const env = Deno.env.toObject();
  const admin = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
  return {
    env,
    fetch: (url, init) => fetch(url, init),
    async getUser(req) {
      const token = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
      if (!token) return null;
      const { data, error } = await admin.auth.getUser(token);
      return error ? null : data.user;
    },
    async insertPayment(row) {
      const { error } = await admin.from('payments').insert(row);
      if (error) throw error;
    },
    async getPayment(orderId) {
      const { data } = await admin.from('payments').select('*').eq('order_id', orderId).maybeSingle();
      return data;
    },
    async creditPayment(orderId, paymentId) {
      const { data, error } = await admin.rpc('credit_payment', { p_order: orderId, p_payment: paymentId });
      if (error) throw error;
      return data;
    },
  };
}
