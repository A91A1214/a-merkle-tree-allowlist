# Generative NFT Collection Launchpad with Merkle Tree Allowlist

A comprehensive NFT launchpad featuring a Solidity smart contract, off-chain Merkle tree generation, and a Next.js frontend DApp.

## Features

- **Smart Contract (ERC-721)**: Secure and gas-optimized implementation using OpenZeppelin.
- **Merkle Tree Allowlist**: Efficiently manage allowlisted addresses with minimal on-chain storage.
- **Phased Minting**: Supports Paused, Allowlist-only, and Public minting phases.
- **Reveal Mechanism**: Toggle between placeholder and final metadata after launch.
- **Royalty Support (ERC-2981)**: Standardized royalties for secondary sales.
- **Reactive Frontend**: Built with Next.js, RainbowKit, and wagmi for a premium user experience.
- **Containerized Development**: Fully orchestrated with Docker and Docker Compose.

## Architecture

```mermaid
graph TD
    User[User/Collector] --> Frontend[Next.js DApp]
    Frontend --> Provider[Wagmi/RainbowKit]
    Provider --> Blockchain[Local Hardhat Node]
    Blockchain --> MyNFT[MyNFT Smart Contract]
    Admin[Admin/Owner] --> Scripts[Deployment/Merkle Scripts]
    Scripts --> MyNFT
```

## Getting Started

### Prerequisites

- Docker and Docker Compose
- Node.js & npm (for local development)

### Setup & Installation

1. **Clone the repository** (or navigate to the folder).
2. **Environment Configuration**:
   ```bash
   cp .env.example .env
   ```
3. **Run with Docker**:
   ```bash
   docker-compose up --build
   ```
   This will start:
   - `hardhat-node`: A local blockchain on `http://localhost:8545`.
   - `frontend`: The DApp on `http://localhost:3000`.

### Local Hardhat Development

1. **Install dependencies**:
   ```bash
   npm install
   ```
2. **Compile contracts**:
   ```bash
   npx hardhat compile
   ```
3. **Run tests**:
   ```bash
   npx hardhat test
   ```
4. **Deploy locally**:
   ```bash
   npx hardhat node
   npx hardhat run scripts/deploy.js --network localhost
   ```

## Frontend Features (Testing Attributes)

The frontend includes `data-testid` attributes for automated verification:
- `connect-wallet-button`: Connect Wallet trigger.
- `connected-address`: Displayed user address after connection.
- `mint-count`: Current minted supply.
- `total-supply`: Maximum collection size.
- `sale-status`: Current phase (Paused/Allowlist/Public).
- `quantity-input`: NFT quantity selector.
- `mint-button`: Triggers the mint transaction.

## License

MIT
