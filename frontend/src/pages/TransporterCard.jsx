import React from "react";
import "../templates/AdminDashboard.css";
const TransporterCard = ({ transporter }) => {
  return (
    <div className="transporter-card">
      <h3>{transporter.nameU}</h3>
      <p> From : A → B</p>
      <p> commandes en cours</p>
      <button>Voir les détails →</button>
    </div>
  );
};

export default TransporterCard;