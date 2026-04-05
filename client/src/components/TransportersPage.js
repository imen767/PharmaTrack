import React, { useState } from "react";
import TransporterDetails from "./TransporterDetails";
import "../css/Transporters.css";

const TransportersPage = ({ transporters, confirmedAlerts }) => {
  const [selectedTransporter, setSelectedTransporter] = useState(null);

  if (selectedTransporter) {
    return (
      <TransporterDetails
        transporter={selectedTransporter}
        confirmedAlerts={confirmedAlerts}
        onBack={() => setSelectedTransporter(null)}
      />
    );
  }

  return (
    <div className="transporters-page">
      <h1>Transporteurs</h1>
      {transporters.length === 0 ? (
        <p>Aucun transporteur disponible.</p>
      ) : (
        <div className="transporters-list">
          {transporters.map((t) => {
            // Compter les alertes non confirmées pour ce transporteur
            const transporterAlertKeys = [];
            (t.commands || []).forEach((cmd) => {
              (cmd.anomalyHistory || []).forEach((a) => {
                transporterAlertKeys.push(
                  `${a.commandId}_${a.sensorType}_${a.time}`
                );
              });
            });

            const unconfirmedCount = transporterAlertKeys.filter(
              (key) =>
                !(confirmedAlerts || []).find(
                  (ca) => ca.alertKey === key && ca.confirmed
                )
            ).length;

            return (
              <div
                key={t._id}
                className="transporter-card"
                onClick={() => setSelectedTransporter(t)}
              >
                <h2>{t.name || t.email}</h2>
                <p>
                  <strong>Commandes:</strong> {t.orders}
                </p>
                <p>
                  <strong>ID:</strong> {t._id}
                </p>
                {unconfirmedCount > 0 && (
                  <p className="alert-badge">
                    ⚠️ {unconfirmedCount} alerte(s) non confirmée(s)
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default TransportersPage;