const LETTERS = "abcdefghijklmnopqrstuvwxyz".split("");
const DAY_SETS = [
  ["s", "a", "t"],
  ["p", "i", "n"],
  ["m", "d", "g"],
  ["o", "c", "k"],
  ["e", "r", "u"],
  ["b", "f", "h"],
  ["j", "l", "q"],
  ["v", "w", "x"],
  ["y", "z"]
];

const LEVELS = [
  { id: "detective", name: "点餐小侦探", metric: "read", icon: "?", place: "菜单门口" },
  { id: "feed", name: "喂饱大精灵", metric: "match", icon: "🍔", place: "旋转餐桌" },
  { id: "kitchen", name: "字母厨房配方", metric: "sound", icon: "🥪", place: "三明治厨房" },
  { id: "delivery", name: "外卖听写员", metric: "dictation", icon: "♪", place: "外卖窗口" }
];

const SOUNDS = {
  a: "/a/", b: "/b/", c: "/k/", d: "/d/", e: "/e/", f: "/f/", g: "/g/",
  h: "/h/", i: "/i/", j: "/j/", k: "/k/", l: "/l/", m: "/m/", n: "/n/",
  o: "/o/", p: "/p/", q: "/q/", r: "/r/", s: "/s/", t: "/t/", u: "/u/",
  v: "/v/", w: "/w/", x: "/ks/", y: "/y/", z: "/z/"
};

const SOUND_SPEECH = {
  a: "ah", b: "buh", c: "kuh", d: "duh", e: "eh", f: "fff", g: "guh",
  h: "huh", i: "ih", j: "juh", k: "kuh", l: "lll", m: "mmm", n: "nnn",
  o: "oh", p: "puh", q: "kwuh", r: "rrr", s: "sss", t: "tuh", u: "uh",
  v: "vvv", w: "wuh", x: "ks", y: "yuh", z: "zzz"
};

const LETTER_WORDS = {
  a: "Apple", b: "Bear", c: "Cat", d: "Dog", e: "Egg", f: "Fish", g: "Goat",
  h: "Hat", i: "Igloo", j: "Jam", k: "Kite", l: "Lion", m: "Moon", n: "Nest",
  o: "Octopus", p: "Pig", q: "Queen", r: "Rabbit", s: "Sun", t: "Tiger",
  u: "Umbrella", v: "Van", w: "Water", x: "Fox", y: "Yo-yo", z: "Zebra"
};

const MINI_GAMES = [
  { id: "bubble", name: "魔法药水泡泡", tag: "听音辨形" },
  { id: "echo", name: "魔法声波解密", tag: "听音默写" }
];

const PET_COLORS = ["#6fd1b5", "#ffd866", "#f56f5e", "#79b8ff", "#c95d88", "#9bd36f"];
const CONFUSERS = {
  b: ["d", "p", "q"],
  d: ["b", "p", "q"],
  p: ["q", "b", "d"],
  q: ["p", "b", "d"],
  m: ["n", "w", "u"],
  n: ["m", "h", "r"],
  u: ["v", "n", "w"],
  v: ["u", "y", "w"],
  i: ["l", "j", "t"],
  l: ["i", "j", "t"]
};

const ASCENDERS = new Set("bdfhiklt");
const DESCENDERS = new Set("gjpqy");
const STORAGE_KEY = "letterPetRestaurantProgress";
const REWARD_KEY = "letterPetRestaurantRewards";
const CHALLENGE_KEY = "letterPetRestaurantChallengeProgress";

if (new URLSearchParams(window.location.search).has("reset")) {
  localStorage.removeItem(STORAGE_KEY);
  localStorage.removeItem(REWARD_KEY);
  localStorage.removeItem(CHALLENGE_KEY);
  window.history.replaceState(null, "", window.location.pathname);
}

const state = {
  currentView: "map",
  dayIndex: 0,
  activeLetter: "s",
  activeLevel: "detective",
  selectedIngredients: {},
  kitchenOptions: null,
  writingMode: "trace",
  strokes: [],
  dictationTarget: null,
  activeMiniGame: "bubble",
  bubbleTarget: null,
  bubbleChoices: [],
  bubbleRound: 0,
  echoTarget: null,
  echoSubmitted: false,
  echoTool: "pen",
  canvasHeight: 420,
  progress: loadProgress(),
  rewards: loadRewards(),
  challengeProgress: loadChallengeProgress()
};

const els = {
  mapPage: document.getElementById("mapPage"),
  challengePage: document.getElementById("challengePage"),
  gamePage: document.getElementById("gamePage"),
  rewardPage: document.getElementById("rewardPage"),
  mapNav: document.getElementById("mapNav"),
  challengeNav: document.getElementById("challengeNav"),
  rewardNav: document.getElementById("rewardNav"),
  petRow: document.getElementById("petRow"),
  todayLetters: document.getElementById("todayLetters"),
  gameLetters: document.getElementById("gameLetters"),
  levelMap: document.getElementById("levelMap"),
  dayLabel: document.getElementById("dayLabel"),
  todayCount: document.getElementById("todayCount"),
  totalStars: document.getElementById("totalStars"),
  happyPoints: document.getElementById("happyPoints"),
  levelTabs: document.getElementById("levelTabs"),
  activeLevelTitle: document.getElementById("activeLevelTitle"),
  gamePanel: document.getElementById("gamePanel"),
  miniGameTabs: document.getElementById("miniGameTabs"),
  miniGamePanel: document.getElementById("miniGamePanel"),
  rewardSummary: document.getElementById("rewardSummary"),
  stickerWall: document.getElementById("stickerWall"),
  bookGrid: document.getElementById("bookGrid"),
  toast: document.getElementById("toast"),
  rewardOverlay: document.getElementById("rewardOverlay")
};

document.getElementById("prevDay").addEventListener("click", () => changeDay(-1));
document.getElementById("nextDay").addEventListener("click", () => changeDay(1));
document.getElementById("backToMap").addEventListener("click", () => showView("map"));
els.mapNav.addEventListener("click", () => showView("map"));
els.challengeNav.addEventListener("click", () => showView("challenge"));
els.rewardNav.addEventListener("click", () => showView("rewards"));
document.getElementById("startRound").addEventListener("click", () => {
  openLevel(nextSuggestedLevel());
});
document.getElementById("reviewPets").addEventListener("click", () => {
  showView("rewards");
});

renderAll();

function loadProgress() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) {
    try {
      return JSON.parse(saved);
    } catch {
      localStorage.removeItem(STORAGE_KEY);
    }
  }
  return LETTERS.reduce((acc, letter) => {
    acc[letter] = { read: 0, match: 0, sound: 0, write: 0, dictation: 0, happy: 0 };
    return acc;
  }, {});
}

function loadRewards() {
  const saved = localStorage.getItem(REWARD_KEY);
  if (!saved) return [];
  try {
    return JSON.parse(saved);
  } catch {
    localStorage.removeItem(REWARD_KEY);
    return [];
  }
}

function loadChallengeProgress() {
  const saved = localStorage.getItem(CHALLENGE_KEY);
  if (saved) {
    try {
      const parsed = JSON.parse(saved);
      if (parsed && Array.isArray(parsed.unlocked)) return parsed;
    } catch {
      localStorage.removeItem(CHALLENGE_KEY);
    }
  }
  return { unlocked: [] };
}

function saveProgress() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.progress));
}

function saveRewards() {
  localStorage.setItem(REWARD_KEY, JSON.stringify(state.rewards));
}

function saveChallengeProgress() {
  localStorage.setItem(CHALLENGE_KEY, JSON.stringify(state.challengeProgress));
}

function getTodayLetters() {
  return DAY_SETS[state.dayIndex];
}

function renderAll() {
  renderView();
  renderHeader();
  renderPets();
  renderTodayLetters();
  renderGameLetters();
  renderLevelMap();
  renderLevelTabs();
  if (state.currentView === "game") renderGame();
  if (state.currentView === "challenge") renderChallenge();
  renderRewards();
  renderBook();
}

function renderView() {
  els.mapPage.classList.toggle("hidden", state.currentView !== "map");
  els.challengePage.classList.toggle("hidden", state.currentView !== "challenge");
  els.gamePage.classList.toggle("hidden", state.currentView !== "game");
  els.rewardPage.classList.toggle("hidden", state.currentView !== "rewards");
  els.mapNav.classList.toggle("active", state.currentView === "map");
  els.challengeNav.classList.toggle("active", state.currentView === "challenge");
  els.rewardNav.classList.toggle("active", state.currentView === "rewards");
  els.activeLevelTitle.textContent = currentLevel().name;
}

function renderHeader() {
  const dayLetters = getTodayLetters();
  els.dayLabel.textContent = `第${state.dayIndex + 1}天`;
  els.todayCount.textContent = dayLetters.length;
  els.totalStars.textContent = LETTERS.reduce((sum, letter) => sum + starCount(letter), 0);
  els.happyPoints.textContent = LETTERS.reduce((sum, letter) => sum + state.progress[letter].happy, 0);
}

function renderPets() {
  els.petRow.innerHTML = getTodayLetters().slice(0, 3).map((letter, index) => `
    <div class="pet" style="--pet-color:${PET_COLORS[(letter.charCodeAt(0) + index) % PET_COLORS.length]}">
      ${letter.toUpperCase()}<div class="pet-face"><span></span><span></span></div>
    </div>
  `).join("");
}

function renderTodayLetters() {
  renderLetterChips(els.todayLetters);
}

function renderGameLetters() {
  renderLetterChips(els.gameLetters);
}

function renderLetterChips(container) {
  container.innerHTML = getTodayLetters().map((letter) => `
    <button class="letter-chip ${state.activeLetter === letter ? "active" : ""}" data-letter="${letter}">
      <span class="chip-letter">${letter.toUpperCase()} ${letter}</span>
      <span class="chip-meta">${starCount(letter)} 星</span>
    </button>
  `).join("");
  container.querySelectorAll("button").forEach((button) => {
    button.addEventListener("click", () => {
      state.activeLetter = button.dataset.letter;
      state.selectedIngredients = {};
      state.kitchenOptions = null;
      state.dictationTarget = null;
      renderAll();
    });
  });
}

function renderLevelMap() {
  const activeProgress = state.progress[state.activeLetter];
  els.levelMap.innerHTML = LEVELS.map((level, index) => {
    const done = activeProgress[level.metric] > 0;
    return `
      <button class="map-node ${done ? "done" : ""}" data-level="${level.id}" style="--node-index:${index}">
        <span class="map-badge">${index + 1}</span>
        <span class="map-icon" aria-hidden="true">${level.icon}</span>
        <span class="map-name">${level.name}</span>
        <span class="map-place">${level.place}</span>
        <span class="map-status">${done ? "已通关" : "去挑战"}</span>
      </button>
    `;
  }).join("");
  els.levelMap.querySelectorAll("button").forEach((button) => {
    button.addEventListener("click", () => openLevel(button.dataset.level));
  });
}

function renderLevelTabs() {
  els.levelTabs.innerHTML = LEVELS.map((level, index) => `
    <button class="level-tab ${state.activeLevel === level.id ? "active" : ""}" data-level="${level.id}">
      ${index + 1}. ${level.name}
    </button>
  `).join("");
  els.levelTabs.querySelectorAll("button").forEach((button) => {
    button.addEventListener("click", () => {
      openLevel(button.dataset.level);
    });
  });
}

function renderGame() {
  els.activeLevelTitle.textContent = currentLevel().name;
  if (state.activeLevel === "detective") renderDetective();
  if (state.activeLevel === "feed") renderFeed();
  if (state.activeLevel === "kitchen") renderKitchen();
  if (state.activeLevel === "delivery") renderWriting("delivery");
}

function renderChallenge() {
  renderMiniGameTabs();
  if (state.activeMiniGame === "bubble") renderBubbleGame();
  if (state.activeMiniGame === "echo") renderEchoGame();
}

function renderMiniGameTabs() {
  els.miniGameTabs.innerHTML = MINI_GAMES.map((game) => `
    <button class="mini-game-tab ${state.activeMiniGame === game.id ? "active" : ""}" data-game="${game.id}">
      <strong>${game.name}</strong>
      <span>${game.tag}</span>
    </button>
  `).join("");
  els.miniGameTabs.querySelectorAll("button").forEach((button) => {
    button.addEventListener("click", () => {
      state.activeMiniGame = button.dataset.game;
      state.bubbleTarget = null;
      state.echoSubmitted = false;
      state.strokes = [];
      state.strokesPreview = null;
      renderChallenge();
    });
  });
}

function renderBubbleGame() {
  if (!state.bubbleTarget || !state.bubbleChoices.length) prepareBubbleRound();
  const letter = state.bubbleTarget;
  els.miniGamePanel.innerHTML = `
    <div class="bubble-game">
      <div class="bubble-control">
        <div class="potion-flask" aria-hidden="true"><span>${letter.toUpperCase()}</span></div>
        <div>
          <span class="kicker">魔法药水泡泡</span>
          <h3>听音辨形</h3>
          <p class="helper">听清楚读音，再点击正确字母泡泡。</p>
        </div>
        <button class="primary-action" id="bubbleListen">播放语音</button>
        <button class="secondary-action" id="bubbleNext">换一组</button>
      </div>
      <div class="bubble-field" id="bubbleField" aria-label="字母泡泡区">
        ${state.bubbleChoices.map((choice, index) => `
          <button
            class="magic-bubble bubble-${index % 6}"
            data-letter="${choice}"
            style="--bubble-x:${12 + ((index * 19 + state.bubbleRound * 7) % 72)}%; --bubble-y:${10 + ((index * 23 + state.bubbleRound * 11) % 64)}%; --bubble-delay:${index * -260}ms"
            aria-label="${choice.toUpperCase()} 泡泡">
            <span>${choice.toUpperCase()}</span>
          </button>
        `).join("")}
      </div>
    </div>
  `;
  document.getElementById("bubbleListen").addEventListener("click", () => speakBubblePrompt(letter));
  document.getElementById("bubbleNext").addEventListener("click", () => {
    prepareBubbleRound();
    renderBubbleGame();
    speakBubblePrompt(state.bubbleTarget);
  });
  els.miniGamePanel.querySelectorAll(".magic-bubble").forEach((button) => {
    button.addEventListener("click", () => handleBubblePick(button));
  });
  speakBubblePrompt(letter);
}

function prepareBubbleRound() {
  const focusPool = ["b", "d", "p", "q", "m", "n", "u", "v", "i", "l", "t", "g"];
  const target = pick(focusPool);
  const choices = shuffle(unique([target, ...(CONFUSERS[target] || nearLetters(target)), ...nearLetters(target)]).slice(0, 6));
  state.bubbleTarget = target;
  state.bubbleChoices = choices;
  state.bubbleRound += 1;
}

function handleBubblePick(button) {
  const correct = button.dataset.letter === state.bubbleTarget;
  if (!correct) {
    button.classList.add("wrong", "shake");
    toast("这个泡泡很像，再听一次、再看一次。");
    setTimeout(() => button.classList.remove("wrong", "shake"), 560);
    return;
  }
  button.classList.add("burst");
  button.innerHTML = "<span>★</span><i></i><i></i><i></i>";
  speakChallengeSound(state.bubbleTarget);
  toast(`${state.bubbleTarget.toUpperCase()} 泡泡变成金色星星啦！`);
  setTimeout(() => {
    if (state.currentView !== "challenge" || state.activeMiniGame !== "bubble") return;
    prepareBubbleRound();
    renderBubbleGame();
  }, 1250);
}

function renderEchoGame() {
  if (!state.echoTarget) state.echoTarget = nextLockedLetter();
  const letter = state.echoTarget;
  const submittedClass = state.echoSubmitted ? "echo-submitted" : "";
  els.miniGamePanel.innerHTML = `
    <div class="echo-game">
      <section class="echo-main">
        <div class="echo-orb" aria-hidden="true"></div>
        <button class="speaker-button" id="echoListen" aria-label="播放魔法声波">
          <span>♪</span>
        </button>
        <div>
          <span class="kicker">Magic Echo</span>
          <h3>魔法声波解密</h3>
          <p class="helper">可以反复点击魔法喇叭，听清后在羊皮纸上写出来。</p>
        </div>
      </section>
      <section class="echo-writing">
        <div class="writing-board echo-paper ${submittedClass}">
          <div class="writing-lines" aria-hidden="true"><span></span><span></span><span></span><span></span></div>
          <canvas id="writeCanvas" aria-label="魔法羊皮纸四线三格手写区"></canvas>
          ${state.echoSubmitted ? answerRevealPair(letter) : ""}
          <div class="magic-ink" id="magicInk" aria-hidden="true"></div>
        </div>
        <div class="echo-actions">
          <button class="mini-btn ${state.echoTool === "pen" ? "active-tool" : ""}" id="echoPen">画笔</button>
          <button class="mini-btn ${state.echoTool === "eraser" ? "active-tool" : ""}" id="echoEraser">橡皮擦</button>
          <button class="mini-btn" id="echoClear">清空</button>
          <button class="mini-btn" id="echoNext">换一组</button>
          <button class="primary-action" id="echoSubmit">提交解密</button>
          <button class="parent-btn yes ${state.echoSubmitted ? "" : "disabled"}" id="echoCorrect">我写对啦！</button>
          <button class="parent-btn no" id="echoRetry">再练一次</button>
        </div>
        <div class="feedback-box" id="echoFeedback">${state.echoSubmitted ? `瞧！正确答案是 ${letter.toUpperCase()} 和 ${letter}！比对一下，你写对了吗？` : "听到字母名后，把大小写写在四线三格里。写错了可以用橡皮擦擦掉笔画。"}</div>
      </section>
      <section class="energy-rack">
        <div class="section-heading">
          <div>
            <span class="kicker">26字母能量槽</span>
            <h3>${state.challengeProgress.unlocked.length}/26 已解锁</h3>
          </div>
        </div>
        <div class="energy-grid">
          ${LETTERS.map((item) => `
            <span class="energy-cell ${state.challengeProgress.unlocked.includes(item) ? "unlocked" : ""}">${item.toUpperCase()}</span>
          `).join("")}
        </div>
      </section>
    </div>
  `;
  setupCanvas(letter.toUpperCase(), { eraser: state.echoTool === "eraser" });
  document.getElementById("echoListen").addEventListener("click", () => speakLetterName(letter));
  document.getElementById("echoPen").addEventListener("click", () => {
    state.echoTool = "pen";
    renderEchoGame();
  });
  document.getElementById("echoEraser").addEventListener("click", () => {
    state.echoTool = "eraser";
    renderEchoGame();
  });
  document.getElementById("echoClear").addEventListener("click", () => {
    state.strokes = [];
    state.strokesPreview = null;
    state.echoSubmitted = false;
    renderEchoGame();
  });
  document.getElementById("echoNext").addEventListener("click", () => {
    state.echoTarget = nextEchoLetter(letter);
    state.strokes = [];
    state.strokesPreview = null;
    state.echoSubmitted = false;
    renderEchoGame();
    speakLetterName(state.echoTarget);
  });
  document.getElementById("echoSubmit").addEventListener("click", () => {
    state.echoSubmitted = true;
    renderEchoGame();
    speakRevealAnswer(letter);
  });
  document.getElementById("echoRetry").addEventListener("click", () => {
    state.strokes = [];
    state.strokesPreview = null;
    state.echoSubmitted = false;
    renderEchoGame();
    speakLetterName(letter);
  });
  document.getElementById("echoCorrect").addEventListener("click", () => {
    if (!state.echoSubmitted) {
      toast("先提交解密，再进行自我校验。");
      return;
    }
    unlockChallengeLetter(letter);
  });
}

function answerRevealPair(letter) {
  return `
    <div class="answer-reveal-pair" aria-hidden="true">
      <span class="answer-shadow answer-upper">${letter.toUpperCase()}</span>
      <span class="answer-shadow ${answerLowerClass(letter)}">${letter}</span>
    </div>
  `;
}

function answerLowerClass(letter) {
  if (letter === "f" || letter === "j") return "answer-lower-full";
  if (ASCENDERS.has(letter)) return "answer-lower-upper";
  if (DESCENDERS.has(letter)) return "answer-lower-lower";
  return "answer-lower-middle";
}

function renderDetective() {
  const letter = state.activeLetter;
  const mode = pick(["same", "sound", "case"]);
  const target = mode === "same" ? randomCase(letter) : mode === "case" ? letter.toUpperCase() : letter;
  const answer = mode === "case" ? letter : target.toLowerCase();
  const choices = shuffle(unique([answer, ...nearLetters(letter)]).slice(0, 4));
  els.gamePanel.innerHTML = `
    <div class="game-layout">
      <div class="prompt-side">
        <div class="prompt-card animated-customer">
          <div>
            <div class="big-letter">${mode === "sound" ? "♪" : target}</div>
            <div class="prompt-title">${mode === "sound" ? "听声音找字母" : mode === "case" ? "找它的小写朋友" : "找到同一个字母"}</div>
          </div>
        </div>
        <button class="secondary-action" id="speakLetter">${mode === "sound" ? "听字母发音" : "听字母名"}</button>
      </div>
      <div class="options-grid">
        ${choices.map((choice, index) => `<button class="answer-card pop-in" style="--pop-delay:${index * 70}ms" data-answer="${choice}">${choice}</button>`).join("")}
      </div>
    </div>
  `;
  document.getElementById("speakLetter").addEventListener("click", () => {
    if (mode === "sound") speakPhonic(letter);
    else speakLetterName(letter);
  });
  els.gamePanel.querySelectorAll(".answer-card").forEach((button) => {
    button.addEventListener("click", () => handleAnswer(button, button.dataset.answer === answer, "read", {
      good: `找到啦！${letter.toUpperCase()} 顾客拿到了菜单！`,
      bad: "这个字母长得有点像，再看一眼形状。"
    }));
  });
  if (mode === "sound") speakPhonic(letter);
}

function renderFeed() {
  const letter = state.activeLetter;
  const choices = shuffle(unique([letter, ...(CONFUSERS[letter] || nearLetters(letter)), ...nearLetters(letter)]).slice(0, getTodayLetters().length > 3 ? 5 : 4));
  els.gamePanel.innerHTML = `
    <div class="game-layout">
      <div class="prompt-side">
        <div class="dining-scene animated-customer" id="diningScene">
          <div class="table-plate"></div>
          <div class="pet hungry-pet" style="--pet-color:${PET_COLORS[letter.charCodeAt(0) % PET_COLORS.length]}">
            ${letter.toUpperCase()}<div class="pet-face"><span></span><span></span></div>
          </div>
          <div class="prompt-title">把小写 ${letter} 食物喂给大写 ${letter.toUpperCase()}</div>
        </div>
        <p class="helper">点击食物即可喂给餐桌旁的大精灵。</p>
      </div>
      <div class="food-belt moving-belt">
        ${choices.map((choice, index) => `
          <button class="answer-card food-card pop-in" style="--pop-delay:${index * 75}ms" data-answer="${choice}">
            <span class="food-emoji" aria-hidden="true">${["🍔", "🍕", "🍰", "🍩", "🥤"][index % 5]}</span>
            <span class="food-shape">${choice}</span>
          </button>
        `).join("")}
      </div>
    </div>
  `;
  els.gamePanel.querySelectorAll(".answer-card").forEach((button) => {
    button.addEventListener("click", () => {
      document.getElementById("diningScene").classList.add("feeding");
      handleAnswer(button, button.dataset.answer === letter, "match", {
      good: `${letter.toUpperCase()} 精灵吃到 ${letter} 食物啦！开心值 +1！`,
      bad: `这个食物不合胃口。${letter.toUpperCase()} 精灵只吃 ${letter}。`
      });
    });
  });
}

function renderKitchen() {
  const letter = state.activeLetter;
  const options = getKitchenOptions(letter);
  els.gamePanel.innerHTML = `
    <div class="game-layout">
      <div class="prompt-side">
        <div class="prompt-card sound-card animated-customer">
          <div>
            <div class="big-letter">♪</div>
            <div class="prompt-title">听读音，连大小写</div>
          </div>
        </div>
        <button class="secondary-action" id="kitchenListen">再听一次</button>
        <div class="feedback-box" id="kitchenFeedback">先点大写，再点它的小写朋友。</div>
      </div>
      <div class="match-board">
        <div class="match-column">
          ${options.upper.map((item, index) => `
            <button class="match-card pop-in ${state.selectedIngredients.upper === item ? "selected" : ""}" style="--pop-delay:${index * 55}ms" data-side="upper" data-label="${item}">
              ${item}
            </button>
          `).join("")}
        </div>
        <div class="match-links" aria-hidden="true">
          <span></span><span></span><span></span>
        </div>
        <div class="match-column">
          ${options.lower.map((item, index) => `
            <button class="match-card lower pop-in ${state.selectedIngredients.lower === item ? "selected" : ""}" style="--pop-delay:${index * 55}ms" data-side="lower" data-label="${item}">
              ${item}
            </button>
          `).join("")}
        </div>
      </div>
    </div>
  `;
  document.getElementById("kitchenListen").addEventListener("click", () => speakLetterName(letter));
  els.gamePanel.querySelectorAll(".match-card").forEach((button) => {
    button.addEventListener("click", () => {
      state.selectedIngredients[button.dataset.side] = button.dataset.label;
      checkKitchenMatch();
    });
  });
  speakLetterName(letter);
}

function slotHtml(type, label) {
  const value = state.selectedIngredients[type];
  return `<div class="slot ${value ? "filled" : ""}"><span>${value || label}</span></div>`;
}

function getKitchenOptions(letter) {
  if (state.kitchenOptions?.letter === letter) return state.kitchenOptions;
  const picks = unique([letter, ...nearLetters(letter)]).slice(0, 3);
  state.kitchenOptions = {
    letter,
    upper: shuffle(picks.map((item) => item.toUpperCase())),
    lower: shuffle(picks)
  };
  return state.kitchenOptions;
}

function checkKitchenMatch() {
  renderKitchen();
  const upper = state.selectedIngredients.upper;
  const lower = state.selectedIngredients.lower;
  if (!upper || !lower) return;
  const correct = upper.toLowerCase() === lower && lower === state.activeLetter;
  const feedback = document.getElementById("kitchenFeedback");
  if (correct) {
    feedback.textContent = `${upper} 和 ${lower} 连起来啦！`;
    document.querySelectorAll(".match-card.selected").forEach((card) => card.classList.add("correct"));
    setTimeout(() => {
      award("sound", `${upper} 找到小写朋友 ${lower}，连连看成功！`);
      state.selectedIngredients = {};
      state.kitchenOptions = null;
      renderAll();
    }, 520);
  } else {
    feedback.textContent = "这两个不是今天字母的大小写朋友，再试一次。";
    document.querySelectorAll(".match-card.selected").forEach((card) => card.classList.add("shake", "wrong"));
    setTimeout(() => {
      state.selectedIngredients = {};
      renderKitchen();
    }, 650);
  }
}

function renderWriting(kind) {
  const letter = state.activeLetter;
  const isDelivery = kind === "delivery";
  if (isDelivery && !state.dictationTarget) {
    state.dictationTarget = {
      letter,
      caseType: "both",
      mode: "发音听写"
    };
  }
  const target = isDelivery
    ? `${letter.toUpperCase()} ${letter}`
    : (state.writingMode === "trace" ? letter : randomCase(letter));
  const guideVisible = !isDelivery && state.writingMode === "trace";
  const guideClass = getGuideClass(target);
  els.gamePanel.innerHTML = `
    <div class="writing-wrap">
      <div class="writing-board">
        <div class="writing-lines" aria-hidden="true"><span></span><span></span><span></span><span></span></div>
        <div class="guide-letter ${guideClass}" style="display:${guideVisible ? "grid" : "none"}">${target}</div>
        <canvas id="writeCanvas" aria-label="四线三格手写区"></canvas>
        <div class="magic-ink" id="magicInk" aria-hidden="true"></div>
      </div>
      <div class="write-tools">
        <div class="prompt-card animated-customer">
          <div>
            <div class="big-letter">${isDelivery ? "♪" : target}</div>
            <div class="prompt-title">${isDelivery ? deliveryPrompt() : writingPrompt(target)}</div>
          </div>
        </div>
        ${isDelivery ? "" : modeButtons()}
        <div class="small-actions">
          <button class="mini-btn" id="clearCanvas">清空</button>
          <button class="mini-btn" id="checkCanvas">${isDelivery ? "提交订单" : "检查书写"}</button>
          ${isDelivery ? `<button class="mini-btn" id="listenOrder">听发音</button>` : ""}
        </div>
        <div class="feedback-box" id="writeFeedback">写完后点击检查。</div>
        <div class="parent-check">
          <button class="parent-btn yes" id="parentYes">家长确认正确</button>
          <button class="parent-btn no" id="parentNo">再练一次</button>
        </div>
      </div>
    </div>
  `;
  setupCanvas(target);
  if (!isDelivery) {
    els.gamePanel.querySelectorAll("[data-write-mode]").forEach((button) => {
      button.addEventListener("click", () => {
        state.writingMode = button.dataset.writeMode;
        renderWriting(kind);
      });
    });
  }
  document.getElementById("clearCanvas").addEventListener("click", () => {
    state.strokes = [];
    state.strokesPreview = null;
    setupCanvas(target);
    document.getElementById("writeFeedback").textContent = "画布已清空。";
  });
  document.getElementById("checkCanvas").addEventListener("click", () => {
    document.getElementById("writeFeedback").textContent = evaluateStrokes(target);
  });
  document.getElementById("parentYes").addEventListener("click", () => {
    award(isDelivery ? "dictation" : "write", isDelivery ? "外卖订单完成，听写值 +1！" : "书写完成，书写值 +1！");
    if (isDelivery) state.dictationTarget = null;
    renderAll();
  });
  document.getElementById("parentNo").addEventListener("click", () => {
    toast("没关系，再写一次会更稳。");
    state.strokes = [];
    state.strokesPreview = null;
    setupCanvas(target);
  });
  const listen = document.getElementById("listenOrder");
  if (listen) {
    listen.addEventListener("click", () => speakDeliveryOrder());
    speakDeliveryOrder();
  }
}

function modeButtons() {
  return `
    <div class="segmented" role="group" aria-label="书写模式">
      <button class="${state.writingMode === "trace" ? "active" : ""}" data-write-mode="trace">跟影子</button>
      <button class="${state.writingMode === "memory" ? "active" : ""}" data-write-mode="memory">不看写</button>
    </div>
  `;
}

function writingPrompt(target) {
  if (state.writingMode === "trace") return `沿着影子写 ${target}`;
  return `自己写出 ${target}`;
}

function deliveryPrompt() {
  const target = state.dictationTarget;
  if (!target) return "听字母读音写大小写";
  return `听字母读音，写 ${target.letter.toUpperCase()} 和 ${target.letter}`;
}

function getGuideClass(target) {
  if (/[A-Z]/.test(target)) return "guide-upper";
  const letter = target.toLowerCase();
  if (letter === "f" || letter === "j") return "guide-full";
  if (ASCENDERS.has(letter)) return "guide-upper";
  if (DESCENDERS.has(letter)) return "guide-lower";
  return "guide-middle";
}

function setupCanvas(target, options = {}) {
  const canvas = document.getElementById("writeCanvas");
  const board = canvas.parentElement;
  const isEraser = Boolean(options.eraser);
  const rect = board.getBoundingClientRect();
  const ratio = window.devicePixelRatio || 1;
  const height = Math.max(360, Math.round(rect.height));
  state.canvasHeight = height;
  state.strokesPreview = null;
  board.classList.toggle("eraser-mode", isEraser);
  canvas.width = Math.floor(rect.width * ratio);
  canvas.height = Math.floor(height * ratio);
  canvas.style.height = `${height}px`;
  canvas.dataset.tool = isEraser ? "eraser" : "pen";
  const ctx = canvas.getContext("2d");
  ctx.scale(ratio, ratio);
  drawGuideLines(ctx, rect.width, height);
  drawExistingStrokes(ctx);
  let drawing = false;
  let current = [];

  canvas.onpointerdown = (event) => {
    drawing = true;
    current = [];
    canvas.setPointerCapture(event.pointerId);
    if (isEraser) {
      eraseAt(event);
      return;
    }
    addPoint(event);
  };
  canvas.onpointermove = (event) => {
    if (!drawing) return;
    if (isEraser) {
      eraseAt(event);
      return;
    }
    addPoint(event);
    redrawCanvas(ctx, rect.width, height);
    sparkleAt(event);
  };
  canvas.onpointerup = () => {
    if (!drawing) return;
    drawing = false;
    if (isEraser) {
      state.strokesPreview = null;
      redrawCanvas(ctx, rect.width, height);
      return;
    }
    if (current.length) state.strokes.push(current);
    state.strokesPreview = null;
    redrawCanvas(ctx, rect.width, height);
  };

  function getPoint(event) {
    const box = canvas.getBoundingClientRect();
    return { x: event.clientX - box.left, y: event.clientY - box.top };
  }

  function addPoint(event) {
    current.push(getPoint(event));
    state.strokesPreview = current;
  }

  function eraseAt(event) {
    const point = getPoint(event);
    state.strokes = state.strokes.filter((stroke) => !strokeNearPoint(stroke, point, 28));
    state.strokesPreview = null;
    redrawCanvas(ctx, rect.width, height);
  }

  function sparkleAt(event) {
    if (current.length % 3 !== 0) return;
    const sparkle = document.createElement("span");
    const box = board.getBoundingClientRect();
    sparkle.style.left = `${event.clientX - box.left}px`;
    sparkle.style.top = `${event.clientY - box.top}px`;
    document.getElementById("magicInk").appendChild(sparkle);
    setTimeout(() => sparkle.remove(), 620);
  }
}

function redrawCanvas(ctx, width, height) {
  ctx.clearRect(0, 0, width, height);
  drawGuideLines(ctx, width, height);
  drawExistingStrokes(ctx);
  if (state.strokesPreview) drawStroke(ctx, state.strokesPreview);
}

function drawGuideLines(ctx, width, height) {
  ctx.clearRect(0, 0, width, height);
}

function drawExistingStrokes(ctx) {
  state.strokes.forEach((stroke) => drawStroke(ctx, stroke));
}

function drawStroke(ctx, stroke) {
  if (stroke.length < 2) return;
  const drawLayer = (color, width, blur) => {
    ctx.beginPath();
    ctx.moveTo(stroke[0].x, stroke[0].y);
    stroke.slice(1).forEach((point) => ctx.lineTo(point.x, point.y));
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.shadowColor = color;
    ctx.shadowBlur = blur;
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  };
  drawLayer("rgba(53, 126, 255, 0.35)", 18, 18);
  drawLayer("rgba(255, 55, 55, 0.52)", 12, 14);
  drawLayer("rgba(255, 223, 88, 0.95)", 5, 10);
  ctx.shadowBlur = 0;
}

function strokeNearPoint(stroke, point, radius) {
  if (stroke.length === 1) return distance(stroke[0], point) <= radius;
  for (let index = 1; index < stroke.length; index += 1) {
    if (distanceToSegment(point, stroke[index - 1], stroke[index]) <= radius) return true;
  }
  return false;
}

function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function distanceToSegment(point, start, end) {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  if (dx === 0 && dy === 0) return distance(point, start);
  const t = Math.max(0, Math.min(1, ((point.x - start.x) * dx + (point.y - start.y) * dy) / (dx * dx + dy * dy)));
  return distance(point, { x: start.x + t * dx, y: start.y + t * dy });
}

function evaluateStrokes(target) {
  const points = state.strokes.flat();
  if (points.length < 4) return "笔画太少啦，再多写一点。";
  const minY = Math.min(...points.map((p) => p.y));
  const maxY = Math.max(...points.map((p) => p.y));
  const height = state.canvasHeight || 420;
  const letter = target.toLowerCase();
  const usesTop = minY < height * 0.42;
  const usesBottom = maxY > height * 0.68;
  if (target.includes(" ")) return "笔迹收到了，请家长确认是否写出了大小写。";
  if (/[A-Z]/.test(target) && (!usesTop || !usesBottom)) return "大写字母要占上两格：顶第一线，落第三线，不碰最底线。";
  if (ASCENDERS.has(letter) && !usesTop) return "这个小写字母要向上伸一点。";
  if (DESCENDERS.has(letter) && !usesBottom) return "这个小写字母要向下探一点。";
  if (!ASCENDERS.has(letter) && !DESCENDERS.has(letter) && /[a-z]/.test(target) && (usesTop || usesBottom)) {
    return "这个小写字母主要住在中格，别跑太高或太低。";
  }
  return "线格位置看起来不错，请家长帮忙确认字母形状。";
}

function handleAnswer(button, correct, metric, messages) {
  button.classList.add(correct ? "correct" : "wrong");
  if (correct) {
    award(metric, messages.good);
    setTimeout(renderAll, 720);
  } else {
    button.classList.add("shake");
    toast(messages.bad);
    setTimeout(() => button.classList.remove("shake", "wrong"), 520);
  }
}

function award(metric, message) {
  const letter = state.activeLetter;
  const wasComplete = state.progress[letter][metric] > 0;
  state.progress[letter][metric] = Math.min(1, state.progress[letter][metric] + 1);
  state.progress[letter].happy += 1;
  const reward = makeReward(letter, metric, wasComplete);
  state.rewards.unshift(reward);
  state.rewards = state.rewards.slice(0, 80);
  saveProgress();
  saveRewards();
  showReward(message, reward);
}

function starCount(letter) {
  const item = state.progress[letter];
  let stars = 0;
  if (item.read) stars = 1;
  if (item.read && item.match) stars = 2;
  if (item.read && item.match && item.sound) stars = 3;
  if (item.read && item.match && item.sound && item.dictation) stars = 4;
  return stars;
}

function renderBook() {
  els.bookGrid.innerHTML = LETTERS.map((letter) => {
    const stars = starCount(letter);
    const palette = letterPalette(letter);
    return `
      <div class="book-card ${stars ? "done" : ""}" title="${letter.toUpperCase()} ${letter}" style="--card-a:${palette[0]}; --card-b:${palette[1]}; --card-c:${palette[2]}">
        <div class="book-orbit" aria-hidden="true"><span></span><span></span></div>
        <div class="book-letter">${letter.toUpperCase()}<small>${letter}</small></div>
        <div class="stars">${"★".repeat(stars)}${"☆".repeat(4 - stars)}</div>
      </div>
    `;
  }).join("");
}

function renderRewards() {
  const todayRewards = state.rewards.filter((reward) => reward.dayIndex === state.dayIndex);
  els.rewardSummary.innerHTML = `
    <div class="summary-tile"><b>${state.rewards.length}</b><span>全部贴纸</span></div>
    <div class="summary-tile"><b>${todayRewards.length}</b><span>本日奖励</span></div>
    <div class="summary-tile"><b>${getTodayLetters().map(starCount).reduce((sum, count) => sum + count, 0)}</b><span>今日星星</span></div>
  `;
  els.stickerWall.innerHTML = state.rewards.length ? state.rewards.map((reward, index) => {
    const design = getStickerDesign(reward.metric, reward.letter);
    return `
      <article class="sticker ${reward.repeat ? "repeat" : ""} sticker-${design.shape}" style="--sticker-delay:${Math.min(index, 16) * 45}ms; --sticker-a:${design.colors[0]}; --sticker-b:${design.colors[1]}; --sticker-c:${design.colors[2]}">
        <div class="sticker-icon">
          <span class="sticker-glyph">${design.glyph}</span>
          <span class="sticker-shine" aria-hidden="true"></span>
        </div>
        <strong>${reward.letter.toUpperCase()} ${reward.letter}</strong>
        <span>${reward.levelName}</span>
      </article>
    `;
  }).join("") : `
    <div class="empty-rewards">
      <div class="sticker-icon">★</div>
      <strong>还没有贴纸</strong>
      <span>从闯关地图选择一关，完成后奖励会来到这里。</span>
    </div>
  `;
}

function changeDay(delta) {
  state.dayIndex = (state.dayIndex + delta + DAY_SETS.length) % DAY_SETS.length;
  state.activeLetter = getTodayLetters()[0];
  state.selectedIngredients = {};
  state.kitchenOptions = null;
  state.dictationTarget = null;
  renderAll();
}

function showView(view) {
  state.currentView = view;
  renderAll();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function openLevel(levelId) {
  state.currentView = "game";
  state.activeLevel = levelId;
  state.selectedIngredients = {};
  state.kitchenOptions = null;
  state.strokes = [];
  state.strokesPreview = null;
  state.dictationTarget = null;
  renderAll();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function currentLevel() {
  return LEVELS.find((level) => level.id === state.activeLevel) || LEVELS[0];
}

function nextSuggestedLevel() {
  const item = state.progress[state.activeLetter];
  return (LEVELS.find((level) => !item[level.metric]) || LEVELS[0]).id;
}

function makeReward(letter, metric, repeat) {
  const level = LEVELS.find((item) => item.metric === metric) || currentLevel();
  const stickers = {
    read: "MENU",
    match: "YUM",
    sound: "MIX",
    write: "PEN",
    dictation: "GO"
  };
  return {
    id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    dayIndex: state.dayIndex,
    letter,
    metric,
    levelName: level.name,
    sticker: stickers[metric] || "STAR",
    repeat
  };
}

function showReward(message, reward) {
  const design = getStickerDesign(reward.metric, reward.letter);
  toast(message);
  els.rewardOverlay.innerHTML = `
    <div class="reward-pop">
      <div class="spark spark-a"></div>
      <div class="spark spark-b"></div>
      <div class="spark spark-c"></div>
      <div class="reward-medal sticker-${design.shape}" style="--sticker-a:${design.colors[0]}; --sticker-b:${design.colors[1]}; --sticker-c:${design.colors[2]}">${design.glyph}</div>
      <strong>${reward.letter.toUpperCase()} ${reward.letter} 得到奖励</strong>
      <span>${reward.repeat ? "熟练练习贴纸" : reward.levelName}</span>
    </div>
  `;
  els.rewardOverlay.classList.add("show");
  clearTimeout(showReward.timer);
  showReward.timer = setTimeout(() => {
    els.rewardOverlay.classList.remove("show");
  }, 1450);
}

function nextLockedLetter() {
  return LETTERS.find((letter) => !state.challengeProgress.unlocked.includes(letter)) || pick(LETTERS);
}

function nextEchoLetter(current) {
  const lockedLetters = LETTERS.filter((letter) => !state.challengeProgress.unlocked.includes(letter));
  const pool = (lockedLetters.length ? lockedLetters : LETTERS).filter((letter) => letter !== current);
  if (!pool.length) return current;
  const currentIndex = LETTERS.indexOf(current);
  return pool.find((letter) => LETTERS.indexOf(letter) > currentIndex) || pool[0];
}

function unlockChallengeLetter(letter) {
  if (!state.challengeProgress.unlocked.includes(letter)) {
    state.challengeProgress.unlocked.push(letter);
    saveChallengeProgress();
    toast(`${letter.toUpperCase()} 的能量亮起来啦！`);
  } else {
    toast(`${letter.toUpperCase()} 已经解锁，再练一次也很棒。`);
  }
  const completedAll = state.challengeProgress.unlocked.length === LETTERS.length;
  state.echoTarget = completedAll ? letter : nextLockedLetter();
  state.echoSubmitted = false;
  state.strokes = [];
  state.strokesPreview = null;
  renderEchoGame();
  if (completedAll) showMasterCertificate();
}

function showMasterCertificate() {
  els.rewardOverlay.innerHTML = `
    <div class="certificate-pop">
      <div class="fireworks" aria-hidden="true">
        ${Array.from({ length: 18 }, (_, index) => `<span style="--fw:${index}"></span>`).join("")}
      </div>
      <span class="kicker">魔法声波解密完成</span>
      <strong>字母默写小达人</strong>
      <p>26 个字母能量全部点亮</p>
    </div>
  `;
  els.rewardOverlay.classList.add("show");
  clearTimeout(showReward.timer);
  showReward.timer = setTimeout(() => {
    els.rewardOverlay.classList.remove("show");
  }, 3600);
}

function letterPalette(letter) {
  const palettes = [
    ["#e8332f", "#f2f5f7", "#1f6fff"],
    ["#f2f5f7", "#1f6fff", "#ffd24a"],
    ["#1f6fff", "#e8332f", "#f2f5f7"],
    ["#ffd24a", "#e8332f", "#f2f5f7"],
    ["#cfd8df", "#1f6fff", "#e8332f"],
    ["#e8332f", "#ffd24a", "#1f6fff"]
  ];
  return palettes[LETTERS.indexOf(letter) % palettes.length];
}

function getStickerDesign(metric, letter) {
  const palette = letterPalette(letter);
  const designs = {
    read: { glyph: "MENU", shape: "ticket", colors: ["#e8332f", "#f2f5f7", "#1f6fff"] },
    match: { glyph: "YUM", shape: "plate", colors: ["#1f6fff", "#f2f5f7", "#e8332f"] },
    sound: { glyph: "MIX", shape: "sparkle", colors: ["#ffd24a", "#e8332f", "#f2f5f7"] },
    write: { glyph: "PEN", shape: "bolt", colors: ["#f2f5f7", "#1f6fff", "#ffd24a"] },
    dictation: { glyph: "GO", shape: "rocket", colors: ["#e8332f", "#1f6fff", "#f2f5f7"] }
  };
  return designs[metric] || { glyph: "STAR", shape: "sparkle", colors: palette };
}


function nearLetters(letter) {
  const index = LETTERS.indexOf(letter);
  const pool = CONFUSERS[letter] || [
    LETTERS[(index + 1) % LETTERS.length],
    LETTERS[(index + 2) % LETTERS.length],
    LETTERS[(index + 25) % LETTERS.length]
  ];
  return unique(pool.concat(LETTERS[(index + 3) % LETTERS.length], LETTERS[(index + 7) % LETTERS.length]));
}

function randomCase(letter) {
  return Math.random() > 0.5 ? letter.toUpperCase() : letter;
}

function unique(items) {
  return [...new Set(items)];
}

function shuffle(items) {
  return [...items].sort(() => Math.random() - 0.5);
}

function pick(items) {
  return items[Math.floor(Math.random() * items.length)];
}

function toast(message) {
  els.toast.textContent = message;
  els.toast.classList.add("show");
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => els.toast.classList.remove("show"), 1900);
}

function speakLetterName(letter) {
  if (!("speechSynthesis" in window)) {
    toast(`字母读音：${letter}`);
    return;
  }
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(letter.toLowerCase());
  utterance.lang = "en-US";
  utterance.rate = 0.78;
  window.speechSynthesis.speak(utterance);
}

function speakPhonic(letter) {
  if (!("speechSynthesis" in window)) {
    toast(`字母发音：${SOUNDS[letter]}`);
    return;
  }
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(SOUND_SPEECH[letter] || letter);
  utterance.lang = "en-US";
  utterance.rate = 0.62;
  utterance.pitch = 1.12;
  window.speechSynthesis.speak(utterance);
}

function speakDeliveryOrder() {
  const target = state.dictationTarget;
  if (!target) return;
  speakLetterName(target.letter);
}

function speakBubblePrompt(letter) {
  const word = LETTER_WORDS[letter] || letter.toUpperCase();
  speakText(`Please find ${SOUND_SPEECH[letter] || letter}, ${SOUND_SPEECH[letter] || letter}, ${word}, ${letter.toLowerCase()}.`, "en-US", 0.62, 1.08);
}

function speakChallengeSound(letter) {
  const word = LETTER_WORDS[letter] || letter.toUpperCase();
  speakText(`${SOUND_SPEECH[letter] || letter}, ${SOUND_SPEECH[letter] || letter}, ${word}.`, "en-US", 0.62, 1.08);
}

function speakRevealAnswer(letter) {
  speakText(`瞧，正确答案是 ${letter.toUpperCase()}。比对一下，你写对了吗？`, "zh-CN", 0.82, 1.05);
}

function speakText(text, lang, rate = 0.78, pitch = 1) {
  if (!("speechSynthesis" in window)) {
    toast(text);
    return;
  }
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = lang;
  utterance.rate = rate;
  utterance.pitch = pitch;
  window.speechSynthesis.speak(utterance);
}
