import { supabase } from "./supabaseClient.js";

const WalletAuth = {
  wallet: null,

  async connectWallet() {
    if (!window.ethereum) {
      alert("MetaMask not detected");
      return;
    }

    try {
      const accounts = await ethereum.request({
        method: "eth_requestAccounts",
      });

      this.wallet = accounts[0];
      console.log("Wallet connected:", this.wallet);

      await this.syncUser();

      document.getElementById("enter-game-btn")?.classList.remove("hidden");
    } catch (err) {
      console.error("Wallet connection failed:", err);
    }
  },

  async syncUser() {
    console.log("Syncing user with Supabase...");

    const { error } = await supabase.from("users").upsert(
      {
        wallet_address: this.wallet,
        last_login: new Date(),
      },
      {
        onConflict: "wallet_address",
      }
    );

    if (error) {
      console.error("Supabase error:", error);
      alert("Supabase sync failed");
    } else {
      console.log("User synced successfully");
    }
  },
};

window.WalletAuth = WalletAuth;
export default WalletAuth;
