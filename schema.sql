-- Migration Supabase pour l'agenda église
-- À exécuter une fois dans l'éditeur SQL de Supabase

-- Suppression de l'ancienne table jours fériés
drop table if exists ferie cascade;

-- 1. Départements
create table if not exists departement (
  id uuid primary key default gen_random_uuid(),
  nom text not null,
  logo text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- 2. Programmes (événements)
drop table if exists programme cascade;
create table if not exists programme (
  id uuid primary key default gen_random_uuid(),
  titre text not null,
  date date not null,
  jourferie boolean default false,
  contenu text,
  lieu text,
  heuredebut time,
  heurefin time,
  category text check (category in ('eglise_locale','district','region','federation','union','division','mondiale')),
  departement_ids uuid[] default '{}',
  type_programme text check (type_programme in ('formation','reunion','fiaraha-mivavaka','lasy','autres')),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Règle : si durée n'est pas null, heuredebut et heurefin obligatoires
alter table programme
  add constraint chk_duree_heure
  check ((durée is null) or (heuredebut is not null and heurefin is not null));

-- Index pour accélérer les filtres
create index if not exists idx_programme_date on programme(date);
create index if not exists idx_programme_category on programme(category);
create index if not exists idx_programme_type_programme on programme(type_programme);


-- RLS (lecture/écriture ouvertes pour l'usage local mono-utilisateur)
alter table departement enable row level security;
alter table programme enable row level security;

create policy "departement_all" on departement for all using (true) with check (true);
create policy "programme_all" on programme for all using (true) with check (true);

-- Privilèges pour le rôle service_role (clé secrète Supabase)
grant all on departement to service_role;
grant all on programme to service_role;

-- Privilèges pour les rôles publics si nécessaire
grant select on departement to anon, authenticated;
grant select on programme to anon, authenticated;
