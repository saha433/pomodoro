import "./styles.css";

const $ = (selector) => document.querySelector(selector);

const presets = {
  blush: {
    name: "Blush",
    colors: ["#f7b4d9", "#f45ba9", "#fff2c9", "#c84d96"]
  },
  aurora: {
    name: "Aurora",
    colors: ["#b9fff2", "#76a7ff", "#fff7d8", "#5c70e6"]
  },
  peach: {
    name: "Peach",
    colors: ["#ffd3a7", "#ff7ea8", "#fff4c7", "#db6d86"]
  },
  mint: {
    name: "Mint",
    colors: ["#bdffdf", "#60d6c8", "#fff4bc", "#2b9e95"]
  },
  dusk: {
    name: "Dusk",
    colors: ["#d8c8ff", "#7d6bf2", "#ffd0ef", "#6754d6"]
  }
};

const defaultState = {
  mode: "focus",
  running: false,
  secondsLeft: 25 * 60,
  durations: {
    focus: 25,
    break: 5,
    long: 15
  },
  session: 1,
  preset: "blush",
  colors: presets.blush.colors,
  textColor: "#fff2c9",
  font: "Fraunces",
  alwaysOnTop: false,
  compact: false,
  muted: false
};

let state = loadState();
let lastTick = null;
let intervalId = null;

const root = $("#app");

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem("aura-pomodoro"));
    if (!saved) return structuredClone(defaultState);
    const merged = {
      ...defaultState,
      ...saved,
      durations: { ...defaultState.durations, ...saved.durations }
    };
    if (!saved.secondsLeft || saved.mode !== saved.lastMode) {
      merged.secondsLeft = merged.durations[merged.mode] * 60;
    }
    return merged;
  } catch {
    return structuredClone(defaultState);
  }
}

function saveState() {
  localStorage.setItem(
    "aura-pomodoro",
    JSON.stringify({
      ...state,
      lastMode: state.mode,
      running: false
    })
  );
}

function formatTime(seconds) {
  const mins = Math.floor(seconds / 60).toString().padStart(2, "0");
  const secs = Math.floor(seconds % 60).toString().padStart(2, "0");
  return `${mins}:${secs}`;
}

function clampMinute(value, fallback) {
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  return Math.max(1, Math.min(180, Math.round(number)));
}

function applyTheme() {
  const [base, glow, cream, accent] = state.colors;
  document.documentElement.style.setProperty("--aura-base", base);
  document.documentElement.style.setProperty("--aura-glow", glow);
  document.documentElement.style.setProperty("--aura-cream", cream);
  document.documentElement.style.setProperty("--aura-accent", accent);
  document.documentElement.style.setProperty("--timer-text", state.textColor);
  document.documentElement.style.setProperty("--display-font", `"${state.font}", ui-serif, Georgia, serif`);
}

function modeLabel(mode) {
  return mode === "long" ? "long break" : mode;
}

function render() {
  applyTheme();
  const progress = 1 - state.secondsLeft / (state.durations[state.mode] * 60);

  root.innerHTML = `
    <main class="shell ${state.compact ? "is-compact" : ""}">
      <section class="widget" aria-label="Aura Pomodoro timer">
        <div class="aura-field" aria-hidden="true">
          <span class="grain"></span>
          <span class="blob blob-one"></span>
          <span class="blob blob-two"></span>
          <span class="blob blob-three"></span>
        </div>

        <button class="icon-button" data-action="compact" aria-label="Toggle compact widget" title="Compact">
          ${state.compact ? "□" : "▣"}
        </button>

        <header class="timer-stage">
          <div class="timer-lockup">
            <p class="eyebrow">AURA POMODORO</p>
            <h1>${formatTime(state.secondsLeft)}</h1>
          </div>
        </header>

        <div class="mode-switch" role="tablist" aria-label="Timer modes">
          ${["focus", "break", "long"].map((mode) => `
            <button class="${state.mode === mode ? "active" : ""}" data-mode="${mode}" role="tab" aria-selected="${state.mode === mode}">
              ${modeLabel(mode)}
            </button>
          `).join("")}
        </div>

        <div class="controls">
          <button class="primary" data-action="toggle">${state.running ? "pause" : "start"}</button>
          <button class="secondary" data-action="reset">reset</button>
          <button class="secondary" data-action="skip">skip</button>
        </div>

        <div class="session-row">
          <span>session ${state.session}</span>
          <div class="track" aria-label="Session progress">
            <span style="width: ${Math.max(0, Math.min(100, progress * 100))}%"></span>
          </div>
        </div>

        <aside class="panel" aria-label="Timer settings">
          <div class="duration-grid">
            ${["focus", "break", "long"].map((mode) => `
              <label>
                <span>${modeLabel(mode)}</span>
                <input type="number" min="1" max="180" value="${state.durations[mode]}" data-duration="${mode}" />
              </label>
            `).join("")}
          </div>

          <div class="palette-row" aria-label="Aura presets">
            ${Object.entries(presets).map(([key, preset]) => `
              <button class="swatch ${state.preset === key ? "active" : ""}" data-preset="${key}" title="${preset.name}" aria-label="${preset.name}">
                <span style="background: linear-gradient(135deg, ${preset.colors[0]}, ${preset.colors[1]}, ${preset.colors[2]})"></span>
              </button>
            `).join("")}
          </div>

          <div class="custom-colors">
            ${["base", "glow", "cream", "accent"].map((name, index) => `
              <label title="${name}" aria-label="${name} aura color">
                <input type="color" value="${state.colors[index]}" data-color-index="${index}" aria-label="${name} color" />
              </label>
            `).join("")}
            <label title="time text" aria-label="timer font color">
              <input type="color" value="${state.textColor}" data-text-color aria-label="timer font color" />
            </label>
          </div>

          <div class="setting-line">
            <label>
              <span>font</span>
              <select data-font>
                ${["Fraunces", "Cormorant Garamond", "Playfair Display", "DM Serif Display", "Georgia"].map((font) => `
                  <option ${state.font === font ? "selected" : ""}>${font}</option>
                `).join("")}
              </select>
            </label>
            <label class="toggle">
              <input type="checkbox" data-toggle="alwaysOnTop" ${state.alwaysOnTop ? "checked" : ""} />
              <span>float</span>
            </label>
            <label class="toggle">
              <input type="checkbox" data-toggle="muted" ${state.muted ? "checked" : ""} />
              <span>mute</span>
            </label>
          </div>
        </aside>
      </section>
    </main>
  `;

  bindEvents();
}

function bindEvents() {
  root.querySelectorAll("[data-mode]").forEach((button) => {
    button.addEventListener("click", () => setMode(button.dataset.mode));
  });

  root.querySelectorAll("[data-action]").forEach((button) => {
    button.addEventListener("click", () => {
      const action = button.dataset.action;
      if (action === "toggle") toggleTimer();
      if (action === "reset") resetTimer();
      if (action === "skip") completeMode();
      if (action === "compact") toggleCompact();
    });
  });

  root.querySelectorAll("[data-duration]").forEach((input) => {
    const updateDuration = () => {
      const mode = input.dataset.duration;
      state.durations[mode] = clampMinute(input.value, state.durations[mode]);
      if (state.mode === mode) state.secondsLeft = state.durations[mode] * 60;
      state.running = false;
      stopTicking();
      saveState();
      render();
    };

    input.addEventListener("change", updateDuration);
    input.addEventListener("keydown", (event) => {
      if (event.key === "Enter") updateDuration();
    });
  });

  root.querySelectorAll("[data-preset]").forEach((button) => {
    button.addEventListener("click", () => {
      state.preset = button.dataset.preset;
      state.colors = [...presets[state.preset].colors];
      saveState();
      render();
    });
  });

  root.querySelectorAll("[data-color-index]").forEach((input) => {
    input.addEventListener("input", () => {
      state.colors[Number(input.dataset.colorIndex)] = input.value;
      state.preset = "custom";
      applyTheme();
      saveState();
    });
  });

  const textColorInput = root.querySelector("[data-text-color]");
  textColorInput.addEventListener("input", () => {
    state.textColor = textColorInput.value;
    applyTheme();
    saveState();
  });

  const fontSelect = root.querySelector("[data-font]");
  fontSelect.addEventListener("change", () => {
    state.font = fontSelect.value;
    saveState();
    render();
  });

  root.querySelectorAll("[data-toggle]").forEach((input) => {
    input.addEventListener("change", async () => {
      state[input.dataset.toggle] = input.checked;
      if (input.dataset.toggle === "alwaysOnTop" && window.auraWindow) {
        state.alwaysOnTop = await window.auraWindow.setAlwaysOnTop(input.checked);
      }
      saveState();
      render();
    });
  });
}

function setMode(mode) {
  state.mode = mode;
  state.secondsLeft = state.durations[mode] * 60;
  state.running = false;
  stopTicking();
  saveState();
  render();
}

function toggleTimer() {
  state.running = !state.running;
  if (state.running) startTicking();
  else stopTicking();
  saveState();
  render();
}

function resetTimer() {
  state.running = false;
  state.secondsLeft = state.durations[state.mode] * 60;
  stopTicking();
  saveState();
  render();
}

function completeMode() {
  if (!state.muted) chime();
  if (state.mode === "focus") {
    state.session += 1;
    setMode(state.session % 4 === 0 ? "long" : "break");
  } else {
    setMode("focus");
  }
}

function startTicking() {
  lastTick = Date.now();
  stopTicking();
  intervalId = window.setInterval(() => {
    const now = Date.now();
    const elapsed = Math.floor((now - lastTick) / 1000);
    if (elapsed < 1) return;
    lastTick = now;
    state.secondsLeft = Math.max(0, state.secondsLeft - elapsed);
    if (state.secondsLeft === 0) {
      state.running = false;
      stopTicking();
      completeMode();
      return;
    }
    render();
  }, 250);
}

function stopTicking() {
  if (intervalId) window.clearInterval(intervalId);
  intervalId = null;
}

async function toggleCompact() {
  state.compact = !state.compact;
  if (window.auraWindow) await window.auraWindow.setCompact(state.compact);
  saveState();
  render();
}

function chime() {
  const audio = new AudioContext();
  const oscillator = audio.createOscillator();
  const gain = audio.createGain();
  oscillator.type = "sine";
  oscillator.frequency.setValueAtTime(660, audio.currentTime);
  oscillator.frequency.exponentialRampToValueAtTime(990, audio.currentTime + 0.2);
  gain.gain.setValueAtTime(0.0001, audio.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.18, audio.currentTime + 0.03);
  gain.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + 0.45);
  oscillator.connect(gain).connect(audio.destination);
  oscillator.start();
  oscillator.stop(audio.currentTime + 0.5);
}

render();
