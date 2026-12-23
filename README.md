# NUTRO LK — Sri Lankan Bioavailability-Aware Budget Meal Optimizer

**Live Production Site:** [https://nutro-lk.vercel.app](https://nutro-lk.vercel.app)

An offline-first web application that auto-generates the cheapest daily Sri Lankan meal plan (in **LKR**) meeting daily macro- and micronutrient targets for average healthy Sri Lankan men and women (Sri Lanka MoH / South Asian BMI 18.5–22.9, midpoint 21.0), explicitly accounting for **bioavailability, cooking losses, anti-nutrients, and meal-level absorption chemistry**.

See [SPEC.md](./SPEC.md) for the complete locked-in technical specification.

## Key Capabilities
- **100% Client-Side HiGHS WASM LP/MILP Solver (`src/engine/optimizer.ts`):**
  - Enforces PDCAAS digestible protein, heme vs. non-heme bioavailable iron + linearized Hallberg Vitamin C iron synergy (`iron_vitc_bonus`), phytate-adjusted zinc, oxalate-adjusted calcium, 12:1 β-carotene → RAE Vitamin A with a `≤ 3,000 mcg` preformed Retinol upper limit, post-cooking Vitamin C & B12 retention, `≥ 25 g` fiber, `≤ 2,300 mg` sodium, and `≥ 15 g/day` splittable cooking fat (*pol*, *pol kiri*, oils).
  - Integer MILP rounding for discrete items (whole eggs, half-limes, yoghurt cups, Vitamin B12 tablets) and Goal-Programming soft-slack resilience so extreme stress toggles never crash with infeasibility.
- **Biochemistry-Aware 4-Slot Meal Splitter (`src/engine/meal_splitter.ts`):**
  - Co-places raw lime (*dehi*) / Vitamin C enhancers with the primary non-heme iron main meal.
  - Separates `dairy_calcium` (milk powder, curd, yoghurt) into a dedicated **Snack / Tea-Time** slot away from Lunch & Dinner.
  - Pairs every carotenoid meal with `≥ 5–10 g` dietary fat for micelle absorption, plus a display-only cross-food calcium audit (>300 mg).
- **Local *Pola* Price Overrides (`src/storage/overrides.ts`):**
  - Override any of the 83 Sri Lankan food prices locally in IndexedDB/LocalStorage and re-solve in milliseconds. Overriding whole fresh coconut (*pol*) automatically updates derived fresh-squeezed *pol kiri* (1 nut → 400 ml).
- **Decoupled Colombo Price Agent (`agent/price_agent.py`):**
  - Twice-weekly GitHub Actions Playwright workflow (`.github/workflows/update_prices.yml`) for Cargills Online, Keells Super, and Arpico Supercentre with strict WAF/anti-bot respect and graceful fallback to cached quotes & CBSL/HARTI Colombo seed prices.

## Local Development

### Windows Quick Start
Double-click `start-local.bat`, or run in PowerShell from this folder (`npm.cmd` avoids Windows PowerShell's `npm.ps1` execution-policy block):
```powershell
npm.cmd install
npm.cmd run dev      # Starts on http://127.0.0.1:5173/
npm.cmd test         # Run Vitest bioavailability, HiGHS LP, and meal splitter tests
npm.cmd run build    # Type-check and build offline-first production bundle
```

### macOS / Linux / Git Bash
```bash
npm install
npm run dev          # Starts on http://127.0.0.1:5173/
npm test
npm run build
```

### Python Price Agent
```bash
python -m unittest agent/test_normalizer.py
python agent/price_agent.py --seed-only   # Rebuild prices_latest.json from CBSL/HARTI seed
python agent/price_agent.py --dry-run     # Run live scrape with cache/seed fallback without writing
```

## Vercel Hosting & GitHub Auto-Deploy
- **Live URL:** [https://nutro-lk.vercel.app](https://nutro-lk.vercel.app) (Vercel Web Analytics enabled, `application/wasm` MIME + immutable caching via `vercel.json`).
- **One-Click Redeploy (Windows):** Double-click `deploy-vercel.bat` or run `npx.cmd vercel deploy --prod --yes`.
- **Connect GitHub for Automatic Price-Cron Redeploys:**
  1. Create a new repository on GitHub (e.g. `https://github.com/thebillybats1-glitch/nutro-lk`).
  2. Push the local repo:
     ```powershell
     git remote add origin https://github.com/thebillybats1-glitch/nutro-lk.git
     git push -u origin main
     ```
  3. In Vercel Project Settings (`coldstart3/nutro-lk` → **Git**), connect `thebillybats1-glitch/nutro-lk`. Twice-weekly commits from `.github/workflows/update_prices.yml` will then automatically trigger verified production builds.
