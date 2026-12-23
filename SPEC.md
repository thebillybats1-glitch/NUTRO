# SPEC.md — Sri Lankan Bioavailability-Aware Budget Meal Optimizer

> **Status:** Locked (Phase 0 Complete)  
> **Target Stack:** React + TypeScript + Vite + Tailwind CSS + HiGHS WASM (`highs`) + Python/Playwright Price Agent  
> **Architecture:** 100% Client-Side Offline-First Web App (Static JSON + IndexedDB/LocalStorage Overrides) + Decoupled GitHub Actions Scraper

---

## 1. Objective
Generate the **cheapest daily Sri Lankan meal plan (in LKR)** that meets daily macro- and micronutrient targets for average healthy Sri Lankan men and women, **explicitly modeling bioavailability, cooking losses, anti-nutrients, and meal-level absorption synergy/competition** so the optimizer cannot "cheat" with unabsorbable or heat-destroyed nutrients.

---

## 2. Demographic Baselines (`data/profiles_lk.json`)
Built on the **Sri Lanka Ministry of Health / South Asian BMI standard** (Normal: `18.5–22.9`, midpoint `21.0`):

| Metric | Average SL Male (`lk_male_avg`) | Average SL Female (`lk_female_avg`) | Constraint Type |
|---|---:|---:|---|
| Height / Target Weight | 165.0 cm / 57.2 kg | 153.0 cm / 49.2 kg | Metadata |
| Calories (`kcal_min`–`kcal_max`) | 2,100–2,300 kcal | 1,750–1,950 kcal | Hard LP range (with soft slack) |
| Digestible Protein (PDCAAS) | ≥ 52 g | ≥ 45 g | Hard LP min |
| Minimum Total Fat | ≥ 35 g | ≥ 30 g | Hard LP min |
| Splittable Cooking Fat (*pol*, *pol kiri*, oil) | ≥ 15 g | ≥ 15 g | Hard LP min |
| Dietary Fiber | ≥ 25 g | ≥ 25 g | Hard LP min |
| Sodium Upper Limit | ≤ 2,300 mg | ≤ 2,300 mg | Hard LP max |
| Absorbed Iron | ≥ 1.4 mg | ≥ 2.9 mg | Hard LP min (WHO 95th pct) |
| Absorbed Zinc | ≥ 3.0 mg | ≥ 2.4 mg | Hard LP min |
| Absorbed Calcium | ≥ 300 mg | ≥ 300 mg | Hard LP min |
| Vitamin A (RAE, 12:1 β-carotene) | ≥ 600 mcg | ≥ 500 mcg | Hard LP min |
| Preformed Retinol Upper Limit | ≤ 3,000 mcg | ≤ 3,000 mcg | Hard LP max (toxicity safety) |
| Effective Vitamin C (post-cooking) | ≥ 45 mg | ≥ 45 mg | Hard LP min |
| Vitamin B12 (post-cooking) | ≥ 2.4 mcg | ≥ 2.4 mcg | Hard LP min |
| Saturated Fat (`saturated_fat_g`) | Tracked | Tracked | **Display-only** (no hard cap) |

---

## 3. User Controls & Modifiers

1. **Demographic Preset:** `Average SL Male (BMI 21.0)` | `Average SL Female (BMI 21.0)`
2. **3-Way Diet Toggle:**
   - `Non-Veg`: All foods including fish, sprats, chicken, chicken liver (`max_daily_g: 25`), eggs, dairy, plant foods.
   - `Egg-Veg` (Lacto-Ovo): Eggs, dairy, and plant foods (no meat/fish).
   - `Strict Veg`: Plant-only by default, with an optional **"Include Dairy"** sub-toggle (for Lacto-Veg). Includes an explicit **Vitamin B12 Supplement Tablet** item (`~30 LKR/day` default, editable in local overrides) with a clear UI note explaining that without animal foods/dairy, whole plant foods cannot meet the 2.4 mcg/day B12 target.
3. **Prep & Habit Modifiers:**
   - **Soaked/Sprouted Pulses** (default `OFF`): Multiplies `iron_base_absorption` by `soak_iron_multiplier` and `zinc_base_absorption` by `soak_zinc_multiplier` for all `soakable: true` items (dhal, *kadala*, *mung*, cowpea, CBL soy, etc.).
   - **Tea/Coffee with Meals** (default `OFF`): Assumes no tea/coffee with meals by default. When toggled `ON`, applies a **`0.55×`** tannin multiplier to **non-heme** iron absorption (heme iron is unaffected).
   - **Greens Prep (`Raw Sambola` vs `Cooked Mallung`)** (default `Raw Sambola`): Switches raw-capable greens (*gotukola*, *mukunuwenna*, cabbage, etc.) between `vitamin_c_retention` (`1.0`) and `cooked_vitamin_c_retention` (`0.50`). Always-cooked items (*kankun*, *dhal*, pumpkin, etc.) always use their cooked retention.
4. **Plate Realism Mode:**
   - **`Realistic Sri Lankan Plate` (Default):** Adds light culinary guardrails:
     - Staple grain/rice/flour (`category: "grain_staple"`): `>= 150 g/day` dry edible
     - Pulses/legumes (`category: "pulse_legume"`): `>= 30 g/day` dry edible
     - Vegetables + Leafy Greens (`vegetable` + `leafy_green`): `>= 100 g/day` edible
     - Suppresses tiny sub-5 g micro-portions for non-condiment/non-supplement items (via post-filter or minimum semi-continuous threshold).
   - **`Strict Cheapest`:** Pure mathematical LP minimum constrained only by nutrient bounds, `splittable_fat >= 15 g`, and per-food `min_daily_g` / `max_daily_g`.
5. **Pricing Source & Local *Pola* Override:**
   - Retailer Selector: **`Best Mix`** (cheapest live/cached quote per item across Cargills, Keells, Arpico) vs single-retailer mode (`Cargills` | `Keells` | `Arpico`).
   - **Local *Pola* Price Override Drawer:** Lets users override any food's price (per purchase unit or per 100 g edible) and persist edits in IndexedDB (with LocalStorage mirror/fallback) for instant client-side re-solving.

---

## 4. Food Schema (`data/foods_lk.json` — Schema v2.0)

Key locked-in schema rules:
- **Retinol vs. Beta-Carotene Split:** `raw_per_100g` stores `retinol_mcg` and `beta_carotene_mcg` separately (never pre-blended). Effective RAE = `retinol_mcg + beta_carotene_mcg / 12`.
- **Anti-Nutrient Metadata vs. Absorption:** `phytate_tier` and `oxalate_tier` are **UI metadata only**; their baseline inhibition is baked into `iron_base_absorption`, `zinc_base_absorption`, and `calcium_base_absorption` to guarantee zero double-penalizing.
- **Soaking Multipliers:** Both `soak_iron_multiplier` and `soak_zinc_multiplier` are stored per food.
- **Heme vs. Non-Heme Iron:** `heme_iron_fraction` (`0.0` for plants/eggs/dairy; `0.30–0.45` for meat/fish/liver) determines the portion absorbed at ~25% (`heme_absorption = 0.25`) unaffected by tea tannins or Vitamin C, while `(1 - heme_iron_fraction)` uses `iron_base_absorption` × soak × tea multipliers and is eligible for Vitamin C synergy.
- **Cooking Fats & *Pol Kiri*:** Grated fresh coconut (`pol_grated_fresh`), fresh-squeezed coconut milk (`pol_kiri_fresh`, derived from whole coconut price with explicit extraction yield), and cooking oil (`coconut_oil`, `vegetable_oil`) are distinct items flagged with `is_splittable_fat: true`.
- **Discrete Units (MILP Rounding):** Items like whole eggs (`unit_step_g: 50`), half-limes (`unit_step_g: 17.5`), and Vitamin B12 tablets (`unit_step_g: 1`, `is_discrete_unit: true`) use integer step variables in HiGHS MILP so the plan never recommends `0.37 eggs`.
- **Organ Meat Cap:** Chicken liver (`chicken_liver`) is allowed in `Non-Veg` with a strict `max_daily_g: 25` cap plus the `max_retinol_mcg: 3000` UL.
- **Sodium & Saturated Fat & Fiber:** `fiber_g`, `sodium_mg`, and `saturated_fat_g` included on every food entry.

---

## 5. Mathematical Formulation (`src/engine/bioavailability.ts` & `optimizer.ts`)

### Solver Engine
- **HiGHS WASM (`highs`)** running 100% client-side in-browser.
- **Goal Programming Resilience:** Every nutrient lower/upper constraint includes a non-negative slack variable penalized at `50,000 LKR` per normalized target-unit shortfall (higher than any real food cost). Thus the solver **never crashes on infeasible toggles** (e.g., Female + Strict Veg + Tea ON); it returns the best achievable basket and emits structured `deficits[]` warnings.

### Linearized Vitamin C–Iron Synergy
Rather than bilinear multiplication (`x_iron × x_lime`), we introduce a continuous auxiliary variable `iron_vitc_bonus >= 0` subject to two linear upper bounds:
1. `iron_vitc_bonus <= 0.80 * sum_i(base_absorbed_non_heme_iron_i * x_i / 100)` (for foods with `vit_c_iron_boost_eligible: true`, capping Vit-C enhancement at `+80%` / `1.8×` total non-heme absorption)
2. `iron_vitc_bonus <= 0.016 * sum_j(effective_vit_c_mg_j * x_j / 100)` (for foods with `vit_c_iron_enhancer: true` — e.g., raw lime/*dehi*, raw greens sambola, tomato, chili, sour fruits — so ~50–60 mg enhancer Vit C unlocks up to ~0.8–0.96 mg bonus absorbed iron)

Total Daily Absorbed Iron = `sum_i(absorbed_iron_base_i * x_i / 100) + iron_vitc_bonus`.

---

## 6. Biochemistry-Aware Meal Splitter (`src/engine/meal_splitter.ts`)

Deterministically partitions the winning daily basket into **4 slots**: **Breakfast**, **Lunch**, **Dinner**, and **Snack / Tea-time**.

1. **Rule 1 — Vitamin C + Iron Co-Placement:** Identifies the main meal (Lunch or Dinner) with the highest non-heme iron content and co-places raw lime (*dehi*) and main-meal Vitamin C enhancers into that meal.
2. **Rule 2 — Dairy Calcium / Iron Separation (`dairy_calcium` only):** Places `dairy_calcium` foods (milk powder, curd, yogurt) into **Snack / Tea-time** (or Breakfast if Breakfast is low-iron), strictly separated from the iron-dominant Lunch/Dinner. Intrinsic dual Ca+Fe whole foods (sprats, *gotukola*, *murunga*) stay in Lunch/Dinner without triggering dairy separation.
3. **Rule 3 — Fat + Carotenoid Pairing (5–10 g fat/meal):** Distributes `is_splittable_fat` items (*pol*, *pol kiri*, cooking oil) across every meal containing `vit_a_carotenoid` foods so each carotenoid meal receives **≥ 5–10 g dietary fat** for micelle formation.
4. **Post-Split Display Audit (No Re-Solve Loop):** Computes per-meal totals. If any main meal's cross-food calcium alongside non-heme iron exceeds **300 mg**, computes a **display-only** post-split iron competition adjustment (`~0.75×` on competing non-heme iron in that meal) and renders a biochemistry audit note in the UI without looping back into the LP.

---

## 7. Decoupled Price-Checking Agent (`agent/`)

- **Structure:** `agent/price_agent.py`, `agent/unit_normalizer.py`, `agent/retailers/{cargills.py, keells.py, arpico.py}`, `.github/workflows/update_prices.yml`.
- **Schedule:** Twice weekly via GitHub Actions cron (`Mon` & `Thu` `02:00 UTC`) + manual `workflow_dispatch`.
- **Anti-Bot / Graceful Degradation:** Uses Playwright Chromium with Colombo reference location and polite pacing. Explicitly detects HTTP 403/429, Cloudflare/WAF challenges, or CAPTCHA screens and **never attempts to bypass them**—instead logs a warning, skips that retailer, and preserves the last-known-good price from `data/prices_latest.json` or falls back to curated CBSL/HARTI Colombo retail prices in `data/prices_seed.json`.
- **Price Entry Provenance:** Each item stores quotes for `cargills`, `keells`, `arpico`, and `seed`, each tagged with `status: "live" | "cached" | "seed_fallback"`, `raw_price_lkr`, `pack_label`, `lkr_per_100g_edible`, and `last_verified_at`.
- **Unit Weight Map (`unit_weights_g`):** Explicit gram weights for variable produce (`gotukola_bunch: 100`, `mukunuwenna_bunch: 100`, `coconut_nut_kernel: 350`, `lime_piece: 35`, `egg_piece: 50`, `banana_piece: 90`, etc.), combined with `edible_portion_ratio` and coconut milk extraction yield (`pol_kiri_fresh`: `1 nut -> 400 ml` medium milk).

---

## 8. UI Aesthetic & Layout Direction
- **Theme:** Pure AMOLED black (`#000000` canvas, `#0E0D14` cards, `#1D1B29` hairline borders, `#F4F4F8` primary text, `#8B8A9B` muted text).
- **Typography:** Clean geometric sans (`Inter`) + tabular monospace (`JetBrains Mono`) for LKR amounts, gram weights, and nutrient readouts.
- **Visual Semantics:** Side-by-side / layered **Raw Label vs. Effective Absorbed** nutrient bars (`#10B981` met, `#F59E0B` caution/margin, `#F43F5E` deficit/warning), clear B12 & Tea/Coffee educational callouts, interactive 4-meal card grid with biochemistry rule badges, and slide-over **Local *Pola* Price Override Drawer**.
