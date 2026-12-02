-- Migration Supabase pour l'agenda église
-- À exécuter une fois dans l'éditeur SQL de Supabase

-- 1. Départements
create table if not exists departement (
  id uuid primary key default gen_random_uuid(),
  nom text not null,
  logo text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- 2. Programmes (événements)
create table if not exists programme (
  id uuid primary key default gen_random_uuid(),
  titre text not null,
  contenu text,
  date date not null,
  heure time,
  lieu text,
  type text check (type in ('eglise_locale','district','federation','mondiale')),
  departement_ids uuid[] default '{}',
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Index pour accélérer les filtres
create index if not exists idx_programme_date on programme(date);
create index if not exists idx_programme_type on programme(type);

-- RLS (lecture/écriture ouvertes pour l'usage local mono-utilisateur)
alter table departement enable row level security;
alter table programme enable row level security;

create policy "departement_all" on departement for all using (true) with check (true);
create policy "programme_all" on programme for all using (true) with check (true);
