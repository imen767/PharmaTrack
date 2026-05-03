"""
Test local des Lambda SmartFilter sans déploiement AWS.
Utilise les vraies tables DynamoDB — nécessite AWS credentials configurées.

Usage : python test_local.py
"""

import time
import sys
import os
from pathlib import Path

# ── Charger les credentials AWS depuis backend/.env ──────────────
env_path = Path(__file__).parents[2] / "backend" / ".env"
for line in env_path.read_text().splitlines():
    line = line.strip()
    if line and not line.startswith("#") and "=" in line:
        key, _, val = line.partition("=")
        os.environ.setdefault(key.strip(), val.strip())

# Vérification rapide
for var in ("AWS_REGION", "AWS_ACCESS_KEY_ID", "AWS_SECRET_ACCESS_KEY"):
    if not os.environ.get(var):
        print(f"❌ Manquant dans backend/.env : {var}")
        sys.exit(1)

# boto3 lit AWS_DEFAULT_REGION
os.environ["AWS_DEFAULT_REGION"] = os.environ["AWS_REGION"]

# ── Ajouter le dossier lambda au path ────────────────────────────
sys.path.insert(0, os.path.dirname(__file__))

import smart_sensor_filter as sensor_fn
import smart_gps_filter    as gps_fn

COMMANDE_ID = "69cabbe746115213614ae91f"

def ts():
    return int(time.time() * 1000)

def separator(title):
    print(f"\n{'─' * 50}")
    print(f"  {title}")
    print('─' * 50)


# ─────────────────────────────────────────────────
# TEST 1 : Première mesure → doit toujours sauvegarder
# ─────────────────────────────────────────────────
separator("TEST 1 — Première mesure (doit SAUVEGARDER)")
result = sensor_fn.lambda_handler({
    "commandeId":  COMMANDE_ID,
    "sensorType":  "temp",
    "sensorValue": 4.2,
    "ts":          ts(),
}, None)
assert result["saved"] == True, "FAIL: première mesure doit être sauvegardée"
print(f"✅ OK — {result}")


# ─────────────────────────────────────────────────
# TEST 2 : Même valeur immédiatement → doit ignorer
# ─────────────────────────────────────────────────
separator("TEST 2 — Même valeur < 60s (doit IGNORER)")
result = sensor_fn.lambda_handler({
    "commandeId":  COMMANDE_ID,
    "sensorType":  "temp",
    "sensorValue": 4.3,   # delta = 0.1°C < 0.5°C
    "ts":          ts() + 5_000,   # +5s
}, None)
assert result["saved"] == False, "FAIL: valeur stable doit être ignorée"
print(f"✅ OK — {result}")


# ─────────────────────────────────────────────────
# TEST 3 : Delta significatif → doit sauvegarder
# ─────────────────────────────────────────────────
separator("TEST 3 — Delta temp > 0.5°C (doit SAUVEGARDER)")
result = sensor_fn.lambda_handler({
    "commandeId":  COMMANDE_ID,
    "sensorType":  "temp",
    "sensorValue": 5.8,   # delta = 1.6°C > 0.5°C
    "ts":          ts() + 10_000,
}, None)
assert result["saved"] == True, "FAIL: delta significatif doit être sauvegardé"
print(f"✅ OK — {result}")


# ─────────────────────────────────────────────────
# TEST 4 : Time gate (60s écoulées) → doit sauvegarder
# ─────────────────────────────────────────────────
separator("TEST 4 — 60s écoulées (doit SAUVEGARDER)")
result = sensor_fn.lambda_handler({
    "commandeId":  COMMANDE_ID,
    "sensorType":  "temp",
    "sensorValue": 5.9,   # delta faible
    "ts":          ts() + 70_000,  # +70s
}, None)
assert result["saved"] == True, "FAIL: time gate 60s doit déclencher sauvegarde"
print(f"✅ OK — {result}")


# ─────────────────────────────────────────────────
# TEST 5 : Humidité et luminosité (types différents)
# ─────────────────────────────────────────────────
separator("TEST 5 — Première mesure hum + light (doivent SAUVEGARDER)")
for stype, val in [("hum", 45.0), ("light", 112.0)]:
    result = sensor_fn.lambda_handler({
        "commandeId":  COMMANDE_ID,
        "sensorType":  stype,
        "sensorValue": val,
        "ts":          ts(),
    }, None)
    assert result["saved"] == True, f"FAIL: première mesure {stype}"
    print(f"✅ OK {stype} — {result}")


# ─────────────────────────────────────────────────
# TEST 6 : GPS — premier point
# ─────────────────────────────────────────────────
separator("TEST 6 — Premier GPS (doit SAUVEGARDER)")
result = gps_fn.lambda_handler({
    "commandeId": COMMANDE_ID,
    "lat":        34.7406,
    "lng":        10.7603,
    "startName":  "Pharmacie Centrale",
    "destLat":    34.7481,
    "destLng":    10.7756,
    "destName":   "Pharmacie El Amal",
    "ts":         ts(),
}, None)
assert result["saved"] == True, "FAIL: premier GPS doit être sauvegardé"
print(f"✅ OK — {result}")


# ─────────────────────────────────────────────────
# TEST 7 : GPS — camion immobile (< 50m, < 30s)
# ─────────────────────────────────────────────────
separator("TEST 7 — GPS immobile (doit IGNORER)")
result = gps_fn.lambda_handler({
    "commandeId": COMMANDE_ID,
    "lat":        34.7407,   # ~11m de différence
    "lng":        10.7604,
    "ts":         ts() + 10_000,   # +10s
}, None)
assert result["saved"] == False, "FAIL: GPS immobile doit être ignoré"
print(f"✅ OK — {result}")


# ─────────────────────────────────────────────────
# TEST 8 : GPS — camion a avancé > 50m
# ─────────────────────────────────────────────────
separator("TEST 8 — GPS déplacé > 50m (doit SAUVEGARDER)")
result = gps_fn.lambda_handler({
    "commandeId": COMMANDE_ID,
    "lat":        34.7450,   # ~490m depuis départ
    "lng":        10.7650,
    "ts":         ts() + 20_000,
}, None)
assert result["saved"] == True, "FAIL: déplacement > 50m doit être sauvegardé"
print(f"✅ OK — {result}")


print(f"\n{'═' * 50}")
print("  ✅ TOUS LES TESTS PASSÉS")
print('═' * 50)
