/**
 * The cloistered cleric (Lenard Lakofka, "The cloistered cleric", Leomund's Tiny Hut, Dragon #68, December 1982, p.30-34).
 * Pure data and functions, no Foundry calls, so the tests can load it directly.
 */
export const KEY = "cloistered";
export const LIST = "cloistered";
export const MID = "frpg1e-cloistered";
export const SRC = "Dragon #68 p.30-34";

/** Cloistered clerics table (p.31): [level, min int, min wis, d4 hit dice, title]. */
export const LEVELS = [null,
  [1, 6, 9, "1", "Novice"], [2, 8, 9, "2", "Ostiary"], [3, 6, 9, "3", "Brother"], [4, 8, 11, "4", "Father"], [5, 8, 11, "5", "Padre"],
  [6, 10, 13, "6", "Chaplain"], [7, 11, 14, "7", "Subdean"], [8, 12, 15, "8", "Dean"], [9, 12, 15, "8+1", "Prior or Abbot"],
  [10, 13, 16, "8+2", "Father Superior"], [11, 14, 17, "8+3", "Archimandrite"]];
export const MAX_LEVEL = 11;
export const row = L => LEVELS[Math.min(MAX_LEVEL, Math.max(1, L))];

/** Spells usable by level (p.31). No bonus spells for wisdom. */
export const SPELLS = { 2: [1], 3: [2, 1], 4: [3, 2, 1], 5: [4, 3, 2], 6: [4, 3, 3, 1], 7: [4, 4, 3, 2], 8: [4, 4, 4, 3, 1],
  9: [4, 4, 4, 4, 2], 10: [4, 4, 4, 4, 3], 11: [4, 4, 4, 4, 4, 1] };

/** Ability scores (p.30). */
export const ABILITY_DICE = { str: "3d6", int: "4d4 + 2", wis: "1d10 + 8", dex: "3d6", con: "3d6", cha: "3d6" };

/** Sage ability (p.30): 9th level, wisdom 13, intelligence 15, a library of 5,000 items. [field, kind, formula]. */
export const SAGE = [["minor", "general", "35 + 1d12"], ["minor", "specific", "20 + 1d8"], ["minor", "exacting", "8 + 1d6"],
  ["major", "general", "50 + 1d20"], ["major", "specific", "34 + 1d12"], ["major", "exacting", "15 + 1d10"]];
export const SAGE_FEE = { general: 1000, specific: 2000, exacting: 3500 };
export const sageEligible = (level, int, wis, library) => level >= 9 && wis >= 13 && int >= 15 && library >= 5000;

/** Weapons allowed (p.30): footman's mace, hammer, club, quarter staff. */
export const WEAPONS = ["Mace, Footman’s", "Hammer", "Club", "Staff, Quarter"];

/** Prayer and reading time (p.33): 1 hour per level of the highest spell, then 15 minutes per spell level per spell. */
export function studyTime(slots) {
  const s = (slots ?? []).map(n => n || 0);
  const highest = s.reduce((h, n, i) => (n > 0 ? i + 1 : h), 0);
  const minutes = s.reduce((t, n, i) => t + 15 * (i + 1) * n, 0);
  return { prayHours: highest, readMinutes: minutes };
}

/** cleric: the system's cleric class (its experience table is used). */
export function classDef(dismissing = () => false, cleric = null) {
  return {
    label: "Cloistered Cleric (Dragon #68)", source: "Dragon #68", src: "Dragon #68", as: "cleric",
    hitDie: 4, firstDice: 1, maxHD: 8, afterHP: 1, matrix: "magicuser", save: "cleric",
    fighterCon: false, nonProf: -3, maxLevel: MAX_LEVEL,
    // turns undead only while dismiss undead lasts, four levels lower
    noTurning: actor => !dismissing(actor), turnUndeadOffset: -4,
    spells: [{ list: LIST, progression: "cloistered" }], wisBonusSpells: false,
    // the article gives no experience points or proficiencies: the table uses the cleric's
    profSlots: [2, 3, 1, 1, 4],
    xp: cleric?.xp ?? [0, 1501, 3001, 6001, 13001, 27501, 55001, 110001, 225001, 450001, 675001], xpStep: cleric?.xpStep ?? 225000
  };
}
export const ord = n => `${n}${[, "st", "nd", "rd"][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10] ?? "th"}`;
