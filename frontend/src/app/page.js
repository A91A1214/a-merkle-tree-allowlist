"use client";

import { useState, useEffect } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { parseEther } from "viem";
import { MerkleTree } from "merkletreejs";
import keccak256 from "keccak256";
import { CONTRACT_ADDRESS, CONTRACT_ABI } from "../constants";
import allowlist from "../allowlist.json";

export default function Home() {
  const { address, isConnected } = useAccount();
  const [quantity, setQuantity] = useState(1);
  const [proof, setProof] = useState([]);

  // Contract Reads
  const { data: totalSupply, refetch: refetchTotalSupply } = useReadContract({
    address: CONTRACT_ADDRESS,
    abi: CONTRACT_ABI,
    functionName: "totalSupply",
  });

  const { data: maxSupply } = useReadContract({
    address: CONTRACT_ADDRESS,
    abi: CONTRACT_ABI,
    functionName: "MAX_SUPPLY",
  });

  const { data: saleState } = useReadContract({
    address: CONTRACT_ADDRESS,
    abi: CONTRACT_ABI,
    functionName: "saleState",
  });

  const { data: price } = useReadContract({
    address: CONTRACT_ADDRESS,
    abi: CONTRACT_ABI,
    functionName: "price",
  });

  // Contract Writes
  const { data: hash, writeContract, isPending } = useWriteContract();

  const { isLoading: isConfirming, isSuccess: isConfirmed } = useWaitForTransactionReceipt({
    hash,
  });

  useEffect(() => {
    if (isConfirmed) {
      refetchTotalSupply();
    }
  }, [isConfirmed, refetchTotalSupply]);

  useEffect(() => {
    if (address) {
      const leaves = allowlist.map((addr) => keccak256(addr));
      const tree = new MerkleTree(leaves, keccak256, { sortPairs: true });
      const leaf = keccak256(address);
      const hexProof = tree.getHexProof(leaf);
      setProof(hexProof);
    }
  }, [address]);

  const handleMint = async () => {
    if (!price) return;

    const value = price * BigInt(quantity);

    if (saleState === 1) {
      // Allowlist
      writeContract({
        address: CONTRACT_ADDRESS,
        abi: CONTRACT_ABI,
        functionName: "allowlistMint",
        args: [proof, BigInt(quantity)],
        value,
      });
    } else if (saleState === 2) {
      // Public
      writeContract({
        address: CONTRACT_ADDRESS,
        abi: CONTRACT_ABI,
        functionName: "publicMint",
        args: [BigInt(quantity)],
        value,
      });
    }
  };

  const getSaleStatus = () => {
    switch (saleState) {
      case 0: return "Paused";
      case 1: return "Allowlist";
      case 2: return "Public";
      default: return "Unknown";
    }
  };

  return (
    <main className="min-h-screen flex flex-col items-center justify-center p-24 bg-gradient-to-br from-indigo-900 to-purple-900 text-white">
      <div className="z-10 max-w-5xl w-full items-center justify-between font-mono text-sm flex">
        <h1 className="text-4xl font-bold mb-8">NFT Launchpad</h1>
        <div data-testid="connect-wallet-button">
          <ConnectButton />
        </div>
      </div>

      <div className="bg-white/10 backdrop-blur-md p-8 rounded-2xl shadow-2xl border border-white/20 w-full max-w-md mt-12">
        {isConnected ? (
          <div className="space-y-6 text-center">
            <div>
              <p className="text-gray-400 uppercase text-xs">Connected Wallet</p>
              <p data-testid="connected-address" className="text-lg font-bold truncate">
                {address}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 bg-white/5 rounded-xl border border-white/10">
                <p className="text-gray-400 text-xs uppercase">Minted</p>
                <p data-testid="mint-count" className="text-2xl font-bold">
                  {totalSupply?.toString() || "0"}
                </p>
              </div>
              <div className="p-4 bg-white/5 rounded-xl border border-white/10">
                <p className="text-gray-400 text-xs uppercase">Total Supply</p>
                <p data-testid="total-supply" className="text-2xl font-bold">
                  {maxSupply?.toString() || "10000"}
                </p>
              </div>
            </div>

            <div className="p-4 bg-white/5 rounded-xl border border-white/10">
              <p className="text-gray-400 text-xs uppercase">Sale Status</p>
              <p data-testid="sale-status" className="text-xl font-bold text-green-400">
                {getSaleStatus()}
              </p>
            </div>

            <div className="flex flex-col space-y-2">
              <label className="text-sm">Select Quantity</label>
              <input
                data-testid="quantity-input"
                type="number"
                min="1"
                max="5"
                value={quantity}
                onChange={(e) => setQuantity(parseInt(e.target.value))}
                className="bg-white/5 border border-white/20 rounded-lg p-2 text-center text-xl focus:ring-2 focus:ring-purple-500 outline-none"
              />
            </div>

            <button
              data-testid="mint-button"
              onClick={handleMint}
              disabled={saleState === 0 || isPending || isConfirming}
              className={`w-full py-4 rounded-xl font-bold text-xl transition-all ${saleState === 0
                  ? "bg-gray-600 cursor-not-allowed"
                  : "bg-gradient-to-r from-purple-500 to-pink-500 hover:scale-105 active:scale-95 shadow-lg hover:shadow-purple-500/50"
                }`}
            >
              {isPending || isConfirming ? "Minting..." : "Mint NFT"}
            </button>

            {isConfirmed && (
              <p className="text-green-400 text-sm mt-2">NFT Minted Successfully!</p>
            )}
          </div>
        ) : (
          <div className="text-center space-y-4">
            <h2 className="text-2xl font-bold">Connect your wallet to start minting</h2>
            <p className="text-gray-400">Generative NFT collection with Merkle Tree allowlist.</p>
          </div>
        )}
      </div>
    </main>
  );
}
