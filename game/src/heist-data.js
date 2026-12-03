// Lexicon Heist — vault definitions: the vault word whose letters you steal,
// the target words hidden inside it, their clues, the gold letter and the alarm time.

export const VAULTS = [
  {
    name: "Vault 1 · Starship Safe",
    intro: "A gentle first safe — two short words hide in STARSHIP.",
    vaultWord: "STARSHIP",
    goldLetter: "S",
    alarmSeconds: 60,
    targets: [
      { word: "SHIP", clue: "It sails across the sea" },
      { word: "STAR", clue: "It twinkles in the night sky" },
    ],
  },
  {
    name: "Vault 2 · Moonlight Safe",
    intro: "Nine letters, one glowing word and one bright one.",
    vaultWord: "MOONLIGHT",
    goldLetter: "G",
    alarmSeconds: 75,
    targets: [
      { word: "MOON", clue: "It glows beside the stars at night" },
      { word: "LIGHT", clue: "You switch it on in the dark" },
    ],
  },
  {
    name: "Vault 3 · Chocolate Safe",
    intro: "The sweetest safe — mind the decoy letter L.",
    vaultWord: "CHOCOLATE",
    goldLetter: "H",
    alarmSeconds: 90,
    targets: [
      { word: "COCO", clue: "It makes hot chocolate" },
      { word: "HEAT", clue: "Fire gives it off" },
    ],
  },
];

export const POINTS_PER_LETTER = 10;
export const GOLD_MULTIPLIER = 2;
export const VAULT_CLEAR_BONUS_PER_SECOND = 2;
export const WRONG_GUESS_PENALTY_SECONDS = 5;
export const HINT_COST_SECONDS = 10;
export const MIN_GUESS_LENGTH = 3;
