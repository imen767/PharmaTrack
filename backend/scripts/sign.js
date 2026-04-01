 
const { ethers } = require("ethers");

const wallet = new ethers.Wallet("0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80");

const message = "Login with nonce: 7b0a581a450c133bb9537ffc7c170820";

async function sign() {
  const signature = await wallet.signMessage(message);
  console.log("Signature:", signature);
}

sign();