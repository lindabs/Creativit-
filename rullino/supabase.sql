-- ============================================================
--  IL RULLINO DI LINDA — setup Supabase
--  Incolla tutto in Supabase → SQL Editor → Run
-- ============================================================

-- 0) CODICE DI REGIA (lo usa solo Linda per sviluppare il rullino e scegliere il podio)
--    ⚠️ Cambialo con una parola tua prima di eseguire!
create table if not exists public.secret (
  id int primary key default 1 check (id = 1),
  codice text not null
);
alter table public.secret enable row level security;   -- nessuna policy: illeggibile dagli ospiti
insert into public.secret (id, codice) values (1, 'CAMBIAMI-alloro2026')
on conflict (id) do update set codice = excluded.codice;

-- 1) SVILUPPO DI RISERVA: se Linda si dimentica di premere il pulsante,
--    il rullino si sviluppa comunque a questa ora. (Deve coincidere con SVILUPPO in config.js)
create or replace function public.reveal_at()
returns timestamptz language sql immutable
as $$ select '2026-12-06 00:00:00+01'::timestamptz $$;

-- 2) STATO DELLA FESTA (sviluppato sì/no + podio)
create table if not exists public.settings (
  id int primary key default 1 check (id = 1),
  revealed boolean not null default false,
  podio jsonb not null default '{}'::jsonb
);
insert into public.settings (id) values (1) on conflict (id) do nothing;
alter table public.settings enable row level security;
drop policy if exists "tutti leggono lo stato" on public.settings;
create policy "tutti leggono lo stato" on public.settings
  for select to anon, authenticated using (true);

create or replace function public.is_revealed()
returns boolean language sql stable security definer set search_path = public
as $$ select coalesce((select revealed from settings where id = 1), false) or now() >= reveal_at() $$;

-- Linda sviluppa il rullino (stato=false per tornare indietro durante i test)
create or replace function public.sviluppa(codice text, stato boolean default true)
returns boolean language plpgsql security definer set search_path = public
as $$
begin
  if codice is distinct from (select s.codice from secret s where id = 1) then return false; end if;
  update settings set revealed = stato where id = 1;
  return true;
end $$;

-- Linda assegna un posto del podio ('1','2','3'); foto null = toglie
create or replace function public.premia(codice text, posizione text, foto uuid)
returns boolean language plpgsql security definer set search_path = public
as $$
begin
  if codice is distinct from (select s.codice from secret s where id = 1) then return false; end if;
  if posizione not in ('1','2','3') then return false; end if;
  if foto is null then
    update settings set podio = podio - posizione where id = 1;
  else
    update settings
       set podio = coalesce((select jsonb_object_agg(key, value) from jsonb_each(podio)
                             where value <> to_jsonb(foto::text)), '{}'::jsonb)
                   || jsonb_build_object(posizione, foto::text)
     where id = 1;
  end if;
  return true;
end $$;

grant execute on function public.is_revealed() to anon, authenticated;
grant execute on function public.sviluppa(text, boolean) to anon, authenticated;
grant execute on function public.premia(text, text, uuid) to anon, authenticated;

-- 3) TABELLA DELLE FOTO
create table if not exists public.photos (
  id          uuid primary key default gen_random_uuid(),
  created_at  timestamptz not null default now(),
  guest_name  text not null check (char_length(guest_name) between 1 and 40),
  device_id   text not null check (char_length(device_id) <= 64),
  mission     text check (char_length(mission) <= 200),
  path        text not null check (char_length(path) <= 200)
);
alter table public.photos enable row level security;

-- Prima dello sviluppo: si può solo AGGIUNGERE (nessuno vede le foto degli altri)
drop policy if exists "carica prima dello sviluppo" on public.photos;
create policy "carica prima dello sviluppo" on public.photos
  for insert to anon, authenticated with check (not public.is_revealed());

-- Dopo lo sviluppo: tutti VEDONO il rullino
drop policy if exists "guarda dopo lo sviluppo" on public.photos;
create policy "guarda dopo lo sviluppo" on public.photos
  for select to anon, authenticated using (public.is_revealed());

-- 4) BUCKET PRIVATO PER I FILE (max 10 MB, solo JPEG)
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
--    update public.settings set revealed = false, podio = '{}' where id = 1;
--    delete from public.photos;
--  e svuota il bucket "rullino" da Storage nella dashboard.
-- ============================================================
