import hre from "hardhat";

async function main() {
  const contractFactory = await hre.ethers.getContractFactory("DrugTraceability");

  const contract = await contractFactory.deploy();

  await contract.waitForDeployment();

  console.log("✅ Contract deployed to:", await contract.getAddress());
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});