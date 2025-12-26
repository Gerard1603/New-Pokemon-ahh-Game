import { supabase } from "./supabaseClient.js";

const Auth = {
  walletAddress: null,

  init() {
    const connectBtn = document.getElementById("connect-wallet-btn");
    const enterBtn = document.getElementById("enter-game-btn");

    connectBtn.addEventListener("click", () => this.connectWallet());
    enterBtn.addEventListener("click", () => this.enterGame());
  },

  async connectWallet() {
    try {
      if (!window.ethereum) {
        alert("MetaMask is required");
        return;
      }

      const accounts = await ethereum.request({
        method: "eth_requestAccounts",
      });

      this.walletAddress = accounts[0];

      document.querySelector(".wallet-address").textContent =
        "Wallet: " + this.walletAddress;

      document.getElementById("wallet-info").classList.remove("hidden");
      document.getElementById("enter-game-btn").classList.remove("hidden");

      await this.syncUser();
    } catch (error) {
      console.error("Wallet connection failed:", error);
    }
  },

  async syncUser() {
    console.log("Syncing user to Supabase...");

    const { error } = await supabase.from("users").upsert({
      wallet_address: this.walletAddress,
      last_login: new Date(),
    });

    if (error) {
      console.error("Supabase sync error:", error);
      alert("Failed to sync user data.");
    } else {
      console.log("User synced successfully.");
    }
  },

  enterGame() {
    // 🔜 Next page later (arena.html)
    alert("Login successful! Arena coming next.");
  },
};

window.Auth = Auth;
export default Auth;
