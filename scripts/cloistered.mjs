/**
 * Cloistered Cleric (Dragon #68) for 1e FRPG (Table Edition). An optional add-on: enable or disable it in Manage Modules.
 * Registers the cloistered cleric and its spell list from "The cloistered cleric" (Lenard Lakofka, Leomund's Tiny Hut,
 * Dragon #68, December 1982), adds a Cloistered tab, and builds world compendia with the spells and the rules.
 */
import * as CC from "./rules.mjs";
import { renderCloisteredTab } from "./sheet-tab.mjs";
import { offerImport, importCompendia } from "./compendia.mjs";

const MID = CC.MID;
let API = null;
const dismissing = actor => !!(actor?.flags?.[MID]?.dismiss);

Hooks.once("frpg1e.init", api => {
  API = api;
  if (!api.hideClasses || !api.registerSpellList) { console.error(`${MID} | needs 1e FRPG 0.36.0 or later`); return; }
  api.registerSpellList(CC.LIST, "Cloistered cleric");
  api.registerSpellProgression("cloistered", CC.SPELLS);
  api.registerClass(CC.KEY, CC.classDef(dismissing, api.CLASSES?.cleric));
});

Hooks.once("init", () => {
  game.settings.register(MID, "compendiaVersion", { scope: "world", config: false, type: String, default: "" });
  game.settings.registerMenu(MID, "rebuild", { name: "Cloistered cleric compendia", label: "Rebuild the cloistered cleric compendia", icon: "fa-solid fa-book",
    type: class extends foundry.applications.api.ApplicationV2 { render() { importCompendia({ confirm: true }); return this; } }, restricted: true });
  game.cloistered = { importCompendia, rules: CC };
});

Hooks.once("ready", () => {
  if (!API?.registerSpellList) ui.notifications.error("Cloistered Cleric needs 1e FRPG (Table Edition) 0.36.0 or later.", { permanent: true });
  else if (game.user.isGM) offerImport();
});

/** Saves as a cleric at −2 in all cases; requirement notes on the Record tab. */
export function prepareCloistered(sys) {
  const classes = sys.classInfo ?? [];
  const c = classes.find(x => x.key === CC.KEY);
  if (!c) return;
  const R = globalThis.game?.frpg1e?.Rules;
  const L = Math.max(1, c.level ?? 1);
  if (R?.SAVE_KEYS && sys.saves) {
    const others = classes.filter(x => x !== c);
    for (const k of R.SAVE_KEYS) {
      const s = sys.saves[k];
      if (!s) continue;
      const mine = R.saveRow("cleric", L)[k] + 2;
      const base = Math.min(mine, ...others.map(o => R.saveRow(o.save, o.level)[k]));
      s.value += base - s.base;
      s.base = base;
    }
  }
  const notes = sys.settingNotes ?? (sys.settingNotes = []);
  const T = "Cloistered cleric (Dragon #68)";
  const [, minInt, minWis] = CC.row(L);
  const int = sys.abilities?.int?.value ?? 0, wis = sys.abilities?.wis?.value ?? 0;
  if (int < minInt || wis < minWis) notes.push(`${T}: ${CC.ord(L)} level needs intelligence ${minInt} and wisdom ${minWis}.`);
  if (L > CC.MAX_LEVEL) notes.push(`${T}: the article's table ends at 11th level.`);
  if (classes.length > 1) notes.push(`${T}: the article gives no multi-classed cloistered clerics.`);
  const race = String(sys.details?.race ?? "");
  if (race && !/^(human|half-orc|half-elf)/.test(race)) notes.push(`${T}: almost always human, occasionally half-orc or half-elf.`);
}
Hooks.on("frpg1e.prepareCharacter", sys => prepareCloistered(sys));
Hooks.on("renderCharacterSheet", (app, element) => renderCloisteredTab(app, element));
