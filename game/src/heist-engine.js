// Lexicon Heist — game rules: letter stealing, guessing, scoring, hints and the alarm clock.
// Pure state logic with no DOM access, so every rule can be checked on its own.

import {
  GOLD_MULTIPLIER,
  HINT_COST_SECONDS,
  MIN_GUESS_LENGTH,
  POINTS_PER_LETTER,
  VAULTS,
  VAULT_CLEAR_BONUS_PER_SECOND,
  WRONG_GUESS_PENALTY_SECONDS,
} from "./heist-data.js";

export function letterCounts(word) {
  const counts = {};
  for (const ch of word) counts[ch] = (counts[ch] ?? 0) + 1;
  return counts;
}

export function createRun() {
  return {
    vaultIndex: 0,
    score: 0,
    stolenWords: [],
    phase: "start",
    vault: null,
  };
}

export function openVault(run, vaultIndex) {
  const def = VAULTS[vaultIndex];
  run.vaultIndex = vaultIndex;
  run.phase = "playing";
  run.vault = {
    def,
    remaining: letterCounts(def.vaultWord),
    stolen: new Set(),
    secondsLeft: def.alarmSeconds,
    hintsUsed: 0,
    revealed: {},
    message: "The vault is open. Steal every target word before the alarm trips!",
    messageKind: "info",
    lastPoints: 0,
  };
  return run.vault;
}

export function canBuildFromRemaining(guess, remaining) {
  const need = letterCounts(guess);
  for (const ch of Object.keys(need)) {
    if ((remaining[ch] ?? 0) < need[ch]) return false;
  }
  return true;
}

export function missingLetters(guess, remaining) {
  const need = letterCounts(guess);
  const missing = [];
  for (const ch of Object.keys(need)) {
    const short = need[ch] - (remaining[ch] ?? 0);
    for (let i = 0; i < short; i++) missing.push(ch);
  }
  return missing;
}

export function scoreWord(word, goldLetter) {
  const base = word.length * POINTS_PER_LETTER;
  return word.includes(goldLetter) ? base * GOLD_MULTIPLIER : base;
}

export function submitGuess(run, rawGuess) {
  const vault = run.vault;
  const guess = rawGuess.trim().toUpperCase();
  vault.lastPoints = 0;
  if (run.phase !== "playing") return { ok: false, reason: "not-playing" };
  if (guess.length < MIN_GUESS_LENGTH) {
    vault.message = `Too short — target words have at least ${MIN_GUESS_LENGTH} letters.`;
    vault.messageKind = "warn";
    return { ok: false, reason: "too-short" };
  }
  if (vault.stolen.has(guess)) {
    vault.message = `${guess} is already stolen. Find the next target!`;
    vault.messageKind = "warn";
    return { ok: false, reason: "already-stolen" };
  }
  const target = vault.def.targets.find((t) => t.word === guess);
  if (!target) {
    vault.secondsLeft = Math.max(0, vault.secondsLeft - WRONG_GUESS_PENALTY_SECONDS);
    if (!canBuildFromRemaining(guess, vault.remaining)) {
      const missing = missingLetters(guess, vault.remaining).join(", ");
      vault.message = `${guess} needs letters the vault no longer holds (${missing}). Alarm −${WRONG_GUESS_PENALTY_SECONDS}s!`;
    } else {
      vault.message = `${guess} is not one of the target words. Alarm −${WRONG_GUESS_PENALTY_SECONDS}s!`;
    }
    vault.messageKind = "bad";
    if (vault.secondsLeft <= 0) tripAlarm(run);
    return { ok: false, reason: "not-target" };
  }
  if (!canBuildFromRemaining(guess, vault.remaining)) {
    vault.message = `The letters for ${guess} were already stolen. Use a hint or restart the vault.`;
    vault.messageKind = "warn";
    return { ok: false, reason: "letters-gone" };
  }
  for (const ch of guess) vault.remaining[ch] -= 1;
  vault.stolen.add(guess);
  const points = scoreWord(guess, vault.def.goldLetter);
  run.score += points;
  run.stolenWords.push(guess);
  vault.lastPoints = points;
  const goldNote = guess.includes(vault.def.goldLetter) ? " Gold letter — double points!" : "";
  vault.message = `${guess} stolen! +${points} points.${goldNote}`;
  vault.messageKind = "good";
  if (vault.stolen.size === vault.def.targets.length) {
    const bonus = vault.secondsLeft * VAULT_CLEAR_BONUS_PER_SECOND;
    run.score += bonus;
    vault.message += ` Vault cracked! Time bonus +${bonus}.`;
    run.phase = run.vaultIndex + 1 < VAULTS.length ? "vault-clear" : "won";
  }
  return { ok: true, reason: "stolen", points };
}

export function useHint(run) {
  const vault = run.vault;
  if (run.phase !== "playing") return null;
  const next = vault.def.targets.find((t) => !vault.stolen.has(t.word));
  if (!next) return null;
  vault.secondsLeft = Math.max(0, vault.secondsLeft - HINT_COST_SECONDS);
  vault.hintsUsed += 1;
  const shown = vault.revealed[next.word] ?? 0;
  const revealCount = Math.min(next.word.length, shown + 1);
  vault.revealed[next.word] = revealCount;
  const masked = next.word
    .split("")
    .map((ch, i) => (i < revealCount ? ch : "_"))
    .join(" ");
  vault.message = `Hint (−${HINT_COST_SECONDS}s): “${next.clue}” → ${masked}`;
  vault.messageKind = "info";
  if (vault.secondsLeft <= 0) tripAlarm(run);
  return next.word;
}

export function tickAlarm(run) {
  if (run.phase !== "playing") return;
  run.vault.secondsLeft = Math.max(0, run.vault.secondsLeft - 1);
  if (run.vault.secondsLeft <= 0) tripAlarm(run);
}

export function tripAlarm(run) {
  run.phase = "lost";
  run.vault.message = "The alarm tripped! The vault slams shut.";
  run.vault.messageKind = "bad";
}

export function thiefRank(score) {
  if (score >= 500) return "Master Thief";
  if (score >= 350) return "Cat Burglar";
  if (score >= 200) return "Pickpocket";
  return "Rookie";
}

export function formatClock(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

export function vaultProgress(run) {
  if (!run.vault) return { stolen: 0, total: 0 };
  return { stolen: run.vault.stolen.size, total: run.vault.def.targets.length };
}

export function remainingLetterTotal(run) {
  if (!run.vault) return 0;
  return Object.values(run.vault.remaining).reduce((sum, n) => sum + n, 0);
}
