// ===== BATTLE AI =====
const AI = {
  // Select the best move for the AI
  selectMove(aiPokemon, playerPokemon, moves) {
    if (!moves || moves.length === 0) {
      // Fallback move if no moves available
      return {
        name: "Struggle",
        type: "normal",
        power: 50,
        accuracy: 100,
        pp: 999,
        damageClass: "physical",
      };
    }

    // Score each move
    const scoredMoves = moves.map((move) => ({
      move,
      score: this.scoreMove(move, aiPokemon, playerPokemon),
    }));

    // Sort by score
    scoredMoves.sort((a, b) => b.score - a.score);

    // Add some randomness - don't always pick the best move
    // 70% chance to pick best, 20% chance second best, 10% random
    const rand = Math.random();
    if (rand < 0.7 || scoredMoves.length === 1) {
      return scoredMoves[0].move;
    } else if (rand < 0.9 && scoredMoves.length > 1) {
      return scoredMoves[1].move;
    } else {
      return scoredMoves[Math.floor(Math.random() * scoredMoves.length)].move;
    }
  },

  // Score a move based on effectiveness
  scoreMove(move, aiPokemon, playerPokemon) {
    let score = 0;

    // Base score from power
    score += move.power || 0;

    // Type effectiveness bonus
    const effectiveness = PokeAPI.getTypeEffectiveness(
      move.type,
      playerPokemon.types || []
    );
    score *= effectiveness;

    // STAB (Same Type Attack Bonus)
    if (aiPokemon.types && aiPokemon.types.includes(move.type)) {
      score *= 1.5;
    }

    // Accuracy penalty
    if (move.accuracy && move.accuracy < 100) {
      score *= move.accuracy / 100;
    }

    // Prefer damaging moves when player is low HP
    const playerHPPercent = playerPokemon.currentHP / playerPokemon.maxHP;
    if (playerHPPercent < 0.3 && move.power > 0) {
      score *= 1.5;
    }

    return score;
  },

  // Decide if AI should try to run (they won't in this implementation)
  shouldRun(aiPokemon, playerPokemon) {
    return false; // AI never runs
  },

  // Get AI battle behavior type
  getBehavior(aiPokemon) {
    // Determine AI personality based on Pokemon stats
    const stats = aiPokemon.currentStats;

    if (stats.attack > stats.defense && stats.attack > stats.spAttack) {
      return "aggressive"; // Prefers high-power moves
    } else if (stats.spAttack > stats.attack) {
      return "special"; // Prefers special moves
    } else if (stats.defense > stats.attack) {
      return "defensive"; // Might use status moves more (not implemented fully)
    } else {
      return "balanced";
    }
  },
};
