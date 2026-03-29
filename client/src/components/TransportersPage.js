import React, { useState } from "react";
import TransporterDetails from "./TransporterDetails";
import "../css/Transporters.css";

const TransportersPage = ({ transporters, sensorData }) => {

  const [selected, setSelected] = useState(null);

  if (selected) {
    return (
      <TransporterDetails
        transporter={selected}
        sensorData={sensorData}
        goBack={() => setSelected(null)}
      />
    );
  }

  return (
    <div>
      <h2>Suivez vos transporteurs et leurs cargaisons pharmaceutiques</h2>

      {transporters.map((t) => (
        <div key={t._id} className="transporter-card">
          <h3>{t.name}</h3>

          <p>{t.vehicle || "Véhicule non défini"}</p>

          <p><b>En transport</b></p>

          <p>{t.route || "Route non définie"}</p>

          <p>{t.orders} commandes en cours</p>

          <button onClick={() => setSelected(t)}>
            Voir les détails →
          </button>
        </div>
      ))}
    </div>
  );
};

export default TransportersPage;