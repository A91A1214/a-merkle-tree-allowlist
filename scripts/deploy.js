const hre = require("hardhat");
const { generateMerkle } = require("./generate-merkle");

async function main() {
    const [deployer] = await hre.ethers.getSigners();
    console.log("Deploying contracts with the account:", deployer.address);

    const { root } = generateMerkle();

    const name = "My Awesome NFT";
    const symbol = "MANFT";
    const initBaseURI = "ipfs://QmPlaceholder/";

    const MyNFT = await hre.ethers.getContractFactory("MyNFT");
    const nft = await MyNFT.deploy(name, symbol, initBaseURI);

    await nft.waitForDeployment();

    const address = await nft.getAddress();
    console.log("MyNFT deployed to:", address);

    // Set Merkle Root
    await nft.setMerkleRoot(root);
    console.log("Merkle Root set to:", root);
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
