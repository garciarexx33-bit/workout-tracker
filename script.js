const rankTable = [
  { label: "E-Rank", minLevel: 1 },
  { label: "D-Rank", minLevel: 5 },
  { label: "C-Rank", minLevel: 10 },
  { label: "B-Rank", minLevel: 16 },
  { label: "A-Rank", minLevel: 23 },
  { label: "S-Rank", minLevel: 31 },
  { label: "National Rank", minLevel: 42 }
];

const defaultQuests = [
  { id: "pushups", name: "100 Push-Ups", category: "Strength", minutes: 12, xp: 45 },
  { id: "squats", name: "100 Squats", category: "Strength", minutes: 12, xp: 45 },
  { id: "core", name: "Core Circuit", category: "Core", minutes: 15, xp: 50 },
  { id: "run", name: "3 Mile Run", category: "Cardio", minutes: 30, xp: 85 }
];

const storageKey = "shadowRankWorkoutTracker";
const todayKey = () => new Date().toISOString().slice(0, 10);

const state = loadState();
const elements = {
  rankLabel: document.querySelector("#rankLabel"),
  levelLabel: document.querySelector("#levelLabel"),
  xpText: document.querySelector("#xpText"),
  nextRankText: document.querySelector("#nextRankText"),
  xpFill: document.querySelector("#xpFill"),
  totalXp: document.querySelector("#totalXp"),
  streak: document.querySelector("#streak"),
  completedCount: document.querySelector("#completedCount"),
  minutesCount: document.querySelector("#minutesCount"),
  questList: document.querySelector("#questList"),
  logList: document.querySelector("#logList"),
  workoutForm: document.querySelector("#workoutForm"),
  workoutName: document.querySelector("#workoutName"),
  workoutCategory: document.querySelector("#workoutCategory"),
  workoutMinutes: document.querySelector("#workoutMinutes"),
  workoutIntensity: document.querySelector("#workoutIntensity"),
  resetDayBtn: document.querySelector("#resetDayBtn"),
  clearLogBtn: document.querySelector("#clearLogBtn")
};

function loadState() {
  const saved = localStorage.getItem(storageKey);
  if (!saved) {
    return {
      totalXp: 0,
      completedQuestDates: {},
      log: []
    };
  }

  try {
    const parsed = JSON.parse(saved);
    return {
      totalXp: parsed.totalXp || 0,
      completedQuestDates: parsed.completedQuestDates || {},
      log: Array.isArray(parsed.log) ? parsed.log : []
    };
  } catch {
    return {
      totalXp: 0,
      completedQuestDates: {},
      log: []
    };
  }
}

function saveState() {
  localStorage.setItem(storageKey, JSON.stringify(state));
}

function levelFromXp(xp) {
  return Math.floor(xp / 100) + 1;
}

function currentRank(level) {
  return rankTable.reduce((current, rank) => {
    return level >= rank.minLevel ? rank : current;
  }, rankTable[0]);
}

function nextRank(level) {
  return rankTable.find((rank) => rank.minLevel > level);
}

function calculateStreak() {
  const dates = new Set(state.log.map((entry) => entry.date));
  let streak = 0;
  const cursor = new Date();

  while (dates.has(cursor.toISOString().slice(0, 10))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  return streak;
}

function addLogEntry(entry) {
  state.log.unshift({
    ...entry,
    date: todayKey(),
    time: new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })
  });
  state.totalXp += entry.xp;
  saveState();
  render();
}

function completeQuest(quest) {
  const today = todayKey();
  state.completedQuestDates[today] = state.completedQuestDates[today] || [];

  if (state.completedQuestDates[today].includes(quest.id)) {
    return;
  }

  state.completedQuestDates[today].push(quest.id);
  addLogEntry({
    name: quest.name,
    category: quest.category,
    minutes: quest.minutes,
    xp: quest.xp
  });
}

function renderProgress() {
  const level = levelFromXp(state.totalXp);
  const rank = currentRank(level);
  const upcoming = nextRank(level);
  const xpIntoLevel = state.totalXp % 100;

  elements.rankLabel.textContent = rank.label;
  elements.levelLabel.textContent = `Level ${level}`;
  elements.xpText.textContent = `${xpIntoLevel} / 100 XP`;
  elements.nextRankText.textContent = upcoming ? `Next rank at Level ${upcoming.minLevel}` : "Maximum rank unlocked";
  elements.xpFill.style.width = `${xpIntoLevel}%`;
  elements.totalXp.textContent = state.totalXp.toLocaleString();
  elements.streak.textContent = `${calculateStreak()} days`;
  elements.completedCount.textContent = state.log.length.toLocaleString();
  elements.minutesCount.textContent = state.log.reduce((sum, entry) => sum + entry.minutes, 0).toLocaleString();
}

function renderQuests() {
  const completedToday = state.completedQuestDates[todayKey()] || [];
  elements.questList.innerHTML = "";

  defaultQuests.forEach((quest) => {
    const isDone = completedToday.includes(quest.id);
    const card = document.createElement("article");
    card.className = `quest-card${isDone ? " done" : ""}`;
    card.innerHTML = `
      <div class="quest-top">
        <div>
          <p class="quest-name">${quest.name}</p>
          <p class="quest-sub">${quest.category} / ${quest.minutes} min / ${quest.xp} XP</p>
        </div>
        <button class="complete-btn" type="button" ${isDone ? "disabled" : ""} aria-label="Complete ${quest.name}">
          ${isDone ? "OK" : "+"}
        </button>
      </div>
    `;

    card.querySelector("button").addEventListener("click", () => completeQuest(quest));
    elements.questList.appendChild(card);
  });
}

function renderLog() {
  elements.logList.innerHTML = "";

  if (!state.log.length) {
    elements.logList.innerHTML = '<p class="empty-state">No completed workouts yet.</p>';
    return;
  }

  state.log.slice(0, 20).forEach((entry) => {
    const item = document.createElement("article");
    item.className = "log-item";
    item.innerHTML = `
      <div>
        <p class="log-title">${entry.name}</p>
        <div class="log-meta">${entry.category} / ${entry.minutes} min / ${entry.date} at ${entry.time}</div>
      </div>
      <div class="log-xp">+${entry.xp} XP</div>
    `;
    elements.logList.appendChild(item);
  });
}

function render() {
  renderProgress();
  renderQuests();
  renderLog();
}

elements.workoutForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const minutes = Number(elements.workoutMinutes.value);
  const intensity = Number(elements.workoutIntensity.value);
  const xp = Math.max(5, Math.round(minutes * intensity * 1.8));

  addLogEntry({
    name: elements.workoutName.value.trim(),
    category: elements.workoutCategory.value,
    minutes,
    xp
  });

  elements.workoutForm.reset();
  elements.workoutMinutes.value = 30;
  elements.workoutIntensity.value = 2;
});

elements.resetDayBtn.addEventListener("click", () => {
  state.completedQuestDates[todayKey()] = [];
  saveState();
  render();
});

elements.clearLogBtn.addEventListener("click", () => {
  const confirmed = window.confirm("Clear all workout progress and battle log?");
  if (!confirmed) {
    return;
  }

  state.totalXp = 0;
  state.completedQuestDates = {};
  state.log = [];
  saveState();
  render();
});

render();
