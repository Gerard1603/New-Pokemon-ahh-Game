// ===== SETTINGS PAGE LOGIC =====
document.addEventListener("DOMContentLoaded", async () => {
  if (!(await Auth.checkAuth())) {
    window.location.href = "index.html";
    return;
  }
  await GameState.load();
  Settings.init();
});

const Settings = {
  init() {
    this.loadSettings();
    this.bindEvents();
  },

  loadSettings() {
    const settings = GameState.data.settings;

    document.getElementById("music-toggle").checked = settings.musicEnabled;
    document.getElementById("sfx-toggle").checked = settings.sfxEnabled;
    document.getElementById("volume-slider").value = settings.volume;
    document.getElementById("volume-value").textContent = settings.volume + "%";
    document.getElementById("battle-speed").value = settings.battleSpeed;
    document.getElementById("text-speed").value = settings.textSpeed;

    document.getElementById("connected-wallet").textContent =
      GameState.data.walletAddress || "Not connected";
  },

  bindEvents() {
    // Audio toggles
    document.getElementById("music-toggle").addEventListener("change", (e) => {
      this.updateSetting("musicEnabled", e.target.checked);
    });

    document.getElementById("sfx-toggle").addEventListener("change", (e) => {
      this.updateSetting("sfxEnabled", e.target.checked);
    });

    // Volume slider
    document.getElementById("volume-slider").addEventListener("input", (e) => {
      const value = e.target.value;
      document.getElementById("volume-value").textContent = value + "%";
      this.updateSetting("volume", parseInt(value));
    });

    // Speed settings
    document.getElementById("battle-speed").addEventListener("change", (e) => {
      this.updateSetting("battleSpeed", e.target.value);
    });

    document.getElementById("text-speed").addEventListener("change", (e) => {
      this.updateSetting("textSpeed", e.target.value);
    });

    // Disconnect button
    document.getElementById("disconnect-btn").addEventListener("click", () => {
      this.confirmAction(
        "Disconnect Wallet",
        "Are you sure you want to disconnect and logout?",
        () => {
          Auth.disconnect();
          window.location.href = "index.html";
        }
      );
    });

    // Export data
    document.getElementById("export-data-btn").addEventListener("click", () => {
      this.exportData();
    });

    // Reset data
    document.getElementById("reset-data-btn").addEventListener("click", () => {
      this.confirmAction(
        "Reset Game Data",
        "This will delete all your local progress. NFTs on the blockchain will not be affected. Are you sure?",
        () => {
          GameState.reset();
          this.showNotification("Game data reset successfully", "success");
          setTimeout(() => window.location.reload(), 1000);
        }
      );
    });

    // Confirm modal
    document.getElementById("confirm-no").addEventListener("click", () => {
      document.getElementById("confirm-modal").classList.add("hidden");
    });
  },

  updateSetting(key, value) {
    GameState.updateSettings({ [key]: value });
    this.showNotification("Settings saved", "success");
  },

  confirmAction(title, message, onConfirm) {
    const modal = document.getElementById("confirm-modal");
    document.getElementById("confirm-title").textContent = title;
    document.getElementById("confirm-message").textContent = message;

    document.getElementById("confirm-yes").onclick = () => {
      modal.classList.add("hidden");
      onConfirm();
    };

    modal.classList.remove("hidden");
  },

  exportData() {
    const data = GameState.exportData();
    const blob = new Blob([data], { type: "application/json" });
    const url = URL.createObjectURL(blob);

    const a = document.createElement("a");
    a.href = url;
    a.download = `pokechain-arena-save-${Date.now()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    this.showNotification("Save data exported!", "success");
  },

  showNotification(message, type) {
    const notification = document.createElement("div");
    notification.className = `notification ${type}`;
    notification.textContent = message;
    document.body.appendChild(notification);

    setTimeout(() => notification.classList.add("show"), 100);
    setTimeout(() => {
      notification.classList.remove("show");
      setTimeout(() => notification.remove(), 300);
    }, 3000);
  },
};
