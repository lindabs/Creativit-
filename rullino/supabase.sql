-- ============================================================
--  IL RULLINO DI LINDA — setup Supabase
--  Incolla tutto in Supabase → SQL Editor → Run
--  (si può rieseguire: non cancella le foto già caricate)
-- ============================================================

-- 0) CODICE DI REGIA (lo usa solo Linda per sviluppare il rullino, scegliere il podio e leggere le dediche)
--    ⚠️ Cambialo con una parola tua prima di eseguire!
create table if not exists public.secret (
  id int primary key default 1 check (id = 1),
  codice text not null
);
alter table public.secret enable row level security;   -- nessuna policy: illeggibile dagli ospiti
insert into public.secret (id, codice) values (1, 'CAMBIAMI-alloro2026')
on conflict (id) do update set codice = excluded.codice;

-- Funzioni della versione precedente, sostituite più sotto
drop function if exists public.premia(text, text, uuid);
drop function if exists public.sviluppa(text, boolean);

-- 1) SVILUPPO DI RISERVA: se Linda si dimentica di premere il pulsante,
--    il rullino si sviluppa comunque a questa ora: mezzanotte dopo la festa del 4 dicembre.
--    (Deve coincidere con SVILUPPO in config.js)
create or replace function public.reveal_at()
returns timestamptz language sql immutable
as $$ select '2026-12-05 00:00:00+01'::timestamptz $$;

-- 2) STATO DELLA FESTA: quando si sviluppa (revealed_at, fissato dal pulsante di regia) + podio pubblicato
create table if not exists public.settings (
  id int primary key default 1 check (id = 1),
  podio jsonb not null default '{}'::jsonb
);
alter table public.settings add column if not exists revealed_at timestamptz;
alter table public.settings drop column if exists revealed;
insert into public.settings (id) values (1) on conflict (id) do nothing;
alter table public.settings enable row level security;   -- si legge solo tramite la funzione stato()
drop policy if exists "tutti leggono lo stato" on public.settings;

-- Il momento dello sviluppo: il primo fra il pulsante di Linda e l'ora di riserva
create or replace function public.reveal_time()
returns timestamptz language sql stable security definer set search_path = public
as $$ select least((select revealed_at from settings where id = 1), reveal_at()) $$;

create or replace function public.is_revealed()
returns boolean language sql stable security definer set search_path = public
as $$ select now() >= reveal_time() $$;

-- Quello che i telefoni chiedono ogni 10 secondi: ora del server (per sincronizzare il countdown),
-- momento dello sviluppo e podio pubblicato
create or replace function public.stato()
returns jsonb language sql stable security definer set search_path = public
as $$ select jsonb_build_object(
  'now', now(),
  'reveal', reveal_time(),
  'podio', coalesce((select podio from settings where id = 1), '{}'::jsonb)
) $$;

-- Linda preme "Sviluppa": parte un countdown di N secondi uguale per tutti.
-- stato=false annulla (solo per i test)
create or replace function public.sviluppa(codice text, stato boolean default true, secondi int default 30)
returns boolean language plpgsql security definer set search_path = public
as $$
begin
  if codice is distinct from (select s.codice from secret s where id = 1) then return false; end if;
  if stato then
    update settings
       set revealed_at = least(revealed_at, now() + make_interval(secs => greatest(0, least(coalesce(secondi, 30), 120))))
     where id = 1;
  else
    update settings set revealed_at = null where id = 1;
  end if;
  return true;
end $$;

-- 3) TABELLA DELLE FOTO
create table if not exists public.photos (
  id          uuid primary key default gen_random_uuid(),
  created_at  timestamptz not null default now(),
  guest_name  text not null check (char_length(guest_name) between 1 and 40),
  device_id   text not null check (char_length(device_id) <= 64),
  mission     text check (char_length(mission) <= 200),
  path        text not null check (char_length(path) <= 200)
);
alter table public.photos add column if not exists thumb text check (char_length(thumb) <= 200);
alter table public.photos add column if not exists golden boolean not null default false;
alter table public.photos add column if not exists candidata boolean not null default false;
-- da quale rullino della giornata arriva la foto ("proclamazione", "festa", come in config.js)
alter table public.photos add column if not exists rullino text check (char_length(rullino) <= 40);
create index if not exists photos_device on public.photos (device_id);
alter table public.photos enable row level security;

-- Prima dello sviluppo: si può solo AGGIUNGERE (nessuno vede le foto degli altri)
drop policy if exists "carica prima dello sviluppo" on public.photos;
create policy "carica prima dello sviluppo" on public.photos
  for insert to anon, authenticated with check (not public.is_revealed() and candidata = false);

-- Dopo lo sviluppo: tutti VEDONO il rullino
drop policy if exists "guarda dopo lo sviluppo" on public.photos;
create policy "guarda dopo lo sviluppo" on public.photos
  for select to anon, authenticated using (public.is_revealed());

-- ⭐ Ogni ospite candida al premio UNA sola delle sue foto (foto null = toglie la candidatura).
-- Serve conoscere sia il device_id sia l'id della foto, che prima dello sviluppo ha solo chi l'ha scattata.
create or replace function public.candida(dispositivo text, foto uuid)
returns boolean language plpgsql security definer set search_path = public
as $$
begin
  if is_revealed() then return false; end if;
  if foto is not null and not exists (select 1 from photos where id = foto and device_id = dispositivo) then
    return false;
  end if;
  update photos set candidata = (id is not distinct from foto)
   where device_id = dispositivo and candidata <> (id is not distinct from foto);
  return true;
end $$;

-- 🏆 Linda pubblica il podio tutto insieme: {"1": "<id foto>", "2": "...", "3": "..."}
create or replace function public.imposta_podio(codice text, scelta jsonb)
returns boolean language plpgsql security definer set search_path = public
as $$
declare k text; v text;
begin
  if codice is distinct from (select s.codice from secret s where id = 1) then return false; end if;
  if jsonb_typeof(scelta) <> 'object' then return false; end if;
  for k, v in select key, value #>> '{}' from jsonb_each(scelta) loop
    if k not in ('1','2','3') then return false; end if;
    if not exists (select 1 from photos where id::text = v) then return false; end if;
  end loop;
  if (select count(distinct value) from jsonb_each(scelta)) <> (select count(*) from jsonb_each(scelta)) then
    return false;
  end if;
  update settings set podio = scelta where id = 1;
  return true;
end $$;

-- 4) 💌 DEDICHE PER LINDA: una per ospite, si può riscrivere fino allo sviluppo.
--    Non hanno policy: si scrivono e si leggono solo con le funzioni qui sotto.
create table if not exists public.dediche (
  device_id   text primary key check (char_length(device_id) <= 64),
  guest_name  text not null check (char_length(guest_name) between 1 and 40),
  testo       text not null check (char_length(testo) between 1 and 1000),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
alter table public.dediche enable row level security;

create or replace function public.scrivi_dedica(dispositivo text, nome text, messaggio text)
returns boolean language plpgsql security definer set search_path = public
as $$
begin
  if is_revealed() then return false; end if;
  if coalesce(btrim(messaggio), '') = '' then
    delete from dediche where device_id = dispositivo;
    return true;
  end if;
  insert into dediche (device_id, guest_name, testo)
  values (left(dispositivo, 64), left(nome, 40), left(messaggio, 1000))
  on conflict (device_id) do update
    set guest_name = excluded.guest_name, testo = excluded.testo, updated_at = now();
  return true;
end $$;

-- Le dediche le legge solo Linda (con il codice di regia), e solo dopo lo sviluppo
create or replace function public.leggi_dediche(codice text)
returns table (guest_name text, testo text, created_at timestamptz)
language plpgsql security definer set search_path = public
as $$
begin
  if codice is distinct from (select s.codice from secret s where id = 1) then return; end if;
  if not is_revealed() then return; end if;
  return query select d.guest_name, d.testo, d.created_at from dediche d order by d.created_at;
end $$;

revoke all on function public.reveal_time(), public.is_revealed(), public.stato(),
  public.sviluppa(text, boolean, int), public.candida(text, uuid), public.imposta_podio(text, jsonb),
  public.scrivi_dedica(text, text, text), public.leggi_dediche(text) from public;
grant execute on function public.reveal_time(), public.is_revealed(), public.stato(),
  public.sviluppa(text, boolean, int), public.candida(text, uuid), public.imposta_podio(text, jsonb),
  public.scrivi_dedica(text, text, text), public.leggi_dediche(text) to anon, authenticated;

-- 5) BUCKET PRIVATO PER I FILE (max 10 MB, solo JPEG). Contiene le foto e le miniature (…-t.jpg)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('rullino', 'rullino', false, 10485760, array['image/jpeg'])
on conflict (id) do nothing;

drop policy if exists "rullino carica prima" on storage.objects;
create policy "rullino carica prima" on storage.objects
  for insert to anon, authenticated
  with check (bucket_id = 'rullino' and not public.is_revealed());

drop policy if exists "rullino guarda dopo" on storage.objects;
create policy "rullino guarda dopo" on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'rullino' and public.is_revealed());

-- ============================================================
--  DOPO I TEST, per ripartire da zero:
--    update public.settings set revealed_at = null, podio = '{}' where id = 1;
--    delete from public.photos;
--    delete from public.dediche;
--  e svuota il bucket "rullino" da Storage nella dashboard.
-- ============================================================
