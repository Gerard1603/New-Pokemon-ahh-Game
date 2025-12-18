// ===== ACHIEVEMENTS PAGE LOGIC =====
document.addEventListener("DOMContentLoaded", async () => {
  if (!(await Auth.checkAuth())) {
    window.location.href = "index.html";
    return;
  }
  await GameState.load();
  Achievements.init();
});

const Achievements = {
  init() {
    this.render();
  },

  render() {
    const grid = document.getElementById("achievements-grid");
    const achievements = GameState.getAchievements();

    const unlocked = achievements.filter((a) => a.unlocked).length;
    document.getElementById("unlocked-count").textContent = unlocked;
    document.getElementById("total-count").textContent = achievements.length;

    grid.innerHTML = achievements
      .map(
        (achievement) => `
            <div class="achievement-card ${
              achievement.unlocked ? "unlocked" : "locked"
            }">
                <div class="achievement-icon">${achievement.icon}</div>
                <div class="achievement-info">
                    <h4>${achievement.name}</h4>
                    <p>${achievement.description}</p>
                    <div class="achievement-reward">
                        🪙 ${achievement.reward} coins
                    </div>
                    ${
                      achievement.unlocked
                        ? `<p class="unlock-date">Unlocked: ${new Date(
                            achievement.unlockedAt
                          ).toLocaleDateString()}</p>`
                        : ""
                    }
                </div>
            </div>
        `
      )
      .join("");
  },
};
