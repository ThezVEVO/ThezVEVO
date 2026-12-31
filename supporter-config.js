/* THEZVEVO · Configuración pública de la tienda de apoyo.
   Solo el Client ID público de PayPal va aquí. NUNCA coloques Client Secret ni service_role.
   Los precios se cobran en USD; PayPal puede mostrar alternativas según país y método disponible.
*/
window.VEVO_SUPPORT_CONFIG = {
  supabaseUrl: 'https://jurxeklidwjgoybdhhzg.supabase.co',
  publishableKey: 'sb_publishable_H43GrgmDClJirdhq1914qw_TYlfTEWW',
 paypal: {
    clientId: 'BAAESEY5jbywu3wvGBmmARr2uidl4Xv8NOIzoZzDmcZJXegiHYj5LvxrwZU_NuO-1_kj_1swzWPmTm2l6g',
    environment: 'live',
    currency: 'USD',
    tiers: {
      normal:  { name: 'Normal',  price: '2.99', durationDays: 30 },
      elite:   { name: 'Élite',   price: '5.99', durationDays: 30 },
      supreme: { name: 'Suprema', price: '9.99', durationDays: 30 }
    }
  },
  ads: {
    enabled: false,
    provider: 'adsense',
    adsensePublisherId: '', // ca-pub-XXXXXXXXXXXXXXXX
    bannerSlotId: '',
    googleAdManagerUnitPath: '', // /network-code/thezvevo/rewarded
    rewardedEnabled: false, // Mantener apagado hasta que los fragmentos se validen en Supabase (no solo en localStorage).
    rewardedFragments: 10
  }
};
