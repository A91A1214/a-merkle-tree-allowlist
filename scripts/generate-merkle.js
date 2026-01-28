const { MerkleTree } = require("merkletreejs");
const keccak256 = require("keccak256");
const fs = require("fs");
const path = require("path");

function generateMerkle() {
    const allowlistPath = path.join(__dirname, "..", "allowlist.json");
    if (!fs.existsSync(allowlistPath)) {
        console.error("allowlist.json not found!");
        process.exit(1);
    }

    const addresses = JSON.parse(fs.readFileSync(allowlistPath, "utf8"));
    const leaves = addresses.map((addr) => keccak256(addr));
    const tree = new MerkleTree(leaves, keccak256, { sortPairs: true });
    const root = tree.getHexRoot();

    console.log("Merkle Root:", root);

    // Example: Generate proof for the first address
    const proof = tree.getHexProof(leaves[0]);
    console.log("Proof for first address:", proof);

    return { root, tree };
}

if (require.main === module) {
    generateMerkle();
}

module.exports = { generateMerkle };
