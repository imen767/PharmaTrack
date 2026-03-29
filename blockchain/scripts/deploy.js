const { ethers, upgrades } = require("hardhat");

async function main() {
  const [deployer] = await ethers.getSigners();
  console.log("Deploying contract with account:", deployer.address);

  const PharmaMonitor = await ethers.getContractFactory("PharmaMonitor");

  const maxTemp = 10;
  const maxHum = 70;

  const pharmaContract = await upgrades.deployProxy(
    PharmaMonitor,
    [maxTemp, maxHum],
    { initializer: "initialize", kind: "uups" }
  );

  // ✅ Important
  await pharmaContract.waitForDeployment();

  const proxyAddress = await pharmaContract.getAddress();

  console.log("PharmaMonitor Proxy deployed at:", proxyAddress);
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });