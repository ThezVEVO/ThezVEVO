import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = (origin: string) => ({
  'Access-Control-Allow-Origin': Deno.env.get('ALLOWED_ORIGIN') || origin || '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Content-Type': 'application/json'
});
const TIERS: Record<string, { name: string; amount: string; items: any[] }> = {
  normal: { name: 'Normal', amount: '2.99', items: [
    {id:'supporter-normal-badge',kind:'badge',name:'Apoyo Normal',rarity:'rare',icon:'✦',image:'supporter-normal.svg'},
    {id:'supporter-normal-frame',kind:'frame',name:'Marco: Señal de Apoyo',rarity:'rare',icon:'◉'},
    {id:'supporter-normal-title',kind:'title',name:'Aliado de la Cueva',rarity:'rare',icon:'✦'},
    {id:'supporter-normal-core',kind:'decoration',name:'Núcleo de Apoyo',rarity:'rare',icon:'◈'}
  ]},
  elite: { name: 'Élite', amount: '5.99', items: [
    {id:'supporter-normal-badge',kind:'badge',name:'Apoyo Normal',rarity:'rare',icon:'✦',image:'supporter-normal.svg'},
    {id:'supporter-normal-frame',kind:'frame',name:'Marco: Señal de Apoyo',rarity:'rare',icon:'◉'},
    {id:'supporter-normal-title',kind:'title',name:'Aliado de la Cueva',rarity:'rare',icon:'✦'},
    {id:'supporter-normal-core',kind:'decoration',name:'Núcleo de Apoyo',rarity:'rare',icon:'◈'},
    {id:'supporter-elite-badge',kind:'badge',name:'Apoyo Élite',rarity:'epic',icon:'✧',image:'supporter-elite.svg'},
    {id:'supporter-elite-frame',kind:'frame',name:'Marco: Prisma Violeta',rarity:'epic',icon:'◇'},
    {id:'supporter-elite-title',kind:'title',name:'Mecenas Élite',rarity:'epic',icon:'♛'},
    {id:'supporter-elite-core',kind:'decoration',name:'Aura Prisma',rarity:'epic',icon:'✧'}
  ]},
  supreme: { name: 'Suprema', amount: '9.99', items: [
    {id:'supporter-normal-badge',kind:'badge',name:'Apoyo Normal',rarity:'rare',icon:'✦',image:'supporter-normal.svg'},
    {id:'supporter-normal-frame',kind:'frame',name:'Marco: Señal de Apoyo',rarity:'rare',icon:'◉'},
    {id:'supporter-normal-title',kind:'title',name:'Aliado de la Cueva',rarity:'rare',icon:'✦'},
    {id:'supporter-normal-core',kind:'decoration',name:'Núcleo de Apoyo',rarity:'rare',icon:'◈'},
    {id:'supporter-elite-badge',kind:'badge',name:'Apoyo Élite',rarity:'epic',icon:'✧',image:'supporter-elite.svg'},
    {id:'supporter-elite-frame',kind:'frame',name:'Marco: Prisma Violeta',rarity:'epic',icon:'◇'},
    {id:'supporter-elite-title',kind:'title',name:'Mecenas Élite',rarity:'epic',icon:'♛'},
    {id:'supporter-elite-core',kind:'decoration',name:'Aura Prisma',rarity:'epic',icon:'✧'},
    {id:'supporter-supreme-badge',kind:'badge',name:'Apoyo Supremo',rarity:'legendary',icon:'✹',image:'supporter-supreme.svg'},
    {id:'supporter-supreme-frame',kind:'frame',name:'Marco: Corona del Eclipse',rarity:'legendary',icon:'☼'},
    {id:'supporter-supreme-title',kind:'title',name:'Leyenda Suprema',rarity:'legendary',icon:'♛'},
    {id:'supporter-supreme-core',kind:'decoration',name:'Aura de Eclipse',rarity:'legendary',icon:'☼'},
    {id:'supporter-supreme-banner',kind:'banner',name:'Fondo: Eclipse Dorado',rarity:'legendary',icon:'✥'}
  ]}
};
async function paypalToken(base: string, client: string, secret: string) {
  const r = await fetch(`${base}/v1/oauth2/token`, { method: 'POST', headers: { Authorization: `Basic ${btoa(`${client}:${secret}`)}`, 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'grant_type=client_credentials' });
  const d = await r.json(); if (!r.ok || !d.access_token) throw new Error('PayPal no autorizó las credenciales del servidor.'); return d.access_token as string;
}
Deno.serve(async (req) => {
  const headers = corsHeaders(req.headers.get('origin') || '*');
  if (req.method === 'OPTIONS') return new Response('ok', { headers });
  if (req.method !== 'POST') return new Response(JSON.stringify({ error: 'Método no permitido.' }), { status: 405, headers });
  try {
    const { orderID } = await req.json();
    if (typeof orderID !== 'string' || orderID.length < 8 || orderID.length > 80) return new Response(JSON.stringify({ error: 'Orden inválida.' }), { status: 400, headers });
    const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    const { data: orderRow, error: rowError } = await admin.from('vevo_support_orders').select('*').eq('paypal_order_id', orderID).single();
    if (rowError || !orderRow) return new Response(JSON.stringify({ error: 'No encontramos la orden.' }), { status: 404, headers });
    if (orderRow.status === 'completed') return new Response(JSON.stringify({ ok: true, alreadyCompleted: true }), { status: 200, headers });
    const product = TIERS[orderRow.tier];
    if (!product || Number(orderRow.amount).toFixed(2) !== product.amount || orderRow.currency !== 'USD') throw new Error('La orden no coincide con el catálogo del servidor.');
    const { data: membership, error: membershipError } = await admin.from('vevo_support_memberships').select('tier,active_until').eq('player_id', orderRow.player_id).maybeSingle();
    if (membershipError) throw new Error(`No se pudo validar la membresía actual: ${membershipError.message}`);
    const rank: Record<string, number> = { normal: 1, elite: 2, supreme: 3 };
    if (membership && new Date(membership.active_until).getTime() > Date.now() && rank[membership.tier] > rank[orderRow.tier]) throw new Error('Tenés una membresía superior activa. No se te cobrará este nivel inferior.');
    const client = Deno.env.get('PAYPAL_CLIENT_ID') || '', secret = Deno.env.get('PAYPAL_CLIENT_SECRET') || '';
    const base = (Deno.env.get('PAYPAL_MODE') || 'sandbox').toLowerCase() === 'live' ? 'https://api-m.paypal.com' : 'https://api-m.sandbox.paypal.com';
    if (!client || !secret) throw new Error('PayPal todavía no está configurado.');
    const token = await paypalToken(base, client, secret);
    const response = await fetch(`${base}/v2/checkout/orders/${encodeURIComponent(orderID)}/capture`, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', Prefer: 'return=representation' }, body: '{}' });
    let captured = await response.json();
    if (!response.ok) {
      // Idempotency fallback: if PayPal already captured it, retrieve and validate the existing capture.
      const check = await fetch(`${base}/v2/checkout/orders/${encodeURIComponent(orderID)}`, { headers: { Authorization: `Bearer ${token}` } });
      const orderCheck = await check.json();
      if (!check.ok || orderCheck.status !== 'COMPLETED') throw new Error(captured.message || 'PayPal no pudo confirmar el pago.');
      captured = orderCheck;
    }
    if (captured.status !== 'COMPLETED') throw new Error('PayPal todavía no marcó el pago como completado.');
    const purchase = captured.purchase_units?.[0];
    const capture = purchase?.payments?.captures?.[0];
    const amount = capture?.amount || purchase?.amount;
    const captureId = capture?.id || `ORDER-${orderID}`;
    if (amount?.currency_code !== 'USD' || Number(amount.value).toFixed(2) !== product.amount) throw new Error('El importe capturado no coincide con el precio de ThezVEVO.');

    const { data: fulfillment, error: fulfillError } = await admin.rpc('vevo_support_complete_order', {
      p_paypal_order_id: orderID,
      p_paypal_capture_id: captureId,
      p_captured_amount: Number(amount.value),
      p_currency: amount.currency_code,
      p_cosmetics: product.items
    });
    if (fulfillError) throw new Error(`Pago confirmado, pero no se pudo activar la recompensa: ${fulfillError.message}. Contactá a ThezVEVO con la orden ${orderID}.`);
    return new Response(JSON.stringify({ ok: true, fulfillment }), { status: 200, headers });
  } catch (error) {
    console.error('[paypal-capture-order]', error);
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : 'No se pudo confirmar el pago.' }), { status: 400, headers });
  }
});
