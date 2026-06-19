/* ===========================================================================
 * ICARUS COMPANION — game data
 * ---------------------------------------------------------------------------
 * THIS IS THE ONE FILE YOU EDIT to correct numbers. Everything else (the
 * tech-tree, the resource calculator, the base planner) is computed from here.
 *
 * Recipe quantities are a community starting point and are version-specific.
 * If a number looks wrong, open your in-game crafting bench, read the real
 * cost, and fix it here — the rest of the app updates automatically.
 *
 * Recipe ingredients may reference either a RAW resource id or another
 * CRAFTABLE id. The calculator expands craftables recursively down to raw
 * materials, so you only ever describe the *direct* recipe.
 * =========================================================================== */

const ICARUS_DATA = {

  // Free-text version stamp shown in the UI so you know which patch the
  // numbers were entered against.
  gameVersion: "approx. 2.x — VERIFY against your bench",

  /* -----------------------------------------------------------------------
   * RAW RESOURCES — things you gather, not craft. These terminate recursion.
   * --------------------------------------------------------------------- */
  resources: {
    wood:        { name: "Wood",          tier: 0, note: "Chop trees" },
    stick:       { name: "Stick",         tier: 0, note: "Bushes / chopping" },
    fiber:       { name: "Fiber",         tier: 0, note: "Plants" },
    stone:       { name: "Stone",         tier: 0, note: "Loose rocks / mining" },
    flint:       { name: "Flint",         tier: 0, note: "Loose rocks" },
    leather:     { name: "Leather",       tier: 1, note: "Hunt + tan hide" },
    bone:        { name: "Bone",          tier: 1, note: "Butcher animals" },
    ironOre:     { name: "Iron Ore",      tier: 1, note: "Mine iron deposits" },
    copperOre:   { name: "Copper Ore",    tier: 1, note: "Mine copper deposits" },
    coal:        { name: "Coal",          tier: 2, note: "Mine coal / surface nodes" },
    sulfur:      { name: "Sulfur",        tier: 2, note: "Mine sulfur deposits" },
    oxite:       { name: "Oxite",         tier: 2, note: "Cold biome nodes" },
    silica:      { name: "Silica",        tier: 2, note: "Surface / mining" },
    goldOre:     { name: "Gold Ore",      tier: 3, note: "Deep mining" },
    platinumOre: { name: "Platinum Ore",  tier: 3, note: "Deep mining / caves" },
  },

  /* -----------------------------------------------------------------------
   * CRAFTABLES — anything with a recipe.
   *   tier        : tech tier (drives tech-tree grouping)
   *   station     : where it is crafted ("" = by hand / character craft)
   *   requires    : array of craftable ids that must be unlocked first
   *                 (drives the tech-tree dependency arrows)
   *   recipe      : { ingredientId: qty }  (raw OR craftable ids)
   *   output      : how many you get per craft (default 1)
   *   tags        : free labels (used by the base planner palette)
   * --------------------------------------------------------------------- */
  craftables: {

    /* ---- Tier 1: hand & first bench ---- */
    stonePickaxe: {
      name: "Stone Pickaxe", tier: 1, station: "", requires: [],
      recipe: { wood: 4, stone: 3, fiber: 4 },
      desc: "First mining tool. Mine stone, flint, iron ore.",
    },
    stoneAxe: {
      name: "Stone Axe", tier: 1, station: "", requires: [],
      recipe: { wood: 4, stone: 3, fiber: 4 },
      desc: "Chop trees faster, butcher animals.",
    },
    craftingBench: {
      name: "Crafting Bench", tier: 1, station: "", requires: [],
      recipe: { wood: 20, stone: 12, fiber: 20, stick: 12 },
      tags: ["station"],
      desc: "Unlocks most tier-1/2 crafting. Build this first.",
    },
    campfire: {
      name: "Campfire", tier: 1, station: "", requires: [],
      recipe: { wood: 4, stone: 8, stick: 12 },
      tags: ["station", "comfort"],
      desc: "Cook food, basic warmth.",
    },
    stoneFurnace: {
      name: "Stone Furnace", tier: 2, station: "craftingBench", requires: ["craftingBench"],
      recipe: { stone: 12, wood: 4, stick: 8, leather: 4 },
      tags: ["station"],
      desc: "Smelt iron/copper ore into ingots. The gateway to metal.",
    },
    anvilBench: {
      name: "Anvil Bench", tier: 2, station: "craftingBench", requires: ["craftingBench", "stoneFurnace"],
      recipe: { stone: 40, wood: 12, ironIngot: 20 },
      tags: ["station"],
      desc: "Shape ingots into nails, screws, metal tools.",
    },
    mortarAndPestle: {
      name: "Mortar and Pestle", tier: 1, station: "craftingBench", requires: ["craftingBench"],
      recipe: { stone: 12, wood: 4 },
      tags: ["station"],
      desc: "Grind ingredients (charcoal, refined materials).",
    },

    /* ---- Ingots & worked metal ---- */
    ironIngot: {
      name: "Iron Ingot", tier: 2, station: "stoneFurnace", requires: ["stoneFurnace"],
      recipe: { ironOre: 1 }, output: 1,
      desc: "Smelted from iron ore. Core building block for steel + tools.",
    },
    copperIngot: {
      name: "Copper Ingot", tier: 2, station: "stoneFurnace", requires: ["stoneFurnace"],
      recipe: { copperOre: 1 }, output: 1,
      desc: "Smelted from copper ore. Used in electronics & wiring.",
    },
    ironNail: {
      name: "Iron Nail", tier: 2, station: "anvilBench", requires: ["anvilBench"],
      recipe: { ironIngot: 1 }, output: 10,
      desc: "Fasteners for advanced structures.",
    },
    steelScrew: {
      name: "Steel Screw", tier: 3, station: "anvilBench", requires: ["anvilBench", "steelIngot"],
      recipe: { steelIngot: 1 }, output: 8,
      desc: "Required for the Mining Drill, machines, and tier-3 builds.",
    },

    /* ---- Steel: the early-game wall the user hit ---- */
    steelIngot: {
      name: "Steel Ingot", tier: 3, station: "concreteFurnace", requires: ["concreteFurnace"],
      recipe: { ironOre: 1, coal: 1 }, output: 1,
      desc: "Smelt iron ore + coal together in a Concrete (or Electric) Furnace. " +
            "This is the steel bottleneck: you need a better furnace AND coal first.",
    },
    concreteFurnace: {
      name: "Concrete Furnace", tier: 3, station: "craftingBench", requires: ["stoneFurnace", "mortarAndPestle"],
      recipe: { stone: 40, ironIngot: 20, mortar: 12 },
      tags: ["station"],
      desc: "Higher-temp furnace. Smelts STEEL and processes advanced ores. " +
            "Build this to break the steel wall — it does NOT itself need steel.",
    },
    mortar: {
      name: "Mortar (material)", tier: 2, station: "mortarAndPestle", requires: ["mortarAndPestle"],
      recipe: { stone: 1, sulfur: 1 }, output: 4,
      desc: "Crushed binding material for concrete structures.",
    },

    /* ---- Tier 3: power & the Drill ---- */
    electricFurnace: {
      name: "Electric Furnace", tier: 3, station: "craftingBench", requires: ["concreteFurnace", "electronics"],
      recipe: { ironIngot: 40, steelIngot: 20, electronics: 8 },
      tags: ["station", "powered"],
      desc: "Fast, fuel-free smelting once you have power.",
    },
    electronics: {
      name: "Electronics", tier: 3, station: "anvilBench", requires: ["anvilBench"],
      recipe: { copperIngot: 2, refinedGold: 1, silica: 4 },
      desc: "Circuit component for powered machines and the Drill.",
    },
    refinedGold: {
      name: "Refined Gold", tier: 3, station: "concreteFurnace", requires: ["concreteFurnace"],
      recipe: { goldOre: 1 }, output: 1,
      desc: "Smelted gold for electronics/wiring.",
    },
    miningDrill: {
      name: "Mining Drill", tier: 3, station: "anvilBench", requires: ["anvilBench", "steelScrew", "electronics"],
      recipe: { steelIngot: 12, steelScrew: 16, electronics: 4 },
      tags: ["machine"],
      desc: "Automated ore mining. Needs steel — which needs a Concrete Furnace + coal first. " +
            "Your unlock path: Stone Furnace → Concrete Furnace → Steel → Drill.",
    },

    /* ---- Base / structures (for the planner palette) ---- */
    woodFoundation: {
      name: "Wood Foundation", tier: 1, station: "", requires: [],
      recipe: { wood: 12 }, output: 1, tags: ["structure", "floor"],
      desc: "Base floor tile.",
    },
    woodWall: {
      name: "Wood Wall", tier: 1, station: "", requires: [],
      recipe: { wood: 8 }, output: 1, tags: ["structure", "wall"],
      desc: "Base wall.",
    },
    bed: {
      name: "Bed", tier: 1, station: "craftingBench", requires: ["craftingBench"],
      recipe: { wood: 12, leather: 8, fiber: 12 }, tags: ["comfort"],
      desc: "Respawn point + rested bonus.",
    },
    cropPlot: {
      name: "Crop Plot", tier: 1, station: "craftingBench", requires: ["craftingBench"],
      recipe: { wood: 8, stick: 8, fiber: 4 }, tags: ["farm"],
      desc: "Grow food. See farm.crops for yields.",
    },
  },

  /* -----------------------------------------------------------------------
   * MISSIONS — prep cards. Add your own freely; "biome" + "hazards" are free
   * text. "prep" is a checklist the UI renders as togglable items.
   * --------------------------------------------------------------------- */
  missions: [
    {
      id: "waterfall",
      name: "Waterfall",
      biome: "Forest / Highlands (water hazard)",
      tier: 2,
      timeLimit: "Open / timed objective — check briefing",
      threat: "Medium",
      hazards: [
        "Fall damage near the falls & wet cliffs — approach from the low side.",
        "Wolves / bears patrol water sources; don't fight on slippery ground.",
        "Cold + wet status drains stamina; carry a heat source.",
      ],
      recommendedGear: [
        "Iron tools (pickaxe + axe) — stone gets you killed on tier-2 wildlife",
        "Bow + 15–20 arrows for ranged pulls",
        "Bandages x3 and cooked meat x5",
        "Tent or bedroll to reset spawn near the objective",
      ],
      prep: [
        "Unlock & craft Stone Furnace → make iron tools BEFORE starting.",
        "Build a forward camp with a bed/bedroll near the drop zone.",
        "Pre-cook food: cooked meat + berries to fight cold-stamina drain.",
        "Bring oxite or a campfire kit for warmth on the wet cliffs.",
        "Pull animals one at a time onto dry, flat ground with the bow.",
      ],
      objectives: [
        "Reach the waterfall site.",
        "Complete the briefing objective (sample / clear / survive).",
        "Extract before status effects stack out of control.",
      ],
      notes: "User pain point: dying repeatedly. Root cause is usually under-geared " +
             "(stone tier) + fighting on terrain that adds fall/wet penalties. Gear up to " +
             "iron and fight only on flat dry ground.",
    },
    {
      id: "first-steps",
      name: "First Steps",
      biome: "Forest",
      tier: 1,
      timeLimit: "None",
      threat: "Low",
      hazards: ["Cold nights", "Lone deer/wolves"],
      recommendedGear: ["Stone tools", "Campfire kit", "Cooked food x3"],
      prep: [
        "Chop wood + gather fiber/stone for a Crafting Bench.",
        "Build a campfire before nightfall.",
      ],
      objectives: ["Gather basics", "Craft starter tools", "Survive the first night"],
      notes: "Tutorial-grade. Use it to bank XP for tech points.",
    },
  ],

  /* -----------------------------------------------------------------------
   * FARM — crop yields for the base planner's farm tally.
   *   growthDays = in-game grow time, yieldPer = items per harvest plot.
   * --------------------------------------------------------------------- */
  farm: {
    crops: {
      corn:    { name: "Corn",    growthDays: 3, yieldPer: 4, note: "Calorie-dense" },
      beans:   { name: "Beans",   growthDays: 2, yieldPer: 3, note: "Protein" },
      pumpkin: { name: "Pumpkin", growthDays: 4, yieldPer: 2, note: "High food value" },
      berries: { name: "Berries", growthDays: 2, yieldPer: 6, note: "Fast, low value" },
    },
  },
};

// Expose for both module and plain-script use.
if (typeof module !== "undefined" && module.exports) module.exports = ICARUS_DATA;
