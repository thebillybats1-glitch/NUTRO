import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, Github } from 'lucide-react';
import foodsJson from './data_bridge/foods';
import profilesJson from './data_bridge/profiles';
import pricesJson from './data_bridge/prices';
import type {
  DailyOptimizationResult,
  FoodItem,
  OptimizerSettings,
  UserPriceOverride,
} from './types/nutrition';
import {
  purchasePriceToPer100gEdible,
  resolveAllPrices,
} from './engine/price_resolver';
import { optimizeDailyMeals } from './engine/optimizer';
import { splitDailyBasketIntoMeals } from './engine/meal_splitter';
import {
  clearAllPriceOverrides,
  deletePriceOverride,
  loadPriceOverrides,
  savePriceOverride,
} from './storage/overrides';
import { TopBar, type ThemeMode } from './components/TopBar';
import { ControlBar, type HorizonDays } from './components/ControlBar';
import { NutrientBarsCard } from './components/NutrientBarsCard';
import { MealPlanGrid } from './components/MealPlanGrid';
import { DailyBasketTable } from './components/DailyBasketTable';
import { PolaOverrideDrawer } from './components/PolaOverrideDrawer';

const GITHUB_URL = 'https://github.com/thebillybats1-glitch/NUTRO';

const DEFAULT_SETTINGS: OptimizerSettings = {
  profileId: 'lk_male_avg',
  dietMode: 'non_veg',
  includeDairyInStrictVeg: false,
  soakedPulses: false,
  teaCoffeeWithMeals: false,
  greensPrep: 'raw_sambola',
  plateMode: 'realistic',
  retailer: 'best_mix',
};

type LeftTab = 'meals' | 'ledger';

export function App() {
  const [settings, setSettings] = useState<OptimizerSettings>(DEFAULT_SETTINGS);
  const [horizonDays, setHorizonDays] = useState<HorizonDays>(1);
  const [leftTab, setLeftTab] = useState<LeftTab>('meals');
  const [solveNonce, setSolveNonce] = useState(0);
  const [overrides, setOverrides] = useState<Record<string, UserPriceOverride>>(
    {}
  );
  const [overridesLoaded, setOverridesLoaded] = useState(false);
  const [result, setResult] = useState<DailyOptimizationResult | null>(null);
  const [isSolving, setIsSolving] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [focusFoodId, setFocusFoodId] = useState<string | null>(null);
  const [theme, setTheme] = useState<ThemeMode>(() => {
    try {
      const saved = localStorage.getItem('nutro_theme');
      if (saved === 'dark' || saved === 'light') {
        return saved;
      }
    } catch {
      // ignore storage errors
    }
    return 'light';
  });

  // Sync light/dark theme attribute + meta theme-color
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem('nutro_theme', theme);
    } catch {
      // ignore storage errors
    }
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', theme === 'dark' ? '#0F1110' : '#F7F6F2');
    }
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  // Hydrate persisted Local Pola Overrides from IndexedDB / LocalStorage
  useEffect(() => {
    let active = true;
    loadPriceOverrides().then((loaded) => {
      if (active) {
        setOverrides(loaded);
        setOverridesLoaded(true);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const profile = profilesJson.profiles[settings.profileId];

  const resolvedPrices = useMemo(
    () =>
      resolveAllPrices(
        foodsJson.foods,
        pricesJson,
        settings.retailer,
        overrides
      ),
    [settings.retailer, overrides]
  );

  // Solve LP/MILP via client-side HiGHS WASM whenever inputs change or user clicks Re-Optimize
  useEffect(() => {
    if (!overridesLoaded) return;
    let cancelled = false;
    setIsSolving(true);

    optimizeDailyMeals(foodsJson.foods, resolvedPrices, profile, settings)
      .then((res) => {
        if (!cancelled) {
          setResult(res);
          setIsSolving(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          console.error('HiGHS optimization failed:', err);
          setIsSolving(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [overridesLoaded, resolvedPrices, profile, settings, solveNonce]);

  const splitPlan = useMemo(() => {
    if (!result || result.status === 'error') return null;
    return splitDailyBasketIntoMeals(result);
  }, [result]);

  const handleSaveOverride = async (
    food: FoodItem,
    purchaseUnitPriceLkr: number
  ) => {
    const entry: UserPriceOverride = {
      food_id: food.id,
      purchase_unit_price_lkr: purchaseUnitPriceLkr,
      lkr_per_100g_edible: purchasePriceToPer100gEdible(
        purchaseUnitPriceLkr,
        food
      ),
      updated_at: new Date().toISOString(),
    };
    setOverrides((prev) => ({ ...prev, [food.id]: entry }));
    await savePriceOverride(entry);
  };

  const handleRemoveOverride = async (foodId: string) => {
    setOverrides((prev) => {
      const next = { ...prev };
      delete next[foodId];
      return next;
    });
    await deletePriceOverride(foodId);
  };

  const handleResetAllOverrides = async () => {
    setOverrides({});
    await clearAllPriceOverrides();
  };

  const openDrawerForFood = (foodId: string | null) => {
    setFocusFoodId(foodId);
    setDrawerOpen(true);
  };

  const handleReOptimize = useCallback(() => {
    setSolveNonce((n) => n + 1);
  }, []);

  const overrideCount = Object.keys(overrides).length;

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--fg)] transition-colors duration-150">
      <TopBar
        theme={theme}
        isSolving={isSolving}
        solveTimeMs={result ? result.solveTimeMs : null}
        overrideCount={overrideCount}
        onToggleTheme={toggleTheme}
        onOpenPola={() => openDrawerForFood(null)}
      />

      <main className="mx-auto max-w-[1080px] px-4 sm:px-6 pt-3 pb-10 space-y-4">
        <ControlBar
          settings={settings}
          horizonDays={horizonDays}
          isSolving={isSolving}
          onChange={setSettings}
          onHorizonChange={setHorizonDays}
          onReOptimize={handleReOptimize}
        />

        {result && result.status !== 'error' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            {/* Left Column (~58%): Unified Meals / Grocery Ledger Card */}
            <section
              aria-label="Meal Plan and Grocery Ledger"
              className="lg:col-span-7 rounded-xl border border-[var(--line)] bg-[var(--surface)] overflow-hidden"
            >
              <div className="px-4 py-2.5 border-b border-[var(--line)] flex flex-wrap items-center justify-between gap-2">
                <div
                  role="tablist"
                  aria-label="Workbench view"
                  className="seg-track inline-flex items-center gap-0.5"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={leftTab === 'meals'}
                    onClick={() => setLeftTab('meals')}
                    className={`rounded-md px-3 py-1 text-xs font-medium transition cursor-pointer whitespace-nowrap ${
                      leftTab === 'meals'
                        ? 'seg-btn-active font-semibold'
                        : 'text-[var(--muted)] hover:text-[var(--fg)]'
                    }`}
                  >
                    Meals
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={leftTab === 'ledger'}
                    onClick={() => setLeftTab('ledger')}
                    className={`rounded-md px-3 py-1 text-xs font-medium transition cursor-pointer whitespace-nowrap ${
                      leftTab === 'ledger'
                        ? 'seg-btn-active font-semibold'
                        : 'text-[var(--muted)] hover:text-[var(--fg)]'
                    }`}
                  >
                    Grocery Ledger
                    <span className="ml-1.5 font-mono text-[10px] text-[var(--subtle)]">
                      {result.items.length}
                    </span>
                  </button>
                </div>

                <span className="font-mono text-[11px] text-[var(--subtle)] whitespace-nowrap">
                  {leftTab === 'meals'
                    ? '4 Daily Slots · Chronological'
                    : `${pricesJson.location} · ${horizonDays === 1 ? 'Daily (1d)' : 'Weekly (7d)'}`}
                </span>
              </div>

              {leftTab === 'meals' && splitPlan && (
                <MealPlanGrid split={splitPlan} />
              )}

              {leftTab === 'ledger' && (
                <DailyBasketTable
                  items={result.items}
                  totalCostLkr={result.totalCostLkr}
                  settings={settings}
                  horizonDays={horizonDays}
                  onEditPrice={(foodId) => openDrawerForFood(foodId)}
                />
              )}
            </section>

            {/* Right Column (~42%): Absorbed Assay, Cost KPIs & Biochemistry Notes */}
            <aside
              aria-label="Bioavailability Assay and Cost Summary"
              className="lg:col-span-5"
            >
              <NutrientBarsCard
                result={result}
                profile={profile}
                settings={settings}
                horizonDays={horizonDays}
                isSolving={isSolving}
                onOpenPolaForFood={(foodId) => openDrawerForFood(foodId)}
              />
            </aside>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-7 rounded-xl border border-[var(--line)] bg-[var(--surface)] p-6 space-y-3 animate-pulse">
              <div className="h-4 w-40 rounded bg-[var(--surface-soft)]" />
              <div className="h-20 rounded bg-[var(--surface-soft)]" />
              <div className="h-20 rounded bg-[var(--surface-soft)]" />
            </div>
            <div className="lg:col-span-5 rounded-xl border border-[var(--line)] bg-[var(--surface)] p-6 space-y-3 animate-pulse">
              <div className="h-12 rounded bg-[var(--surface-soft)]" />
              <div className="h-32 rounded bg-[var(--surface-soft)]" />
            </div>
          </div>
        )}

        <footer className="pt-2 border-t border-[var(--line)] flex flex-col sm:flex-row sm:items-center justify-between gap-2 font-mono text-[11px] text-[var(--subtle)]">
          <span>
            NUTRO LK · SL MoH South Asian BMI 21.0 · {foodsJson.foods.length} SL Foods · HiGHS WASM
          </span>
          <a
            href={GITHUB_URL}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 text-[var(--muted)] hover:text-[var(--bio-green)] transition whitespace-nowrap"
          >
            <Github className="h-3.5 w-3.5" />
            <span>thebillybats1-glitch/NUTRO</span>
            <ArrowUpRight className="h-3 w-3" />
          </a>
        </footer>
      </main>

      <PolaOverrideDrawer
        isOpen={drawerOpen}
        focusFoodId={focusFoodId}
        foods={foodsJson.foods}
        pricesDataset={pricesJson}
        resolvedPrices={resolvedPrices}
        overrides={overrides}
        onSaveOverride={handleSaveOverride}
        onRemoveOverride={handleRemoveOverride}
        onResetAll={handleResetAllOverrides}
        onClose={() => setDrawerOpen(false)}
      />
    </div>
  );
}

export default App;
