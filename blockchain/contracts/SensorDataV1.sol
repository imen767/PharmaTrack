// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import "@openzeppelin/contracts-upgradeable/proxy/utils/Initializable.sol";
import "@openzeppelin/contracts-upgradeable/proxy/utils/UUPSUpgradeable.sol";
import "@openzeppelin/contracts-upgradeable/access/OwnableUpgradeable.sol";

contract PharmaMonitor is Initializable, UUPSUpgradeable, OwnableUpgradeable {
        uint public maxTemperature;
    uint public maxHumidity;

    struct CriticalData {
        string lotId;
        uint temperature;
        uint humidity;
        uint timestamp;
    }

    CriticalData[] public criticalData;
        event ThresholdExceeded(
        string lotId,
        uint temperature,
        uint humidity,
        uint timestamp
    );
        function initialize(uint _maxTemp, uint _maxHum) public initializer {
    __Ownable_init(msg.sender);
    __UUPSUpgradeable_init();

    maxTemperature = _maxTemp;
    maxHumidity = _maxHum;
}

        function checkAndStore(
        string memory lotId,
        uint temperature,
        uint humidity
    ) public {
        if (temperature > maxTemperature || humidity > maxHumidity) {
            criticalData.push(
                CriticalData(lotId, temperature, humidity, block.timestamp)
            );

            emit ThresholdExceeded(
                lotId,
                temperature,
                humidity,
                block.timestamp
            );
        }
    }
        function _authorizeUpgrade(address newImplementation)
        internal
        override
        onlyOwner
    {}
        function getCriticalCount() public view returns (uint) {
        return criticalData.length;
    }
}






