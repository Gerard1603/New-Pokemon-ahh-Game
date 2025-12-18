// ===== POKEAPI WRAPPER =====
const PokeAPI = {
  cache: new Map(),

  // Get Pokemon by ID or name
  async getPokemon(idOrName) {
    const cacheKey = `pokemon_${idOrName}`;

    if (this.cache.has(cacheKey)) {
      return this.cache.get(cacheKey);
    }

    try {
      const response = await fetch(
        `${CONFIG.POKEAPI_BASE}/pokemon/${idOrName}`
      );

      if (!response.ok) {
        throw new Error(`Pokemon not found: ${idOrName}`);
      }

      const data = await response.json();
      const pokemon = this.formatPokemon(data);

      this.cache.set(cacheKey, pokemon);
      return pokemon;
    } catch (error) {
      console.error("Error fetching Pokemon:", error);
      throw error;
    }
  },

  // Get list of Pokemon with pagination
  async getPokemonList(offset = 0, limit = CONFIG.ITEMS_PER_PAGE) {
    const cacheKey = `list_${offset}_${limit}`;

    if (this.cache.has(cacheKey)) {
      return this.cache.get(cacheKey);
    }

    try {
      const response = await fetch(
        `${CONFIG.POKEAPI_BASE}/pokemon?offset=${offset}&limit=${limit}`
      );

      const data = await response.json();

      // Fetch details for each Pokemon
      const pokemonDetails = await Promise.all(
        data.results.map((p) => this.getPokemon(p.name))
      );

      const result = {
        count: Math.min(data.count, CONFIG.MAX_POKEMON_ID),
        pokemon: pokemonDetails,
      };

      this.cache.set(cacheKey, result);
      return result;
    } catch (error) {
      console.error("Error fetching Pokemon list:", error);
      throw error;
    }
  },

  // Get moves for a Pokemon
  async getMoves(pokemonId) {
    const pokemon = await this.getPokemon(pokemonId);

    // Get 4 random moves from the Pokemon's move pool
    const movesData = pokemon.rawMoves || [];
    const selectedMoves = this.selectRandomMoves(movesData, 4);

    // Fetch move details
    const moveDetails = await Promise.all(
      selectedMoves.map((m) => this.getMove(m.move.name))
    );

    return moveDetails.filter((m) => m !== null);
  },

  // Get move details
  async getMove(moveName) {
    const cacheKey = `move_${moveName}`;

    if (this.cache.has(cacheKey)) {
      return this.cache.get(cacheKey);
    }

    try {
      const response = await fetch(`${CONFIG.POKEAPI_BASE}/move/${moveName}`);

      if (!response.ok) return null;

      const data = await response.json();

      const move = {
        id: data.id,
        name: data.name.replace(/-/g, " "),
        type: data.type.name,
        power: data.power || 0,
        accuracy: data.accuracy || 100,
        pp: data.pp,
        damageClass: data.damage_class.name,
        effectChance: data.effect_chance,
        priority: data.priority,
      };

      this.cache.set(cacheKey, move);
      return move;
    } catch (error) {
      console.error("Error fetching move:", error);
      return null;
    }
  },

  // Format Pokemon data
  formatPokemon(data) {
    return {
      id: data.id,
      name: data.name,
      sprite: data.sprites.front_default,
      spriteBack: data.sprites.back_default,
      spriteFront: data.sprites.front_default,
      types: data.types.map((t) => t.type.name),
      stats: {
        hp: data.stats.find((s) => s.stat.name === "hp").base_stat,
        attack: data.stats.find((s) => s.stat.name === "attack").base_stat,
        defense: data.stats.find((s) => s.stat.name === "defense").base_stat,
        spAttack: data.stats.find((s) => s.stat.name === "special-attack")
          .base_stat,
        spDefense: data.stats.find((s) => s.stat.name === "special-defense")
          .base_stat,
        speed: data.stats.find((s) => s.stat.name === "speed").base_stat,
      },
      height: data.height,
      weight: data.weight,
      rawMoves: data.moves,
      rarity: CONFIG.getRarity(data.id),
    };
  },

  // Select random moves
  selectRandomMoves(moves, count) {
    // Filter to only moves that can deal damage or have good effects
    const validMoves = moves.filter((m) => {
      const method = m.version_group_details.find(
        (v) => v.move_learn_method.name === "level-up"
      );
      return method !== undefined;
    });

    // Shuffle and take first n
    const shuffled = validMoves.sort(() => Math.random() - 0.5);
    return shuffled.slice(0, Math.min(count, shuffled.length));
  },

  // Search Pokemon
  async searchPokemon(query) {
    query = query.toLowerCase().trim();

    if (!query) return [];

    // Try exact match first
    try {
      const pokemon = await this.getPokemon(query);
      return [pokemon];
    } catch (e) {
      // Not found by exact name/id
    }

    // Get all Pokemon and filter (for Gen 1)
    const allPokemon = [];
    for (let i = 1; i <= CONFIG.MAX_POKEMON_ID; i++) {
      try {
        const pokemon = await this.getPokemon(i);
        if (pokemon.name.includes(query)) {
          allPokemon.push(pokemon);
        }
      } catch (e) {
        continue;
      }
    }

    return allPokemon;
  },

  // Get random Pokemon for AI battles
  async getRandomPokemon(level = null) {
    const randomId = Math.floor(Math.random() * CONFIG.MAX_POKEMON_ID) + 1;
    const pokemon = await this.getPokemon(randomId);

    // Assign random level if not specified
    const assignedLevel = level || Math.floor(Math.random() * 50) + 1;

    return {
      ...pokemon,
      level: assignedLevel,
      uniqueId: Date.now() + Math.random(),
      currentStats: this.calculateLevelStats(pokemon.stats, assignedLevel),
    };
  },

  // Calculate stats based on level
  calculateLevelStats(baseStats, level) {
    const multiplier = 1 + (level - 1) * 0.02;
    return {
      hp: Math.floor(baseStats.hp * multiplier),
      attack: Math.floor(baseStats.attack * multiplier),
      defense: Math.floor(baseStats.defense * multiplier),
      spAttack: Math.floor(baseStats.spAttack * multiplier),
      spDefense: Math.floor(baseStats.spDefense * multiplier),
      speed: Math.floor(baseStats.speed * multiplier),
    };
  },

  // Get type effectiveness
  getTypeEffectiveness(attackType, defenderTypes) {
    const typeChart = {
      normal: { rock: 0.5, ghost: 0, steel: 0.5 },
      fire: {
        fire: 0.5,
        water: 0.5,
        grass: 2,
        ice: 2,
        bug: 2,
        rock: 0.5,
        dragon: 0.5,
        steel: 2,
      },
      water: {
        fire: 2,
        water: 0.5,
        grass: 0.5,
        ground: 2,
        rock: 2,
        dragon: 0.5,
      },
      grass: {
        fire: 0.5,
        water: 2,
        grass: 0.5,
        poison: 0.5,
        ground: 2,
        flying: 0.5,
        bug: 0.5,
        rock: 2,
        dragon: 0.5,
        steel: 0.5,
      },
      electric: {
        water: 2,
        grass: 0.5,
        electric: 0.5,
        ground: 0,
        flying: 2,
        dragon: 0.5,
      },
      ice: {
        fire: 0.5,
        water: 0.5,
        grass: 2,
        ice: 0.5,
        ground: 2,
        flying: 2,
        dragon: 2,
        steel: 0.5,
      },
      fighting: {
        normal: 2,
        ice: 2,
        poison: 0.5,
        flying: 0.5,
        psychic: 0.5,
        bug: 0.5,
        rock: 2,
        ghost: 0,
        dark: 2,
        steel: 2,
        fairy: 0.5,
      },
      poison: {
        grass: 2,
        poison: 0.5,
        ground: 0.5,
        rock: 0.5,
        ghost: 0.5,
        steel: 0,
        fairy: 2,
      },
      ground: {
        fire: 2,
        grass: 0.5,
        electric: 2,
        poison: 2,
        flying: 0,
        bug: 0.5,
        rock: 2,
        steel: 2,
      },
      flying: {
        grass: 2,
        electric: 0.5,
        fighting: 2,
        bug: 2,
        rock: 0.5,
        steel: 0.5,
      },
      psychic: { fighting: 2, poison: 2, psychic: 0.5, dark: 0, steel: 0.5 },
      bug: {
        fire: 0.5,
        grass: 2,
        fighting: 0.5,
        poison: 0.5,
        flying: 0.5,
        psychic: 2,
        ghost: 0.5,
        dark: 2,
        steel: 0.5,
        fairy: 0.5,
      },
      rock: {
        fire: 2,
        ice: 2,
        fighting: 0.5,
        ground: 0.5,
        flying: 2,
        bug: 2,
        steel: 0.5,
      },
      ghost: { normal: 0, psychic: 2, ghost: 2, dark: 0.5 },
      dragon: { dragon: 2, steel: 0.5, fairy: 0 },
      dark: { fighting: 0.5, psychic: 2, ghost: 2, dark: 0.5, fairy: 0.5 },
      steel: {
        fire: 0.5,
        water: 0.5,
        electric: 0.5,
        ice: 2,
        rock: 2,
        steel: 0.5,
        fairy: 2,
      },
      fairy: {
        fire: 0.5,
        fighting: 2,
        poison: 0.5,
        dragon: 2,
        dark: 2,
        steel: 0.5,
      },
    };

    let effectiveness = 1;
    const attackTypeChart = typeChart[attackType] || {};

    for (const defType of defenderTypes) {
      if (attackTypeChart[defType] !== undefined) {
        effectiveness *= attackTypeChart[defType];
      }
    }

    return effectiveness;
  },

  // Clear cache
  clearCache() {
    this.cache.clear();
  },
};
