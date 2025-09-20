const hre = require("hardhat");

async function main() {
  const DocumentIntegrity = await hre.ethers.getContractFactory("DocumentIntegrity");
  const documentIntegrity = await DocumentIntegrity.deploy();

  await documentIntegrity.waitForDeployment();

  console.log("DocumentIntegrity deployed to:", await documentIntegrity.getAddress());
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });