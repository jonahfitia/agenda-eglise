"""Agenda de l'église : Flask + Supabase REST + FullCalendar.

Lancer :  pip install -r requirements.txt  puis  python app.py   -> http://127.0.0.1:5000

Configuration Supabase :
1. Définir SUPABASE_URL et SUPABASE_SECRET_KEY (ou SUPABASE_PUBLISHABLE_KEY) dans .env
2. Exécuter schema.sql dans l'éditeur SQL de Supabase
"""
import os
from datetime import date, timedelta
from typing import Optional

from dateutil.rrule import rrule, DAILY, WEEKLY, MONTHLY, YEARLY, weekday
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
        "Content-type_programme": "application/json",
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


@app.errorhandler(RuntimeError)
def handle_runtime_error(exc):
    app.logger.error("%s", exc)
    return jsonify(error="Erreur serveur ou base de données. Consultez les logs."), 500


DEPARTEMENTS_TABLE = "departement"
PROGRAMMES_TABLE = "programme"

CATEGORIES = {"eglise_locale", "district", "region", "federation", "union", "division", "mondiale"}
type_programmeS_EVENTS = {"formation", "reunion", "fiaraha-mivavaka", "lasy", "autres"}


# ---------------------------------------------------------------------------
# Récurrence dynamique (remplace les anciens presets)
# ---------------------------------------------------------------------------

FREQ = {"daily": DAILY, "weekly": WEEKLY, "monthly": MONTHLY, "yearly": YEARLY}
MAX_OCC = 366          # plafond d'occurrences créées en une fois
DEFAULT_SPAN_DAYS = 730  # « jamais » = 2 ans maximum


def expand_dates(start: date, rec: Optional[dict]) -> list:
    """Retourne la liste des dates d'un événement selon la règle de récurrence.

    rec = {
      freq: daily|weekly|monthly|yearly,
      interval: int,
      byweekday: [0..6]            (weekly, 0 = lundi)
      monthly_mode: day|nth        (monthly)
      nth: 1|2|3|4|-1, weekday: 0..6   (monthly + nth)
      end: {type_programme: never|count|until, count: int, until: 'YYYY-MM-DD'}
    }
    """
    if not rec or rec.get("freq") not in FREQ:
        return [start]

    freq = rec["freq"]
    kw = {
        "freq": FREQ[freq],
        "interval": max(1, int(rec.get("interval") or 1)),
        "dtstart": start,
    }

    if freq == "weekly":
        days = [int(d) for d in (rec.get("byweekday") or [start.weekday()])]
        kw["byweekday"] = [d for d in days if 0 <= d <= 6] or [start.weekday()]
    elif freq == "monthly":
        if rec.get("monthly_mode") == "nth":
            nth = int(rec.get("nth") or 1)
            if nth not in (1, 2, 3, 4, -1):
                raise ValueError("Rang invalide.")
            wd = int(rec.get("weekday", start.weekday()))
            if not 0 <= wd <= 6:
                raise ValueError("Jour de la semaine invalide.")
            kw["byweekday"] = weekday(wd, nth)   # ex. 1er samedi, dernier samedi
        else:
            kw["bymonthday"] = start.day         # ex. le 5 de chaque mois

    end = rec.get("end") or {}
    if end.get("type_programme") == "count":
        kw["count"] = min(max(1, int(end.get("count") or 1)), MAX_OCC)
    elif end.get("type_programme") == "until" and end.get("until"):
        until = date.fromisoformat(end["until"])
        if until < start:
            raise ValueError("La date de fin doit être après la date de début.")
        kw["until"] = until
    else:
        kw["until"] = start + timedelta(days=DEFAULT_SPAN_DAYS)

    dates = [d.date() for d in rrule(**kw)][:MAX_OCC]
    if not dates:
        raise ValueError("Cette répétition ne génère aucune date.")
    return dates


# ---------------------------------------------------------------------------
# Helpers documents
# ---------------------------------------------------------------------------

def _departement_doc(data):
    return {
        "id": data["id"],
        "nom": data["nom"],
        "logo": data.get("logo"),
    }


def _programme_docs(rows):
    """Convertit des lignes `programme` en documents, avec UNE seule requête départements."""
    if not rows:
        return []
    deps = {}
    if any(r.get("departement_ids") for r in rows):
        found = _rest("GET", DEPARTEMENTS_TABLE, params={"select": "id,nom,logo"})
        deps = {d["id"]: _departement_doc(d) for d in found or []}
    return [{
        "id": r["id"],
        "titre": r["titre"],
        "date": r["date"],
        "jourferie": r.get("jourferie"),
        "contenu": r.get("contenu"),
        "lieu": r.get("lieu"),
        "heuredebut": r.get("heuredebut"),
        "heurefin": r.get("heurefin"),
        "category": r.get("category"),
        "type_programme": r.get("type_programme"),
        "departement_ids": r.get("departement_ids") or [],
        "departements": [deps[i] for i in (r.get("departement_ids") or []) if i in deps],
    } for r in rows]


def _parse_event(data):
    """Valide le corps d'un événement. Retourne (champs, erreur)."""
    titre = (data.get("titre") or "").strip()
    date_str = (data.get("date") or "").strip()
    category_val = (data.get("category") or "").strip()
    type_programme_val = (data.get("type_programme") or "").strip()
    jourferie = bool(data.get("jourferie"))

    if not titre or not date_str:
        return None, "Titre et date sont obligatoires."
    try:
        start = date.fromisoformat(date_str)
    except ValueError:
        return None, "Date invalide."

    if category_val and category_val not in CATEGORIES:
        return None, "Catégorie invalide."
    if type_programme_val and type_programme_val not in type_programmeS_EVENTS:
        return None, "type_programme invalide."

    heuredebut = None
    hd = (data.get("heuredebut") or "").strip() or None
    if hd:
        try:
            h, mi = hd.split(":")[:2]
            heuredebut = f"{h.zfill(2)}:{mi.zfill(2)}:00"
        except ValueError:
            return None, "Heure de début invalide."

    durée = None
    duree_val = data.get("durée")
    if duree_val is not None and duree_val != "":
        try:
            durée = f"{int(duree_val)} hours"
        except (ValueError, type_programmeError):
            return None, "Durée invalide."

    heurefin = None
    hf = (data.get("heurefin") or "").strip() or None
    if hf:
        try:
            h, mi = hf.split(":")[:2]
            heurefin = f"{h.zfill(2)}:{mi.zfill(2)}:00"
        except ValueError:
            return None, "Heure de fin invalide."

    if durée is not None and (not heuredebut or not heurefin):
        return None, "Heure de début et heure de fin obligatoires si une durée est définie."

    departements = data.get("departements") or []
    return {
        "start": start,
        "fields": {
            "titre": titre,
            "date": start.isoformat(),
            "jourferie": jourferie,
            "contenu": (data.get("contenu") or "").strip(),
            "lieu": (data.get("lieu") or "").strip(),
            "heuredebut": heuredebut,
            "heurefin": heurefin,
            "category": category_val or None,
            "type_programme": type_programme_val or None,
            "departement_ids": [d if isinstance(d, str) else d.get("id") for d in departements],
        },
    }, None


# ---------------------------------------------------------------------------
# Routes API : départements
# ---------------------------------------------------------------------------

@app.get("/api/departements")
def list_departements():
    rows = _rest("GET", DEPARTEMENTS_TABLE, params={"order": "nom.asc"})
    return jsonify([_departement_doc(d) for d in rows or []])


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
    return jsonify(_programme_docs(rows or []))


@app.post("/api/events")
def create_event():
    data = request.get_json(silent=True) or {}
    parsed, err = _parse_event(data)
    if err:
        return jsonify(error=err), 400

    try:
        dates = expand_dates(parsed["start"], data.get("recurrence"))
    except (ValueError, type_programmeError, KeyError) as exc:
        return jsonify(error=str(exc) or "Règle de répétition invalide."), 400

    payload = [{**parsed["fields"], "date": d.isoformat()} for d in dates]
    rows = _rest("POST", PROGRAMMES_TABLE, json_body=payload)   # un seul INSERT groupé
    return jsonify(_programme_docs(rows or [])), 201


@app.put("/api/events/<string:event_id>")
def update_event(event_id):
    data = request.get_json(silent=True) or {}
    parsed, err = _parse_event(data)
    if err:
        return jsonify(error=err), 400

    rows = _rest("GET", PROGRAMMES_TABLE, params={"select": "id", "id": f"eq.{event_id}"})
    if not rows:
        return jsonify(error="Programme introuvable."), 404

    rows = _rest("PATCH", PROGRAMMES_TABLE, path=f"?id=eq.{event_id}",
                 json_body={**parsed["fields"], "date": parsed["start"].isoformat()})
    return jsonify(_programme_docs(rows)[0])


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
    