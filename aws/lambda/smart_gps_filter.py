"""
Lambda : SmartGpsFilter
Déclenchée par IoT Rule sur 'pharma/sensor/gps'.

Logique :
  1. Premier point GPS de la commande → toujours sauvegarder
  2. >= 30s depuis le dernier point → sauvegarder
  3. Distance > 50m depuis le dernier point → sauvegarder
  sinon → ignorer (camion immobile ou données redondantes)

Tables DynamoDB utilisées :
  - PharmaTrack_GpsData    (PK: commandeId, SK: ts) → stockage final
  - PharmaTrack_SensorState (PK: deviceKey)          → état interne (partagée)
"""

import time
import math
import boto3
from decimal import Decimal

dynamodb  = boto3.resource("dynamodb")
gps_table = dynamodb.Table("PharmaTrack_GpsData")
state_table = dynamodb.Table("PharmaTrack_SensorState")

TIME_GATE_MS    = 30 * 1000   # 30 secondes
MIN_DISTANCE_KM = 0.05        # 50 mètres


def haversine_km(lat1, lng1, lat2, lng2):
    R = 6371
    dlat = math.radians(lat2 - lat1)
    dlng = math.radians(lng2 - lng1)
    a = (math.sin(dlat / 2) ** 2
         + math.cos(math.radians(lat1))
         * math.cos(math.radians(lat2))
         * math.sin(dlng / 2) ** 2)
    return R * 2 * math.asin(math.sqrt(a))


def lambda_handler(event, context):
    commande_id = event.get("commandeId")
    lat         = event.get("lat")
    lng         = event.get("lng")
    ts          = event.get("ts") or int(time.time() * 1000)

    if not commande_id or lat is None or lng is None:
        print(f"⚠️  Champs GPS manquants : {event}")
        return {"saved": False, "reason": "missing_fields"}

    lat = float(lat)
    lng = float(lng)
    device_key = f"{commande_id}#gps"

    resp = state_table.get_item(Key={"deviceKey": device_key})
    last = resp.get("Item")

    should_save = False
    reason      = ""

    if not last:
        should_save = True
        reason      = "first_gps"
    else:
        elapsed  = ts - int(last["lastTs"])
        distance = haversine_km(float(last["lastLat"]), float(last["lastLng"]), lat, lng)

        if elapsed >= TIME_GATE_MS:
            should_save = True
            reason      = f"time_gate ({elapsed // 1000}s)"
        elif distance >= MIN_DISTANCE_KM:
            should_save = True
            reason      = f"distance_gate ({distance * 1000:.0f}m)"

    if should_save:
        item = {
            "commandeId": commande_id,
            "ts":         ts,
            "lat":        Decimal(str(round(lat, 6))),
            "lng":        Decimal(str(round(lng, 6))),
        }
        for field in ("startName", "destLat", "destLng", "destName"):
            if event.get(field) is not None:
                val = event[field]
                item[field] = Decimal(str(val)) if isinstance(val, float) else val

        gps_table.put_item(Item=item)
        state_table.put_item(Item={
            "deviceKey": device_key,
            "lastLat":   Decimal(str(round(lat, 6))),
            "lastLng":   Decimal(str(round(lng, 6))),
            "lastTs":    ts,
        })
        print(f"✅ GPS SAVED  ({lat},{lng}) | commande={commande_id} | [{reason}]")
    else:
        print(f"⏭️  GPS SKIP   ({lat},{lng}) | commande={commande_id} | [immobile]")

    return {"saved": should_save, "reason": reason}
