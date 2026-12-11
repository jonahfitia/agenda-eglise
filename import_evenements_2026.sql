-- =====================================================================
-- SEED : Agenda Église (SDA Anjeva) - Année 2026
-- À exécuter dans l'éditeur SQL Supabase (après schema.sql)
-- =====================================================================

-- 1. Départements (on conflict ne recrée pas si déjà présents)
INSERT INTO departement (nom, logo) VALUES
  ('JA', NULL),
  ('MINENF', NULL),
  ('MIFEM', NULL),
  ('FIPIA', NULL),
  ('FIANGONANA', NULL),
  ('FANABEAZANA', NULL),
  ('FAHASALAMANA', NULL),
  ('PARL', NULL),
  ('ADRA', NULL),
  ('PCM', NULL),
  ('AWR', NULL),
  ('FIPIKRI', NULL),
  ('Possibility Ministries', NULL),
  ('Mpamangy', NULL),
  ('Mpisantatra', NULL),
  ('Mpisavalalana', NULL),
  ('Ambassadeur', NULL),
  ('Hope Channel', NULL),
  ('VAVAKA & FF', NULL)
ON CONFLICT (nom) DO NOTHING;

-- 2. Types de programme
INSERT INTO type_programme (nom) VALUES
  ('Fiaraha-mivavaka'),
  ('Journée de prière'),
  ('Journée mondiale'),
  ('Sabbat spécial'),
  ('Formation'),
  ('Réunion'),
  ('Lasy'),
  ('Concert'),
  ('Autres'),
  ('Jour férié')
ON CONFLICT (nom) DO NOTHING;

-- 3. Événements (année 2026)
-- Chaque ligne = une date. Les semaines de prière sont déclinées jour par jour.
-- type_programme et departement_ids sont résolus par nom via sous-requêtes.

INSERT INTO programme (
  titre, date, jourferie, contenu, lieu, heuredebut, heurefin,
  category, type_programme, departement_ids
) VALUES
-- ---------- JANVIER ----------
($$Jour de l'An$$, '2026-01-01', true, 'Fêtes et jours fériés', NULL, NULL, NULL, 'eglise_locale',
  (SELECT id FROM type_programme WHERE nom='Jour férié'), '{}'),

($$3 - Andro fifadiankanina isan-telovolana$$, '2026-01-03', false, '3e dimanche du mois - jour de jeûne et de prière', NULL, NULL, NULL, 'eglise_locale',
  (SELECT id FROM type_programme WHERE nom='Journée de prière'), '{}'),

-- Semaine de prière église 7-17 jan (11 jours)
($$Folo androm-bavaky ny fiangonana (jour 1/11)$$, '2026-01-07', false, 'Semaine de prière de l\'église - FIANGONANA', NULL, NULL, NULL, 'eglise_locale',
  (SELECT id FROM type_programme WHERE nom='Fiaraha-mivavaka'), ARRAY[(SELECT id FROM departement WHERE nom='FIANGONANA')]),
($$Folo androm-bavaky ny fiangonana (jour 2/11)$$, '2026-01-08', false, 'Semaine de prière de l\'église - FIANGONANA', NULL, NULL, NULL, 'eglise_locale',
  (SELECT id FROM type_programme WHERE nom='Fiaraha-mivavaka'), ARRAY[(SELECT id FROM departement WHERE nom='FIANGONANA')]),
($$Folo androm-bavaky ny fiangonana (jour 3/11)$$, '2026-01-09', false, 'Semaine de prière de l\'église - FIANGONANA', NULL, NULL, NULL, 'eglise_locale',
  (SELECT id FROM type_programme WHERE nom='Fiaraha-mivavaka'), ARRAY[(SELECT id FROM departement WHERE nom='FIANGONANA')]),
($$Folo androm-bavaky ny fiangonana (jour 4/11)$$, '2026-01-10', false, 'Semaine de prière de l\'église - FIANGONANA', NULL, NULL, NULL, 'eglise_locale',
  (SELECT id FROM type_programme WHERE nom='Fiaraha-mivavaka'), ARRAY[(SELECT id FROM departement WHERE nom='FIANGONANA')]),
($$Folo androm-bavaky ny fiangonana (jour 5/11)$$, '2026-01-11', false, 'Semaine de prière de l\'église - FIANGONANA', NULL, NULL, NULL, 'eglise_locale',
  (SELECT id FROM type_programme WHERE nom='Fiaraha-mivavaka'), ARRAY[(SELECT id FROM departement WHERE nom='FIANGONANA')]),
($$Folo androm-bavaky ny fiangonana (jour 6/11)$$, '2026-01-12', false, 'Semaine de prière de l\'église - FIANGONANA', NULL, NULL, NULL, 'eglise_locale',
  (SELECT id FROM type_programme WHERE nom='Fiaraha-mivavaka'), ARRAY[(SELECT id FROM departement WHERE nom='FIANGONANA')]),
($$Folo androm-bavaky ny fiangonana (jour 7/11)$$, '2026-01-13', false, 'Semaine de prière de l\'église - FIANGONANA', NULL, NULL, NULL, 'eglise_locale',
  (SELECT id FROM type_programme WHERE nom='Fiaraha-mivavaka'), ARRAY[(SELECT id FROM departement WHERE nom='FIANGONANA')]),
($$Folo androm-bavaky ny fiangonana (jour 8/11)$$, '2026-01-14', false, 'Semaine de prière de l\'église - FIANGONANA', NULL, NULL, NULL, 'eglise_locale',
  (SELECT id FROM type_programme WHERE nom='Fiaraha-mivavaka'), ARRAY[(SELECT id FROM departement WHERE nom='FIANGONANA')]),
($$Folo androm-bavaky ny fiangonana (jour 9/11)$$, '2026-01-15', false, 'Semaine de prière de l\'église - FIANGONANA', NULL, NULL, NULL, 'eglise_locale',
  (SELECT id FROM type_programme WHERE nom='Fiaraha-mivavaka'), ARRAY[(SELECT id FROM departement WHERE nom='FIANGONANA')]),
($$Folo androm-bavaky ny fiangonana (jour 10/11)$$, '2026-01-16', false, 'Semaine de prière de l\'église - FIANGONANA', NULL, NULL, NULL, 'eglise_locale',
  (SELECT id FROM type_programme WHERE nom='Fiaraha-mivavaka'), ARRAY[(SELECT id FROM departement WHERE nom='FIANGONANA')]),
($$Folo androm-bavaky ny fiangonana (jour 11/11 - fin)$$, '2026-01-17', false, 'Semaine de prière de l\'église - FIANGONANA (fin)', NULL, NULL, NULL, 'eglise_locale',
  (SELECT id FROM type_programme WHERE nom='Fiaraha-mivavaka'), ARRAY[(SELECT id FROM departement WHERE nom='FIANGONANA')]),

($$Andron'ny MAS Fahasalamana$$, '2026-01-10', false, 'Journée de la santé (MAS - Fahasalamana)', NULL, NULL, NULL, 'eglise_locale',
  (SELECT id FROM type_programme WHERE nom='Journée de prière'), ARRAY[(SELECT id FROM departement WHERE nom='FAHASALAMANA')]),
($$Andron'ny Fahalalahana ara-pivavahana (PARL)$$, '2026-01-17', false, 'Journée de la liberté religieuse / PARL', NULL, NULL, NULL, 'eglise_locale',
  (SELECT id FROM type_programme WHERE nom='Journée de prière'), ARRAY[(SELECT id FROM departement WHERE nom='PARL')]),
($$Fiangonan'ny ankizy$$, '2026-01-31', false, 'Église des enfants (MINENF)', NULL, NULL, NULL, 'eglise_locale',
  (SELECT id FROM type_programme WHERE nom='Sabbat spécial'), ARRAY[(SELECT id FROM departement WHERE nom='MINENF')]),

-- ---------- FÉVRIER ----------
($$Fanatrarana izao tontolo izao: Fitoriana manokana$$, '2026-02-07', false, 'Création - Journée mondiale, fitoriana manokana', NULL, NULL, NULL, 'mondiale',
  (SELECT id FROM type_programme WHERE nom='Journée mondiale'), '{}'),

-- Semaine de prière FIPIA 14-21 fév (8 jours)
($$Herinandron'ny tokantrano kristianina (FIPIA) (jour 1/8)$$, '2026-02-14', false, 'Semaine de prière FIPIA - foyers chrétiens', NULL, NULL, NULL, 'eglise_locale',
  (SELECT id FROM type_programme WHERE nom='Fiaraha-mivavaka'), ARRAY[(SELECT id FROM departement WHERE nom='FIPIA')]),
($$Herinandron'ny tokantrano kristianina (FIPIA) (jour 2/8)$$, '2026-02-15', false, 'Semaine de prière FIPIA - foyers chrétiens', NULL, NULL, NULL, 'eglise_locale',
  (SELECT id FROM type_programme WHERE nom='Fiaraha-mivavaka'), ARRAY[(SELECT id FROM departement WHERE nom='FIPIA')]),
($$Herinandron'ny tokantrano kristianina (FIPIA) (jour 3/8)$$, '2026-02-16', false, 'Semaine de prière FIPIA - foyers chrétiens', NULL, NULL, NULL, 'eglise_locale',
  (SELECT id FROM type_programme WHERE nom='Fiaraha-mivavaka'), ARRAY[(SELECT id FROM departement WHERE nom='FIPIA')]),
($$Herinandron'ny tokantrano kristianina (FIPIA) (jour 4/8)$$, '2026-02-17', false, 'Semaine de prière FIPIA - foyers chrétiens', NULL, NULL, NULL, 'eglise_locale',
  (SELECT id FROM type_programme WHERE nom='Fiaraha-mivavaka'), ARRAY[(SELECT id FROM departement WHERE nom='FIPIA')]),
($$Herinandron'ny tokantrano kristianina (FIPIA) (jour 5/8)$$, '2026-02-18', false, 'Semaine de prière FIPIA - foyers chrétiens', NULL, NULL, NULL, 'eglise_locale',
  (SELECT id FROM type_programme WHERE nom='Fiaraha-mivavaka'), ARRAY[(SELECT id FROM departement WHERE nom='FIPIA')]),
($$Herinandron'ny tokantrano kristianina (FIPIA) (jour 6/8)$$, '2026-02-19', false, 'Semaine de prière FIPIA - foyers chrétiens', NULL, NULL, NULL, 'eglise_locale',
  (SELECT id FROM type_programme WHERE nom='Fiaraha-mivavaka'), ARRAY[(SELECT id FROM departement WHERE nom='FIPIA')]),
($$Herinandron'ny tokantrano kristianina (FIPIA) (jour 7/8)$$, '2026-02-20', false, 'Semaine de prière FIPIA - foyers chrétiens', NULL, NULL, NULL, 'eglise_locale',
  (SELECT id FROM type_programme WHERE nom='Fiaraha-mivavaka'), ARRAY[(SELECT id FROM departement WHERE nom='FIPIA')]),
($$Herinandron'ny tokantrano kristianina (FIPIA) (jour 8/8 - fin)$$, '2026-02-21', false, 'Semaine de prière FIPIA - foyers chrétiens (fin)', NULL, NULL, NULL, 'eglise_locale',
  (SELECT id FROM type_programme WHERE nom='Fiaraha-mivavaka'), ARRAY[(SELECT id FROM departement WHERE nom='FIPIA')]),

-- ---------- MARS ----------
($$Andron'ny vavaka ho an'ny vehivavy (MIFEM)$$, '2026-03-07', false, 'Journée de prière pour les femmes (MIFEM)', NULL, NULL, NULL, 'eglise_locale',
  (SELECT id FROM type_programme WHERE nom='Journée de prière'), ARRAY[(SELECT id FROM departement WHERE nom='MIFEM')]),
($$Journée internationale de la femme$$, '2026-03-08', true, '8 mars - Journée internationale de la femme', NULL, NULL, NULL, 'mondiale',
  (SELECT id FROM type_programme WHERE nom='Jour férié'), '{}'),
($$Sabatan'ny AWR$$, '2026-03-14', false, 'Sabbat AWR', NULL, NULL, NULL, 'eglise_locale',
  (SELECT id FROM type_programme WHERE nom='Sabbat spécial'), ARRAY[(SELECT id FROM departement WHERE nom='AWR')]),
($$Aïd al Fitr$$, '2026-03-20', true, '20 mars - Aïd al Fitr', NULL, NULL, NULL, 'mondiale',
  (SELECT id FROM type_programme WHERE nom='Jour férié'), '{}'),
($$Global Youth Day / Global Children Day$$, '2026-03-21', false, 'Journée mondiale de la jeunesse et des enfants', NULL, NULL, NULL, 'mondiale',
  (SELECT id FROM type_programme WHERE nom='Journée mondiale'), ARRAY[(SELECT id FROM departement WHERE nom='JA'),(SELECT id FROM departement WHERE nom='MINENF')]),

-- Semaine de prière jeunes 21-28 mar (8 jours)
($$Herinandron'ny fiaraha-mivavaka ho an'ny tanora (JA) (jour 1/8)$$, '2026-03-21', false, 'Semaine de prière pour les jeunes (JA)', NULL, NULL, NULL, 'eglise_locale',
  (SELECT id FROM type_programme WHERE nom='Fiaraha-mivavaka'), ARRAY[(SELECT id FROM departement WHERE nom='JA')]),
($$Herinandron'ny fiaraha-mivavaka ho an'ny tanora (JA) (jour 2/8)$$, '2026-03-22', false, 'Semaine de prière pour les jeunes (JA)', NULL, NULL, NULL, 'eglise_locale',
  (SELECT id FROM type_programme WHERE nom='Fiaraha-mivavaka'), ARRAY[(SELECT id FROM departement WHERE nom='JA')]),
($$Herinandron'ny fiaraha-mivavaka ho an'ny tanora (JA) (jour 3/8)$$, '2026-03-23', false, 'Semaine de prière pour les jeunes (JA)', NULL, NULL, NULL, 'eglise_locale',
  (SELECT id FROM type_programme WHERE nom='Fiaraha-mivavaka'), ARRAY[(SELECT id FROM departement WHERE nom='JA')]),
($$Herinandron'ny fiaraha-mivavaka ho an'ny tanora (JA) (jour 4/8)$$, '2026-03-24', false, 'Semaine de prière pour les jeunes (JA)', NULL, NULL, NULL, 'eglise_locale',
  (SELECT id FROM type_programme WHERE nom='Fiaraha-mivavaka'), ARRAY[(SELECT id FROM departement WHERE nom='JA')]),
($$Herinandron'ny fiaraha-mivavaka ho an'ny tanora (JA) (jour 5/8)$$, '2026-03-25', false, 'Semaine de prière pour les jeunes (JA)', NULL, NULL, NULL, 'eglise_locale',
  (SELECT id FROM type_programme WHERE nom='Fiaraha-mivavaka'), ARRAY[(SELECT id FROM departement WHERE nom='JA')]),
($$Herinandron'ny fiaraha-mivavaka ho an'ny tanora (JA) (jour 6/8)$$, '2026-03-26', false, 'Semaine de prière pour les jeunes (JA)', NULL, NULL, NULL, 'eglise_locale',
  (SELECT id FROM type_programme WHERE nom='Fiaraha-mivavaka'), ARRAY[(SELECT id FROM departement WHERE nom='JA')]),
($$Herinandron'ny fiaraha-mivavaka ho an'ny tanora (JA) (jour 7/8)$$, '2026-03-27', false, 'Semaine de prière pour les jeunes (JA)', NULL, NULL, NULL, 'eglise_locale',
  (SELECT id FROM type_programme WHERE nom='Fiaraha-mivavaka'), ARRAY[(SELECT id FROM departement WHERE nom='JA')]),
($$Herinandron'ny fiaraha-mivavaka ho an'ny tanora (JA) (jour 8/8 - fin)$$, '2026-03-28', false, 'Semaine de prière pour les jeunes (JA) (fin)', NULL, NULL, NULL, 'eglise_locale',
  (SELECT id FROM type_programme WHERE nom='Fiaraha-mivavaka'), ARRAY[(SELECT id FROM departement WHERE nom='JA')]),

($$Andron'ny Fanabeazana Kristianina (FANABEAZANA)$$, '2026-03-28', false, 'Journée de l\'éducation chrétienne (FANABEAZANA)', NULL, NULL, NULL, 'eglise_locale',
  (SELECT id FROM type_programme WHERE nom='Journée de prière'), ARRAY[(SELECT id FROM departement WHERE nom='FANABEAZANA')]),
($$Commémoration 1947$$, '2026-03-29', true, '29 mars - Commémoration 1947', NULL, NULL, NULL, 'eglise_locale',
  (SELECT id FROM type_programme WHERE nom='Jour férié'), '{}'),

-- ---------- AVRIL ----------
($$Andro fifadiankanina isan-telovolana$$, '2026-04-04', false, '3e dimanche du mois - jour de jeûne et de prière', NULL, NULL, NULL, 'eglise_locale',
  (SELECT id FROM type_programme WHERE nom='Journée de prière'), '{}'),
($$Andro Maneran-tany ho an'ny Ambasadaoro (JA)$$, '2026-04-04', false, 'Journée mondiale de l\'ambassadeur (JA)', NULL, NULL, NULL, 'eglise_locale',
  (SELECT id FROM type_programme WHERE nom='Journée de prière'), ARRAY[(SELECT id FROM departement WHERE nom='JA'),(SELECT id FROM departement WHERE nom='Ambassadeur')]),
($$Pâques$$, '2026-04-05', true, '5 avril - Pâques', NULL, NULL, NULL, 'mondiale',
  (SELECT id FROM type_programme WHERE nom='Jour férié'), '{}'),
($$Lundi de Pâques$$, '2026-04-06', true, '6 avril - Lundi de Pâques', NULL, NULL, NULL, 'mondiale',
  (SELECT id FROM type_programme WHERE nom='Jour férié'), '{}'),

-- Semaine de lecture de livres 11-17 avr (7 jours)
($$Herinandron'ny fampielezana boky (jour 1/7)$$, '2026-04-11', false, 'Semaine de la lecture de livres', NULL, NULL, NULL, 'eglise_locale',
  (SELECT id FROM type_programme WHERE nom='Fiaraha-mivavaka'), '{}'),
($$Herinandron'ny fampielezana boky (jour 2/7)$$, '2026-04-12', false, 'Semaine de la lecture de livres', NULL, NULL, NULL, 'eglise_locale',
  (SELECT id FROM type_programme WHERE nom='Fiaraha-mivavaka'), '{}'),
($$Herinandron'ny fampielezana boky (jour 3/7)$$, '2026-04-13', false, 'Semaine de la lecture de livres', NULL, NULL, NULL, 'eglise_locale',
  (SELECT id FROM type_programme WHERE nom='Fiaraha-mivavaka'), '{}'),
($$Herinandron'ny fampielezana boky (jour 4/7)$$, '2026-04-14', false, 'Semaine de la lecture de livres', NULL, NULL, NULL, 'eglise_locale',
  (SELECT id FROM type_programme WHERE nom='Fiaraha-mivavaka'), '{}'),
($$Herinandron'ny fampielezana boky (jour 5/7)$$, '2026-04-15', false, 'Semaine de la lecture de livres', NULL, NULL, NULL, 'eglise_locale',
  (SELECT id FROM type_programme WHERE nom='Fiaraha-mivavaka'), '{}'),
($$Herinandron'ny fampielezana boky (jour 6/7)$$, '2026-04-16', false, 'Semaine de la lecture de livres', NULL, NULL, NULL, 'eglise_locale',
  (SELECT id FROM type_programme WHERE nom='Fiaraha-mivavaka'), '{}'),
($$Herinandron'ny fampielezana boky (jour 7/7 - fin)$$, '2026-04-17', false, 'Semaine de la lecture de livres (fin)', NULL, NULL, NULL, 'eglise_locale',
  (SELECT id FROM type_programme WHERE nom='Fiaraha-mivavaka'), '{}'),

($$Andron'ny Namana ho an'ny Fanantenana (Andron'ny Mpamangy)$$, '2026-04-11', false, 'Journée de l\'espérance / Mpamangy', NULL, NULL, NULL, 'eglise_locale',
  (SELECT id FROM type_programme WHERE nom='Journée de prière'), ARRAY[(SELECT id FROM departement WHERE nom='Mpamangy')]),
($$Sabatan'ny Hope Channel Iraisam-pirenena$$, '2026-04-11', false, 'Sabbat Hope Channel - journée nationale de prière', NULL, NULL, NULL, 'eglise_locale',
  (SELECT id FROM type_programme WHERE nom='Sabbat spécial'), ARRAY[(SELECT id FROM departement WHERE nom='Hope Channel')]),
($$Andron'ny fiantraikany maneran-tany (fizarana boky misionera)$$, '2026-04-11', false, 'Journée de la littérature missionnaire', NULL, NULL, NULL, 'eglise_locale',
  (SELECT id FROM type_programme WHERE nom='Journée de prière'), '{}'),
($$Andron'ny Possibility Ministries$$, '2026-04-18', false, 'Journée Possibility Ministries', NULL, NULL, NULL, 'eglise_locale',
  (SELECT id FROM type_programme WHERE nom='Journée de prière'), ARRAY[(SELECT id FROM departement WHERE nom='Possibility Ministries')]),

-- ---------- MAI ----------
($$Fête de travail$$, '2026-05-01', true, '1er mai - Fête du travail', NULL, NULL, NULL, 'mondiale',
  (SELECT id FROM type_programme WHERE nom='Jour férié'), '{}'),

-- Mois de sensibilisation 2-30 mai (début + fin)
($$Iray Volana fanentanana momba ny zava-mahadomelina (début)$$, '2026-05-02', false, 'Mois de sensibilisation - début', NULL, NULL, NULL, 'eglise_locale',
  (SELECT id FROM type_programme WHERE nom='Journée de prière'), '{}'),
($$Manatratra izao tontolo izao amin'ny alalan'ny serasera - COMMUNICATION$$, '2026-05-02', false, 'Journée mondiale des communications sociales', NULL, NULL, NULL, 'mondiale',
  (SELECT id FROM type_programme WHERE nom='Journée mondiale'), '{}'),
($$Ascension$$, '2026-05-14', true, '14 mai - Ascension', NULL, NULL, NULL, 'mondiale',
  (SELECT id FROM type_programme WHERE nom='Jour férié'), '{}'),
($$Andro Maneran-tany ho an'ny Mpisantatra (JA)$$, '2026-05-16', false, 'Journée mondiale de l\'étudiant (JA - Mpisantatra)', NULL, NULL, NULL, 'eglise_locale',
  (SELECT id FROM type_programme WHERE nom='Journée de prière'), ARRAY[(SELECT id FROM departement WHERE nom='JA'),(SELECT id FROM departement WHERE nom='Mpisantatra')]),
($$Andro iraisam-pirenena ho an'ny vavaka ho an'ny ankizy marefo (MINENF)$$, '2026-05-23', false, 'Journée nationale de prière pour les enfants handicapés (MINENF)', NULL, NULL, NULL, 'eglise_locale',
  (SELECT id FROM type_programme WHERE nom='Journée de prière'), ARRAY[(SELECT id FROM departement WHERE nom='MINENF')]),
($$Pentecôte$$, '2026-05-24', true, '24 mai - Pentecôte', NULL, NULL, NULL, 'mondiale',
  (SELECT id FROM type_programme WHERE nom='Jour férié'), '{}'),
($$Lundi de Pentecôte$$, '2026-05-25', true, '25 mai - Lundi de Pentecôte', NULL, NULL, NULL, 'mondiale',
  (SELECT id FROM type_programme WHERE nom='Jour férié'), '{}'),
($$Aïd al-Adha$$, '2026-05-27', true, '27 mai - Aïd al-Adha', NULL, NULL, NULL, 'mondiale',
  (SELECT id FROM type_programme WHERE nom='Jour férié'), '{}'),
($$Iray Volana fanentanana momba ny zava-mahadomelina (fin)$$, '2026-05-30', false, 'Mois de sensibilisation - fin', NULL, NULL, NULL, 'eglise_locale',
  (SELECT id FROM type_programme WHERE nom='Journée de prière'), '{}'),
($$Fiangonan'ny ankizy (MINENF)$$, '2026-05-30', false, 'Église des enfants (MINENF)', NULL, NULL, NULL, 'eglise_locale',
  (SELECT id FROM type_programme WHERE nom='Sabbat spécial'), ARRAY[(SELECT id FROM departement WHERE nom='MINENF')]),

-- ---------- JUIN ----------
($$Manatratra izao tontolo izao: Fandalinana Baiboly$$, '2026-06-06', false, 'Journée mondiale - lecture de la Bible', NULL, NULL, NULL, 'mondiale',
  (SELECT id FROM type_programme WHERE nom='Journée mondiale'), '{}'),
($$Andron'ny Vehivavy (MIFEM)$$, '2026-06-13', false, 'Journée des femmes (MIFEM)', NULL, NULL, NULL, 'eglise_locale',
  (SELECT id FROM type_programme WHERE nom='Journée de prière'), ARRAY[(SELECT id FROM departement WHERE nom='MIFEM')]),
($$Manatratra izao tontolo izao: Fanohanana sy famerenana ny mambra nihemotra$$, '2026-06-20', false, 'Journée mondiale - pardon et réconfort aux membres endeuillés', NULL, NULL, NULL, 'mondiale',
  (SELECT id FROM type_programme WHERE nom='Journée mondiale'), '{}'),
($$Andro iraisam-pirenena ho an'ny mpitsoa-ponenana (ADRA)$$, '2026-06-20', false, 'Journée nationale de prière pour ADRA', NULL, NULL, NULL, 'eglise_locale',
  (SELECT id FROM type_programme WHERE nom='Journée de prière'), ARRAY[(SELECT id FROM departement WHERE nom='ADRA')]),
($$Fetim-pirenena$$, '2026-06-26', true, '26 juin - Fête de l\'indépendance', NULL, NULL, NULL, 'mondiale',
  (SELECT id FROM type_programme WHERE nom='Jour férié'), '{}'),
($$Andron'ny PCM (JA)$$, '2026-06-27', false, 'Journée PCM (JA)', NULL, NULL, NULL, 'eglise_locale',
  (SELECT id FROM type_programme WHERE nom='Journée de prière'), ARRAY[(SELECT id FROM departement WHERE nom='JA'),(SELECT id FROM departement WHERE nom='PCM')]),

-- ---------- JUILLET ----------
($$Andro fifadiankanina isan-telovolana$$, '2026-07-04', false, '3e dimanche du mois - jour de jeûne et de prière', NULL, NULL, NULL, 'eglise_locale',
  (SELECT id FROM type_programme WHERE nom='Journée de prière'), '{}'),
($$Fampiroboroboana ny asa misionera$$, '2026-07-11', false, 'Renforcement de l\'œuvre missionnaire', NULL, NULL, NULL, 'mondiale',
  (SELECT id FROM type_programme WHERE nom='Journée mondiale'), '{}'),
($$Manatratra izao tontolo izao: Minisiteran'ny haino aman-jery$$, '2026-07-18', false, 'Journée mondiale - ministère des enfants vulnérables', NULL, NULL, NULL, 'mondiale',
  (SELECT id FROM type_programme WHERE nom='Journée mondiale'), '{}'),
($$Sabata ho an'ny Ankizy (MINENF)$$, '2026-07-25', false, 'Sabbat des enfants (MINENF)', NULL, NULL, NULL, 'eglise_locale',
  (SELECT id FROM type_programme WHERE nom='Sabbat spécial'), ARRAY[(SELECT id FROM departement WHERE nom='MINENF')]),

-- ---------- AOÛT ----------
($$Evanjelisma Global Mission$$, '2026-08-01', false, 'Mission globale - évangélisation', NULL, NULL, NULL, 'mondiale',
  (SELECT id FROM type_programme WHERE nom='Journée mondiale'), '{}'),
($$Manatratra izao tontolo izao: Fananganana fiangonana$$, '2026-08-08', false, 'Journée mondiale - implantation d\'églises', NULL, NULL, NULL, 'mondiale',
  (SELECT id FROM type_programme WHERE nom='Journée mondiale'), '{}'),
($$Assomption$$, '2026-08-15', true, '15 août - Assomption', NULL, NULL, NULL, 'mondiale',
  (SELECT id FROM type_programme WHERE nom='Jour férié'), '{}'),
($$Andron'ny Fanabeazana (FANABEAZANA)$$, '2026-08-15', false, 'Journée de l\'éducation (FANABEAZANA)', NULL, NULL, NULL, 'eglise_locale',
  (SELECT id FROM type_programme WHERE nom='Journée de prière'), ARRAY[(SELECT id FROM departement WHERE nom='FANABEAZANA')]),
($$Andron'ny enditnow (fampitsaharana ny herisetra)$$, '2026-08-22', false, 'Journée enditnow - lutte contre les violences (MIFEM & FIPIA)', NULL, NULL, NULL, 'eglise_locale',
  (SELECT id FROM type_programme WHERE nom='Journée de prière'), ARRAY[(SELECT id FROM departement WHERE nom='MIFEM'),(SELECT id FROM departement WHERE nom='FIPIA')]),
($$Evanjelisma ho an'ny laika$$, '2026-08-22', false, 'Évangélisation pour les laïcs', NULL, NULL, NULL, 'mondiale',
  (SELECT id FROM type_programme WHERE nom='Journée mondiale'), '{}'),
($$Fiangonan'ny ankizy (MINENF)$$, '2026-08-29', false, 'Église des enfants (MINENF)', NULL, NULL, NULL, 'eglise_locale',
  (SELECT id FROM type_programme WHERE nom='Sabbat spécial'), ARRAY[(SELECT id FROM departement WHERE nom='MINENF')]),

-- ---------- SEPTEMBRE ----------
($$Andron'ny fanoloran-tena ara-panahy sy misionera ho an'ny tanora (JA)$$, '2026-09-05', false, 'Journée de leadership spirituel et missionnaire pour les jeunes (JA)', NULL, NULL, NULL, 'eglise_locale',
  (SELECT id FROM type_programme WHERE nom='Journée de prière'), ARRAY[(SELECT id FROM departement WHERE nom='JA')]),

-- Semaine de prière famille FIPIA 6-12 sep (7 jours)
($$Herinandro fiaraha-mivavaka ho an'ny firaisan'ny fianakaviana (FIPIA) (jour 1/7)$$, '2026-09-06', false, 'Semaine de prière pour la famille (FIPIA)', NULL, NULL, NULL, 'eglise_locale',
  (SELECT id FROM type_programme WHERE nom='Fiaraha-mivavaka'), ARRAY[(SELECT id FROM departement WHERE nom='FIPIA')]),
($$Herinandro fiaraha-mivavaka ho an'ny firaisan'ny fianakaviana (FIPIA) (jour 2/7)$$, '2026-09-07', false, 'Semaine de prière pour la famille (FIPIA)', NULL, NULL, NULL, 'eglise_locale',
  (SELECT id FROM type_programme WHERE nom='Fiaraha-mivavaka'), ARRAY[(SELECT id FROM departement WHERE nom='FIPIA')]),
($$Herinandro fiaraha-mivavaka ho an'ny firaisan'ny fianakaviana (FIPIA) (jour 3/7)$$, '2026-09-08', false, 'Semaine de prière pour la famille (FIPIA)', NULL, NULL, NULL, 'eglise_locale',
  (SELECT id FROM type_programme WHERE nom='Fiaraha-mivavaka'), ARRAY[(SELECT id FROM departement WHERE nom='FIPIA')]),
($$Herinandro fiaraha-mivavaka ho an'ny firaisan'ny fianakaviana (FIPIA) (jour 4/7)$$, '2026-09-09', false, 'Semaine de prière pour la famille (FIPIA)', NULL, NULL, NULL, 'eglise_locale',
  (SELECT id FROM type_programme WHERE nom='Fiaraha-mivavaka'), ARRAY[(SELECT id FROM departement WHERE nom='FIPIA')]),
($$Herinandro fiaraha-mivavaka ho an'ny firaisan'ny fianakaviana (FIPIA) (jour 5/7)$$, '2026-09-10', false, 'Semaine de prière pour la famille (FIPIA)', NULL, NULL, NULL, 'eglise_locale',
  (SELECT id FROM type_programme WHERE nom='Fiaraha-mivavaka'), ARRAY[(SELECT id FROM departement WHERE nom='FIPIA')]),
($$Herinandro fiaraha-mivavaka ho an'ny firaisan'ny fianakaviana (FIPIA) (jour 6/7)$$, '2026-09-11', false, 'Semaine de prière pour la famille (FIPIA)', NULL, NULL, NULL, 'eglise_locale',
  (SELECT id FROM type_programme WHERE nom='Fiaraha-mivavaka'), ARRAY[(SELECT id FROM departement WHERE nom='FIPIA')]),
($$Herinandro fiaraha-mivavaka ho an'ny firaisan'ny fianakaviana (FIPIA) (jour 7/7 - fin)$$, '2026-09-12', false, 'Semaine de prière pour la famille (FIPIA) (fin)', NULL, NULL, NULL, 'eglise_locale',
  (SELECT id FROM type_programme WHERE nom='Fiaraha-mivavaka'), ARRAY[(SELECT id FROM departement WHERE nom='FIPIA')]),

($$Andron'ny vavaka ho an'ny firaisan'ny fianakaviana (FIPIA)$$, '2026-09-12', false, 'Journée de prière pour la famille (FIPIA)', NULL, NULL, NULL, 'eglise_locale',
  (SELECT id FROM type_programme WHERE nom='Journée de prière'), ARRAY[(SELECT id FROM departement WHERE nom='FIPIA')]),
($$Fampiroboroboana ny asa misionera$$, '2026-09-12', false, 'Renforcement de l\'œuvre missionnaire', NULL, NULL, NULL, 'mondiale',
  (SELECT id FROM type_programme WHERE nom='Journée mondiale'), '{}'),
($$Andro Maneran-tany ho an'ny Mpisavalalana (JA)$$, '2026-09-19', false, 'Journée mondiale de l\'aumônier (JA)', NULL, NULL, NULL, 'eglise_locale',
  (SELECT id FROM type_programme WHERE nom='Journée de prière'), ARRAY[(SELECT id FROM departement WHERE nom='JA'),(SELECT id FROM departement WHERE nom='Mpisavalalana')]),
($$Andron'ny Mpamangy ao amin'ny Sekoly Sabata$$, '2026-09-26', false, 'Journée des Mpamangy à l\'école du sabbat', NULL, NULL, NULL, 'eglise_locale',
  (SELECT id FROM type_programme WHERE nom='Journée de prière'), ARRAY[(SELECT id FROM departement WHERE nom='Mpamangy')]),

-- ---------- OCTOBRE ----------
($$Andro fifadiankanina isan-telovolana$$, '2026-10-03', false, '3e dimanche du mois - jour de jeûne et de prière', NULL, NULL, NULL, 'eglise_locale',
  (SELECT id FROM type_programme WHERE nom='Journée de prière'), '{}'),
($$Andro fankasitrahana ny Pasitera$$, '2026-10-10', false, 'Journée de la paix', NULL, NULL, NULL, 'eglise_locale',
  (SELECT id FROM type_programme WHERE nom='Journée de prière'), '{}'),
($$FF sy lova Advantista (VAVAKA & FF)$$, '2026-10-17', false, 'Journée VAVAKA & FF', NULL, NULL, NULL, 'eglise_locale',
  (SELECT id FROM type_programme WHERE nom='Journée de prière'), ARRAY[(SELECT id FROM departement WHERE nom='VAVAKA & FF')]),
($$Sabatan'ny Famoronana (MINENF)$$, '2026-10-24', false, 'Sabbat de la réforme (MINENF)', NULL, NULL, NULL, 'eglise_locale',
  (SELECT id FROM type_programme WHERE nom='Sabbat spécial'), ARRAY[(SELECT id FROM departement WHERE nom='MINENF')]),
($$Fiangonan'ny ankizy (MINENF)$$, '2026-10-31', false, 'Église des enfants (MINENF)', NULL, NULL, NULL, 'eglise_locale',
  (SELECT id FROM type_programme WHERE nom='Sabbat spécial'), ARRAY[(SELECT id FROM departement WHERE nom='MINENF')]),

-- ---------- NOVEMBRE ----------
($$Toussaint$$, '2026-11-01', true, '1er novembre - Toussaint', NULL, NULL, NULL, 'mondiale',
  (SELECT id FROM type_programme WHERE nom='Jour férié'), '{}'),

-- Semaine de prière église 7-14 nov (8 jours)
($$Herinandro fiaraha-mivavaka (Fiangonana) (jour 1/8)$$, '2026-11-07', false, 'Semaine de prière de l\'église - Fiangonana', NULL, NULL, NULL, 'eglise_locale',
  (SELECT id FROM type_programme WHERE nom='Fiaraha-mivavaka'), ARRAY[(SELECT id FROM departement WHERE nom='FIANGONANA')]),
($$Herinandro fiaraha-mivavaka (Fiangonana) (jour 2/8)$$, '2026-11-08', false, 'Semaine de prière de l\'église - Fiangonana', NULL, NULL, NULL, 'eglise_locale',
  (SELECT id FROM type_programme WHERE nom='Fiaraha-mivavaka'), ARRAY[(SELECT id FROM departement WHERE nom='FIANGONANA')]),
($$Herinandro fiaraha-mivavaka (Fiangonana) (jour 3/8)$$, '2026-11-09', false, 'Semaine de prière de l\'église - Fiangonana', NULL, NULL, NULL, 'eglise_locale',
  (SELECT id FROM type_programme WHERE nom='Fiaraha-mivavaka'), ARRAY[(SELECT id FROM departement WHERE nom='FIANGONANA')]),
($$Herinandro fiaraha-mivavaka (Fiangonana) (jour 4/8)$$, '2026-11-10', false, 'Semaine de prière de l\'église - Fiangonana', NULL, NULL, NULL, 'eglise_locale',
  (SELECT id FROM type_programme WHERE nom='Fiaraha-mivavaka'), ARRAY[(SELECT id FROM departement WHERE nom='FIANGONANA')]),
($$Herinandro fiaraha-mivavaka (Fiangonana) (jour 5/8)$$, '2026-11-11', false, 'Semaine de prière de l\'église - Fiangonana', NULL, NULL, NULL, 'eglise_locale',
  (SELECT id FROM type_programme WHERE nom='Fiaraha-mivavaka'), ARRAY[(SELECT id FROM departement WHERE nom='FIANGONANA')]),
($$Herinandro fiaraha-mivavaka (Fiangonana) (jour 6/8)$$, '2026-11-12', false, 'Semaine de prière de l\'église - Fiangonana', NULL, NULL, NULL, 'eglise_locale',
  (SELECT id FROM type_programme WHERE nom='Fiaraha-mivavaka'), ARRAY[(SELECT id FROM departement WHERE nom='FIANGONANA')]),
($$Herinandro fiaraha-mivavaka (Fiangonana) (jour 7/8)$$, '2026-11-13', false, 'Semaine de prière de l\'église - Fiangonana', NULL, NULL, NULL, 'eglise_locale',
  (SELECT id FROM type_programme WHERE nom='Fiaraha-mivavaka'), ARRAY[(SELECT id FROM departement WHERE nom='FIANGONANA')]),
($$Herinandro fiaraha-mivavaka (Fiangonana) (jour 8/8 - fin)$$, '2026-11-14', false, 'Semaine de prière de l\'église - Fiangonana (fin)', NULL, NULL, NULL, 'eglise_locale',
  (SELECT id FROM type_programme WHERE nom='Fiaraha-mivavaka'), ARRAY[(SELECT id FROM departement WHERE nom='FIANGONANA')]),

-- Semaine de prière jeunes en ligne 14-20 nov (7 jours)
($$Herinandro fiaraha-mivavaka ampitain-davitra (JA) (jour 1/7)$$, '2026-11-14', false, 'Semaine de prière des jeunes en ligne (JA)', NULL, NULL, NULL, 'eglise_locale',
  (SELECT id FROM type_programme WHERE nom='Fiaraha-mivavaka'), ARRAY[(SELECT id FROM departement WHERE nom='JA')]),
($$Herinandro fiaraha-mivavaka ampitain-davitra (JA) (jour 2/7)$$, '2026-11-15', false, 'Semaine de prière des jeunes en ligne (JA)', NULL, NULL, NULL, 'eglise_locale',
  (SELECT id FROM type_programme WHERE nom='Fiaraha-mivavaka'), ARRAY[(SELECT id FROM departement WHERE nom='JA')]),
($$Herinandro fiaraha-mivavaka ampitain-davitra (JA) (jour 3/7)$$, '2026-11-16', false, 'Semaine de prière des jeunes en ligne (JA)', NULL, NULL, NULL, 'eglise_locale',
  (SELECT id FROM type_programme WHERE nom='Fiaraha-mivavaka'), ARRAY[(SELECT id FROM departement WHERE nom='JA')]),
($$Herinandro fiaraha-mivavaka ampitain-davitra (JA) (jour 4/7)$$, '2026-11-17', false, 'Semaine de prière des jeunes en ligne (JA)', NULL, NULL, NULL, 'eglise_locale',
  (SELECT id FROM type_programme WHERE nom='Fiaraha-mivavaka'), ARRAY[(SELECT id FROM departement WHERE nom='JA')]),
($$Herinandro fiaraha-mivavaka ampitain-davitra (JA) (jour 5/7)$$, '2026-11-18', false, 'Semaine de prière des jeunes en ligne (JA)', NULL, NULL, NULL, 'eglise_locale',
  (SELECT id FROM type_programme WHERE nom='Fiaraha-mivavaka'), ARRAY[(SELECT id FROM departement WHERE nom='JA')]),
($$Herinandro fiaraha-mivavaka ampitain-davitra (JA) (jour 6/7)$$, '2026-11-19', false, 'Semaine de prière des jeunes en ligne (JA)', NULL, NULL, NULL, 'eglise_locale',
  (SELECT id FROM type_programme WHERE nom='Fiaraha-mivavaka'), ARRAY[(SELECT id FROM departement WHERE nom='JA')]),
($$Herinandro fiaraha-mivavaka ampitain-davitra (JA) (jour 7/7 - fin)$$, '2026-11-20', false, 'Semaine de prière des jeunes en ligne (JA) (fin)', NULL, NULL, NULL, 'eglise_locale',
  (SELECT id FROM type_programme WHERE nom='Fiaraha-mivavaka'), ARRAY[(SELECT id FROM departement WHERE nom='JA')]),

($$Fampiroboroboana ny asa misionera$$, '2026-11-14', false, 'Renforcement de l\'œuvre missionnaire', NULL, NULL, NULL, 'mondiale',
  (SELECT id FROM type_programme WHERE nom='Journée mondiale'), '{}'),
($$Andro iraisam-pirenena ho an'ny Tanora Zoky (JA)$$, '2026-11-21', false, 'Journée nationale de prière pour les jeunes aînés (JA)', NULL, NULL, NULL, 'eglise_locale',
  (SELECT id FROM type_programme WHERE nom='Journée de prière'), ARRAY[(SELECT id FROM departement WHERE nom='JA')]),
($$Andro iraisam-pirenena ho an'ny zaza kamboty sy marefo (MINENF)$$, '2026-11-21', false, 'Journée nationale de prière pour les enfants précoces et handicapés (MINENF)', NULL, NULL, NULL, 'eglise_locale',
  (SELECT id FROM type_programme WHERE nom='Journée de prière'), ARRAY[(SELECT id FROM departement WHERE nom='MINENF')]),
($$Fanentanana momba ny VIH/SIDA$$, '2026-11-28', false, 'Journée de sensibilisation VIH/SIDA', NULL, NULL, NULL, 'eglise_locale',
  (SELECT id FROM type_programme WHERE nom='Journée de prière'), '{}'),

-- Semaine de prière FIPIKRI 28 nov - 5 déc (8 jours)
($$Herinandron'ny FIPIKRI (jour 1/8)$$, '2026-11-28', false, 'Semaine de prière FIPIKRI', NULL, NULL, NULL, 'eglise_locale',
  (SELECT id FROM type_programme WHERE nom='Fiaraha-mivavaka'), ARRAY[(SELECT id FROM departement WHERE nom='FIPIKRI')]),
($$Herinandron'ny FIPIKRI (jour 2/8)$$, '2026-11-29', false, 'Semaine de prière FIPIKRI', NULL, NULL, NULL, 'eglise_locale',
  (SELECT id FROM type_programme WHERE nom='Fiaraha-mivavaka'), ARRAY[(SELECT id FROM departement WHERE nom='FIPIKRI')]),
($$Herinandron'ny FIPIKRI (jour 3/8)$$, '2026-11-30', false, 'Semaine de prière FIPIKRI', NULL, NULL, NULL, 'eglise_locale',
  (SELECT id FROM type_programme WHERE nom='Fiaraha-mivavaka'), ARRAY[(SELECT id FROM departement WHERE nom='FIPIKRI')]),

-- ---------- DÉCEMBRE ----------
($$Herinandron'ny FIPIKRI (jour 4/8)$$, '2026-12-01', false, 'Semaine de prière FIPIKRI', NULL, NULL, NULL, 'eglise_locale',
  (SELECT id FROM type_programme WHERE nom='Fiaraha-mivavaka'), ARRAY[(SELECT id FROM departement WHERE nom='FIPIKRI')]),
($$Herinandron'ny FIPIKRI (jour 5/8)$$, '2026-12-02', false, 'Semaine de prière FIPIKRI', NULL, NULL, NULL, 'eglise_locale',
  (SELECT id FROM type_programme WHERE nom='Fiaraha-mivavaka'), ARRAY[(SELECT id FROM departement WHERE nom='FIPIKRI')]),
($$Herinandron'ny FIPIKRI (jour 6/8)$$, '2026-12-03', false, 'Semaine de prière FIPIKRI', NULL, NULL, NULL, 'eglise_locale',
  (SELECT id FROM type_programme WHERE nom='Fiaraha-mivavaka'), ARRAY[(SELECT id FROM departement WHERE nom='FIPIKRI')]),
($$Herinandron'ny FIPIKRI (jour 7/8)$$, '2026-12-04', false, 'Semaine de prière FIPIKRI', NULL, NULL, NULL, 'eglise_locale',
  (SELECT id FROM type_programme WHERE nom='Fiaraha-mivavaka'), ARRAY[(SELECT id FROM departement WHERE nom='FIPIKRI')]),
($$Herinandron'ny FIPIKRI (jour 8/8 - fin)$$, '2026-12-05', false, 'Semaine de prière FIPIKRI (fin)', NULL, NULL, NULL, 'eglise_locale',
  (SELECT id FROM type_programme WHERE nom='Fiaraha-mivavaka'), ARRAY[(SELECT id FROM departement WHERE nom='FIPIKRI')]),
($$Sabatan'ny FIPIKRI (FIPIKRI)$$, '2026-12-05', false, 'Sabbat FIPIKRI', NULL, NULL, NULL, 'eglise_locale',
  (SELECT id FROM type_programme WHERE nom='Sabbat spécial'), ARRAY[(SELECT id FROM departement WHERE nom='FIPIKRI')]),
($$Andron'ny fanentanana ara-pahasalamana$$, '2026-12-12', false, 'Journée de sensibilisation à la paix', NULL, NULL, NULL, 'eglise_locale',
  (SELECT id FROM type_programme WHERE nom='Journée de prière'), '{}'),
($$Jour de Noël$$, '2026-12-25', true, '25 décembre - Noël', NULL, NULL, NULL, 'mondiale',
  (SELECT id FROM type_programme WHERE nom='Jour férié'), '{}');

-- =====================================================================
-- Fin du seed
-- =====================================================================
