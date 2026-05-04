# PharmaTrack

Blockchain and IoT-enabled pharmaceutical supply chain traceability system.

## Overview

PharmaTrack monitors pharmaceutical products during transport using IoT sensors (temperature, humidity, light, GPS) connected to AWS IoT Core. Alerts are automatically generated when conservation thresholds are exceeded and recorded on the Ethereum blockchain.

## Tech Stack

- **Backend:** Node.js, Express, MongoDB, Mongoose
- **Frontend:** React, Vite, Socket.IO
- **Blockchain:** Solidity, Hardhat, ethers.js, MetaMask
- **IoT:** ESP32, MQTT, AWS IoT Core, DynamoDB, Lambda, Device Shadow
- **Simulator:** Python (awsiotsdk)

## Features

- Real-time sensor monitoring (temperature, humidity, light, GPS)
- Automated threshold-based alerts (TEMP_HIGH, HUM_LOW, etc.)
- Admin signs alerts on blockchain via MetaMask
- AWS IoT Core with TLS certificate authentication
- Smart filtering via Lambda (delta gate + time gate)
- Device Shadow for offline state retention
- Role-based access: Admin, Transporter, Pharmacy

## Project Structure
backend_pfa/
├── backend/          # Node.js/Express API
├── frontend/         # React dashboard
├── blockchain/       # Solidity smart contracts (Hardhat)
├── simulator/        # Python IoT simulator
└── lambda/           # AWS Lambda functions
## Setup

### Backend
cd backend
npm install
npm run dev
### Frontend
cd frontend
npm install
npm run dev
### Blockchain
cd blockchain
npx hardhat node
npx hardhat run scripts/deploy.js --network localhost
### Simulator
cd simulator
pip install awsiotsdk
python simulate.py
