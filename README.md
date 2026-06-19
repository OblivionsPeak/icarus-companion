# 🪐 Icarus Companion

A fan-made browser companion for **Icarus** (RocketWerkz) — no install, no backend, works offline. Three tools in one static page:

1. **Tech Tree + Build Calculator** — browse craftables by tier, click anything to queue it, and get the full **raw-material total** (recursively expanded through every intermediate craft) plus the **tech you must unlock first** and the **stations** you need.
2. **Mission Prep** — per-mission hazards, recommended gear, and a saved prep checklist. Includes a **Waterfall** card aimed at the "I keep dying" problem (root cause: under-geared on stone tier + fighting on wet/fall terrain — gear to iron, fight on flat dry ground).
3. **Base / Farm Planner** — paint structures onto a grid; it tallies total build cost (to raw materials) and projects crop-plot yields.

## Run it

It's a static site — just open `index.html`, or serve the folder:

```bash
python -m http.server 8000   # then visit http://localhost:8000
```

## ⚠ About the numbers

Recipe quantities in Icarus are **version-specific** and this seed data is a **community starting point, not gospel**. Everything the app computes is driven by one file:

### `data.js` — the only file you edit

- `resources` — raw gatherables (terminate the cost calculation).
- `craftables` — anything with a recipe. Each has `tier`, `station`, `requires` (prereq tech), and a **direct** `recipe`. The calculator expands recipes to raw automatically, so you only describe one level.
- `missions` — prep cards (free-text biome/hazards, togglable checklist).
- `farm.crops` — yields for the planner's farm tally.

If a number looks wrong, open your in-game crafting bench, read the real cost, and fix it in `data.js`. The tech tree, calculator, and planner all update from it.

## The steel / Mining Drill wall

The data encodes the early-game answer to "how do I get steel before the Drill?":

> **Stone Furnace → Concrete Furnace → Steel Ingot (iron ore + coal) → Steel Screw → Mining Drill.**

The Concrete Furnace itself needs **no steel** — it's the thing that lets you *make* steel. Build it, mine coal, and the wall is gone.

## Architecture

| File | Role |
|------|------|
| `index.html` | Layout + tab shell |
| `styles.css` | Dark sci-fi survival theme, no framework |
| `data.js` | **All game data** (edit this) |
| `app.js` | Tech-tree render, recursive resource resolver, mission cards, grid planner |

Vanilla JS, zero dependencies, deployable to GitHub Pages as-is.

---

*Not affiliated with or endorsed by RocketWerkz. "Icarus" is their trademark; this is a community tool.*
