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

-- 2. Types de programme (dynamiques)
create table if not exists type_programme (
  id uuid primary key default gen_random_uuid(),
  nom text not null unique,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create index if not exists idx_type_programme_nom on type_programme(nom);

-- Types par défaut
insert into type_programme (nom) values
  ('Formation'),
  ('Réunion'),
  ('Fiaraha-mivavaka'),
  ('Lasy'),
  ('Concert'),
  ('Autres')
on conflict (nom) do nothing;

-- 3. Programmes (événements)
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
  type_programme uuid references type_programme(id),
  departement_ids uuid[] default '{}',
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Index pour accélérer les filtres
create index if not exists idx_programme_date on programme(date);
create index if not exists idx_programme_category on programme(category);
create index if not exists idx_programme_type_programme on programme(type_programme);


-- RLS (lecture/écriture ouvertes pour l'usage local mono-utilisateur)
alter table departement enable row level security;
alter table programme enable row level security;
alter table type_programme enable row level security;

create policy "departement_all" on departement for all using (true) with check (true);
create policy "programme_all" on programme for all using (true) with check (true);
create policy "type_programme_all" on type_programme for all using (true) with check (true);

-- Privilèges pour le rôle service_role (clé secrète Supabase)
grant all on departement to service_role;
grant all on programme to service_role;
grant all on type_programme to service_role;

-- Privilèges pour les rôles publics si nécessaire
grant select, insert, update, delete on departement to anon, authenticated;
grant select, insert, update, delete on programme to anon, authenticated;
grant select, insert, update, delete on type_programme to anon, authenticated;
