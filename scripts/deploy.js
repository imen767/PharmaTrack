const hre = require("hardhat");

async function main() {
  const [deployer] = await hre.ethers.getSigners();
  console.log("Deploying contracts with account:", deployer.address);

  const ContractFactory = await hre.ethers.getContractFactory("DrugTraceability"); // nom exact du contrat
  const contract = await ContractFactory.deploy(); // deploy() retourne déjà le contrat

  console.log("Contract deployed to:", contract.target); // contract.target = adresse du contrat
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});