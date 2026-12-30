-- THEZVEVO · Ranking global sin inicio de sesión.
-- Ejecutar completo una sola vez en Supabase > SQL Editor.
-- Solo se otorga EXECUTE sobre estas funciones al rol anon; la tabla queda cerrada.

create table if not exists public.vevo_arcade_scores (
  game text not null check (game in ('overall', 'crossy', 'flappy', 'blackjack', 'mines')),
  player_id uuid not null,
  player_name text not null,
  best_score bigint not null check (best_score >= 0),
  updated_at timestamptz not null default now(),
  primary key (game, player_id)
);

alter table public.vevo_arcade_scores enable row level security;
revoke all on table public.vevo_arcade_scores from public, anon, authenticated;
grant usage on schema public to anon;

create or replace function public.vevo_submit_arcade_score(
  p_player_id uuid,
  p_player_name text,
  p_game text,
  p_score integer
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  clean_name text;
  max_allowed integer;
begin
  if p_player_id is null or p_game is null or p_score is null then
    raise exception 'Faltan datos del puntaje';
  end if;

  if p_game not in ('overall', 'crossy', 'flappy', 'blackjack', 'mines') then
    raise exception 'Categoría de ranking inválida';
  end if;

  max_allowed := case p_game
    when 'overall' then 100000000
    when 'crossy' then 10000
    when 'flappy' then 10000
    when 'blackjack' then 100000
    when 'mines' then 100000
    else 0
  end;
  if p_score < 1 or p_score > max_allowed then
    raise exception 'Puntaje fuera del rango permitido';
  end if;

  clean_name := left(regexp_replace(trim(coalesce(p_player_name, '')), '[[:cntrl:]]', '', 'g'), 24);
  if clean_name = '' then clean_name := 'Jugador VEVO'; end if;

  insert into public.vevo_arcade_scores as current_score
    (game, player_id, player_name, best_score, updated_at)
  values
    (p_game, p_player_id, clean_name, p_score, now())
  on conflict (game, player_id) do update
    set player_name = excluded.player_name,
        best_score = greatest(current_score.best_score, excluded.best_score),
        updated_at = case
          when excluded.best_score > current_score.best_score then now()
          else current_score.updated_at
        end;

  return jsonb_build_object('ok', true);
end;
$$;

create or replace function public.vevo_get_arcade_ranking(
  p_game text,
  p_limit integer default 10
)
returns table (
  rank_position bigint,
  player_name text,
  best_score bigint,
  updated_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    row_number() over (order by scores.best_score desc, scores.updated_at asc) as rank_position,
    scores.player_name,
    scores.best_score,
    scores.updated_at
  from public.vevo_arcade_scores as scores
  where scores.game = p_game
    and p_game in ('overall', 'crossy', 'flappy', 'blackjack', 'mines')
  order by scores.best_score desc, scores.updated_at asc
  limit least(greatest(coalesce(p_limit, 10), 1), 20);
$$;

revoke all on function public.vevo_submit_arcade_score(uuid, text, text, integer) from public;
revoke all on function public.vevo_get_arcade_ranking(text, integer) from public;
grant execute on function public.vevo_submit_arcade_score(uuid, text, text, integer) to anon;
grant execute on function public.vevo_get_arcade_ranking(text, integer) to anon;

-- Refresca el esquema de la API REST para que las funciones RPC estén disponibles.
notify pgrst, 'reload schema';
