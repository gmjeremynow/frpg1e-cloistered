/** Cloistered tab on the character and NPC sheets: level table, sage ability, dismiss undead, study time and reminders. */
import * as CC from "./rules.mjs";

const MID = CC.MID;
const esc = s => (globalThis.foundry?.utils?.escapeHTML ? foundry.utils.escapeHTML(String(s ?? "")) : String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]));
const box = (title, body) => `<div class="box"><h3 class="box-title">${title}</h3>${body}</div>`;
const flag = (actor, k) => actor.getFlag?.(MID, k) ?? actor.flags?.[MID]?.[k];

export function renderCloisteredTab(app, element) {
  const root = element instanceof HTMLElement ? element : element?.[0] ?? app.element;
  const actor = app.actor ?? app.document;
  if (!root || !actor || !["character", "npc"].includes(actor.type)) return;
  const tabs = root.querySelector(".sheet-tabs"), scroll = root.querySelector(".tab-scroll");
  root.querySelector(".tab-body[data-tab='cloistered']")?.remove();
  tabs?.querySelector("[data-tab='cloistered']")?.remove();
  const html = tabHTML(actor);
  if (!tabs || !scroll || !html) return;
  const btn = document.createElement("button");
  btn.type = "button"; btn.dataset.action = "sheetTab"; btn.dataset.tab = "cloistered"; btn.textContent = "Cloistered";
  tabs.append(btn);
  const sec = document.createElement("section");
  sec.className = "tab-body cc-tab"; sec.dataset.tab = "cloistered"; sec.innerHTML = html;
  scroll.append(sec);
  if (app._tab === "cloistered") { btn.classList.add("active"); sec.classList.add("active"); }
  sec.querySelector("[name='cc-dismiss']")?.addEventListener("change", ev => actor.setFlag(MID, "dismiss", ev.currentTarget.checked));
  sec.querySelectorAll("[data-cc-field]").forEach(i => i.addEventListener("change", ev => {
    const el = ev.currentTarget;
    actor.setFlag(MID, el.dataset.ccField, el.type === "number" ? Math.max(0, parseInt(el.value, 10) || 0) : el.value);
  }));
  sec.querySelector("[data-cc-roll='sage']")?.addEventListener("click", () => rollSageChances(actor));
  sec.querySelectorAll("[data-cc-ask]").forEach(b => b.addEventListener("click", () => askSage(actor, b.dataset.ccAsk)));
  sec.querySelector("[data-cc-roll='abilities']")?.addEventListener("click", () => rollAbilities(actor));
}

/** The tab's HTML, or "" when the actor has no cloistered cleric class. */
export function tabHTML(actor) {
  const s = actor.system;
  const c = (s.classInfo ?? []).find(x => x.key === CC.KEY);
  if (!c) return "";
  const L = Math.max(1, c.level ?? 1);
  const [, minInt, minWis, dice, title] = CC.row(L);
  const int = s.abilities?.int?.value ?? 0, wis = s.abilities?.wis?.value ?? 0;
  const next = L < CC.MAX_LEVEL ? CC.row(L + 1) : null;
  const slots = s.spellSlots?.[CC.LIST] ?? CC.SPELLS[L] ?? [];
  const st = CC.studyTime(slots);
  const dismiss = !!flag(actor, "dismiss");
  const turnAs = L - 4;
  const al = String(s.details?.alignment ?? "").toLowerCase();
  const out = [];
  out.push(box(`Cloistered Cleric ${L}: ${esc(title)} <span class="hint">(${CC.SRC})</span>`, `
    <table class="cc-table">
      <tr><th>Hit dice</th><td>${dice} (d4)</td><td class="hint">Four-sided dice; 1 hp a level after 8th.</td></tr>
      <tr><th>This level needs</th><td>Int ${minInt}, Wis ${minWis}</td><td class="hint">${int < minInt || wis < minWis ? "<strong>Not met.</strong> " : ""}${next ? `${CC.ord(L + 1)} level needs Int ${next[1]}, Wis ${next[2]}.` : "The table ends at 11th level."} Experience as a cleric.</td></tr>
      <tr><th>Combat and saves</th><td>As magic-user; cleric saves −2</td><td class="hint">Footman's mace, hammer, club and quarter staff only (the article: one new weapon, at 9th level). Proficiency slots and −3 non-proficient as a cleric. No armor or shield; rings, cloaks of protection and bracers of defense allowed (15% a level to own one, and the same for a magic weapon).</td></tr>
      <tr><th>Prayer and study</th><td>${st.prayHours ? `${st.prayHours} h prayer, then ${st.readMinutes} min reading` : "—"}</td><td class="hint">After rest: pray 1 hour per level of the highest spell, then read each spell from the spell book, 15 minutes per spell level. No chance to know a spell is rolled; no bonus spells for wisdom.</td></tr>
    </table>
    <p><button type="button" data-cc-roll="abilities"><i class="fa-solid fa-dice"></i> Roll ability scores</button>
      <span class="hint">Str 3d6, Int 4d4+2, Wis d10+8, Dex 3d6, Con 3d6, Cha 3d6.</span></p>`));
  out.push(box("Undead", `<p class="hint">Cloistered clerics have no effect on undead, except through <em>dismiss undead</em> (3rd level spell, 3-12 rounds).</p>
    <label><input type="checkbox" name="cc-dismiss" ${dismiss ? "checked" : ""}> Dismiss undead in effect</label>
    <span class="hint">${turnAs >= 1 ? `Turns as a ${CC.ord(turnAs)} level cleric (Turn Undead on the Record tab while ticked).` : "At this level the cleric would turn as a cleric below 1st level: no effect."}
    ${/evil/.test(al) ? " Evil: may command undead." : /neutral|^n$|^[lc]n$/.test(al) ? " Neutral: turn only, never command." : ""}</span>`));
  const lib = Number(flag(actor, "library") ?? 0);
  const ok = CC.sageEligible(L, int, wis, lib);
  const ch = flag(actor, "sage") ?? null;
  const sageRows = ["minor", "major"].map(f => `<tr><th>${f === "major" ? "Major" : "Minor"} field <input type="text" data-cc-field="${f}Field" value="${esc(flag(actor, f + "Field") ?? "")}" placeholder="field"></th>${["general", "specific", "exacting"].map(k => {
    const v = ch?.[`${f}-${k}`];
    return `<td>${v ? `<strong>${v}%</strong> <button type="button" data-cc-ask="${f}-${k}">Ask</button>` : "—"}</td>`;
  }).join("")}</tr>`).join("");
  out.push(box("Library and sage ability", `
    <p><label>Library (books, manuscripts, scrolls) <input type="number" data-cc-field="library" value="${lib || ""}" min="0" class="w6"></label>
    <span class="hint">85% of cloistered clerics have 100-10,000; teachers in a town, at least 2,500.</span></p>
    <p class="hint">A minor sage from 9th level with wisdom 13, intelligence 15 and a library of 5,000 or more: one major and one minor field, no supporting knowledge. ${ok ? "" : "<strong>Not yet eligible.</strong>"}</p>
    ${ok ? `<table class="cc-table cc-grid"><tr><th></th><th>General</th><th>Specific</th><th>Exacting</th></tr>${sageRows}</table>
      <p><button type="button" data-cc-roll="sage"><i class="fa-solid fa-dice"></i> ${ch ? "Reroll" : "Roll"} sage chances</button>
      <span class="hint">Minor 35+d12, 20+d8, 8+d6; major 50+d20, 34+d12, 15+d10. Expected contribution: 1,000 / 2,000 / 3,500 g.p.; none if the answer is not known.</span></p>` : ""}`));
  out.push(box("Rules to remember", `<ul class="cc-list">
    <li>Always a non-player character, apart from the world in an abbey or monastery; some are under vows of silence. Almost always human, occasionally half-orc or half-elf. Usually lawful (50%), neutral (35%) or chaotic (15%); good (40%), neutral (35%) or evil (15%).</li>
    <li>Literate with intelligence 6 or more. Spells are written in large tomes in a language another cleric can learn; they never give spell power to any other kind of caster.</li>
    <li>Reversible spells: lawful good cloistered clerics never use the reverse; neutral good 70% unlikely, chaotic good 40% unlikely to have it. Lawful or chaotic neutral clerics may use either form of an “evil” spell.</li>
    <li>Magic items: any written item usable by clerics or magic-users (except those granting levels); potions for clerics, magic-users or all classes; any ring; of rods, staves and wands only rod of cancellation, rod of resurrection, staff of curing, and wands of enemy detection, fear, illumination and negation.</li>
    <li>An adventuring cleric who knows the language can learn from the books: pray as the cloistered cleric does, then 30 minutes per spell level per spell, as a spell of the level it has on the cloistered list.</li>
    <li>Very poor; always charge for spells; donations go to food, clothing and the abbey, or to other temples.</li>
  </ul>`));
  return out.join("");
}

async function rollAbilities(actor) {
  const res = {};
  const rolls = [];
  for (const [k, f] of Object.entries(CC.ABILITY_DICE)) { const r = await new Roll(f).evaluate(); rolls.push(r); res[k] = r.total; }
  const text = Object.entries(res).map(([k, v]) => `${k.toUpperCase()} ${v}`).join(", ");
  const ok = await foundry.applications.api.DialogV2.confirm({ window: { title: "Cloistered cleric ability scores" },
    content: `<p>${text}</p><p>Set these on ${esc(actor.name)}?</p>`, rejectClose: false });
  await ChatMessage.create({ speaker: ChatMessage.getSpeaker({ actor }), rolls,
    content: `<div class="frpg1e-card"><header class="card-head"><div><div class="card-title">${esc(actor.name)}: ability scores</div><div class="card-sub">Cloistered cleric (Dragon #68)</div></div></header><p>${text}</p></div>` });
  if (ok) await actor.update(Object.fromEntries(Object.entries(res).map(([k, v]) => [`system.abilities.${k}.value`, v])));
}

async function rollSageChances(actor) {
  const out = {};
  for (const [f, k, formula] of CC.SAGE) out[`${f}-${k}`] = (await new Roll(formula).evaluate()).total;
  await actor.setFlag(MID, "sage", out);
}

async function askSage(actor, key) {
  const pct = flag(actor, "sage")?.[key];
  if (!pct) return;
  const [f, k] = key.split("-");
  const field = flag(actor, `${f}Field`) || `${f} field`;
  const roll = await new Roll("1d100").evaluate();
  const known = roll.total <= pct;
  return ChatMessage.create({ speaker: ChatMessage.getSpeaker({ actor }), rolls: [roll],
    content: `<div class="frpg1e-card"><header class="card-head"><div><div class="card-title">${esc(actor.name)}: sage question</div><div class="card-sub">${esc(field)}, ${k} (${pct}%)</div></div></header><div class="roll-line"><span class="adnd-big">${roll.total}</span> <strong>${known ? "Knows the answer" : "Does not know"}</strong></div><p>${known ? `Contribution expected: at least ${CC.SAGE_FEE[k].toLocaleString()} g.p.` : "No fee."}</p></div>` });
}
