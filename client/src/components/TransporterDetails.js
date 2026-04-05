import React, { useState } from "react";
import CommandDetails from "./CommandDetails";
import "../css/Transporters.css";

const TransporterDetails = ({ transporter, confirmedAlerts, onBack }) => {
  const [selectedCommand, setSelectedCommand] = useState(null);

  if (selectedCommand) {
    return (
      <CommandDetails
        command={selectedCommand}
        confirmedAlerts={confirmedAlerts}
        onBack={() => setSelectedCommand(null)}
      />
    );
  }

  return (
    <div className="transporter-details">
      <button className="back-button" onClick={onBack}>
        ← Retour aux transporteurs
      </button>

      <div className="transporter-header">
        <h1>{transporter.name || transporter.email}</h1>
        <p>ID: {transporter._id}</p>
        <p>Total Commandes: {transporter.orders}</p>
      </div>

      {transporter.commands.length === 0 ? (
        <p className="no-data">Ce transporteur n'a aucune commande.</p>
      ) : (
        <div className="commands-grid">
          {transporter.commands.map((cmd, index) => {
            // Compter alertes pour cette commande
            const cmdAlerts = (cmd.anomalyHistory || []).map((a) => {
              const alertKey = `${a.commandId}_${a.sensorType}_${a.time}`;
              const isConfirmed = (confirmedAlerts || []).find(
                (ca) => ca.alertKey === alertKey && ca.confirmed
              );
              return { ...a, alertKey, confirmed: !!isConfirmed };
            });

            const unconfirmedCount = cmdAlerts.filter(
              (a) => !a.confirmed
            ).length;
            const totalAlerts = cmdAlerts.length;

            return (
              <div key={cmd._id} className="command-card-pro">
                <div className="card-header">
                  <h3>Commande #{index + 1}</h3>
                  <span className={`status ${cmd.status?.replace(" ", "-")}`}>
                    {cmd.status}
                  </span>
                </div>

                <p>
                  <strong>Lot:</strong> {cmd.lotId}
                </p>

                <div className="products">
                  <strong>Produits:</strong>
                  {cmd.products?.length > 0 ? (
                    cmd.products.map((p, i) => (
                      <p key={i}>
                        • {p.name} ({p.quantity})
                      </p>
                    ))
                  ) : (
                    <p>N/A</p>
                  )}
                </div>

                {cmd.sensorData?.length > 0 && (
                  <div className="sensor-preview">
                    <p>
                      🌡️{" "}
                      {cmd.sensorData.slice(-1)[0]?.value?.temperature ?? "N/A"}
                      °C
                    </p>
                    <p>
                      💧{" "}
                      {cmd.sensorData.slice(-1)[0]?.value?.humidity ?? "N/A"}%
                    </p>
                    <p>
                      💡 {cmd.sensorData.slice(-1)[0]?.value?.light ?? "N/A"}
                    </p>
                  </div>
                )}

                {/* ✅ Badge alertes */}
                {totalAlerts > 0 && (
                  <div
                    className="alerts-summary"
                    style={{
                      marginTop: "10px",
                      padding: "8px",
                      borderRadius: "6px",
                      background:
                        unconfirmedCount > 0 ? "#fff3cd" : "#d4edda",
                      fontSize: "13px",
                    }}
                  >
                    {unconfirmedCount > 0 ? (
                      <span>
                        ⚠️ {unconfirmedCount}/{totalAlerts} alerte(s) non
                        fixée(s)
                      </span>
                    ) : (
                      <span>✅ {totalAlerts} alerte(s) toutes fixées</span>
                    )}
                  </div>
                )}

                <button
                  className="details-btn"
                  onClick={() => setSelectedCommand(cmd)}
                >
                  Voir détails
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default TransporterDetails;