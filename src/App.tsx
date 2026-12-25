import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, ArrowUpRight, Github, RefreshCw } from 'lucide-react';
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
  isValidOverridePrice,
  loadPriceOverrides,
  savePriceOverride,
} from './storage/overrides';
import {
  DEFAULT_SETTINGS,
  loadSavedPresetState,
  savePresetState,
  type HorizonDays,
} from './storage/settings';
import { TopBar, type ThemeMode } from './components/TopBar';
import { ControlBar } from './components/ControlBar';
import { NutrientBarsCard } from './components/NutrientBarsCard';
import { MealPlanGrid } from './components/MealPlanGrid';
import { DailyBasketTable } from './components/DailyBasketTable';
import { PolaOverrideDrawer } from './components/PolaOverrideDrawer';

const GITHUB_URL = 'https://github.com/thebillybats1-glitch/NUTRO';

type LeftTab = 'meals' | 'ledger';

export function App() {
  const initialPreset = useMemo(() => loadSavedPresetState(), []);
  const [settings, setSettings] = useState<OptimizerSettings>(
    initialPreset.settings
  );
  const [horizonDays, setHorizonDays] = useState<HorizonDays>(
    initialPreset.horizonDays
  );
  const [leftTab, setLeftTab] = useState<LeftTab>('meals');
  const [solveNonce, setSolveNonce] = useState(0);
  const [overrides, setOverrides] = useState<Record<string, UserPriceOverride>>(
    {}
  );
  const [overridesLoaded, setOverridesLoaded] = useState(false);
  const [result, setResult] = useState<DailyOptimizationResult | null>(null);
  const [solveError, setSolveError] = useState<string | null>(null);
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

  const mealsTabRef = useRef<HTMLButtonElement | null>(null);
  const ledgerTabRef = useRef<HTMLButtonElement | null>(null);

  const allowedFoodIds = useMemo(
    () => new Set(foodsJson.foods.map((f) => f.id)),
    []
  );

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

  // Persist sanitized preset selections safely
  useEffect(() => {
    savePresetState(settings, horizonDays);
  }, [settings, horizonDays]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  // Hydrate persisted Local Pola Overrides from IndexedDB / LocalStorage with schema validation
  useEffect(() => {
    let active = true;
    loadPriceOverrides(allowedFoodIds)
      .then((loaded) => {
        if (active) {
          setOverrides(loaded);
          setOverridesLoaded(true);
        }
      })
      .catch(() => {
        if (active) {
          setOverrides({});
          setOverridesLoaded(true);
        }
      });
    return () => {
      active = false;
    };
  }, [allowedFoodIds]);

  const profile =
    profilesJson.profiles[settings.profileId] ??
    profilesJson.profiles[DEFAULT_SETTINGS.profileId];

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
    setSolveError(null);

    optimizeDailyMeals(foodsJson.foods, resolvedPrices, profile, settings)
      .then((res) => {
        if (cancelled) return;
        if (res.status === 'error') {
          setSolveError(
            res.errorMessage ||
              'Solver could not produce a valid plan for the current inputs.'
          );
        } else {
          setResult(res);
          setSolveError(null);
        }
        setIsSolving(false);
      })
      .catch((err) => {
        if (cancelled) return;
        console.error('HiGHS optimization failed:', err);
        setSolveError(
          err instanceof Error
            ? err.message
            : 'HiGHS WebAssembly solver failed to initialize.'
        );
        setIsSolving(false);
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
    if (!isValidOverridePrice(purchaseUnitPriceLkr)) return;
    const per100g = purchasePriceToPer100gEdible(purchaseUnitPriceLkr, food);
    if (!Number.isFinite(per100g) || per100g <= 0) return;

    const entry: UserPriceOverride = {
      food_id: food.id,
      purchase_unit_price_lkr: Number(purchaseUnitPriceLkr.toFixed(2)),
      lkr_per_100g_edible: per100g,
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

  const handleWorkbenchTabKeyDown = (
    event: React.KeyboardEvent<HTMLButtonElement>
  ) => {
    if (
      event.key === 'ArrowRight' ||
      event.key === 'ArrowLeft' ||
      event.key === 'Home' ||
      event.key === 'End'
    ) {
      event.preventDefault();
      let nextTab: LeftTab = leftTab;
      if (event.key === 'Home') nextTab = 'meals';
      else if (event.key === 'End') nextTab = 'ledger';
      else nextTab = leftTab === 'meals' ? 'ledger' : 'meals';
      setLeftTab(nextTab);
      if (nextTab === 'meals') {
        mealsTabRef.current?.focus();
      } else {
        ledgerTabRef.current?.focus();
      }
    }
  };

  const overrideCount = Object.keys(overrides).length;

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--fg)] transition-colors duration-150">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-[var(--bio-green)] focus:px-3 focus:py-2 focus:text-xs focus:font-semibold focus:text-[var(--on-green)] focus:shadow-lg"
      >
        Skip to main content
      </a>

      <TopBar
        theme={theme}
        isSolving={isSolving}
        solveTimeMs={result ? result.solveTimeMs : null}
        overrideCount={overrideCount}
        drawerOpen={drawerOpen}
        onToggleTheme={toggleTheme}
        onOpenPola={() => openDrawerForFood(null)}
      />

      <main
        id="main-content"
        className="mx-auto max-w-[1160px] px-4 sm:px-6 pt-4 pb-12 space-y-4"
      >
        <ControlBar
          settings={settings}
          horizonDays={horizonDays}
          isSolving={isSolving}
          onChange={setSettings}
          onHorizonChange={setHorizonDays}
          onReOptimize={handleReOptimize}
        />

        {solveError && (
          <div
            role="alert"
            className="rounded-xl border border-[var(--bio-crimson-border)] bg-[var(--bio-crimson-soft)] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="flex items-start gap-2.5 text-xs text-[var(--fg)]">
              <AlertTriangle
                aria-hidden="true"
                strokeWidth={1.5}
                className="h-4 w-4 text-[var(--bio-crimson)] shrink-0 mt-0.5"
              />
              <div>
                <p className="font-medium text-[var(--bio-crimson)]">
                  Optimization engine encountered an issue
                </p>
                <p className="text-[var(--muted)] mt-1">{solveError}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleReOptimize}
              disabled={isSolving}
              className="self-start sm:self-auto inline-flex h-8 items-center gap-2 rounded-lg border border-[var(--bio-crimson-border)] bg-[var(--surface)] px-3 text-xs font-medium text-[var(--bio-crimson)] hover:bg-[var(--bio-crimson)] hover:text-white transition-colors duration-150 cursor-pointer shrink-0 whitespace-nowrap"
            >
              <RefreshCw
                aria-hidden="true"
                strokeWidth={1.5}
                className={`h-4 w-4 ${isSolving ? 'animate-spin' : ''}`}
              />
              <span>Retry solver</span>
            </button>
          </div>
        )}

        {result && result.status !== 'error' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            {/* Left Column (~58%): Unified Meals / Grocery Ledger Card */}
            <section
              aria-label="Meal Plan and Grocery Ledger"
              className="lg:col-span-7 rounded-xl border border-[var(--line)] bg-[var(--surface)] overflow-hidden"
            >
              <div className="px-4 py-3 border-b border-[var(--line)] flex flex-wrap items-center justify-between gap-3">
                <div
                  role="tablist"
                  aria-label="Workbench view"
                  className="seg-track inline-flex items-center"
                >
                  <button
                    ref={mealsTabRef}
                    id="tab-meals"
                    type="button"
                    role="tab"
                    aria-selected={leftTab === 'meals'}
                    aria-controls="panel-meals"
                    tabIndex={leftTab === 'meals' ? 0 : -1}
                    onClick={() => setLeftTab('meals')}
                    onKeyDown={handleWorkbenchTabKeyDown}
                    className={`h-7 rounded-[6px] px-3 text-xs leading-4 transition-colors duration-150 cursor-pointer whitespace-nowrap ${
                      leftTab === 'meals'
                        ? 'seg-btn-active font-medium'
                        : 'border border-transparent font-normal text-[var(--muted)] hover:text-[var(--fg)]'
                    }`}
                  >
                    Meals
                  </button>
                  <button
                    ref={ledgerTabRef}
                    id="tab-ledger"
                    type="button"
                    role="tab"
                    aria-selected={leftTab === 'ledger'}
                    aria-controls="panel-ledger"
                    tabIndex={leftTab === 'ledger' ? 0 : -1}
                    onClick={() => setLeftTab('ledger')}
                    onKeyDown={handleWorkbenchTabKeyDown}
                    className={`h-7 rounded-[6px] px-3 text-xs leading-4 transition-colors duration-150 cursor-pointer whitespace-nowrap ${
                      leftTab === 'ledger'
                        ? 'seg-btn-active font-medium'
                        : 'border border-transparent font-normal text-[var(--muted)] hover:text-[var(--fg)]'
                    }`}
                  >
                    Grocery ledger
                    <span className="ml-2 font-mono text-xs tabular-nums text-[var(--subtle)]">
                      {result.items.length}
                    </span>
                  </button>
                </div>

                <span className="font-mono text-xs text-[var(--subtle)] whitespace-nowrap">
                  {leftTab === 'meals'
                    ? '4 daily slots · Chronological'
                    : `${pricesJson.location} · ${horizonDays === 1 ? 'Daily' : '7-day'}`}
                </span>
              </div>

              {leftTab === 'meals' && splitPlan && (
                <div
                  id="panel-meals"
                  role="tabpanel"
                  aria-labelledby="tab-meals"
                >
                  <MealPlanGrid split={splitPlan} />
                </div>
              )}

              {leftTab === 'ledger' && (
                <div
                  id="panel-ledger"
                  role="tabpanel"
                  aria-labelledby="tab-ledger"
                >
                  <DailyBasketTable
                    items={result.items}
                    totalCostLkr={result.totalCostLkr}
                    settings={settings}
                    horizonDays={horizonDays}
                    onEditPrice={(foodId) => openDrawerForFood(foodId)}
                  />
                </div>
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
        ) : !solveError ? (
          <div
            role="status"
            aria-live="polite"
            className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start"
          >
            <span className="sr-only">Initializing HiGHS WASM solver…</span>
            <div className="lg:col-span-7 rounded-xl border border-[var(--line)] bg-[var(--surface)] overflow-hidden">
              <div className="px-4 py-3 border-b border-[var(--line)] flex items-center justify-between">
                <div className="h-6 w-44 rounded-md bg-[var(--surface-soft)] animate-pulse" />
                <div className="h-4 w-36 rounded bg-[var(--surface-soft)] animate-pulse" />
              </div>
              <div className="p-4 space-y-4">
                <div className="h-24 rounded-lg bg-[var(--surface-soft)] animate-pulse" />
                <div className="h-28 rounded-lg bg-[var(--surface-soft)] animate-pulse" />
                <div className="h-24 rounded-lg bg-[var(--surface-soft)] animate-pulse" />
                <div className="h-20 rounded-lg bg-[var(--surface-soft)] animate-pulse" />
              </div>
            </div>
            <div className="lg:col-span-5 rounded-xl border border-[var(--line)] bg-[var(--surface)] overflow-hidden">
              <div className="grid grid-cols-2 divide-x divide-[var(--line)] border-b border-[var(--line)]">
                <div className="p-4 space-y-2">
                  <div className="h-3 w-20 rounded bg-[var(--surface-soft)] animate-pulse" />
                  <div className="h-8 w-28 rounded bg-[var(--surface-soft)] animate-pulse" />
                </div>
                <div className="p-4 space-y-2">
                  <div className="h-3 w-20 rounded bg-[var(--surface-soft)] animate-pulse" />
                  <div className="h-8 w-28 rounded bg-[var(--surface-soft)] animate-pulse" />
                </div>
              </div>
              <div className="p-4 space-y-3">
                <div className="h-4 w-36 rounded bg-[var(--surface-soft)] animate-pulse" />
                <div className="h-7 rounded bg-[var(--surface-soft)] animate-pulse" />
                <div className="h-7 rounded bg-[var(--surface-soft)] animate-pulse" />
                <div className="h-7 rounded bg-[var(--surface-soft)] animate-pulse" />
                <div className="h-7 rounded bg-[var(--surface-soft)] animate-pulse" />
                <div className="h-7 rounded bg-[var(--surface-soft)] animate-pulse" />
              </div>
            </div>
          </div>
        ) : null}

        <footer className="pt-4 border-t border-[var(--line)] flex flex-col sm:flex-row sm:items-center justify-between gap-2 font-mono text-xs text-[var(--subtle)]">
          <span>
            NUTRO LK · SL MoH BMI 21.0 · {foodsJson.foods.length} SL foods · HiGHS WASM
          </span>
          <a
            href={GITHUB_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 text-[var(--muted)] hover:text-[var(--fg)] transition-colors duration-150 whitespace-nowrap"
          >
            <Github aria-hidden="true" strokeWidth={1.5} className="h-4 w-4" />
            <span>thebillybats1-glitch/NUTRO</span>
            <ArrowUpRight aria-hidden="true" strokeWidth={1.5} className="h-4 w-4" />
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
