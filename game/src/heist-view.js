// Lexicon Heist — screen rendering: start screen with the how-to-play panel,
// the vault in play, and the win / lose screens. Builds DOM nodes only.

import { VAULTS } from "./heist-data.js";
import { formatClock, thiefRank, vaultProgress } from "./heist-engine.js";

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

export function renderHud(root, run) {
  root.replaceChildren();
  const hud = el("div", "hud");
  hud.append(el("span", "hud-item", `SCORE ${run.score}`));
  if (run.vault) {
    hud.append(el("span", "hud-item", `VAULT ${run.vaultIndex + 1} / ${VAULTS.length}`));
    const alarm = el("span", "hud-item alarm", `ALARM ${formatClock(run.vault.secondsLeft)}`);
    if (run.vault.secondsLeft <= 15 && run.phase === "playing") alarm.classList.add("urgent");
    hud.append(alarm);
  }
  root.append(hud);
}

export function renderStartScreen(root, onStart) {
  root.replaceChildren();
  const panel = el("section", "panel start-panel");
  panel.append(el("h1", "game-title", "LEXICON HEIST"));
  panel.append(
    el(
      "p",
      "tagline",
      "Crack three letter vaults. Steal the hidden words before the alarm trips!",
    ),
  );

  const how = el("div", "howto");
  how.append(el("h2", "", "How to play — the twist"));
  const rules = [
    "Each vault is one long word (like STARSHIP). Its letters are your loot pool.",
    "Clues hide the target words. Type a target word (or click letter tiles) and press STEAL.",
    "Stolen letters VANISH from the vault — every letter can only be spent once, so order matters!",
    "One GOLD letter per vault: a stolen word containing it scores double.",
    "Wrong guess: alarm −5 seconds. Hint: −10 seconds, reveals the next letter of a target.",
    "Crack all 3 vaults before any alarm hits 0:00. Leftover time becomes bonus points.",
  ];
  const list = el("ul", "rules-list");
  for (const rule of rules) list.append(el("li", "", rule));
  how.append(list);
  how.append(
    el("p", "controls-line", "Controls: type letters · Enter = steal · Backspace = delete · Esc = clear · click tiles to build"),
  );
  panel.append(how);

  const vaults = el("div", "vault-preview");
  for (const def of VAULTS) {
    const card = el("div", "vault-card");
    card.append(el("strong", "", def.name));
    card.append(el("span", "vault-word", def.vaultWord));
    card.append(el("span", "", `${def.targets.length} target words · alarm ${formatClock(def.alarmSeconds)}`));
    vaults.append(card);
  }
  panel.append(vaults);

  const start = el("button", "big-button", "▶ START THE HEIST");
  start.addEventListener("click", onStart);
  panel.append(start);
  root.append(panel);
}

export function renderVaultScreen(root, run, handlers) {
  root.replaceChildren();
  const vault = run.vault;
  const def = vault.def;
  const panel = el("section", "panel play-panel");
  panel.append(el("h2", "vault-title", `${def.name} — vault word: ${def.vaultWord}`));
  panel.append(el("p", "vault-intro", def.intro));
  const progress = vaultProgress(run);
  panel.append(el("p", "progress-line", `Stolen ${progress.stolen} of ${progress.total} target words in this vault`));

  const tiles = el("div", "tiles");
  const spent = {};
  for (const word of vault.stolen) {
    for (const ch of word) spent[ch] = (spent[ch] ?? 0) + 1;
  }
  const seen = {};
  for (const ch of def.vaultWord) {
    seen[ch] = (seen[ch] ?? 0) + 1;
    const isSpent = seen[ch] <= (spent[ch] ?? 0);
    const tile = el("button", "tile" + (isSpent ? " spent" : "") + (ch === def.goldLetter && !isSpent ? " gold" : ""), isSpent ? "·" : ch);
    tile.disabled = isSpent || run.phase !== "playing";
    tile.title = isSpent ? "Already stolen" : ch === def.goldLetter ? "Gold letter — double points!" : "Click to add this letter";
    tile.addEventListener("click", () => handlers.onTile(ch));
    tiles.append(tile);
  }
  panel.append(tiles);
  panel.append(el("p", "gold-note", `Gold letter: ${def.goldLetter} — a stolen word containing it scores double.`));

  const clues = el("div", "clues");
  clues.append(el("h3", "", "Target words to steal"));
  for (const target of def.targets) {
    const done = vault.stolen.has(target.word);
    const revealed = vault.revealed[target.word] ?? 0;
    const masked = done
      ? target.word
      : target.word
          .split("")
          .map((ch, i) => (i < revealed ? ch : "_"))
          .join(" ");
    const row = el("div", "clue-row" + (done ? " done" : ""));
    row.append(el("span", "clue-mark", done ? "✓ STOLEN" : "🔒"));
    row.append(el("span", "clue-text", `${target.clue}  (${target.word.length} letters)`));
    row.append(el("span", "clue-mask", masked));
    clues.append(row);
  }
  panel.append(clues);

  const guessRow = el("div", "guess-row");
  const input = el("input", "guess-input");
  input.type = "text";
  input.placeholder = "Type a target word…";
  input.value = handlers.guessText;
  input.disabled = run.phase !== "playing";
  input.addEventListener("input", () => handlers.onGuessChange(input.value));
  input.addEventListener("keydown", (event) => {
    if (event.key === "Enter") handlers.onSteal();
  });
  guessRow.append(input);
  const steal = el("button", "action-button steal", "STEAL ⏎");
  steal.disabled = run.phase !== "playing";
  steal.addEventListener("click", handlers.onSteal);
  guessRow.append(steal);
  const clear = el("button", "action-button", "Clear");
  clear.addEventListener("click", handlers.onClear);
  guessRow.append(clear);
  const hint = el("button", "action-button", "Hint −10s");
  hint.disabled = run.phase !== "playing";
  hint.addEventListener("click", handlers.onHint);
  guessRow.append(hint);
  panel.append(guessRow);

  const msg = el("p", `message ${vault.messageKind}`, vault.message);
  panel.append(msg);

  if (run.phase === "vault-clear") {
    const next = el("button", "big-button", "▶ CRACK THE NEXT VAULT");
    next.addEventListener("click", handlers.onNextVault);
    panel.append(next);
  }
  root.append(panel);
  return input;
}

export function renderEndScreen(root, run, onRestart) {
  root.replaceChildren();
  const won = run.phase === "won";
  const panel = el("section", "panel end-panel");
  panel.append(el("h1", "game-title", won ? "💎 HEIST COMPLETE!" : "🚨 ALARM TRIPPED!"));
  panel.append(
    el(
      "p",
      "tagline",
      won
        ? "All three vaults cracked. The lexicon is yours!"
        : "The vault slammed shut — but a good thief always tries again.",
    ),
  );
  panel.append(el("p", "final-score", `FINAL SCORE ${run.score}`));
  panel.append(el("p", "rank-line", `Thief rank: ${thiefRank(run.score)}`));
  const loot = el("div", "loot-list");
  loot.append(el("h3", "", "Words stolen"));
  loot.append(el("p", "", run.stolenWords.length > 0 ? run.stolenWords.join(" · ") : "None yet"));
  panel.append(loot);
  const again = el("button", "big-button", "↻ PLAY AGAIN");
  again.addEventListener("click", onRestart);
  panel.append(again);
  root.append(panel);
}
