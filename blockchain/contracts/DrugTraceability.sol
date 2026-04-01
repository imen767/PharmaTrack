// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract DrugTraceability {

    // =========================
    // 📦 COMMANDE
    // =========================

    struct Commande {
        string commandeId;
        string description;
        uint256 timestamp;
    }

    mapping(string => Commande) public commandes;

    event CommandeRegistered(
        string indexed commandeId,
        string description,
        uint256 timestamp
    );

    function registerCommande(
        string memory commandeId,
        string memory description
    ) public {

        commandes[commandeId] = Commande(
            commandeId,
            description,
            block.timestamp
        );

        emit CommandeRegistered(
            commandeId,
            description,
            block.timestamp
        );
    }

    function getCommande(string memory commandeId)
        public
        view
        returns (
            string memory description,
            uint256 timestamp
        )
    {
        Commande memory c = commandes[commandeId];
        return (c.description, c.timestamp);
    }

    // =========================
    // 🚨 ALERT
    // =========================

    struct Alert {
        string commandeId;
        string alertType;
        address sender;
        uint256 timestamp;
    }

    Alert[] public alerts;

    event AlertReported(
        string indexed commandeId,
        string indexed alertType,
        address sender,
        uint256 timestamp
    );

    function reportAlert(
        string memory commandeId,
        string memory alertType
    ) public {

        alerts.push(Alert(
            commandeId,
            alertType,
            msg.sender,
            block.timestamp
        ));

        emit AlertReported(
            commandeId,
            alertType,
            msg.sender,
            block.timestamp
        );
    }

    function getAlertsCount() public view returns (uint256) {
        return alerts.length;
    }

    function getAlert(uint256 index)
        public
        view
        returns (
            string memory commandeId,
            string memory alertType,
            address sender,
            uint256 timestamp
        )
    {
        Alert memory a = alerts[index];
        return (a.commandeId, a.alertType, a.sender, a.timestamp);
    }

    // =========================
    // 🔍 FILTRAGE PAR COMMANDE
    // =========================

    function getAlertsByCommande(string memory commandeId)
        public
        view
        returns (uint256[] memory)
    {
        // Compter d'abord
        uint256 count = 0;
        for (uint256 i = 0; i < alerts.length; i++) {
            if (keccak256(bytes(alerts[i].commandeId)) == keccak256(bytes(commandeId))) {
                count++;
            }
        }

        // Remplir le tableau
        uint256[] memory result = new uint256[](count);
        uint256 j = 0;
        for (uint256 i = 0; i < alerts.length; i++) {
            if (keccak256(bytes(alerts[i].commandeId)) == keccak256(bytes(commandeId))) {
                result[j] = i;
                j++;
            }
        }

        return result;
    }
}