const { expect } = require("chai");
const { ethers } = require("hardhat");
const { MerkleTree } = require("merkletreejs");
const keccak256 = require("keccak256");

describe("MyNFT", function () {
    let nft;
    let owner;
    let addr1;
    let addr2;
    let addrs;
    let tree;
    let root;

    beforeEach(async function () {
        [owner, addr1, addr2, ...addrs] = await ethers.getSigners();

        const MyNFT = await ethers.getContractFactory("MyNFT");
        nft = await MyNFT.deploy("Test NFT", "TNFT", "ipfs://base/");
        await nft.waitForDeployment();

        const allowlist = [owner.address, addr1.address];
        const leaves = allowlist.map((addr) => keccak256(addr));
        tree = new MerkleTree(leaves, keccak256, { sortPairs: true });
        root = tree.getHexRoot();

        await nft.setMerkleRoot(root);
    });

    describe("Deployment", function () {
        it("Should set the right owner", async function () {
            expect(await nft.owner()).to.equal(owner.address);
        });

        it("Should have correct name and symbol", async function () {
            expect(await nft.name()).to.equal("Test NFT");
            expect(await nft.symbol()).to.equal("TNFT");
        });
    });

    describe("Minting Phases", function () {
        it("Should revert minting when paused", async function () {
            await expect(nft.publicMint(1, { value: ethers.parseEther("0.05") })).to.be.revertedWithCustomError(nft, "InvalidSaleState");
        });

        it("Should allow allowlist minting", async function () {
            await nft.setSaleState(1); // Allowlist
            const proof = tree.getHexProof(keccak256(owner.address));
            await nft.allowlistMint(proof, 1, { value: ethers.parseEther("0.05") });
            expect(await nft.totalSupply()).to.equal(1);
            expect(await nft.ownerOf(1)).to.equal(owner.address);
        });

        it("Should revert allowlist minting with invalid proof", async function () {
            await nft.setSaleState(1); // Allowlist
            const proof = tree.getHexProof(keccak256(addr2.address)); // addr2 is not in allowlist
            await expect(nft.connect(addr2).allowlistMint(proof, 1, { value: ethers.parseEther("0.05") }))
                .to.be.revertedWithCustomError(nft, "InvalidMerkleProof");
        });

        it("Should allow public minting", async function () {
            await nft.setSaleState(2); // Public
            await nft.connect(addr2).publicMint(1, { value: ethers.parseEther("0.05") });
            expect(await nft.totalSupply()).to.equal(1);
            expect(await nft.ownerOf(1)).to.equal(addr2.address);
        });
    });

    describe("Reveal", function () {
        it("Should show unrevealed URI initially", async function () {
            await nft.setSaleState(2);
            await nft.publicMint(1, { value: ethers.parseEther("0.05") });
            expect(await nft.tokenURI(1)).to.equal("ipfs://base/1.json");
        });

        it("Should show revealed URI after reveal", async function () {
            await nft.setRevealedURI("ipfs://revealed/");
            await nft.setSaleState(2);
            await nft.publicMint(1, { value: ethers.parseEther("0.05") });
            await nft.reveal();
            expect(await nft.tokenURI(1)).to.equal("ipfs://revealed/1.json");
        });
    });

    describe("Withdrawal", function () {
        it("Should allow owner to withdraw funds", async function () {
            await nft.setSaleState(2);
            await nft.connect(addr1).publicMint(1, { value: ethers.parseEther("0.05") });

            const initialOwnerBalance = await ethers.provider.getBalance(owner.address);
            await nft.withdraw();
            const finalOwnerBalance = await ethers.provider.getBalance(owner.address);

            expect(finalOwnerBalance).to.be.greaterThan(initialOwnerBalance);
            expect(await ethers.provider.getBalance(await nft.getAddress())).to.equal(0);
        });

        it("Should revert withdrawal for non-owner", async function () {
            await expect(nft.connect(addr1).withdraw()).to.be.revertedWithCustomError(nft, "OwnableUnauthorizedAccount");
        });
    });

    describe("Pausable", function () {
        it("Should allow owner to pause and unpause", async function () {
            await nft.setSaleState(2); // Public
            await nft.pause();
            expect(await nft.saleState()).to.equal(0); // Paused

            await nft.unpause(1); // Allowlist
            expect(await nft.saleState()).to.equal(1);
        });

        it("Should revert pause/unpause for non-owner", async function () {
            await expect(nft.connect(addr1).pause()).to.be.revertedWithCustomError(nft, "OwnableUnauthorizedAccount");
            await expect(nft.connect(addr1).unpause(2)).to.be.revertedWithCustomError(nft, "OwnableUnauthorizedAccount");
        });
    });
});
