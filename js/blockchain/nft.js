// ===== NFT MINTING & BLOCKCHAIN INTERACTIONS =====
const NFT = {
  // Simple ABI for a basic ERC721 contract
  contractABI: [
    {
      inputs: [
        { name: "to", type: "address" },
        { name: "pokemonId", type: "uint256" },
      ],
      name: "mintPokemon",
      outputs: [{ name: "", type: "uint256" }],
      stateMutability: "payable",
      type: "function",
    },
    {
      inputs: [{ name: "owner", type: "address" }],
      name: "balanceOf",
      outputs: [{ name: "", type: "uint256" }],
      stateMutability: "view",
      type: "function",
    },
    {
      inputs: [{ name: "tokenId", type: "uint256" }],
      name: "tokenURI",
      outputs: [{ name: "", type: "string" }],
      stateMutability: "view",
      type: "function",
    },
  ],

  // Mint Pokemon as NFT
  async mintPokemon(pokemon, ethCost) {
    if (!window.ethereum) {
      throw new Error("MetaMask not installed");
    }

    try {
      const accounts = await window.ethereum.request({
        method: "eth_accounts",
      });

      if (accounts.length === 0) {
        throw new Error("No wallet connected");
      }

      // Convert ETH to Wei
      const valueInWei = this.ethToWei(ethCost);

      // In a real implementation, this would call the smart contract
      // For demo purposes, we simulate the transaction
      const txHash = await this.simulateMint(
        accounts[0],
        pokemon.id,
        valueInWei
      );

      return {
        success: true,
        txHash: txHash,
        tokenId: Date.now(), // Simulated token ID
      };
    } catch (error) {
      console.error("Minting error:", error);
      throw error;
    }
  },

  // Simulate minting (for demo without deployed contract)
  async simulateMint(from, pokemonId, valueInWei) {
    // In production, this would be:
    // const contract = new web3.eth.Contract(this.contractABI, CONFIG.NFT_CONTRACT_ADDRESS);
    // const tx = await contract.methods.mintPokemon(from, pokemonId).send({ from, value: valueInWei });

    // Simulate transaction
    return new Promise((resolve, reject) => {
      // Request transaction
      window.ethereum
        .request({
          method: "eth_sendTransaction",
          params: [
            {
              from: from,
              to: CONFIG.NFT_CONTRACT_ADDRESS || from, // If no contract, send to self (demo)
              value: valueInWei,
              data: "0x", // Empty data for demo
            },
          ],
        })
        .then((txHash) => {
          resolve(txHash);
        })
        .catch((error) => {
          // If user rejects or error, simulate anyway for demo
          console.log("Transaction failed, simulating for demo:", error);
          resolve("0x" + Math.random().toString(16).substr(2, 64));
        });
    });
  },

  // Buy Pokemon with ETH (NFT)
  async buyPokemonNFT(pokemon) {
    const ethPrice = CONFIG.getEthPrice(pokemon);
    return await this.mintPokemon(pokemon, ethPrice);
  },

  // Convert ETH to Wei (hex string)
  ethToWei(eth) {
    const wei = parseFloat(eth) * 1e18;
    return "0x" + Math.floor(wei).toString(16);
  },

  // Get user's NFT balance (simulated)
  async getNFTBalance(address) {
    // In production, would call contract.balanceOf(address)
    // For demo, return count of NFT pokemon in game state
    return GameState.data.pokemon.filter((p) => p.isNFT).length;
  },

  // Verify NFT ownership
  async verifyOwnership(tokenId, address) {
    // In production, would call contract.ownerOf(tokenId)
    // For demo, check game state
    const pokemon = GameState.data.pokemon.find((p) => p.tokenId === tokenId);
    return pokemon && GameState.data.walletAddress === address;
  },

  // Get transaction receipt (simulated)
  async getTransactionReceipt(txHash) {
    // In production, would call eth_getTransactionReceipt
    return {
      status: "0x1", // Success
      transactionHash: txHash,
      blockNumber: Math.floor(Math.random() * 1000000),
    };
  },

  // Format address for display
  formatAddress(address) {
    if (!address) return "";
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  },

  // Check if address is valid
  isValidAddress(address) {
    return /^0x[a-fA-F0-9]{40}$/.test(address);
  },
};
