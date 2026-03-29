import React, { useState } from "react";
import "../css/Transporters.css";
import CommandDetails from "./CommandDetails";

const TransporterDetails = ({ transporter, goBack, sensorData }) => {

  const [selectedCommand, setSelectedCommand] = useState(null);

  // 👉 si commande sélectionnée
  if (selectedCommand) {
    return (
      <CommandDetails
        command={selectedCommand}
        sensorData={sensorData.filter(
          (d) => d.lotId === selectedCommand.lotId
        )}
        goBack={() => setSelectedCommand(null)}
      />
    );
  }

  return (
    <div>

      <button onClick={goBack}>← Retour</button>

      <h2>{transporter.name}</h2>

      <p>{transporter.vehicle || "Véhicule non défini"}</p>

      <h3>Commandes</h3>

      {transporter.commands.length === 0 ? (
        <p>Aucune commande</p>
      ) : (
        transporter.commands.map((cmd) => (
          <div key={cmd._id} className="transporter-card">

            <h3>{cmd.product}</h3>

            <p>Lot: {cmd.lotId}</p>
            <p>Quantité: {cmd.quantity}</p>
            <p>Status: {cmd.status}</p>

            <button onClick={() => setSelectedCommand(cmd)}>
              Voir la commande →
            </button>

          </div>
        ))
      )}

    </div>
  );
};

export default TransporterDetails;