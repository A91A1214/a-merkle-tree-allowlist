// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/token/common/ERC2981.sol";
import "@openzeppelin/contracts/utils/cryptography/MerkleProof.sol";
import "@openzeppelin/contracts/utils/Strings.sol";

contract MyNFT is ERC721, Ownable, ERC2981 {
    using Strings for uint256;

    enum SaleState { Paused, Allowlist, Public }

    SaleState public saleState = SaleState.Paused;
    uint256 public constant MAX_SUPPLY = 10000;
    uint256 public price = 0.05 ether;
    uint256 public maxMintPerWallet = 5;
    uint256 public totalSupply;

    bytes32 public merkleRoot;
    string public baseURI;
    string public revealedURI;
    bool public isRevealed;

    mapping(address => uint256) public walletMintCount;

    error InsufficientFunds();
    error ExceedsMaxSupply();
    error ExceedsMaxMintPerWallet();
    error InvalidSaleState();
    error InvalidMerkleProof();
    error WithdrawalFailed();

    constructor(
        string memory _name,
        string memory _symbol,
        string memory _initBaseURI
    ) ERC721(_name, _symbol) Ownable(msg.sender) {
        baseURI = _initBaseURI;
        _setDefaultRoyalty(msg.sender, 500); // 5% royalty
    }

    modifier callerIsUser() {
        require(tx.origin == msg.sender, "The caller is another contract");
        _;
    }

    function allowlistMint(bytes32[] calldata merkleProof, uint256 quantity) external payable callerIsUser {
        if (saleState != SaleState.Allowlist) revert InvalidSaleState();
        if (totalSupply + quantity > MAX_SUPPLY) revert ExceedsMaxSupply();
        if (walletMintCount[msg.sender] + quantity > maxMintPerWallet) revert ExceedsMaxMintPerWallet();
        if (msg.value < price * quantity) revert InsufficientFunds();

        bytes32 leaf = keccak256(abi.encodePacked(msg.sender));
        if (!MerkleProof.verify(merkleProof, merkleRoot, leaf)) revert InvalidMerkleProof();

        _mintMany(msg.sender, quantity);
    }

    function publicMint(uint256 quantity) external payable callerIsUser {
        if (saleState != SaleState.Public) revert InvalidSaleState();
        if (totalSupply + quantity > MAX_SUPPLY) revert ExceedsMaxSupply();
        if (walletMintCount[msg.sender] + quantity > maxMintPerWallet) revert ExceedsMaxMintPerWallet();
        if (msg.value < price * quantity) revert InsufficientFunds();

        _mintMany(msg.sender, quantity);
    }

    function _mintMany(address to, uint256 quantity) internal {
        for (uint256 i = 0; i < quantity; i++) {
            uint256 tokenId = totalSupply + 1;
            totalSupply++;
            _safeMint(to, tokenId);
        }
        walletMintCount[to] += quantity;
    }

    function tokenURI(uint256 tokenId) public view virtual override returns (string memory) {
        _requireOwned(tokenId);

        string memory currentBaseURI = isRevealed ? revealedURI : baseURI;
        return bytes(currentBaseURI).length > 0
            ? string(abi.encodePacked(currentBaseURI, tokenId.toString(), ".json"))
            : "";
    }

    // Owner Functions

    function setSaleState(SaleState newState) external onlyOwner {
        saleState = newState;
    }

    function pause() external onlyOwner {
        saleState = SaleState.Paused;
    }

    function unpause(SaleState targetState) external onlyOwner {
        saleState = targetState;
    }

    function setMerkleRoot(bytes32 newMerkleRoot) external onlyOwner {
        merkleRoot = newMerkleRoot;
    }

    function setPrice(uint256 newPrice) external onlyOwner {
        price = newPrice;
    }

    function setBaseURI(string calldata newBaseURI) external onlyOwner {
        baseURI = newBaseURI;
    }

    function setRevealedURI(string calldata newRevealedURI) external onlyOwner {
        revealedURI = newRevealedURI;
    }

    function reveal() external onlyOwner {
        isRevealed = true;
    }

    function withdraw() external onlyOwner {
        (bool success, ) = payable(owner()).call{value: address(this).balance}("");
        if (!success) revert WithdrawalFailed();
    }

    // EIP-2981 Royalty Support
    function supportsInterface(bytes4 interfaceId) public view virtual override(ERC721, ERC2981) returns (bool) {
        return super.supportsInterface(interfaceId);
    }
}
