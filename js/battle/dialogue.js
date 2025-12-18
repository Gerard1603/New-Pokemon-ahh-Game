// ===== BATTLE DIALOGUE SYSTEM =====
const BattleDialogue = {
  dialogueElement: null,
  textSpeed: 30, // ms per character
  isTyping: false,
  skipRequested: false,

  init() {
    this.dialogueElement = document.getElementById("dialogue-text");
    this.textSpeed =
      CONFIG.TEXT_SPEEDS[GameState.data.settings.textSpeed] || 30;

    // Allow clicking to skip text
    document.getElementById("dialogue-box").addEventListener("click", () => {
      if (this.isTyping) {
        this.skipRequested = true;
      }
    });
  },

  // Show dialogue with typewriter effect
  async show(text) {
    if (!this.dialogueElement) {
      this.init();
    }

    this.isTyping = true;
    this.skipRequested = false;
    this.dialogueElement.textContent = "";

    if (this.textSpeed === 0) {
      // Instant text
      this.dialogueElement.textContent = text;
      this.isTyping = false;
      return new Promise((resolve) => setTimeout(resolve, 500));
    }

    // Typewriter effect
    for (let i = 0; i < text.length; i++) {
      if (this.skipRequested) {
        this.dialogueElement.textContent = text;
        break;
      }
      this.dialogueElement.textContent += text[i];
      await this.delay(this.textSpeed);
    }

    this.isTyping = false;

    // Wait a bit after text is complete
    return new Promise((resolve) => setTimeout(resolve, 800));
  },

  // Quick message without waiting
  showQuick(text) {
    if (!this.dialogueElement) {
      this.init();
    }
    this.dialogueElement.textContent = text;
  },

  delay(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  },

  // Battle dialogue templates
  templates: {
    wildAppear: (name) => `A wild ${name} appeared!`,
    trainerAppear: (name) => `${name} wants to battle!`,
    useMove: (pokemon, move) => `${pokemon} used ${move}!`,
    superEffective: () => "It's super effective!",
    notVeryEffective: () => "It's not very effective...",
    noEffect: (pokemon) => `It doesn't affect ${pokemon}...`,
    critical: () => "A critical hit!",
    missed: (pokemon) => `${pokemon}'s attack missed!`,
    fainted: (pokemon) => `${pokemon} fainted!`,
    expGain: (pokemon, xp) => `${pokemon} gained ${xp} Exp. Points!`,
    levelUp: (pokemon, level) => `${pokemon} grew to level ${level}!`,
    runSuccess: () => "Got away safely!",
    runFail: () => "Can't escape!",
    whatToDo: (pokemon) => `What will ${pokemon} do?`,
  },
};
