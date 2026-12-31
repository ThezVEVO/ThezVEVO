-- THEZVEVO SUPPORTERS · Supabase schema + secure fulfillment (manual 30-day purchases)
-- Run this whole file once in Supabase SQL Editor. Never expose service_role / PayPal secret in the browser.
create extension if not exists pgcrypto;

create table if not exists public.vevo_support_orders (
  id uuid primary key default gen_random_uuid(),
  paypal_order_id text unique not null,
  paypal_capture_id text unique,
  player_id uuid not null,
  player_name text not null default 'Jugador VEVO',
  tier text not null check (tier in ('normal','elite','supreme')),
  amount numeric(10,2) not null,
  currency text not null default 'USD' check (currency = 'USD'),
  status text not null default 'created' check (status in ('created','completed','failed')),
  created_at timestamptz not null default now(),
  completed_at timestamptz
);

create table if not exists public.vevo_support_memberships (
  player_id uuid primary key,
  player_name text not null default 'Jugador VEVO',
  tier text not null check (tier in ('normal','elite','supreme')),
  started_at timestamptz not null default now(),
  active_until timestamptz not null,
  last_payment_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.vevo_support_cosmetics (
  player_id uuid not null,
  item_id text not null,
  kind text not null check (kind in ('frame','banner','title','decoration','badge')),
  name text not null,
  rarity text not null default 'rare',
  icon text,
  image text,
  granted_at timestamptz not null default now(),
  primary key (player_id, item_id)
);
-- Keep the schema upgrade-safe if an earlier Supporters draft was installed without banners.
alter table public.vevo_support_cosmetics drop constraint if exists vevo_support_cosmetics_kind_check;
alter table public.vevo_support_cosmetics add constraint vevo_support_cosmetics_kind_check check (kind in ('frame','banner','title','decoration','badge'));

alter table public.vevo_support_orders enable row level security;
alter table public.vevo_support_memberships enable row level security;
alter table public.vevo_support_cosmetics enable row level security;
revoke all on public.vevo_support_orders from anon, authenticated;
revoke all on public.vevo_support_memberships from anon, authenticated;
revoke all on public.vevo_support_cosmetics from anon, authenticated;
grant all on public.vevo_support_orders to service_role;
grant all on public.vevo_support_memberships to service_role;
grant all on public.vevo_support_cosmetics to service_role;

-- Safe read: returns only public membership state and owned cosmetic metadata for one anonymous browser ID.
create or replace function public.vevo_get_support_membership(p_player_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select case when m.player_id is null then jsonb_build_object('tier', null, 'active_until', null, 'started_at', null, 'cosmetics', '[]'::jsonb)
    else jsonb_build_object(
      'tier', m.tier,
      'active_until', m.active_until,
      'started_at', m.started_at,
      'cosmetics', coalesce((
        select jsonb_agg(jsonb_build_object('id',c.item_id,'kind',c.kind,'name',c.name,'rarity',c.rarity,'icon',c.icon,'image',c.image,'source','supporter-store','permanent',true))
        from public.vevo_support_cosmetics c where c.player_id=m.player_id
      ), '[]'::jsonb)
    ) end
  from (select p_player_id as player_id) requested
  left join public.vevo_support_memberships m on m.player_id=requested.player_id;
$$;
revoke all on function public.vevo_get_support_membership(uuid) from public;
grant execute on function public.vevo_get_support_membership(uuid) to anon, authenticated;

-- Only the server-side PayPal capture function can call this function (service_role).
-- It is idempotent: an already completed order does not grant another 30 days.
create or replace function public.vevo_support_complete_order(
  p_paypal_order_id text,
  p_paypal_capture_id text,
  p_captured_amount numeric,
  p_currency text,
  p_cosmetics jsonb
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  o public.vevo_support_orders%rowtype;
  old_m public.vevo_support_memberships%rowtype;
  v_tier text;
  v_start timestamptz;
  v_until timestamptz;
  v_rank integer;
  v_old_rank integer := 0;
  v_item jsonb;
begin
  select * into o from public.vevo_support_orders where paypal_order_id=p_paypal_order_id for update;
  if not found then raise exception 'No existe la orden'; end if;
  if o.status='completed' then
    select * into old_m from public.vevo_support_memberships where player_id=o.player_id;
    return jsonb_build_object('ok',true,'already_completed',true,'tier',old_m.tier,'active_until',old_m.active_until);
  end if;
  if o.status<>'created' then raise exception 'La orden no está pendiente'; end if;
  if p_currency <> 'USD' or o.currency <> p_currency or round(p_captured_amount,2) <> round(o.amount,2) then
    raise exception 'El importe o la moneda no coinciden con la orden';
  end if;

  select * into old_m from public.vevo_support_memberships where player_id=o.player_id for update;
  v_rank := case o.tier when 'normal' then 1 when 'elite' then 2 else 3 end;
  if found and old_m.active_until > now() then
    v_old_rank := case old_m.tier when 'normal' then 1 when 'elite' then 2 else 3 end;
  end if;
  if v_old_rank > v_rank then
    raise exception 'Ya hay una membresía superior activa; no se permite extenderla comprando un nivel inferior';
  end if;
  v_tier := o.tier;
  v_start := greatest(now(), coalesce(old_m.active_until, now()));
  v_until := v_start + interval '30 days';

  insert into public.vevo_support_memberships(player_id,player_name,tier,started_at,active_until,last_payment_at,updated_at)
  values(o.player_id,o.player_name,v_tier,now(),v_until,now(),now())
  on conflict(player_id) do update set player_name=excluded.player_name,tier=excluded.tier,active_until=excluded.active_until,last_payment_at=now(),updated_at=now();

  if jsonb_typeof(p_cosmetics)='array' then
    for v_item in select * from jsonb_array_elements(p_cosmetics) loop
      insert into public.vevo_support_cosmetics(player_id,item_id,kind,name,rarity,icon,image)
      values(o.player_id,v_item->>'id',v_item->>'kind',v_item->>'name',coalesce(v_item->>'rarity','rare'),v_item->>'icon',v_item->>'image')
      on conflict(player_id,item_id) do nothing;
    end loop;
  end if;

  update public.vevo_support_orders set status='completed',paypal_capture_id=p_paypal_capture_id,completed_at=now() where id=o.id;
  return jsonb_build_object('ok',true,'tier',v_tier,'active_until',v_until,'started_at',now());
end;
$$;
revoke all on function public.vevo_support_complete_order(text,text,numeric,text,jsonb) from public, anon, authenticated;
grant execute on function public.vevo_support_complete_order(text,text,numeric,text,jsonb) to service_role;

comment on table public.vevo_support_orders is 'PayPal orders, written only by server-side Edge Functions.';
comment on table public.vevo_support_memberships is 'Manual one-time 30-day ThezVEVO Supporter membership state.';
comment on table public.vevo_support_cosmetics is 'Permanent, non-tradeable supporter cosmetics.';
