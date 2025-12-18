// ===== GAME CONFIGURATION =====
const CONFIG = {
  // Network
  CHAIN_ID: "0xaa36a7", // Sepolia Testnet
  CHAIN_NAME: "Sepolia",
  RPC_URL: "https://sepolia.infura.io/v3/YOUR_INFURA_KEY",

  // Smart Contract (placeholder - replace with actual deployed contract)
  NFT_CONTRACT_ADDRESS: null, // Set to null for demo to avoid burn address

  // Costs
  STARTER_MINT_COST: "0.001", // ETH
  NFT_MINT_COST: "0.005", // ETH

  // PokeAPI
  POKEAPI_BASE: "https://pokeapi.co/api/v2",

  // Game Settings
  MAX_POKEMON_ID: 151, // Gen 1 Pokemon
  ITEMS_PER_PAGE: 20,

  // Rarity Thresholds
  RARITY_THRESHOLDS: {
    legendary: [144, 145, 146, 150, 151], // Articuno, Zapdos, Moltres, Mewtwo, Mew
    epic: [
      6, 9, 3, 59, 65, 68, 76, 94, 115, 123, 127, 128, 130, 131, 134, 135, 136,
      139, 141, 143, 149,
    ],
    rare: [
      15, 18, 22, 24, 26, 28, 31, 34, 36, 38, 40, 42, 45, 47, 49, 51, 53, 55,
      57, 62, 64, 67, 71, 73, 75, 78, 80, 82, 85, 87, 89, 91, 97, 99, 101, 103,
      105, 106, 107, 108, 110, 112, 113, 114, 117, 119, 121, 124, 125, 126, 137,
      142,
    ],
    common: [], // Everything else
  },

  // XP & Leveling
  XP_PER_LEVEL: 100,
  XP_PER_WIN: 50,
  XP_PER_LOSS: 10,

  // Coins
  COINS_PER_WIN: 50,
  COINS_BONUS_MULTIPLIER: 1.5,

  // Battle
  BASE_DAMAGE_MULTIPLIER: 0.5,
  CRIT_CHANCE: 0.0625, // 6.25%
  CRIT_MULTIPLIER: 1.5,
  RUN_BASE_CHANCE: 0.5,

  // Audio
  DEFAULT_VOLUME: 50,

  // Text Speed (ms per character)
  TEXT_SPEEDS: {
    slow: 50,
    normal: 30,
    fast: 15,
    instant: 0,
  },

  // Animation Speeds (ms)
  BATTLE_SPEEDS: {
    slow: 2000,
    normal: 1000,
    fast: 500,
  },

  // Achievements
  ACHIEVEMENTS: [
    {
      id: "first_win",
      name: "First Victory",
      description: "Win your first battle",
      icon: "🏆",
      reward: 100,
    },
    {
      id: "win_10",
      name: "Battle Master",
      description: "Win 10 battles",
      icon: "⚔️",
      reward: 500,
    },
    {
      id: "win_streak_10",
      name: "Unstoppable",
      description: "Defeat 10 opponents in one round",
      icon: "🔥",
      reward: 1000,
    },
    {
      id: "own_5",
      name: "Collector",
      description: "Own 5 Pokémon",
      icon: "📦",
      reward: 200,
    },
    {
      id: "own_20",
      name: "Pokémon Trainer",
      description: "Own 20 Pokémon",
      icon: "🎒",
      reward: 500,
    },
    {
      id: "first_nft",
      name: "Blockchain Pioneer",
      description: "Mint your first NFT Pokémon",
      icon: "🔗",
      reward: 250,
    },
    {
      id: "legendary_owner",
      name: "Legendary Trainer",
      description: "Own a Legendary Pokémon",
      icon: "🌟",
      reward: 2000,
    },
    {
      id: "level_50",
      name: "Power Trainer",
      description: "Train a Pokémon to level 50",
      icon: "💪",
      reward: 1000,
    },
  ],

  // Coin Prices for non-NFT Pokemon
  getCoinPrice: (pokemon) => {
    const rarity = CONFIG.getRarity(pokemon.id);
    const basePrice = {
      common: 100,
      rare: 300,
      epic: 750,
      legendary: 2000,
    };
    return basePrice[rarity] + (pokemon.level || 1) * 10;
  },

  // Get Rarity
  getRarity: (pokemonId) => {
    if (CONFIG.RARITY_THRESHOLDS.legendary.includes(pokemonId))
      return "legendary";
    if (CONFIG.RARITY_THRESHOLDS.epic.includes(pokemonId)) return "epic";
    if (CONFIG.RARITY_THRESHOLDS.rare.includes(pokemonId)) return "rare";
    return "common";
  },

  // ETH Price for NFT
  getEthPrice: (pokemon) => {
    const rarity = CONFIG.getRarity(pokemon.id);
    const basePrice = {
      common: 0.005,
      rare: 0.01,
      epic: 0.025,
      legendary: 0.1,
    };
    return basePrice[rarity];
  },
};

// Freeze config to prevent modifications
Object.freeze(CONFIG);
