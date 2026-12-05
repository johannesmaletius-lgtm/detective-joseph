-- Detective Joseph: Konten (Name + Passwort), Spielstand, Spielzeit je Wagen.
-- Eingespielt am 01.12.2026 als Migration „detective_joseph_accounts“ im Supabase-Projekt pigismkfbvqqagltmxng
-- (dasselbe Projekt wie eine andere App – deshalb liegt alles in einem eigenen Schema, und von außen
-- gibt es nur die Funktionen public.dj_*). Diese Datei ist die Kopie zum Nachlesen; nicht noch einmal ausführen.
--
-- Nützlich in der Supabase-SQL-Konsole:
--   Alle Zeiten:      select p.name, t.door, t.seconds, t.finished_at from detective_joseph.times t join detective_joseph.players p on p.id = t.player_id order by t.door, t.seconds;
--   Passwort neu:     update detective_joseph.players set pw_hash = extensions.crypt('neues-passwort', extensions.gen_salt('bf')) where name_key = 'anna';
--   Spieler löschen:  delete from detective_joseph.players where name_key = 'testname';   (Zeiten und Sitzungen gehen mit)
--   Spielstand + Zeiten zurücksetzen, Konto bleibt (z. B. Hannes):
--                     delete from detective_joseph.times where player_id = (select id from detective_joseph.players where name_key = 'hannes');
--                     update detective_joseph.players set save = '{"done":{}}'::jsonb where name_key = 'hannes';

create schema if not exists detective_joseph;
revoke all on schema detective_joseph from public, anon, authenticated;

create table detective_joseph.players (
  id bigint generated always as identity primary key,
  name text not null,
  name_key text not null unique,
  pw_hash text not null,
  save jsonb not null default '{"done":{}}'::jsonb,
  created_at timestamptz not null default now(),
  last_seen timestamptz not null default now()
);

create table detective_joseph.sessions (
  token_hash text primary key,
  player_id bigint not null references detective_joseph.players(id) on delete cascade,
  created_at timestamptz not null default now()
);
create index on detective_joseph.sessions (player_id);

create table detective_joseph.times (
  player_id bigint not null references detective_joseph.players(id) on delete cascade,
  door smallint not null check (door between 1 and 24),
  seconds integer not null default 0,
  finished_at timestamptz,
  primary key (player_id, door)
);

alter table detective_joseph.players enable row level security;
alter table detective_joseph.sessions enable row level security;
alter table detective_joseph.times enable row level security;

-- interne Hilfen ----------------------------------------------------------------------------
create or replace function detective_joseph.token_hash(p_token text) returns text
language sql immutable set search_path = '' as $$
  select encode(extensions.digest(coalesce(p_token, ''), 'sha256'), 'hex')
$$;

create or replace function detective_joseph.player_for(p_token text) returns bigint
language plpgsql set search_path = '' as $$
declare v_id bigint;
begin
  select player_id into v_id from detective_joseph.sessions where token_hash = detective_joseph.token_hash(p_token);
  if v_id is null then raise exception 'not_logged_in'; end if;
  update detective_joseph.players set last_seen = now() where id = v_id;
  return v_id;
end $$;

create or replace function detective_joseph.new_session(p_player bigint) returns text
language plpgsql set search_path = '' as $$
declare v_token text := encode(extensions.gen_random_bytes(24), 'hex');
begin
  insert into detective_joseph.sessions (token_hash, player_id) values (detective_joseph.token_hash(v_token), p_player);
  return v_token;
end $$;

create or replace function detective_joseph.ranking(p_player bigint, p_door int) returns jsonb
language sql stable set search_path = '' as $$
  with ranked as (
    select p.name, t.seconds, t.player_id = p_player as me,
           rank() over (order by t.seconds, t.finished_at) as place
    from detective_joseph.times t join detective_joseph.players p on p.id = t.player_id
    where t.door = p_door and t.finished_at is not null
  )
  select jsonb_build_object(
    'door', p_door,
    'total', (select count(*) from ranked),
    'place', (select place from ranked where me),
    'seconds', (select seconds from ranked where me),
    'entries', coalesce((select jsonb_agg(jsonb_build_object('name', name, 'seconds', seconds, 'place', place, 'me', me) order by place, name) from ranked), '[]'::jsonb)
  )
$$;

-- öffentliche Funktionen (vom Spiel aufgerufen, src/online/) ----------------------------
create or replace function public.dj_register(p_name text, p_password text, p_save jsonb default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_name text := btrim(coalesce(p_name, '')); v_id bigint;
begin
  if char_length(v_name) < 2 or char_length(v_name) > 20 then raise exception 'name_length'; end if;
  if char_length(coalesce(p_password, '')) < 4 or char_length(p_password) > 72 then raise exception 'password_length'; end if;
  if p_save is not null and (jsonb_typeof(p_save) <> 'object' or pg_column_size(p_save) > 200000) then p_save := null; end if;
  begin
    insert into detective_joseph.players (name, name_key, pw_hash, save)
    values (v_name, lower(v_name), extensions.crypt(p_password, extensions.gen_salt('bf')), coalesce(p_save, '{"done":{}}'::jsonb))
    returning id into v_id;
  exception when unique_violation then raise exception 'name_taken';
  end;
  return jsonb_build_object('token', detective_joseph.new_session(v_id), 'name', v_name,
    'save', (select save from detective_joseph.players where id = v_id));
end $$;

create or replace function public.dj_login(p_name text, p_password text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v detective_joseph.players;
begin
  select * into v from detective_joseph.players where name_key = lower(btrim(coalesce(p_name, '')));
  if v.id is null or v.pw_hash <> extensions.crypt(coalesce(p_password, ''), v.pw_hash) then
    perform pg_sleep(0.6);
    raise exception 'wrong_login';
  end if;
  update detective_joseph.players set last_seen = now() where id = v.id;
  return jsonb_build_object('token', detective_joseph.new_session(v.id), 'name', v.name, 'save', v.save);
end $$;

create or replace function public.dj_resume(p_token text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_id bigint := detective_joseph.player_for(p_token);
begin
  return (select jsonb_build_object('name', name, 'save', save) from detective_joseph.players where id = v_id);
end $$;

create or replace function public.dj_logout(p_token text) returns void
language sql security definer set search_path = '' as $$
  delete from detective_joseph.sessions where token_hash = detective_joseph.token_hash(p_token)
$$;

create or replace function public.dj_save(p_token text, p_save jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare v_id bigint := detective_joseph.player_for(p_token);
begin
  if p_save is null or jsonb_typeof(p_save) <> 'object' or pg_column_size(p_save) > 200000 then raise exception 'bad_save'; end if;
  update detective_joseph.players set save = p_save where id = v_id;
end $$;

-- Spielzeit nachtragen (nur solange der Wagen noch nie geschafft wurde: der erste Durchgang zählt)
create or replace function public.dj_add_time(p_token text, p_door int, p_seconds int) returns void
language plpgsql security definer set search_path = '' as $$
declare v_id bigint := detective_joseph.player_for(p_token); v_add int := least(greatest(coalesce(p_seconds, 0), 0), 900);
begin
  if p_door not between 1 and 24 or v_add = 0 then return; end if;
  insert into detective_joseph.times (player_id, door, seconds) values (v_id, p_door, v_add)
  on conflict (player_id, door) do update set seconds = detective_joseph.times.seconds + excluded.seconds
    where detective_joseph.times.finished_at is null;
end $$;

-- Wagen geschafft: letzte Sekunden nachtragen, beim ersten Mal die Zeit festschreiben, Rangliste zurückgeben
create or replace function public.dj_finish(p_token text, p_door int, p_seconds int) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_id bigint := detective_joseph.player_for(p_token); v_add int := least(greatest(coalesce(p_seconds, 0), 0), 900);
begin
  if p_door not between 1 and 24 then raise exception 'bad_door'; end if;
  insert into detective_joseph.times (player_id, door, seconds, finished_at) values (v_id, p_door, greatest(v_add, 1), now())
  on conflict (player_id, door) do update
    set seconds = greatest(detective_joseph.times.seconds + excluded.seconds, 1), finished_at = now()
    where detective_joseph.times.finished_at is null;
  return detective_joseph.ranking(v_id, p_door);
end $$;

create or replace function public.dj_ranking(p_token text, p_door int) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_id bigint := detective_joseph.player_for(p_token);
begin
  return detective_joseph.ranking(v_id, p_door);
end $$;

-- Bestenliste: alle Spieler mit ihren gewerteten Zeiten je Wagen
create or replace function public.dj_overview(p_token text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_id bigint := detective_joseph.player_for(p_token);
begin
  return coalesce((
    select jsonb_agg(jsonb_build_object('name', p.name, 'me', p.id = v_id,
      'times', coalesce((select jsonb_object_agg(t.door::text, t.seconds) from detective_joseph.times t
                         where t.player_id = p.id and t.finished_at is not null), '{}'::jsonb))
      order by p.name_key)
    from detective_joseph.players p
  ), '[]'::jsonb);
end $$;

revoke all on function detective_joseph.token_hash(text), detective_joseph.player_for(text), detective_joseph.new_session(bigint), detective_joseph.ranking(bigint, int) from public, anon, authenticated;
revoke all on function public.dj_register(text, text, jsonb), public.dj_login(text, text), public.dj_resume(text), public.dj_logout(text),
  public.dj_save(text, jsonb), public.dj_add_time(text, int, int), public.dj_finish(text, int, int), public.dj_ranking(text, int), public.dj_overview(text) from public;
grant execute on function public.dj_register(text, text, jsonb), public.dj_login(text, text), public.dj_resume(text), public.dj_logout(text),
  public.dj_save(text, jsonb), public.dj_add_time(text, int, int), public.dj_finish(text, int, int), public.dj_ranking(text, int), public.dj_overview(text) to anon, authenticated;
