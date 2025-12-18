// ===== BATTLE ENGINE =====
const BattleEngine = {
  playerPokemon: null,
  playerHP: 0,
  playerMaxHP: 0,
  playerMoves: [],

  opponents: [],
  currentOpponent: null,
  currentOpponentIndex: 0,
  opponentHP: 0,
  opponentMaxHP: 0,

  wins: 0,
  losses: 0,
  totalXP: 0,
  totalCoins: 0,

  battleInProgress: false,
  isPlayerTurn: true,
  newAchievements: [],

  async init() {
    this.bindEvents();
    await this.showPlayerPreview();
  },

  bindEvents() {
    // Opponent count selector
    const countInput = document.getElementById("opponent-count");
    const decrementBtn = document.querySelector(
      ".opponent-selector .decrement"
    );
    const incrementBtn = document.querySelector(
      ".opponent-selector .increment"
    );

    decrementBtn.addEventListener("click", () => {
      countInput.value = Math.max(1, parseInt(countInput.value) - 1);
      this.updateRewardsPreview();
    });

    incrementBtn.addEventListener("click", () => {
      countInput.value = Math.min(10, parseInt(countInput.value) + 1);
      this.updateRewardsPreview();
    });

    countInput.addEventListener("change", () => {
      countInput.value = Math.max(
        1,
        Math.min(10, parseInt(countInput.value) || 1)
      );
      this.updateRewardsPreview();
    });

    // Start battle button
    document
      .getElementById("start-battle-btn")
      .addEventListener("click", () => this.startRoundRobin());

    // Battle menu
    document.querySelectorAll("#menu-main .menu-btn").forEach((btn) => {
      btn.addEventListener("click", (e) =>
        this.handleMenuAction(e.target.dataset.action)
      );
    });

    // Battle again button
    document
      .getElementById("battle-again-btn")
      .addEventListener("click", () => {
        document.getElementById("battle-results").classList.add("hidden");
        document.getElementById("battle-setup").classList.remove("hidden");
        this.resetBattle();
      });
  },

  async showPlayerPreview() {
    const preview = document.getElementById("player-pokemon-preview");
    const activePokemon = GameState.getActivePokemon();

    if (!activePokemon) {
      preview.innerHTML = '<p class="no-pokemon">No active Pokémon set!</p>';
      return;
    }

    preview.innerHTML = `
            <img src="${activePokemon.sprite}" alt="${
      activePokemon.name
    }" style="width: 150px; height: 150px; image-rendering: pixelated;">
            <h3 style="text-transform: capitalize;">${activePokemon.name}</h3>
            <p>Level ${activePokemon.level}</p>
            <div style="display: flex; gap: 8px; justify-content: center; margin-top: 8px;">
                ${
                  activePokemon.types
                    ? activePokemon.types
                        .map(
                          (t) =>
                            `<span class="type-badge type-${t}">${t}</span>`
                        )
                        .join("")
                    : ""
                }
            </div>
            <div class="rarity-badge ${
              activePokemon.rarity
            }" style="margin-top: 8px;">${activePokemon.rarity}</div>
        `;

    this.updateRewardsPreview();
  },

  updateRewardsPreview() {
    const count =
      parseInt(document.getElementById("opponent-count").value) || 1;
    const baseCoins = CONFIG.COINS_PER_WIN;
    const baseXP = CONFIG.XP_PER_WIN;

    document.getElementById("potential-coins").textContent = `${
      baseCoins * count
    } - ${Math.floor(baseCoins * count * CONFIG.COINS_BONUS_MULTIPLIER)}`;
    document.getElementById("potential-xp").textContent = `${
      baseXP * count
    } - ${Math.floor(baseXP * count * 1.5)}`;
  },

  async startRoundRobin() {
    const opponentCount =
      parseInt(document.getElementById("opponent-count").value) || 1;

    this.showLoading("Generating opponents...");

    try {
      // Get player pokemon with moves
      const activePokemon = GameState.getActivePokemon();
      this.playerMoves =
        activePokemon.moves || (await PokeAPI.getMoves(activePokemon.id));

      this.playerPokemon = {
        ...activePokemon,
        currentStats:
          activePokemon.currentStats ||
          PokeAPI.calculateLevelStats(
            activePokemon.stats || activePokemon.baseStats,
            activePokemon.level
          ),
      };

      this.playerMaxHP = this.playerPokemon.currentStats.hp;
      this.playerHP = this.playerMaxHP;

      // Generate opponents
      this.opponents = [];
      const playerLevel = this.playerPokemon.level;

      for (let i = 0; i < opponentCount; i++) {
        // Generate opponent with level similar to player (+/- 5 levels)
        const level = Math.max(
          1,
          playerLevel + Math.floor(Math.random() * 11) - 5
        );
        const opponent = await PokeAPI.getRandomPokemon(level);
        opponent.moves = await PokeAPI.getMoves(opponent.id);
        this.opponents.push(opponent);
      }

      this.currentOpponentIndex = 0;
      this.wins = 0;
      this.losses = 0;
      this.totalXP = 0;
      this.totalCoins = 0;
      this.newAchievements = [];

      this.hideLoading();
      this.startBattle();
    } catch (error) {
      console.error("Error starting battle:", error);
      this.hideLoading();
      this.showNotification(
        "Failed to start battle. Please try again.",
        "error"
      );
    }
  },

  startBattle() {
    document.getElementById("battle-setup").classList.add("hidden");
    document.getElementById("battle-arena").classList.remove("hidden");

    this.loadCurrentOpponent();
    this.updateBattleUI();
    this.battleInProgress = true;
    this.isPlayerTurn = true;

    BattleDialogue.show(`A wild ${this.currentOpponent.name} appeared!`);
  },

  loadCurrentOpponent() {
    this.currentOpponent = this.opponents[this.currentOpponentIndex];
    this.opponentMaxHP = this.currentOpponent.currentStats.hp;
    this.opponentHP = this.opponentMaxHP;
  },

  updateBattleUI() {
    // Update round indicator
    document.getElementById("current-round").textContent =
      this.currentOpponentIndex + 1;
    document.getElementById("total-rounds").textContent = this.opponents.length;
    document.getElementById("wins-count").textContent = this.wins;
    document.getElementById("losses-count").textContent = this.losses;

    // Update player side
    document.getElementById("player-sprite").innerHTML = `<img src="${
      this.playerPokemon.spriteBack || this.playerPokemon.sprite
    }" alt="${this.playerPokemon.name}">`;
    document.getElementById("player-name").textContent =
      this.playerPokemon.name;
    document.getElementById(
      "player-level"
    ).textContent = `Lv. ${this.playerPokemon.level}`;
    this.updateHealthBar("player", this.playerHP, this.playerMaxHP);

    // Update opponent side
    document.getElementById(
      "opponent-sprite"
    ).innerHTML = `<img src="${this.currentOpponent.sprite}" alt="${this.currentOpponent.name}">`;
    document.getElementById("opponent-name").textContent =
      this.currentOpponent.name;
    document.getElementById(
      "opponent-level"
    ).textContent = `Lv. ${this.currentOpponent.level}`;
    this.updateHealthBar("opponent", this.opponentHP, this.opponentMaxHP);
  },

  updateHealthBar(side, current, max) {
    const healthFill = document.getElementById(`${side}-health`);
    const healthText = document.getElementById(`${side}-health-text`);

    const percentage = Math.max(0, (current / max) * 100);
    healthFill.style.width = `${percentage}%`;
    healthText.textContent = `${Math.max(0, current)}/${max}`;

    // Update color based on health
    healthFill.classList.remove("medium", "low");
    if (percentage <= 20) {
      healthFill.classList.add("low");
    } else if (percentage <= 50) {
      healthFill.classList.add("medium");
    }
  },

  handleMenuAction(action) {
    if (!this.battleInProgress || !this.isPlayerTurn) return;

    switch (action) {
      case "fight":
        this.showMoveMenu();
        break;
      case "run":
        this.attemptRun();
        break;
    }
  },

  showMoveMenu() {
    const mainMenu = document.getElementById("menu-main");
    const moveMenu = document.getElementById("menu-moves");

    mainMenu.classList.add("hidden");
    moveMenu.classList.remove("hidden");

    // Populate moves
    moveMenu.innerHTML =
      this.playerMoves
        .map(
          (move, index) => `
            <button class="move-btn type-${
              move.type
            }" data-index="${index}" style="background: var(--type-${
            move.type
          });">
                <span class="move-name">${move.name}</span>
                <span class="move-pp">PP: ${move.pp}</span>
                ${
                  move.power
                    ? `<span class="move-power">Power: ${move.power}</span>`
                    : ""
                }
            </button>
        `
        )
        .join("") + `<button class="back-to-menu-btn">Back</button>`;

    // Add click handlers
    moveMenu.querySelectorAll(".move-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const index = parseInt(btn.dataset.index);
        this.executeMove(this.playerMoves[index], true);
      });
    });

    moveMenu
      .querySelector(".back-to-menu-btn")
      .addEventListener("click", () => {
        moveMenu.classList.add("hidden");
        mainMenu.classList.remove("hidden");
      });
  },

  async executeMove(move, isPlayer) {
    this.isPlayerTurn = false;

    // Hide move menu
    document.getElementById("menu-moves").classList.add("hidden");
    document.getElementById("menu-main").classList.remove("hidden");

    const attacker = isPlayer ? this.playerPokemon : this.currentOpponent;
    const defender = isPlayer ? this.currentOpponent : this.playerPokemon;
    const attackerStats = attacker.currentStats;
    const defenderStats = defender.currentStats;

    // Show attack dialogue
    await BattleDialogue.show(`${attacker.name} used ${move.name}!`);

    // Add attack animation
    const spriteId = isPlayer ? "player-sprite" : "opponent-sprite";
    document.getElementById(spriteId).classList.add("attack");
    await this.delay(300);
    document.getElementById(spriteId).classList.remove("attack");

    // Calculate damage
    let damage = 0;
    if (move.power > 0) {
      damage = this.calculateDamage(
        attacker.level,
        move.power,
        move.damageClass === "physical"
          ? attackerStats.attack
          : attackerStats.spAttack,
        move.damageClass === "physical"
          ? defenderStats.defense
          : defenderStats.spDefense,
        move.type,
        defender.types || []
      );
    }

    // Apply damage
    if (damage > 0) {
      const targetSpriteId = isPlayer ? "opponent-sprite" : "player-sprite";
      document.getElementById(targetSpriteId).classList.add("shake");
      await this.delay(500);
      document.getElementById(targetSpriteId).classList.remove("shake");

      if (isPlayer) {
        this.opponentHP = Math.max(0, this.opponentHP - damage);
        this.updateHealthBar("opponent", this.opponentHP, this.opponentMaxHP);
      } else {
        this.playerHP = Math.max(0, this.playerHP - damage);
        this.updateHealthBar("player", this.playerHP, this.playerMaxHP);
      }

      // Show effectiveness
      const effectiveness = PokeAPI.getTypeEffectiveness(
        move.type,
        defender.types || []
      );
      if (effectiveness > 1) {
        await BattleDialogue.show("It's super effective!");
      } else if (effectiveness < 1 && effectiveness > 0) {
        await BattleDialogue.show("It's not very effective...");
      } else if (effectiveness === 0) {
        await BattleDialogue.show("It doesn't affect " + defender.name + "...");
      }
    }

    // Check for KO
    if (this.opponentHP <= 0) {
      await this.handleOpponentKO();
    } else if (this.playerHP <= 0) {
      await this.handlePlayerKO();
    } else if (isPlayer) {
      // Opponent's turn
      await this.delay(500);
      await this.opponentTurn();
    } else {
      // Back to player
      this.isPlayerTurn = true;
      BattleDialogue.show("What will " + this.playerPokemon.name + " do?");
    }
  },

  calculateDamage(level, power, attack, defense, moveType, defenderTypes) {
    // Base damage formula
    let damage = (((2 * level) / 5 + 2) * power * (attack / defense)) / 50 + 2;

    // Apply type effectiveness
    const effectiveness = PokeAPI.getTypeEffectiveness(moveType, defenderTypes);
    damage *= effectiveness;

    // Critical hit
    if (Math.random() < CONFIG.CRIT_CHANCE) {
      damage *= CONFIG.CRIT_MULTIPLIER;
    }

    // Random variation (85-100%)
    damage *= Math.random() * 0.15 + 0.85;

    // Apply multiplier
    damage *= CONFIG.BASE_DAMAGE_MULTIPLIER;

    return Math.floor(damage);
  },

  async opponentTurn() {
    const move = AI.selectMove(
      this.currentOpponent,
      this.playerPokemon,
      this.currentOpponent.moves
    );
    await this.executeMove(move, false);
  },

  async handleOpponentKO() {
    const opponentSprite = document.getElementById("opponent-sprite");
    opponentSprite.classList.add("faint");

    await BattleDialogue.show(`${this.currentOpponent.name} fainted!`);

    this.wins++;

    // Calculate rewards
    const coinsEarned = Math.floor(
      CONFIG.COINS_PER_WIN * (1 + this.currentOpponent.level * 0.01)
    );
    const xpEarned = Math.floor(
      CONFIG.XP_PER_WIN * (1 + this.currentOpponent.level * 0.02)
    );

    this.totalCoins += coinsEarned;
    this.totalXP += xpEarned;

    await BattleDialogue.show(
      `${this.playerPokemon.name} gained ${xpEarned} XP!`
    );
    await this.delay(1000);

    // Check for more opponents
    if (this.currentOpponentIndex < this.opponents.length - 1) {
      // Heal player a bit between battles
      this.playerHP = Math.min(
        this.playerMaxHP,
        this.playerHP + Math.floor(this.playerMaxHP * 0.3)
      );

      this.currentOpponentIndex++;
      opponentSprite.classList.remove("faint");
      this.loadCurrentOpponent();
      this.updateBattleUI();

      BattleDialogue.show(`A wild ${this.currentOpponent.name} appeared!`);
      this.isPlayerTurn = true;
    } else {
      // All opponents defeated
      this.endBattle();
    }
  },

  async handlePlayerKO() {
    const playerSprite = document.getElementById("player-sprite");
    playerSprite.classList.add("faint");

    await BattleDialogue.show(`${this.playerPokemon.name} fainted!`);

    this.losses++;

    // Small XP even on loss
    this.totalXP += CONFIG.XP_PER_LOSS;

    await this.delay(1500);

    // Check for more opponents
    if (this.currentOpponentIndex < this.opponents.length - 1) {
      this.currentOpponentIndex++;

      // Reset player HP
      this.playerHP = this.playerMaxHP;
      playerSprite.classList.remove("faint");

      this.loadCurrentOpponent();
      this.updateBattleUI();

      BattleDialogue.show(`A wild ${this.currentOpponent.name} appeared!`);
      this.isPlayerTurn = true;
    } else {
      this.endBattle();
    }
  },

  async attemptRun() {
    this.isPlayerTurn = false;

    const playerSpeed = this.playerPokemon.currentStats.speed;
    const opponentSpeed = this.currentOpponent.currentStats.speed;

    // Calculate escape chance based on speed
    const escapeChance =
      CONFIG.RUN_BASE_CHANCE + (playerSpeed - opponentSpeed) / 100;

    if (Math.random() < escapeChance) {
      await BattleDialogue.show("Got away safely!");
      await this.delay(1000);

      // End current battle as loss but continue to next opponent
      this.losses++;

      if (this.currentOpponentIndex < this.opponents.length - 1) {
        this.currentOpponentIndex++;
        this.playerHP = Math.min(
          this.playerMaxHP,
          this.playerHP + Math.floor(this.playerMaxHP * 0.2)
        );
        this.loadCurrentOpponent();
        this.updateBattleUI();
        BattleDialogue.show(`A wild ${this.currentOpponent.name} appeared!`);
        this.isPlayerTurn = true;
      } else {
        this.endBattle();
      }
    } else {
      await BattleDialogue.show("Can't escape!");
      await this.delay(500);
      await this.opponentTurn();
    }
  },

  async endBattle() {
    this.battleInProgress = false;

    // Record results
    for (let i = 0; i < this.wins; i++) {
      GameState.recordBattle(true, 0, 0);
    }
    for (let i = 0; i < this.losses; i++) {
      GameState.recordBattle(false, 0, 0);
    }

    // Add coins
    GameState.addCoins(this.totalCoins);

    // Add XP and check for level up
    const leveledUp = GameState.addXP(
      this.playerPokemon.uniqueId,
      this.totalXP
    );

    // Check for win streak achievement
    if (this.wins >= 10) {
      if (GameState.unlockAchievement("win_streak_10")) {
        this.newAchievements.push("win_streak_10");
      }
    }

    await GameState.save();

    // Show results
    this.showResults(leveledUp);
  },

  showResults(leveledUp) {
    document.getElementById("battle-arena").classList.add("hidden");
    const results = document.getElementById("battle-results");
    results.classList.remove("hidden");

    // Determine title
    let title = "Battle Complete!";
    if (this.wins === this.opponents.length) {
      title = "🏆 Perfect Victory!";
    } else if (this.wins > this.losses) {
      title = "🎉 Victory!";
    } else if (this.losses > this.wins) {
      title = "😔 Defeat...";
    }

    document.getElementById("results-title").textContent = title;
    document.getElementById("final-wins").textContent = this.wins;
    document.getElementById("final-losses").textContent = this.losses;
    document.getElementById("coins-earned").textContent = this.totalCoins;
    document.getElementById("xp-earned").textContent = this.totalXP;

    // Show level up notification
    const levelUpEl = document.getElementById("level-up");
    if (leveledUp) {
      levelUpEl.classList.remove("hidden");
    } else {
      levelUpEl.classList.add("hidden");
    }

    // Show new achievements
    const achievementsEl = document.getElementById("achievements-earned");
    if (this.newAchievements.length > 0) {
      achievementsEl.classList.remove("hidden");
      const list = document.getElementById("new-achievements");
      list.innerHTML = this.newAchievements
        .map((id) => {
          const achievement = CONFIG.ACHIEVEMENTS.find((a) => a.id === id);
          return `<div class="achievement-mini">${achievement.icon} ${achievement.name}</div>`;
        })
        .join("");
    } else {
      achievementsEl.classList.add("hidden");
    }
  },

  resetBattle() {
    this.playerPokemon = null;
    this.opponents = [];
    this.currentOpponent = null;
    this.currentOpponentIndex = 0;
    this.wins = 0;
    this.losses = 0;
    this.totalXP = 0;
    this.totalCoins = 0;
    this.newAchievements = [];

    this.showPlayerPreview();
  },

  delay(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  },

  showLoading(message) {
    const overlay = document.getElementById("loading-overlay");
    overlay.querySelector(".loading-text").textContent = message;
    overlay.classList.remove("hidden");
  },

  hideLoading() {
    document.getElementById("loading-overlay").classList.add("hidden");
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
