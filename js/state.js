// ===== GAME STATE MANAGER =====
const GameState = {
  data: {
    walletAddress: null,
    coins: 500, // Starting coins
    pokemon: [],
    activePokemonId: null,
    battlesWon: 0,
    battlesLost: 0,
    achievements: [],
    settings: {
      musicEnabled: true,
      sfxEnabled: true,
      volume: 50,
      battleSpeed: "normal",
      textSpeed: "normal",
    },
    lastSaved: null,
  },

  // Initialize achievements
  initAchievements() {
    if (this.data.achievements.length === 0) {
      this.data.achievements = CONFIG.ACHIEVEMENTS.map((a) => ({
        id: a.id,
        unlocked: false,
        unlockedAt: null,
      }));
    }
  },

  // Load state from localStorage
  async load() {
    const saved = localStorage.getItem("pokechainArena_gameState");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        this.data = { ...this.data, ...parsed };
      } catch (e) {
        console.error("Failed to parse saved state:", e);
      }
    }
    this.initAchievements();
    return this.data;
  },

  // Save state to localStorage
  async save() {
    this.data.lastSaved = new Date().toISOString();
    localStorage.setItem("pokechainArena_gameState", JSON.stringify(this.data));
  },

  // Reset state
  reset() {
    localStorage.removeItem("pokechainArena_gameState");
    this.data = {
      walletAddress: null,
      coins: 500,
      pokemon: [],
      activePokemonId: null,
      battlesWon: 0,
      battlesLost: 0,
      achievements: [],
      settings: {
        musicEnabled: true,
        sfxEnabled: true,
        volume: 50,
        battleSpeed: "normal",
        textSpeed: "normal",
      },
      lastSaved: null,
    };
    this.initAchievements();
  },

  // Check if player has a starter pokemon
  hasStarterPokemon() {
    return this.data.pokemon.length > 0;
  },

  // Get active pokemon
  getActivePokemon() {
    if (!this.data.activePokemonId) return null;
    return this.data.pokemon.find(
      (p) => p.uniqueId === this.data.activePokemonId
    );
  },

  // Set active pokemon
  setActivePokemon(uniqueId) {
    this.data.activePokemonId = uniqueId;
    this.save();
  },

  // Add pokemon to collection
  addPokemon(pokemon) {
    this.data.pokemon.push(pokemon);
    this.checkCollectionAchievements();
    this.save();
  },

  // Remove pokemon from collection
  removePokemon(uniqueId) {
    const index = this.data.pokemon.findIndex((p) => p.uniqueId === uniqueId);
    if (index !== -1) {
      // Don't allow releasing active pokemon
      if (this.data.activePokemonId === uniqueId) {
        return false;
      }
      this.data.pokemon.splice(index, 1);
      this.save();
      return true;
    }
    return false;
  },

  // Add coins
  addCoins(amount) {
    this.data.coins += amount;
    this.save();
  },

  // Spend coins
  spendCoins(amount) {
    if (this.data.coins >= amount) {
      this.data.coins -= amount;
      this.save();
      return true;
    }
    return false;
  },

  // Record battle result
  recordBattle(won, coinsEarned, xpEarned) {
    if (won) {
      this.data.battlesWon++;
      this.checkBattleAchievements();
    } else {
      this.data.battlesLost++;
    }
    this.addCoins(coinsEarned);

    // Add XP to active pokemon
    const activePokemon = this.getActivePokemon();
    if (activePokemon) {
      this.addXP(activePokemon.uniqueId, xpEarned);
    }

    this.save();
  },

  // Add XP to pokemon
  addXP(uniqueId, amount) {
    const pokemon = this.data.pokemon.find((p) => p.uniqueId === uniqueId);
    if (!pokemon) return null;

    pokemon.xp += amount;

    // Check for level up
    const xpNeeded = pokemon.level * CONFIG.XP_PER_LEVEL;
    let leveledUp = false;

    while (pokemon.xp >= xpNeeded) {
      pokemon.xp -= xpNeeded;
      pokemon.level++;
      leveledUp = true;

      // Update stats based on level
      this.recalculateStats(pokemon);
    }

    if (leveledUp) {
      this.checkLevelAchievements(pokemon);
    }

    this.save();
    return leveledUp;
  },

  // Recalculate pokemon stats after level up
  recalculateStats(pokemon) {
    const levelMultiplier = 1 + (pokemon.level - 1) * 0.02;
    pokemon.currentStats = {
      hp: Math.floor(pokemon.baseStats.hp * levelMultiplier),
      attack: Math.floor(pokemon.baseStats.attack * levelMultiplier),
      defense: Math.floor(pokemon.baseStats.defense * levelMultiplier),
      spAttack: Math.floor(pokemon.baseStats.spAttack * levelMultiplier),
      spDefense: Math.floor(pokemon.baseStats.spDefense * levelMultiplier),
      speed: Math.floor(pokemon.baseStats.speed * levelMultiplier),
    };
  },

  // Check and unlock achievement
  unlockAchievement(achievementId) {
    const achievement = this.data.achievements.find(
      (a) => a.id === achievementId
    );
    if (achievement && !achievement.unlocked) {
      achievement.unlocked = true;
      achievement.unlockedAt = new Date().toISOString();

      // Give reward
      const config = CONFIG.ACHIEVEMENTS.find((a) => a.id === achievementId);
      if (config) {
        this.addCoins(config.reward);
      }

      this.save();
      return true;
    }
    return false;
  },

  // Check battle-related achievements
  checkBattleAchievements() {
    if (this.data.battlesWon >= 1) this.unlockAchievement("first_win");
    if (this.data.battlesWon >= 10) this.unlockAchievement("win_10");
  },

  // Check collection achievements
  checkCollectionAchievements() {
    if (this.data.pokemon.length >= 5) this.unlockAchievement("own_5");
    if (this.data.pokemon.length >= 20) this.unlockAchievement("own_20");

    // Check for legendary
    const hasLegendary = this.data.pokemon.some((p) =>
      CONFIG.RARITY_THRESHOLDS.legendary.includes(p.id)
    );
    if (hasLegendary) this.unlockAchievement("legendary_owner");
  },

  // Check level achievements
  checkLevelAchievements(pokemon) {
    if (pokemon.level >= 50) this.unlockAchievement("level_50");
  },

  // Get achievement status
  getAchievements() {
    return CONFIG.ACHIEVEMENTS.map((config) => {
      const status = this.data.achievements.find((a) => a.id === config.id) || {
        unlocked: false,
        unlockedAt: null,
      };
      return { ...config, ...status };
    });
  },

  // Update settings
  updateSettings(newSettings) {
    this.data.settings = { ...this.data.settings, ...newSettings };
    this.save();
  },

  // Export data
  exportData() {
    return JSON.stringify(this.data, null, 2);
  },

  // Import data
  importData(jsonString) {
    try {
      const imported = JSON.parse(jsonString);
      this.data = { ...this.data, ...imported };
      this.save();
      return true;
    } catch (e) {
      console.error("Failed to import data:", e);
      return false;
    }
  },
};
