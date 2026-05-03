"""
Lambda : SmartSensorFilter
Déclenchée par IoT Rule sur 'pharma/sensor/+' (hors GPS).

Logique :
  1. Première mesure de la commande → toujours sauvegarder
  2. >= 60s depuis la dernière sauvegarde → sauvegarder
  3. Delta valeur > seuil → sauvegarder
  sinon → ignorer

Tables DynamoDB utilisées :
  - PharmaTrack_SensorData  (PK: commandeId, SK: ts)  → stockage final
  - PharmaTrack_SensorState (PK: deviceKey)            → état interne
"""

import json
import time
import boto3
from decimal import Decimal

dynamodb = boto3.resource("dynamodb")
sensor_table = dynamodb.Table("PharmaTrack_SensorData")
state_table  = dynamodb.Table("PharmaTrack_SensorState")

# Variation minimale pour déclencher une sauvegarde
DELTA = {
    "temp":  0.5,   # °C
    "hum":   2.0,   # %
    "light": 10.0,  # lux
}

TIME_GATE_MS = 60 * 1000  # 60 secondes


def lambda_handler(event, context):
    commande_id = event.get("commandeId")
    sensor_type = event.get("sensorType")
    raw_value   = event.get("sensorValue")
    ts          = event.get("ts") or int(time.time() * 1000)

    if not commande_id or not sensor_type or raw_value is None:
        print(f"⚠️  Champs manquants : {event}")
        return {"saved": False, "reason": "missing_fields"}

    value      = float(raw_value)
    device_key = f"{commande_id}#{sensor_type}"

    # Récupérer le dernier état connu
    resp = state_table.get_item(Key={"deviceKey": device_key})
    last = resp.get("Item")

    should_save = False
    reason      = ""

    if not last:
        should_save = True
        reason      = "first_reading"
    else:
        elapsed = ts - int(last["lastTs"])
        delta   = abs(value - float(last["lastValue"]))

        if elapsed >= TIME_GATE_MS:
            should_save = True
            reason      = f"time_gate ({elapsed // 1000}s)"
        elif delta >= DELTA.get(sensor_type, 1.0):
            should_save = True
            reason      = f"delta_gate (Δ{delta:.2f})"

    if should_save:
        sensor_table.put_item(Item={
            "commandeId":  commande_id,
            "ts":          ts,
            "sensorType":  sensor_type,
            "sensorValue": Decimal(str(round(value, 2))),
        })
        state_table.put_item(Item={
            "deviceKey":  device_key,
            "lastValue":  Decimal(str(round(value, 2))),
            "lastTs":     ts,
        })
        print(f"✅ SAVED   {sensor_type}={value} | commande={commande_id} | [{reason}]")
    else:
        print(f"⏭️  SKIPPED {sensor_type}={value} | commande={commande_id} | [no change]")

    return {"saved": should_save, "reason": reason}
