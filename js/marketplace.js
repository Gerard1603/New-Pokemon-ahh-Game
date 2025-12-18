// ===== MARKETPLACE LOGIC =====
document.addEventListener("DOMContentLoaded", async () => {
  if (!(await Auth.checkAuth())) {
    window.location.href = "index.html";
    return;
  }
  await GameState.load();
  Marketplace.init();
});

const Marketplace = {
  currentPage: 1,
  totalPages: 1,
  allPokemon: [],
  filteredPokemon: [],
  selectedPokemon: null,

  async init() {
    this.updateHeader();
    this.bindEvents();
    await this.loadPokemon();
  },

  updateHeader() {
    document.getElementById("coin-balance").textContent = GameState.data.coins;
    document.getElementById("wallet-short").textContent =
      GameState.data.walletAddress.slice(0, 6) +
      "..." +
      GameState.data.walletAddress.slice(-4);
  },

  bindEvents() {
    // Filters
    document
      .getElementById("apply-filters")
      .addEventListener("click", () => this.applyFilters());
    document
      .getElementById("reset-filters")
      .addEventListener("click", () => this.resetFilters());

    // Search
    document
      .getElementById("search-btn")
      .addEventListener("click", () => this.search());
    document
      .getElementById("search-pokemon")
      .addEventListener("keypress", (e) => {
        if (e.key === "Enter") this.search();
      });

    // Sort
    document
      .getElementById("sort-by")
      .addEventListener("change", () => this.sortPokemon());

    // Modal
    document
      .querySelector(".modal-close")
      .addEventListener("click", () => this.closeModal());
    document
      .getElementById("buy-coins-btn")
      .addEventListener("click", () => this.buyWithCoins());
    document
      .getElementById("buy-nft-btn")
      .addEventListener("click", () => this.buyAsNFT());
  },

  async loadPokemon() {
    const grid = document.getElementById("pokemon-grid");
    grid.innerHTML =
      '<div class="loading-grid"><div class="spinner"></div><p>Loading Pokémon...</p></div>';

    try {
      // Load all Gen 1 Pokemon
      const promises = [];
      for (let i = 1; i <= CONFIG.MAX_POKEMON_ID; i++) {
        promises.push(PokeAPI.getPokemon(i));
      }

      this.allPokemon = await Promise.all(promises);

      // Add marketplace data
      this.allPokemon = this.allPokemon.map((p) => ({
        ...p,
        level: Math.floor(Math.random() * 50) + 1,
        coinPrice: CONFIG.getCoinPrice(p),
        ethPrice: CONFIG.getEthPrice(p),
      }));

      this.filteredPokemon = [...this.allPokemon];
      this.renderPokemon();
    } catch (error) {
      console.error("Error loading Pokemon:", error);
      grid.innerHTML =
        '<p class="error">Failed to load Pokémon. Please try again.</p>';
    }
  },

  applyFilters() {
    const rarity = document.getElementById("filter-rarity").value;
    const type = document.getElementById("filter-type").value;
    const levelMin =
      parseInt(document.getElementById("filter-level-min").value) || 1;
    const levelMax =
      parseInt(document.getElementById("filter-level-max").value) || 100;
    const purchaseType = document.getElementById("filter-purchase").value;

    this.filteredPokemon = this.allPokemon.filter((p) => {
      // Rarity filter
      if (rarity !== "all" && p.rarity !== rarity) return false;

      // Type filter
      if (type !== "all" && !p.types.includes(type)) return false;

      // Level filter
      if (p.level < levelMin || p.level > levelMax) return false;

      return true;
    });

    this.currentPage = 1;
    this.renderPokemon();
  },

  resetFilters() {
    document.getElementById("filter-rarity").value = "all";
    document.getElementById("filter-type").value = "all";
    document.getElementById("filter-level-min").value = "";
    document.getElementById("filter-level-max").value = "";
    document.getElementById("filter-purchase").value = "all";

    this.filteredPokemon = [...this.allPokemon];
    this.currentPage = 1;
    this.renderPokemon();
  },

  search() {
    const query = document
      .getElementById("search-pokemon")
      .value.toLowerCase()
      .trim();

    if (!query) {
      this.filteredPokemon = [...this.allPokemon];
    } else {
      this.filteredPokemon = this.allPokemon.filter(
        (p) => p.name.toLowerCase().includes(query) || p.id.toString() === query
      );
    }

    this.currentPage = 1;
    this.renderPokemon();
  },

  sortPokemon() {
    const sortBy = document.getElementById("sort-by").value;

    this.filteredPokemon.sort((a, b) => {
      switch (sortBy) {
        case "id":
          return a.id - b.id;
        case "name":
          return a.name.localeCompare(b.name);
        case "price-low":
          return a.coinPrice - b.coinPrice;
        case "price-high":
          return b.coinPrice - a.coinPrice;
        case "level":
          return b.level - a.level;
        default:
          return 0;
      }
    });

    this.renderPokemon();
  },

  renderPokemon() {
    const grid = document.getElementById("pokemon-grid");
    const pagination = document.getElementById("pagination");

    // Calculate pagination
    const itemsPerPage = CONFIG.ITEMS_PER_PAGE;
    this.totalPages = Math.ceil(this.filteredPokemon.length / itemsPerPage);
    const start = (this.currentPage - 1) * itemsPerPage;
    const end = start + itemsPerPage;
    const pageItems = this.filteredPokemon.slice(start, end);

    if (pageItems.length === 0) {
      grid.innerHTML =
        '<p class="no-results">No Pokémon found matching your criteria.</p>';
      pagination.innerHTML = "";
      return;
    }

    // Render Pokemon cards
    grid.innerHTML = pageItems
      .map(
        (pokemon) => `
            <div class="pokemon-card" data-id="${pokemon.id}">
                <div class="pokemon-card-image">
                    <img src="${pokemon.sprite}" alt="${pokemon.name}">
                </div>
                <div class="pokemon-card-content">
                    <div class="pokemon-card-name">${pokemon.name}</div>
                    <div class="pokemon-card-info">
                        <span class="type-badge type-${pokemon.types[0]}">${pokemon.types[0]}</span>
                        <span>Lv. ${pokemon.level}</span>
                    </div>
                    <div class="rarity-badge ${pokemon.rarity}">${pokemon.rarity}</div>
                    <div class="pokemon-card-price">
                        <span class="price-coins">🪙 ${pokemon.coinPrice}</span>
                        <span class="price-eth">Ξ ${pokemon.ethPrice}</span>
                    </div>
                </div>
            </div>
        `
      )
      .join("");

    // Add click handlers
    grid.querySelectorAll(".pokemon-card").forEach((card) => {
      card.addEventListener("click", () => {
        const id = parseInt(card.dataset.id);
        this.openPurchaseModal(id);
      });
    });

    // Render pagination
    this.renderPagination();
  },

  renderPagination() {
    const pagination = document.getElementById("pagination");

    if (this.totalPages <= 1) {
      pagination.innerHTML = "";
      return;
    }

    let html = "";

    // Previous button
    html += `<button ${this.currentPage === 1 ? "disabled" : ""} data-page="${
      this.currentPage - 1
    }">←</button>`;

    // Page numbers
    for (let i = 1; i <= this.totalPages; i++) {
      if (
        i === 1 ||
        i === this.totalPages ||
        (i >= this.currentPage - 2 && i <= this.currentPage + 2)
      ) {
        html += `<button class="${
          i === this.currentPage ? "active" : ""
        }" data-page="${i}">${i}</button>`;
      } else if (i === this.currentPage - 3 || i === this.currentPage + 3) {
        html += "<span>...</span>";
      }
    }

    // Next button
    html += `<button ${
      this.currentPage === this.totalPages ? "disabled" : ""
    } data-page="${this.currentPage + 1}">→</button>`;

    pagination.innerHTML = html;

    // Add click handlers
    pagination.querySelectorAll("button").forEach((btn) => {
      btn.addEventListener("click", () => {
        const page = parseInt(btn.dataset.page);
        if (page && page !== this.currentPage) {
          this.currentPage = page;
          this.renderPokemon();
          window.scrollTo(0, 0);
        }
      });
    });
  },

  async openPurchaseModal(pokemonId) {
    const pokemon = this.filteredPokemon.find((p) => p.id === pokemonId);
    if (!pokemon) return;

    this.selectedPokemon = pokemon;

    const modal = document.getElementById("purchase-modal");
    const preview = document.getElementById("modal-pokemon-preview");
    const details = document.getElementById("modal-pokemon-details");

    // Get moves for this Pokemon
    const moves = await PokeAPI.getMoves(pokemonId);

    preview.innerHTML = `
            <img src="${pokemon.sprite}" alt="${pokemon.name}">
            <h3>${pokemon.name}</h3>
            <div class="rarity-badge ${pokemon.rarity}">${pokemon.rarity}</div>
        `;

    details.innerHTML = `
            <p><strong>Level:</strong> ${pokemon.level}</p>
            <div class="detail-types">
                ${pokemon.types
                  .map((t) => `<span class="type-badge type-${t}">${t}</span>`)
                  .join("")}
            </div>
            <div class="stats-section">
                <h4>Base Stats</h4>
                <div class="stat-bars">
                    <div class="stat-bar-item">
                        <span class="stat-bar-label">HP</span>
                        <div class="stat-bar-track">
                            <div class="stat-bar-fill hp" style="width: ${
                              (pokemon.stats.hp / 255) * 100
                            }%"></div>
                        </div>
                        <span class="stat-bar-value">${pokemon.stats.hp}</span>
                    </div>
                    <div class="stat-bar-item">
                        <span class="stat-bar-label">Attack</span>
                        <div class="stat-bar-track">
                            <div class="stat-bar-fill attack" style="width: ${
                              (pokemon.stats.attack / 255) * 100
                            }%"></div>
                        </div>
                        <span class="stat-bar-value">${
                          pokemon.stats.attack
                        }</span>
                    </div>
                    <div class="stat-bar-item">
                        <span class="stat-bar-label">Defense</span>
                        <div class="stat-bar-track">
                            <div class="stat-bar-fill defense" style="width: ${
                              (pokemon.stats.defense / 255) * 100
                            }%"></div>
                        </div>
                        <span class="stat-bar-value">${
                          pokemon.stats.defense
                        }</span>
                    </div>
                    <div class="stat-bar-item">
                        <span class="stat-bar-label">Speed</span>
                        <div class="stat-bar-track">
                            <div class="stat-bar-fill speed" style="width: ${
                              (pokemon.stats.speed / 255) * 100
                            }%"></div>
                        </div>
                        <span class="stat-bar-value">${
                          pokemon.stats.speed
                        }</span>
                    </div>
                </div>
            </div>
            <div class="moves-section">
                <h4>Moves</h4>
                <div class="moves-list">
                    ${moves
                      .map(
                        (m) =>
                          `<div class="move-item type-${m.type}">${m.name}</div>`
                      )
                      .join("")}
                </div>
            </div>
        `;

    document.getElementById(
      "coins-price"
    ).textContent = `🪙 ${pokemon.coinPrice}`;
    document.getElementById("eth-price").textContent = `Ξ ${pokemon.ethPrice}`;

    modal.classList.remove("hidden");
  },

  closeModal() {
    document.getElementById("purchase-modal").classList.add("hidden");
    this.selectedPokemon = null;
  },

  async buyWithCoins() {
    if (!this.selectedPokemon) return;

    const pokemon = this.selectedPokemon;

    if (GameState.data.coins < pokemon.coinPrice) {
      this.showNotification("Not enough coins!", "error");
      return;
    }

    // Get moves
    const moves = await PokeAPI.getMoves(pokemon.id);

    // Create Pokemon object
    const newPokemon = {
      ...pokemon,
      uniqueId: Date.now(),
      xp: 0,
      isNFT: false,
      moves: moves,
      baseStats: { ...pokemon.stats },
      currentStats: PokeAPI.calculateLevelStats(pokemon.stats, pokemon.level),
    };

    // Deduct coins and add Pokemon
    GameState.spendCoins(pokemon.coinPrice);
    GameState.addPokemon(newPokemon);

    this.showNotification(
      `${pokemon.name} added to your collection!`,
      "success"
    );
    this.closeModal();
    this.updateHeader();
  },

  async buyAsNFT() {
    if (!this.selectedPokemon) return;

    const pokemon = this.selectedPokemon;

    this.showLoading("Minting NFT...");

    try {
      const result = await NFT.buyPokemonNFT(pokemon);

      if (result.success) {
        // Get moves
        const moves = await PokeAPI.getMoves(pokemon.id);

        const newPokemon = {
          ...pokemon,
          uniqueId: Date.now(),
          xp: 0,
          isNFT: true,
          tokenId: result.tokenId,
          txHash: result.txHash,
          moves: moves,
          baseStats: { ...pokemon.stats },
          currentStats: PokeAPI.calculateLevelStats(
            pokemon.stats,
            pokemon.level
          ),
        };

        GameState.addPokemon(newPokemon);
        GameState.unlockAchievement("first_nft");

        this.showNotification(`${pokemon.name} minted as NFT!`, "success");
        this.closeModal();
      }
    } catch (error) {
      this.showNotification("Minting failed: " + error.message, "error");
    } finally {
      this.hideLoading();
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

  showLoading(message = "Loading...") {
    const overlay = document.getElementById("loading-overlay");
    overlay.querySelector(".loading-text").textContent = message;
    overlay.classList.remove("hidden");
  },

  hideLoading() {
    document.getElementById("loading-overlay").classList.add("hidden");
  },
};
