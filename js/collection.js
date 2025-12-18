// ===== COLLECTION PAGE LOGIC =====
document.addEventListener("DOMContentLoaded", async () => {
  if (!(await Auth.checkAuth())) {
    window.location.href = "index.html";
    return;
  }
  await GameState.load();
  Collection.init();
});

const Collection = {
  selectedPokemon: null,

  init() {
    this.updateHeader();
    this.bindEvents();
    this.renderCollection();
  },

  updateHeader() {
    document.getElementById("pokemon-count").textContent =
      GameState.data.pokemon.length;
  },

  bindEvents() {
    // Filters
    document
      .getElementById("filter-type")
      .addEventListener("change", () => this.renderCollection());
    document
      .getElementById("filter-status")
      .addEventListener("change", () => this.renderCollection());
    document
      .getElementById("sort-by")
      .addEventListener("change", () => this.renderCollection());

    // Modal close
    document
      .querySelector("#pokemon-detail-modal .modal-close")
      .addEventListener("click", () => {
        document.getElementById("pokemon-detail-modal").classList.add("hidden");
      });

    // Confirm modal
    document.getElementById("confirm-no").addEventListener("click", () => {
      document.getElementById("confirm-modal").classList.add("hidden");
    });
  },

  renderCollection() {
    const grid = document.getElementById("collection-grid");
    const emptyMessage = document.getElementById("empty-message");

    let pokemon = [...GameState.data.pokemon];

    // Apply filters
    const typeFilter = document.getElementById("filter-type").value;
    const statusFilter = document.getElementById("filter-status").value;
    const sortBy = document.getElementById("sort-by").value;

    if (typeFilter !== "all") {
      pokemon = pokemon.filter((p) => p.types && p.types.includes(typeFilter));
    }

    if (statusFilter === "nft") {
      pokemon = pokemon.filter((p) => p.isNFT);
    } else if (statusFilter === "regular") {
      pokemon = pokemon.filter((p) => !p.isNFT);
    }

    // Sort
    switch (sortBy) {
      case "recent":
        pokemon.sort((a, b) => b.uniqueId - a.uniqueId);
        break;
      case "level":
        pokemon.sort((a, b) => b.level - a.level);
        break;
      case "name":
        pokemon.sort((a, b) => a.name.localeCompare(b.name));
        break;
      case "rarity":
        const rarityOrder = { legendary: 0, epic: 1, rare: 2, common: 3 };
        pokemon.sort((a, b) => rarityOrder[a.rarity] - rarityOrder[b.rarity]);
        break;
    }

    if (pokemon.length === 0) {
      grid.innerHTML = "";
      emptyMessage.classList.remove("hidden");
      return;
    }

    emptyMessage.classList.add("hidden");
    const activePokemonId = GameState.data.activePokemonId;

    grid.innerHTML = pokemon
      .map(
        (p) => `
            <div class="collection-pokemon-card ${
              p.uniqueId === activePokemonId ? "active" : ""
            }" data-id="${p.uniqueId}">
                <div class="pokemon-card-image">
                    <img src="${p.sprite}" alt="${p.name}">
                </div>
                <div class="pokemon-card-content">
                    <div class="pokemon-card-name">${p.name}</div>
                    <div class="pokemon-card-info">
                        <span>Lv. ${p.level}</span>
                        <span class="rarity-badge ${p.rarity}">${
          p.rarity
        }</span>
                    </div>
                    ${p.isNFT ? '<div class="nft-badge">NFT</div>' : ""}
                </div>
            </div>
        `
      )
      .join("");

    // Add click handlers
    grid.querySelectorAll(".collection-pokemon-card").forEach((card) => {
      card.addEventListener("click", () => {
        const id = parseInt(card.dataset.id);
        this.openDetailModal(id);
      });
    });
  },

  openDetailModal(uniqueId) {
    const pokemon = GameState.data.pokemon.find((p) => p.uniqueId === uniqueId);
    if (!pokemon) return;

    this.selectedPokemon = pokemon;
    const modal = document.getElementById("pokemon-detail-modal");

    // Populate modal
    document.getElementById(
      "detail-sprite"
    ).innerHTML = `<img src="${pokemon.sprite}" alt="${pokemon.name}" style="width: 150px; height: 150px; image-rendering: pixelated;">`;
    document.getElementById("detail-name").textContent = pokemon.name;
    document.getElementById("detail-rarity").textContent = pokemon.rarity;
    document.getElementById(
      "detail-rarity"
    ).className = `rarity-badge ${pokemon.rarity}`;

    const nftBadge = document.getElementById("detail-nft");
    if (pokemon.isNFT) {
      nftBadge.classList.remove("hidden");
    } else {
      nftBadge.classList.add("hidden");
    }

    document.getElementById("detail-types").innerHTML = (pokemon.types || [])
      .map((t) => `<span class="type-badge type-${t}">${t}</span>`)
      .join("");

    document.getElementById("detail-level").textContent = pokemon.level;

    const xpNeeded = pokemon.level * CONFIG.XP_PER_LEVEL;
    const xpPercent = (pokemon.xp / xpNeeded) * 100;
    document.getElementById("detail-xp").style.width = `${xpPercent}%`;
    document.getElementById(
      "detail-xp-text"
    ).textContent = `${pokemon.xp} / ${xpNeeded} XP`;

    // Stats
    const stats = pokemon.currentStats || pokemon.stats || pokemon.baseStats;
    document.getElementById("detail-stats").innerHTML = `
            <div class="stat-bar-item">
                <span class="stat-bar-label">HP</span>
                <div class="stat-bar-track">
                    <div class="stat-bar-fill hp" style="width: ${
                      (stats.hp / 255) * 100
                    }%"></div>
                </div>
                <span class="stat-bar-value">${stats.hp}</span>
            </div>
            <div class="stat-bar-item">
                <span class="stat-bar-label">Attack</span>
                <div class="stat-bar-track">
                    <div class="stat-bar-fill attack" style="width: ${
                      (stats.attack / 255) * 100
                    }%"></div>
                </div>
                <span class="stat-bar-value">${stats.attack}</span>
            </div>
            <div class="stat-bar-item">
                <span class="stat-bar-label">Defense</span>
                <div class="stat-bar-track">
                    <div class="stat-bar-fill defense" style="width: ${
                      (stats.defense / 255) * 100
                    }%"></div>
                </div>
                <span class="stat-bar-value">${stats.defense}</span>
            </div>
            <div class="stat-bar-item">
                <span class="stat-bar-label">Sp. Atk</span>
                <div class="stat-bar-track">
                    <div class="stat-bar-fill sp-attack" style="width: ${
                      (stats.spAttack / 255) * 100
                    }%"></div>
                </div>
                <span class="stat-bar-value">${stats.spAttack}</span>
            </div>
            <div class="stat-bar-item">
                <span class="stat-bar-label">Sp. Def</span>
                <div class="stat-bar-track">
                    <div class="stat-bar-fill sp-defense" style="width: ${
                      (stats.spDefense / 255) * 100
                    }%"></div>
                </div>
                <span class="stat-bar-value">${stats.spDefense}</span>
            </div>
            <div class="stat-bar-item">
                <span class="stat-bar-label">Speed</span>
                <div class="stat-bar-track">
                    <div class="stat-bar-fill speed" style="width: ${
                      (stats.speed / 255) * 100
                    }%"></div>
                </div>
                <span class="stat-bar-value">${stats.speed}</span>
            </div>
        `;

    // Moves
    const moves = pokemon.moves || [];
    document.getElementById("detail-moves").innerHTML =
      moves.length > 0
        ? moves
            .map((m) => `<div class="move-item type-${m.type}">${m.name}</div>`)
            .join("")
        : "<p>No moves learned</p>";

    // Action buttons
    const setActiveBtn = document.getElementById("set-active-btn");
    const releaseBtn = document.getElementById("release-btn");

    if (pokemon.uniqueId === GameState.data.activePokemonId) {
      setActiveBtn.textContent = "Currently Active";
      setActiveBtn.disabled = true;
    } else {
      setActiveBtn.textContent = "Set as Active";
      setActiveBtn.disabled = false;
    }

    setActiveBtn.onclick = () => this.setActive(pokemon.uniqueId);
    releaseBtn.onclick = () => this.confirmRelease(pokemon);

    modal.classList.remove("hidden");
  },

  setActive(uniqueId) {
    GameState.setActivePokemon(uniqueId);
    document.getElementById("pokemon-detail-modal").classList.add("hidden");
    this.renderCollection();
    this.showNotification("Active Pokémon updated!", "success");
  },

  confirmRelease(pokemon) {
    if (pokemon.uniqueId === GameState.data.activePokemonId) {
      this.showNotification("Can't release your active Pokémon!", "error");
      return;
    }

    if (GameState.data.pokemon.length === 1) {
      this.showNotification("Can't release your only Pokémon!", "error");
      return;
    }

    const confirmModal = document.getElementById("confirm-modal");
    document.getElementById("confirm-title").textContent = "Release Pokémon?";
    document.getElementById(
      "confirm-message"
    ).textContent = `Are you sure you want to release ${pokemon.name}? This cannot be undone.`;

    document.getElementById("confirm-yes").onclick = () => {
      this.releasePokemon(pokemon.uniqueId);
      confirmModal.classList.add("hidden");
    };

    confirmModal.classList.remove("hidden");
  },

  releasePokemon(uniqueId) {
    const pokemon = GameState.data.pokemon.find((p) => p.uniqueId === uniqueId);
    if (GameState.removePokemon(uniqueId)) {
      document.getElementById("pokemon-detail-modal").classList.add("hidden");
      this.renderCollection();
      this.updateHeader();
      this.showNotification(`${pokemon.name} was released. Goodbye!`, "info");
    }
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
