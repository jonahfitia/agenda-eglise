# Agenda Église (HTML/CSS/JS + Supabase)

Site statique : aucun serveur Flask requis. Ouvrir `index.html` directement dans le navigateur (ou via un serveur statique).

## Lancer
Ouvrir `index.html` dans le navigateur, ou servir le dossier avec un serveur statique :
```bash
python -m http.server 8000
# puis http://127.0.0.1:8000
```

## Configuration
Les clés Supabase sont dans `static/js/config.js` :
- `SUPABASE_URL`
- `SUPABASE_PUBLISHABLE_KEY` (clé publique, utilisable côté client)

La clé secrète (`SUPABASE_SECRET_KEY`) n'est **jamais** exposée côté client.

## Structure
- `index.html` — point d'entrée
- `static/css/style.css` — styles
- `static/js/config.js` — configuration Supabase
- `static/js/app.js` — logique application (appels Supabase REST + récurrence en JS)
- `static/logo/` — logos des départements
- `schema.sql` — schéma Supabase à exécuter une fois dans l'éditeur SQL

## Données
Les événements et départements sont lus/écrits directement sur l'API REST Supabase (`rest/v1/departement` et `rest/v1/programme`).
