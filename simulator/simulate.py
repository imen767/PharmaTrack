import json
import time
import random
from awscrt import mqtt
from awsiot import mqtt_connection_builder

# Configuration
ENDPOINT = "a2y8kts907cpwm-ats.iot.us-east-1.amazonaws.com"
CERT = "./certs/certificate.pem.crt"
KEY = "./certs/private.pem.key"
ROOT_CA = "./certs/AmazonRootCA1.pem"
CLIENT_ID = "ESP32_PharmaTrack"
COMMANDE_ID = "69d42c768f60906b5f5c06ec"  # Commande IN_TRANSIT — Pharmacie Ibn Sina

# ── Trajet aller unique dans Sfax ────────────────────────────────
# Départ  : Pharmacie Centrale  (34.7406, 10.7603)
# Arrivée : Pharmacie Ibn Sina  (34.7350, 10.7550)
START = {"lat": 34.7406, "lng": 10.7603, "name": "Pharmacie Centrale"}
DEST  = {"lat": 34.7350, "lng": 10.7550, "name": "Pharmacie Ibn Sina"}

# 12 waypoints simulant une route urbaine réaliste (~700 m)
WAYPOINTS = [
    (34.7406, 10.7603),
    (34.7400, 10.7598),
    (34.7395, 10.7593),
    (34.7390, 10.7588),
    (34.7385, 10.7582),
    (34.7380, 10.7576),
    (34.7374, 10.7570),
    (34.7368, 10.7564),
    (34.7362, 10.7558),
    (34.7357, 10.7554),
    (34.7352, 10.7551),
    (34.7350, 10.7550),   # Arrivée exacte
]

INTERVAL = 4   # secondes entre chaque envoi

def noise(v, sigma=0.00005):
    """Léger bruit GPS pour simuler un vrai capteur."""
    return round(v + random.gauss(0, sigma), 6)

# ── Connexion AWS IoT Core ───────────────────────────────────────
connection = mqtt_connection_builder.mtls_from_path(
    endpoint=ENDPOINT,
    cert_filepath=CERT,
    pri_key_filepath=KEY,
    ca_filepath=ROOT_CA,
    client_id=CLIENT_ID,
    clean_session=False,
    keep_alive_secs=30,
)

print("Connexion a AWS IoT Core...")
connect_future = connection.connect()
connect_future.result()
print(f"Connecte !")
print(f"Commande   : {COMMANDE_ID}")
print(f"Depart     : {START['name']}  ({START['lat']}, {START['lng']})")
print(f"Arrivee    : {DEST['name']} ({DEST['lat']}, {DEST['lng']})")
print(f"Waypoints  : {len(WAYPOINTS)} | Intervalle : {INTERVAL}s")
print(f"Duree est. : ~{len(WAYPOINTS) * INTERVAL}s")
print("-" * 65)

try:
    for idx, (wp_lat, wp_lng) in enumerate(WAYPOINTS):
        lat = noise(wp_lat)
        lng = noise(wp_lng)

        # Capteurs — pic de température au waypoint 6 pour déclencher une alerte demo
        # Seuils Ibn Sina : temp[2-25°C], hum[30-75%], light[0-150lux]
        if idx == 6:
            temp = round(random.uniform(27, 30), 1)   # ⚠️ dépasse tempHigh=25
        else:
            temp = round(random.uniform(4, 10), 1)
        hum   = round(random.uniform(35, 65), 1)
        light = round(random.uniform(20, 90), 1)

        is_last = (idx == len(WAYPOINTS) - 1)

        # ── Publish capteurs ─────────────────────────────────────
        connection.publish(
            topic="pharma/sensor/temp",
            payload=json.dumps({"value": temp, "commandeId": COMMANDE_ID}),
            qos=mqtt.QoS.AT_LEAST_ONCE,
        )
        connection.publish(
            topic="pharma/sensor/hum",
            payload=json.dumps({"value": hum, "commandeId": COMMANDE_ID}),
            qos=mqtt.QoS.AT_LEAST_ONCE,
        )
        connection.publish(
            topic="pharma/sensor/light",
            payload=json.dumps({"value": light, "commandeId": COMMANDE_ID}),
            qos=mqtt.QoS.AT_LEAST_ONCE,
        )

        # ── Publish GPS ──────────────────────────────────────────
        connection.publish(
            topic="pharma/sensor/gps",
            payload=json.dumps({
                "commandeId": COMMANDE_ID,
                "lat": lat,
                "lng": lng,
                "startName": START["name"],
                "destLat":   DEST["lat"],
                "destLng":   DEST["lng"],
                "destName":  DEST["name"],
            }),
            qos=mqtt.QoS.AT_LEAST_ONCE,
        )

        # ── Device Shadow ────────────────────────────────────────
        connection.publish(
            topic="$aws/things/ESP32_PharmaTrack/shadow/update",
            payload=json.dumps({
                "state": {
                    "reported": {
                        "temperature": temp,
                        "humidity": hum,
                        "light": light,
                        "lat": lat,
                        "lng": lng,
                        "commandeId": COMMANDE_ID,
                        "connected": not is_last,
                    }
                }
            }),
            qos=mqtt.QoS.AT_LEAST_ONCE,
        )

        progress = f"{idx + 1}/{len(WAYPOINTS)}"
        tag = " *** ARRIVE ***" if is_last else ""
        print(f"[{progress}] GPS=({lat:.5f}, {lng:.5f})  temp={temp}°C  hum={hum}%  light={light}lux{tag}")

        if is_last:
            break

        time.sleep(INTERVAL)

    print("\nSimulation terminee — le camion est arrive a destination.")
    print("Les donnees sont conservees dans DynamoDB (visible apres refresh).")

except KeyboardInterrupt:
    print("\nSimulation interrompue par l'utilisateur.")

finally:
    connection.publish(
        topic="$aws/things/ESP32_PharmaTrack/shadow/update",
        payload=json.dumps({"state": {"reported": {"connected": False}}}),
        qos=mqtt.QoS.AT_LEAST_ONCE,
    )
    time.sleep(1)
    connection.disconnect()
    print("Deconnecte.")
