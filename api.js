-- ============================================================
--  DEHMAUNE LYSTE — structure de la base de données (Supabase)
--
--  Comment l'utiliser : Supabase → SQL Editor → New query →
--  colle TOUT ce fichier → Run.
--
--  Ce script peut être relancé sans risque : il ne supprime aucune
--  donnée (profils, demandes, bonus) et remplace seulement les règles.
--
--  Principe : la sécurité est gérée ICI, dans la base (« RLS »),
--  pas dans le site. Même quelqu'un qui modifie le code du site
--  ne peut pas dépasser ce que ces règles autorisent.
-- ============================================================

-- ── 0) Garde-fou : une table « profiles » d'un autre modèle existe-t-elle ? ──
do $$
begin
  if exists (select 1 from information_schema.tables where table_schema = 'public' and table_name = 'profiles')
     and not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'profiles' and column_name = 'gd_name') then
    raise exception 'Une table "profiles" d''un autre modèle existe déjà dans ce projet. Si elle ne contient rien d''important, exécute d''abord : drop table public.profiles cascade;  puis relance ce script.';
  end if;
end $$;

-- ── 1) PROFILS : un par compte ───────────────────────────────
create table if not exists public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  gd_name     text not null,
  form        text not null default 'icon',
  icons       jsonb,
  gd_verified boolean not null default false,
  is_admin    boolean not null default false,
  created_at  timestamptz not null default now(),
  constraint gd_name_format check (gd_name ~ '^[A-Za-z0-9_ -]{3,20}$'),
  constraint form_valid check (form in ('icon','ship','ball','ufo','wave','robot','spider','swing','jetpack')),
  constraint icons_size check (icons is null or pg_column_size(icons) < 2000)
);
-- un seul compte par pseudo GD, sans tenir compte des majuscules
create unique index if not exists profiles_gd_name_unique on public.profiles (lower(gd_name));

-- ── 2) SOUMISSIONS ───────────────────────────────────────────
create table if not exists public.submissions (
  id              bigint generated always as identity primary key,
  user_id         uuid not null references public.profiles(id) on delete cascade,
  player_name     text not null,
  level_key       text not null,
  level_name      text not null check (char_length(level_name) <= 120),
  gd_id           text,
  difficulty      text not null,
  diff_label      text,
  points          integer not null default 0 check (points >= 0 and points <= 5000),
  pc_rank         integer,
  video_url       text check (video_url is null or video_url ~* '^https?://'),
  video_file_name text,
  attempts        integer check (attempts is null or attempts > 0),
  message         text check (message is null or char_length(message) <= 500),
  status          text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at      timestamptz not null default now()
);
-- impossible de soumettre deux fois le même niveau (tant qu'il est en attente ou validé)
create unique index if not exists submissions_one_per_level on public.submissions (user_id, level_key) where status in ('pending','approved');
create index if not exists submissions_status_idx on public.submissions (status);

-- points fixés à la main par un admin : le recalcul automatique les laisse tranquilles
alter table public.submissions add column if not exists points_locked boolean not null default false;

-- ── 3) BONUS / MALUS de points décidés par un admin ──────────
create table if not exists public.bonus (
  id         bigint generated always as identity primary key,
  user_id    uuid not null references public.profiles(id) on delete cascade,
  amount     integer not null check (amount <> 0),
  created_at timestamptz not null default now()
);

-- ── 4) Qui est admin ? ───────────────────────────────────────
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select is_admin from public.profiles where id = auth.uid()), false);
$$;

-- ── 5) Création automatique du profil à l'inscription ────────
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, gd_name, form, icons, gd_verified)
  values (
    new.id,
    new.raw_user_meta_data->>'gd_name',
    coalesce(new.raw_user_meta_data->>'form', 'icon'),
    new.raw_user_meta_data->'icons',
    coalesce((new.raw_user_meta_data->>'gd_verified')::boolean, false)
  );
  return new;
end;
$$;

-- (si un trigger de ce nom existe déjà, par exemple venant d'un modèle Supabase, on le remplace)
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ── 6) Classements (calculés par la base) ────────────────────
drop view if exists public.leaderboard;
drop view if exists public.player_totals;

create view public.player_totals as
select p.id, p.gd_name, p.form, p.icons, p.created_at,
       coalesce(s.pts, 0) + coalesce(b.pts, 0) as total_points,
       coalesce(s.n, 0)                        as completions,
       coalesce(b.pts, 0)                      as bonus
from public.profiles p
left join (select user_id, sum(points)::int as pts, count(*)::int as n
           from public.submissions where status = 'approved' group by user_id) s on s.user_id = p.id
left join (select user_id, sum(amount)::int as pts
           from public.bonus group by user_id) b on b.user_id = p.id;

-- le classement public n'affiche que les joueurs qui ont au moins 1 point
create view public.leaderboard as
select * from public.player_totals where total_points > 0 order by total_points desc;

grant select on public.player_totals, public.leaderboard to anon, authenticated;

-- ── 7) Règles d'accès (RLS) ──────────────────────────────────
alter table public.profiles    enable row level security;
alter table public.submissions enable row level security;
alter table public.bonus       enable row level security;

-- Profils : lisibles par tous ; chacun ne peut modifier QUE son icône (form, icons)
drop policy if exists "profils lisibles par tous" on public.profiles;
create policy "profils lisibles par tous" on public.profiles for select using (true);

drop policy if exists "chacun modifie son profil" on public.profiles;
create policy "chacun modifie son profil" on public.profiles for update to authenticated
  using (auth.uid() = id) with check (auth.uid() = id);

revoke update on public.profiles from anon, authenticated;
grant  update (form, icons) on public.profiles to authenticated;

-- Soumissions : tout le monde voit les validées ; chacun voit les siennes ; un admin voit tout
drop policy if exists "lecture des soumissions" on public.submissions;
create policy "lecture des soumissions" on public.submissions for select
  using (status = 'approved' or user_id = auth.uid() or public.is_admin());

-- On ne peut envoyer qu'une demande « en attente », à son propre nom
drop policy if exists "envoi d'une soumission" on public.submissions;
create policy "envoi d'une soumission" on public.submissions for insert to authenticated
  with check (
    user_id = auth.uid()
    and status = 'pending'
    and points_locked = false
    and player_name = (select gd_name from public.profiles where id = auth.uid())
  );

-- Seul un admin peut approuver / refuser / changer les points
drop policy if exists "admin modifie les soumissions" on public.submissions;
create policy "admin modifie les soumissions" on public.submissions for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- Bonus : lisibles par tous, gérés par les admins
drop policy if exists "bonus lisibles" on public.bonus;
create policy "bonus lisibles" on public.bonus for select using (true);

drop policy if exists "admin gere les bonus" on public.bonus;
create policy "admin gere les bonus" on public.bonus for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- ============================================================
--  APRÈS avoir créé ton compte sur le site, donne-toi les droits
--  admin avec cette ligne (remplace Hulion7 par ton pseudo GD),
--  puis clique sur Run :
--
--  update public.profiles set is_admin = true where lower(gd_name) = lower('Hulion7');
-- ============================================================
