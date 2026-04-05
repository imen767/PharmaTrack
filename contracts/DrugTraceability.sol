// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

contract DrugTraceability {

    struct Alert {
        string alertKey;       // ← NOUVEAU : clé unique stable
        string commandId;
        string alertType;
        uint256 value;
        uint256 threshold;
        address confirmedBy;
        uint256 confirmedAt;
    }

    Alert[] public alerts;

    // ── Mapping pour empêcher les doublons ──
    mapping(bytes32 => bool) public alertExists;

    event AlertRecorded(
        string indexed commandId,
        string indexed alertType,
        string alertKey,           // ← NOUVEAU
        uint256 value,
        uint256 threshold,
        address confirmedBy,
        uint256 confirmedAt
    );

    // 🔹 Confirmer une alerte (avec protection doublon)
    function recordAlert(
        string memory _alertKey,       // ← NOUVEAU paramètre
        string memory _commandId,
        string memory _alertType,
        uint256 _value,
        uint256 _threshold
    ) public {
        // ✅ Vérifier que cette alerte n'a pas déjà été confirmée
        bytes32 keyHash = keccak256(bytes(_alertKey));
        require(!alertExists[keyHash], "Alert already confirmed on-chain");

        // Marquer comme existante
        alertExists[keyHash] = true;

        alerts.push(Alert(
            _alertKey,
            _commandId,
            _alertType,
            _value,
            _threshold,
            msg.sender,
            block.timestamp
        ));

        emit AlertRecorded(
            _commandId,
            _alertType,
            _alertKey,
            _value,
            _threshold,
            msg.sender,
            block.timestamp
        );
    }

    // 🔹 Vérifier si une alerte existe déjà
    function isAlertConfirmed(string memory _alertKey) public view returns (bool) {
        return alertExists[keccak256(bytes(_alertKey))];
    }

    // 🔹 Nombre total d'alertes
    function getAlertsCount() public view returns (uint256) {
        return alerts.length;
    }

    // 🔹 Détails d'une alerte par index
    function getAlert(uint256 index)
        public
        view
        returns (
            string memory alertKey,
            string memory commandId,
            string memory alertType,
            uint256 value,
            uint256 threshold,
            address confirmedBy,
            uint256 confirmedAt
        )
    {
        Alert memory a = alerts[index];
        return (
            a.alertKey,
            a.commandId,
            a.alertType,
            a.value,
            a.threshold,
            a.confirmedBy,
            a.confirmedAt
        );
    }

    // 🔹 Filtrage par commande
    function getAlertsByCommand(string memory _commandId)
        public
        view
        returns (uint256[] memory)
    {
        uint256 count = 0;
        for (uint256 i = 0; i < alerts.length; i++) {
            if (keccak256(bytes(alerts[i].commandId)) == keccak256(bytes(_commandId))) {
                count++;
            }
        }

        uint256[] memory result = new uint256[](count);
        uint256 j = 0;
        for (uint256 i = 0; i < alerts.length; i++) {
            if (keccak256(bytes(alerts[i].commandId)) == keccak256(bytes(_commandId))) {
                result[j] = i;
                j++;
            }
        }
        return result;
    }
}