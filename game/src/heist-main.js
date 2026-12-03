// Lexicon Heist — wiring: keyboard and mouse input, the one-second alarm timer,
// screen switching, and deterministic ?shot= states for screenshots.

import { createRun, openVault, submitGuess, tickAlarm, useHint } from "./heist-engine.js";
import { renderEndScreen, renderHud, renderStartScreen, renderVaultScreen } from "./heist-view.js";

const hudRoot = document.getElementById("hud");
const screenRoot = document.getElementById("screen");

const run = createRun();
let guessText = "";
let timerId = null;

function refresh(focusInput = false) {
  renderHud(hudRoot, run);
  if (run.phase === "start") {
    renderStartScreen(screenRoot, startHeist);
  } else if (run.phase === "playing" || run.phase === "vault-clear") {
    const input = renderVaultScreen(screenRoot, run, {
      guessText,
      onGuessChange: (value) => {
        guessText = value.toUpperCase().replace(/[^A-Z]/g, "");
      },
      onTile: (ch) => {
        guessText += ch;
        refresh(true);
      },
      onSteal: stealGuess,
      onClear: () => {
        guessText = "";
        refresh(true);
      },
      onHint: () => {
        useHint(run);
        refresh(true);
      },
      onNextVault: () => {
        guessText = "";
        openVault(run, run.vaultIndex + 1);
        startTimer();
        refresh(true);
      },
    });
    if (focusInput && input) {
      input.focus();
      input.setSelectionRange(input.value.length, input.value.length);
    }
  } else {
    stopTimer();
    renderEndScreen(screenRoot, run, startHeist);
  }
}

function startTimer() {
  stopTimer();
  timerId = setInterval(() => {
    tickAlarm(run);
    if (run.phase === "playing") {
      renderHud(hudRoot, run);
    } else {
      refresh();
    }
  }, 1000);
}

function stopTimer() {
  if (timerId !== null) {
    clearInterval(timerId);
    timerId = null;
  }
}

function startHeist() {
  const fresh = createRun();
  run.score = fresh.score;
  run.stolenWords = fresh.stolenWords;
  guessText = "";
  openVault(run, 0);
  startTimer();
  refresh(true);
}

function stealGuess() {
  if (run.phase !== "playing") return;
  submitGuess(run, guessText);
  guessText = "";
  refresh(true);
}

document.addEventListener("keydown", (event) => {
  if (run.phase === "start" && event.key === "Enter") startHeist();
  if ((run.phase === "won" || run.phase === "lost") && event.key === "Enter") startHeist();
  if (run.phase === "playing" && event.key === "Escape") {
    guessText = "";
    refresh(true);
  }
});

// Deterministic screenshot states: ?shot=start | play | end (timers frozen).
function applyShotState(shot) {
  stopTimer();
  if (shot === "start") {
    run.phase = "start";
    run.vault = null;
    run.score = 0;
    run.stolenWords = [];
    refresh();
  } else if (shot === "play") {
    run.score = 0;
    run.stolenWords = [];
    openVault(run, 1);
    submitGuess(run, "MOON");
    run.vault.secondsLeft = 52;
    run.vault.message = "MOON stolen! +40 points. One target left in this vault.";
    guessText = "LIG";
    refresh();
  } else if (shot === "end") {
    run.score = 0;
    run.stolenWords = [];
    openVault(run, 0);
    submitGuess(run, "SHIP");
    submitGuess(run, "STAR");
    openVault(run, 1);
    submitGuess(run, "MOON");
    submitGuess(run, "LIGHT");
    openVault(run, 2);
    submitGuess(run, "COCO");
    submitGuess(run, "HEAT");
    run.phase = "won";
    refresh();
  }
}

const params = new URLSearchParams(window.location.search);
const shot = params.get("shot");
if (shot === "start" || shot === "play" || shot === "end") {
  applyShotState(shot);
} else {
  refresh();
}
