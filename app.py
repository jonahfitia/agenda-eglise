"""Agenda de l'église : Flask + Supabase REST + FullCalendar.

Lancer :  pip install -r requirements.txt  puis  python app.py   -> http://127.0.0.1:5000

Configuration Supabase :
1. Définir SUPABASE_URL et SUPABASE_SECRET_KEY (ou SUPABASE_PUBLISHABLE_KEY) dans .env
2. Exécuter schema.sql dans l'éditeur SQL de Supabase
"""
import os
from datetime import date, timedelta

from dotenv import load_dotenv
from flask import Flask, jsonify, render_template, request
import httpx

load_dotenv()

app = Flask(__name__)

SUPABASE_URL = os.environ.get("SUPABASE_URL")
SUPABASE_SECRET_KEY = os.environ.get("SUPABASE_SECRET_KEY")
SUPABASE_PUBLISHABLE_KEY = os.environ.get("SUPABASE_PUBLISHABLE_KEY")

if not SUPABASE_URL:
    raise RuntimeError("SUPABASE_URL must be set in .env")


def _resolve_key():
    for key in (SUPABASE_SECRET_KEY, SUPABASE_PUBLISHABLE_KEY):
        if key:
            return key
    raise RuntimeError("No valid Supabase key found. Set SUPABASE_SECRET_KEY or SUPABASE_PUBLISHABLE_KEY in .env")


def _headers():
    return {
        "apikey": _resolve_key(),
        "Authorization": f"Bearer {_resolve_key()}",
        "Content-Type": "application/json",
        "Prefer": "return=representation",
    }


def _rest(method, table, path="", params=None, json_body=None):
    url = f"{SUPABASE_URL}/rest/v1/{table}{path}"
    resp = httpx.request(method, url, headers=_headers(), params=params, json=json_body, timeout=30.0)
    if resp.status_code >= 400:
        try:
            detail = resp.json()
        except Exception:
            detail = resp.text
        raise RuntimeError(f"Supabase {method} {table}: {resp.status_code} {detail}")
    if resp.status_code == 204 or not resp.content:
        return None
    return resp.json()


DEPARTEMENTS_TABLE = "departement"
PROGRAMMES_TABLE = "programme"


# ---------------------------------------------------------------------------
# Presets de récurrence (génération de dates "en un seul coup")
# ---------------------------------------------------------------------------

def _first_saturday(year: int, month: int) -> date:
    d = date(year, month, 1)
    days_ahead = (5 - d.weekday()) % 7  # lundi=0, samedi=5
    return d + timedelta(days=days_ahead)


def _last_saturday(year: int, month: int) -> date:
    if month == 12:
        next_month = date(year + 1, 1, 1)
    else:
        next_month = date(year, month + 1, 1)
    last_day = next_month - timedelta(days=1)
    days_back = (last_day.weekday() - 5) % 7
    return last_day - timedelta(days=days_back)


def generate_recurrence_dates(start: date, preset: str, count: int = 12):
    """Retourne une liste de dates selon le preset."""
    if preset == "none":
        return [start]

    dates = []
    y, m = start.year, start.month

    if preset == "sabbat_mensuel":
        for i in range(count):
            target_month = m + i
            target_year = y + (target_month - 1) // 12
            target_month = ((target_month - 1) % 12) + 1
            dates.append(_first_saturday(target_year, target_month))

    elif preset == "sabbat_trimestriel":
        trimestre_starts = [1, 4, 7, 10]
        for i in range(count):
            idx = i % 4
            target_year = y + (m + i * 3 - 1) // 12
            target_month = trimestre_starts[idx]
            dates.append(_first_saturday(target_year, target_month))

    elif preset == "treizieme_sabbat":
        trimestre_ends = [3, 6, 9, 12]
        for i in range(count):
            target_year = y + (m + i * 3 - 1) // 12
            target_month = trimestre_ends[i % 4]
            dates.append(_last_saturday(target_year, target_month))

    elif preset == "comite":
        for i in range(count):
            dates.append(start + timedelta(weeks=i))

    else:
        return [start]

    return dates


# ---------------------------------------------------------------------------
# Helpers Supabase REST
# ---------------------------------------------------------------------------

def _departement_doc(data):
    return {
        "id": data["id"],
        "nom": data["nom"],
        "logo": data.get("logo"),
    }


def _programme_doc(data):
    dep_ids = data.get("departement_ids") or []
    departements = []
    if dep_ids:
        rows = _rest("GET", DEPARTEMENTS_TABLE, params={"select": "id,nom,logo", "id": f"in.({','.join(dep_ids)})"})
        for d in rows or []:
            departements.append(_departement_doc(d))
    return {
        "id": data["id"],
        "titre": data["titre"],
        "contenu": data.get("contenu"),
        "date": data["date"],
        "heure": data.get("heure"),
        "lieu": data.get("lieu"),
        "type": data.get("type"),
        "departements": departements,
    }


# ---------------------------------------------------------------------------
# Routes API : départements
# ---------------------------------------------------------------------------

@app.get("/api/departements")
def list_departements():
    rows = _rest("GET", DEPARTEMENTS_TABLE, params={"order": "nom.asc"})
    departements = [_departement_doc(d) for d in rows or []]
    return jsonify(departements)


@app.post("/api/departements")
def create_departement():
    data = request.get_json(silent=True) or {}
    nom = (data.get("nom") or "").strip()
    logo = (data.get("logo") or "").strip() or None
    if not nom:
        return jsonify(error="Le nom du département est obligatoire."), 400
    rows = _rest("POST", DEPARTEMENTS_TABLE, json_body={"nom": nom, "logo": logo})
    return jsonify(_departement_doc(rows[0])), 201


@app.put("/api/departements/<string:dep_id>")
def update_departement(dep_id):
    data = request.get_json(silent=True) or {}
    nom = (data.get("nom") or "").strip()
    logo = (data.get("logo") or "").strip() or None
    if not nom:
        return jsonify(error="Le nom du département est obligatoire."), 400
    rows = _rest("GET", DEPARTEMENTS_TABLE, params={"select": "id", "id": f"eq.{dep_id}"})
    if not rows:
        return jsonify(error="Département introuvable."), 404
    rows = _rest("PATCH", DEPARTEMENTS_TABLE, path=f"?id=eq.{dep_id}", json_body={"nom": nom, "logo": logo})
    return jsonify(_departement_doc(rows[0]))


@app.delete("/api/departements/<string:dep_id>")
def delete_departement(dep_id):
    _rest("DELETE", DEPARTEMENTS_TABLE, path=f"?id=eq.{dep_id}")
    return "", 204


# ---------------------------------------------------------------------------
# Routes API : programmes (événements)
# ---------------------------------------------------------------------------

@app.get("/api/events")
def list_events():
    rows = _rest("GET", PROGRAMMES_TABLE, params={"order": "date.asc"})
    programmes = [_programme_doc(p) for p in rows or []]
    return jsonify(programmes)


@app.post("/api/events")
def create_event():
    data = request.get_json(silent=True) or {}
    titre = (data.get("titre") or "").strip()
    contenu = (data.get("contenu") or "").strip()
    date_str = (data.get("date") or "").strip()
    heure_str = (data.get("heure") or "").strip() or None
    lieu = (data.get("lieu") or "").strip()
    type_val = (data.get("type") or "").strip()
    departements = data.get("departements") or []
    preset = (data.get("preset") or "none").strip()
    count = int(data.get("count") or 12)

    if not titre or not date_str or not type_val:
        return jsonify(error="Titre, date et type sont obligatoires."), 400

    valid_types = {"eglise_locale", "district", "federation", "mondiale"}
    if type_val not in valid_types:
        return jsonify(error="Type invalide."), 400

    try:
        start_date = date.fromisoformat(date_str)
    except ValueError:
        return jsonify(error="Date invalide."), 400

    heure = None
    if heure_str:
        try:
            h, mi = heure_str.split(":")
            heure = f"{h.zfill(2)}:{mi.zfill(2)}:00"
        except ValueError:
            return jsonify(error="Heure invalide."), 400

    dates = generate_recurrence_dates(start_date, preset, count)
    departement_ids = [d if isinstance(d, str) else d.get("id") for d in departements]

    created = []
    for d in dates:
        rows = _rest("POST", PROGRAMMES_TABLE, json_body={
            "titre": titre,
            "contenu": contenu,
            "date": d.isoformat(),
            "heure": heure,
            "lieu": lieu,
            "type": type_val,
            "departement_ids": departement_ids,
        })
        created.append(_programme_doc(rows[0]))

    return jsonify(created), 201


@app.put("/api/events/<string:event_id>")
def update_event(event_id):
    data = request.get_json(silent=True) or {}
    titre = (data.get("titre") or "").strip()
    contenu = (data.get("contenu") or "").strip()
    date_str = (data.get("date") or "").strip()
    heure_str = (data.get("heure") or "").strip() or None
    lieu = (data.get("lieu") or "").strip()
    type_val = (data.get("type") or "").strip()
    departements = data.get("departements") or []

    if not titre or not date_str or not type_val:
        return jsonify(error="Titre, date et type sont obligatoires."), 400

    valid_types = {"eglise_locale", "district", "federation", "mondiale"}
    if type_val not in valid_types:
        return jsonify(error="Type invalide."), 400

    try:
        date.fromisoformat(date_str)
    except ValueError:
        return jsonify(error="Date invalide."), 400

    heure = None
    if heure_str:
        try:
            h, mi = heure_str.split(":")
            heure = f"{h.zfill(2)}:{mi.zfill(2)}:00"
        except ValueError:
            return jsonify(error="Heure invalide."), 400

    rows = _rest("GET", PROGRAMMES_TABLE, params={"select": "id", "id": f"eq.{event_id}"})
    if not rows:
        return jsonify(error="Programme introuvable."), 404

    departement_ids = [d if isinstance(d, str) else d.get("id") for d in departements]

    rows = _rest("PATCH", PROGRAMMES_TABLE, path=f"?id=eq.{event_id}", json_body={
        "titre": titre,
        "contenu": contenu,
        "date": date_str,
        "heure": heure,
        "lieu": lieu,
        "type": type_val,
        "departement_ids": departement_ids,
    })
    return jsonify(_programme_doc(rows[0]))


@app.delete("/api/events/<string:event_id>")
def delete_event(event_id):
    _rest("DELETE", PROGRAMMES_TABLE, path=f"?id=eq.{event_id}")
    return "", 204


# ---------------------------------------------------------------------------
# Pages
# ---------------------------------------------------------------------------

@app.get("/")
def index():
    return render_template("index.html")


if __name__ == "__main__":
    app.run(debug=True)
