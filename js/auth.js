// ===== METAMASK AUTHENTICATION =====
const Auth = {
  isConnected: false,
  account: null,
  chainId: null,

  // Initialize authentication
  init() {
    this.bindEvents();
    this.checkExistingConnection();
  },

  // Bind event listeners
  bindEvents() {
    const connectBtn = document.getElementById("connect-wallet-btn");
    const switchBtn = document.getElementById("switch-network-btn");
    const enterBtn = document.getElementById("enter-game-btn");

    if (connectBtn) {
      connectBtn.addEventListener("click", () => this.connect());
    }

    if (switchBtn) {
      switchBtn.addEventListener("click", () => this.switchNetwork());
    }

    if (enterBtn) {
      enterBtn.addEventListener("click", () => this.enterGame());
    }

    // Listen for account changes
    if (window.ethereum) {
      window.ethereum.on("accountsChanged", (accounts) => {
        if (accounts.length === 0) {
          this.handleDisconnect();
        } else {
          this.account = accounts[0];
          this.updateUI();
        }
      });

      window.ethereum.on("chainChanged", (chainId) => {
        this.chainId = chainId;
        this.checkNetwork();
      });
    }
  },

  // Check for existing connection
  async checkExistingConnection() {
    if (!window.ethereum) return;

    try {
      const accounts = await window.ethereum.request({
        method: "eth_accounts",
      });

      if (accounts.length > 0) {
        this.account = accounts[0];
        this.chainId = await window.ethereum.request({
          method: "eth_chainId",
        });
        this.isConnected = true;
        this.updateUI();
        this.checkNetwork();
      }
    } catch (error) {
      console.error("Error checking existing connection:", error);
    }
  },

  // Connect wallet
  async connect() {
    if (!window.ethereum) {
      alert("MetaMask is not installed. Please install MetaMask to continue.");
      window.open("https://metamask.io/download/", "_blank");
      return;
    }

    this.showLoading("Connecting to MetaMask...");

    try {
      const accounts = await window.ethereum.request({
        method: "eth_requestAccounts",
      });

      this.account = accounts[0];
      this.chainId = await window.ethereum.request({
        method: "eth_chainId",
      });
      this.isConnected = true;

      this.updateUI();
      this.checkNetwork();
    } catch (error) {
      console.error("Connection error:", error);
      if (error.code === 4001) {
        alert(
          "Connection rejected. Please approve the connection in MetaMask."
        );
      } else {
        alert("Failed to connect: " + error.message);
      }
    } finally {
      this.hideLoading();
    }
  },

  // Check if on correct network
  checkNetwork() {
    const warningEl = document.getElementById("network-warning");
    const enterBtn = document.getElementById("enter-game-btn");

    if (this.chainId !== CONFIG.CHAIN_ID) {
      if (warningEl) warningEl.classList.remove("hidden");
      if (enterBtn) enterBtn.classList.add("hidden");
    } else {
      if (warningEl) warningEl.classList.add("hidden");
      if (enterBtn && this.isConnected) enterBtn.classList.remove("hidden");
    }
  },

  // Switch to Sepolia network
  async switchNetwork() {
    try {
      await window.ethereum.request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: CONFIG.CHAIN_ID }],
      });
    } catch (error) {
      if (error.code === 4902) {
        // Chain not added, add it
        try {
          await window.ethereum.request({
            method: "wallet_addEthereumChain",
            params: [
              {
                chainId: CONFIG.CHAIN_ID,
                chainName: "Sepolia Testnet",
                nativeCurrency: {
                  name: "SepoliaETH",
                  symbol: "ETH",
                  decimals: 18,
                },
                rpcUrls: ["https://sepolia.infura.io/v3/"],
                blockExplorerUrls: ["https://sepolia.etherscan.io/"],
              },
            ],
          });
        } catch (addError) {
          console.error("Error adding network:", addError);
        }
      }
    }
  },

  // Update UI based on connection state
  async updateUI() {
    const statusBox = document.getElementById("connection-status");
    const connectBtn = document.getElementById("connect-wallet-btn");
    const walletInfo = document.getElementById("wallet-info");
    const enterBtn = document.getElementById("enter-game-btn");

    if (this.isConnected && this.account) {
      // Update status
      if (statusBox) {
        statusBox.innerHTML = `
                    <span class="status-dot connected"></span>
                    <span class="status-text">Wallet Connected</span>
                `;
      }

      // Hide connect button
      if (connectBtn) connectBtn.classList.add("hidden");

      // Show wallet info
      if (walletInfo) {
        const balance = await this.getBalance();
        walletInfo.classList.remove("hidden");
        walletInfo.querySelector(
          ".wallet-address"
        ).textContent = `${this.account.slice(0, 6)}...${this.account.slice(
          -4
        )}`;
        walletInfo.querySelector(".wallet-balance").textContent = `${parseFloat(
          balance
        ).toFixed(4)} ETH`;
      }

      // Show enter button if on correct network
      if (enterBtn && this.chainId === CONFIG.CHAIN_ID) {
        enterBtn.classList.remove("hidden");
      }

      // Save wallet address to state
      GameState.data.walletAddress = this.account;
      await GameState.save();
    }
  },

  // Get wallet balance
  async getBalance() {
    try {
      const balance = await window.ethereum.request({
        method: "eth_getBalance",
        params: [this.account, "latest"],
      });
      return parseInt(balance, 16) / 1e18;
    } catch (error) {
      console.error("Error getting balance:", error);
      return 0;
    }
  },

  // Enter game
  enterGame() {
    window.location.href = "landing.html";
  },

  // Handle disconnect
  handleDisconnect() {
    this.isConnected = false;
    this.account = null;
    this.chainId = null;
    window.location.href = "index.html";
  },

  // Disconnect wallet
  disconnect() {
    this.handleDisconnect();
    GameState.data.walletAddress = null;
    GameState.save();
  },

  // Check authentication for protected pages
  async checkAuth() {
    if (!window.ethereum) return false;

    try {
      const accounts = await window.ethereum.request({
        method: "eth_accounts",
      });

      if (accounts.length > 0) {
        this.account = accounts[0];
        this.chainId = await window.ethereum.request({
          method: "eth_chainId",
        });
        this.isConnected = true;

        GameState.data.walletAddress = this.account;
        return true;
      }
    } catch (error) {
      console.error("Auth check error:", error);
    }

    return false;
  },

  // Show loading overlay
  showLoading(message = "Loading...") {
    const overlay = document.getElementById("loading-overlay");
    if (overlay) {
      overlay.querySelector(".loading-text").textContent = message;
      overlay.classList.remove("hidden");
    }
  },

  // Hide loading overlay
  hideLoading() {
    const overlay = document.getElementById("loading-overlay");
    if (overlay) {
      overlay.classList.add("hidden");
    }
  },
};
