import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = (origin: string) => ({
  'Access-Control-Allow-Origin': Deno.env.get('ALLOWED_ORIGIN') || origin || '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Content-Type': 'application/json'
});
const TIERS: Record<string, { name: string; amount: string }> = {
  normal: { name: 'ThezVEVO Supporter Normal · 30 días', amount: '2.99' },
  elite: { name: 'ThezVEVO Supporter Élite · 30 días', amount: '5.99' },
  supreme: { name: 'ThezVEVO Supporter Suprema · 30 días', amount: '9.99' }
};
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

async function paypalToken(base: string, client: string, secret: string) {
  const auth = btoa(`${client}:${secret}`);
  const r = await fetch(`${base}/v1/oauth2/token`, { method: 'POST', headers: { Authorization: `Basic ${auth}`, 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'grant_type=client_credentials' });
  const data = await r.json();
  if (!r.ok || !data.access_token) throw new Error('PayPal no autorizó las credenciales del servidor.');
  return data.access_token as string;
}

Deno.serve(async (req) => {
  const headers = corsHeaders(req.headers.get('origin') || '*');
  if (req.method === 'OPTIONS') return new Response('ok', { headers });
  if (req.method !== 'POST') return new Response(JSON.stringify({ error: 'Método no permitido.' }), { status: 405, headers });
  try {
    const payload = await req.json();
    const tier = String(payload.tier || '');
    const playerId = String(payload.playerId || '');
    const playerName = String(payload.playerName || 'Jugador VEVO').replace(/[<>]/g, '').trim().slice(0, 24) || 'Jugador VEVO';
    const product = TIERS[tier];
    if (!product || !uuid.test(playerId)) return new Response(JSON.stringify({ error: 'Datos de compra inválidos.' }), { status: 400, headers });

    const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    const { data: membership, error: membershipError } = await admin.from('vevo_support_memberships').select('tier,active_until').eq('player_id', playerId).maybeSingle();
    if (membershipError) throw new Error(`No se pudo comprobar la membresía actual: ${membershipError.message}`);
    const rank: Record<string, number> = { normal: 1, elite: 2, supreme: 3 };
    if (membership && new Date(membership.active_until).getTime() > Date.now() && rank[membership.tier] > rank[tier]) {
      return new Response(JSON.stringify({ error: 'Tenés una membresía superior activa. Podrás comprar un nivel menor cuando venza.' }), { status: 409, headers });
    }
    const { data: pendingOrder } = await admin.from('vevo_support_orders').select('paypal_order_id,created_at').eq('player_id', playerId).eq('status', 'created').gte('created_at', new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString()).limit(1).maybeSingle();
    if (pendingOrder) return new Response(JSON.stringify({ error: 'Ya tenés una compra pendiente. Terminá ese checkout o volvé a intentarlo cuando expire.' }), { status: 409, headers });

    const client = Deno.env.get('PAYPAL_CLIENT_ID') || '';
    const secret = Deno.env.get('PAYPAL_CLIENT_SECRET') || '';
    const mode = (Deno.env.get('PAYPAL_MODE') || 'sandbox').toLowerCase();
    if (!client || !secret) return new Response(JSON.stringify({ error: 'PayPal todavía no está configurado en el servidor.' }), { status: 503, headers });
    const base = mode === 'live' ? 'https://api-m.paypal.com' : 'https://api-m.sandbox.paypal.com';
    const token = await paypalToken(base, client, secret);
    const orderResponse = await fetch(`${base}/v2/checkout/orders`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', Prefer: 'return=representation' },
      body: JSON.stringify({
        intent: 'CAPTURE',
        purchase_units: [{ reference_id: tier, custom_id: playerId, description: product.name, amount: { currency_code: 'USD', value: product.amount } }],
        application_context: { brand_name: 'THEZVEVO', user_action: 'PAY_NOW', shipping_preference: 'NO_SHIPPING' }
      })
    });
    const order = await orderResponse.json();
    if (!orderResponse.ok || !order.id) throw new Error(order.message || 'PayPal no pudo crear la orden.');

    const { error } = await admin.from('vevo_support_orders').insert({
      paypal_order_id: order.id, player_id: playerId, player_name: playerName, tier,
      amount: Number(product.amount), currency: 'USD', status: 'created'
    });
    if (error) throw new Error(`No se pudo registrar la orden: ${error.message}`);
    return new Response(JSON.stringify({ id: order.id }), { status: 200, headers });
  } catch (error) {
    console.error('[paypal-create-order]', error);
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : 'Error al crear el pago.' }), { status: 400, headers });
  }
});
