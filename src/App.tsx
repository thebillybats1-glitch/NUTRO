import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, FlaskConical, Github, SlidersHorizontal } from 'lucide-react';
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
import { LabFrame } from './components/LabFrame';
import {
  FloatingDock,
  GITHUB_URL,
  INDICATOR_META,
  type IndicatorId,
} from './components/FloatingDock';
import { ControlBar } from './components/ControlBar';
import { HeroCostStrip } from './components/HeroCostStrip';
import { NutrientBarsCard } from './components/NutrientBarsCard';
import { MealPlanGrid } from './components/MealPlanGrid';
import { DailyBasketTable } from './components/DailyBasketTable';
import { PolaOverrideDrawer } from './components/PolaOverrideDrawer';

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

const INDICATOR_ORDER: IndicatorId[] = ['copper', 'sodium', 'phenol'];

function formatColomboTime(): string {
  try {
    return new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Colombo',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    }).format(new Date());
  } catch {
    return new Date().toTimeString().slice(0, 8);
  }
}

export function App() {
  const [settings, setSettings] = useState<OptimizerSettings>(DEFAULT_SETTINGS);
  const [overrides, setOverrides] = useState<Record<string, UserPriceOverride>>(
    {}
  );
  const [overridesLoaded, setOverridesLoaded] = useState(false);
  const [result, setResult] = useState<DailyOptimizationResult | null>(null);
  const [isSolving, setIsSolving] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [focusFoodId, setFocusFoodId] = useState<string | null>(null);
  const [activeSection, setActiveSection] = useState('bench');
  const [colomboTime, setColomboTime] = useState(formatColomboTime);
  const [indicator, setIndicator] = useState<IndicatorId>(() => {
    try {
      const saved = localStorage.getItem('nutro_indicator');
      if (saved === 'copper' || saved === 'sodium' || saved === 'phenol') {
        return saved;
      }
    } catch {
      // ignore
    }
    return 'copper';
  });

  // Sync indicator accent to <html data-indicator="..."> + localStorage
  useEffect(() => {
    document.documentElement.dataset.indicator = indicator;
    try {
      localStorage.setItem('nutro_indicator', indicator);
    } catch {
      // ignore
    }
  }, [indicator]);

  const cycleIndicator = useCallback(() => {
    setIndicator((prev) => {
      const idx = INDICATOR_ORDER.indexOf(prev);
      return INDICATOR_ORDER[(idx + 1) % INDICATOR_ORDER.length];
    });
  }, []);

  // Keyboard shortcut: Press P to cycle chemistry indicator (like reference portfolio)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (!e.metaKey && !e.ctrlKey && !e.altKey && e.key.toLowerCase() === 'p') {
        cycleIndicator();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [cycleIndicator]);

  // Live Colombo telemetry clock
  useEffect(() => {
    const id = window.setInterval(() => setColomboTime(formatColomboTime()), 1000);
    return () => window.clearInterval(id);
  }, []);

  // Track active frame for the floating dock
  useEffect(() => {
    const ids = ['bench', 'nutrients', 'meals', 'ledger'];
    const obs = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target.id) {
          setActiveSection(visible[0].target.id);
        }
      },
      { rootMargin: '-20% 0px -55% 0px', threshold: [0.1, 0.35] }
    );
    for (const id of ids) {
      const el = document.getElementById(id);
      if (el) obs.observe(el);
    }
    return () => obs.disconnect();
  }, [result !== null]);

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

  // Solve LP/MILP via client-side HiGHS WASM whenever inputs change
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
  }, [overridesLoaded, resolvedPrices, profile, settings]);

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

  const overrideCount = Object.keys(overrides).length;

  return (
    <div className="min-h-screen bg-dot-grid text-[var(--fg)] pb-28">
      <main className="mx-auto max-w-[1152px] px-4 sm:px-6 md:px-10 py-6 md:py-8 space-y-6 md:space-y-8">
        {/* FRAME 01: ANALYTICAL BENCH (Hero + Controls + KPI Strip) */}
        <LabFrame
          id="bench"
          frameNumber="01"
          label="Analytical Bench"
          metaRight={
            <a
              href={GITHUB_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 hover:text-[var(--accent-text)] transition"
            >
              <span>thebillybats1-glitch / NUTRO</span>
              <ArrowUpRight className="h-3 w-3" />
            </a>
          }
        >
          <div className="space-y-6">
            {/* Top Status & Live Colombo Telemetry Pills */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="pill-accent-soft inline-flex items-center gap-2 rounded-full px-3 py-1 font-mono text-xs">
                <span
                  className="h-2 w-2 rounded-full animate-pulse"
                  style={{ backgroundColor: 'var(--accent)' }}
                  aria-hidden="true"
                />
                <span>
                  {isSolving
                    ? 'HiGHS WASM Solving…'
                    : result?.deficits.length === 0
                      ? 'Bioavailability LP · Optimal'
                      : 'Bioavailability LP · Best-Effort'}
                </span>
              </div>

              <div className="inline-flex items-center gap-2 rounded-full border border-[var(--line)] bg-black/80 px-3.5 py-1 font-mono text-[11px] text-[var(--fg-muted)] tabular-nums">
                <FlaskConical className="h-3 w-3 text-[var(--accent-text)]" />
                <span>
                  Experimental · In Progress · {foodsJson.foods.length} SL Foods · Colombo, LK ·{' '}
                  <strong className="text-[var(--fg)]">{colomboTime}</strong>
                </span>
              </div>
            </div>

            {/* Hero Display Typography & Actions */}
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
              <div className="space-y-2.5 max-w-2xl">
                <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--accent-text)]">
                  SRI LANKAN BIOAVAILABILITY ENGINE · MOH SOUTH ASIAN BMI 21.0
                </p>
                <h1 className="font-display text-4xl sm:text-5xl md:text-[54px] font-bold tracking-tight leading-[1.03] text-[var(--fg)]">
                  NUTRO LK
                </h1>
                <p className="text-sm sm:text-base text-[var(--fg-muted)] leading-relaxed">
                  Client-side Mixed-Integer Linear Program optimizing minimum-cost
                  Sri Lankan daily meals in <span className="font-mono text-[var(--fg)]">LKR</span>{' '}
                  — modeling PDCAAS protein, phytate &amp; oxalate losses, tea
                  tannins, 12:1 β-carotene RAE, and Hallberg Vitamin C iron synergy.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => openDrawerForFood(null)}
                  className="btn-accent inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition cursor-pointer whitespace-nowrap"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  <span>
                    Local Pola Prices{overrideCount > 0 ? ` (${overrideCount})` : ''}
                  </span>
                </button>
                <a
                  href={GITHUB_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--line-strong)] bg-black/80 px-4 py-2.5 font-mono text-xs text-[var(--fg-muted)] hover:border-[var(--accent-border)] hover:text-[var(--accent-text)] transition whitespace-nowrap"
                >
                  <Github className="h-3.5 w-3.5" />
                  <span>GitHub</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>

            {/* 3-Column Portfolio-Style Analytical Specs Row */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-dashed border-[var(--line)]">
              <div>
                <div className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--fg-subtle)]">
                  STANDARD
                </div>
                <div className="font-mono text-xs text-[var(--fg)] mt-1">
                  SL MoH · South Asian BMI 18.5–22.9
                </div>
              </div>
              <div>
                <div className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--fg-subtle)]">
                  SOLVER ENGINE
                </div>
                <div className="font-mono text-xs text-[var(--fg)] mt-1">
                  HiGHS WASM · MILP + Goal Programming
                </div>
              </div>
              <div>
                <div className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--fg-subtle)]">
                  INDICATOR THEME
                </div>
                <div className="font-mono text-xs text-[var(--fg)] mt-1 flex items-center gap-2">
                  <span>Press</span>
                  <kbd className="kbd-cap">P</kbd>
                  <span className="text-[var(--accent-text)]">
                    {INDICATOR_META[indicator].symbol} · {INDICATOR_META[indicator].name}
                  </span>
                </div>
              </div>
            </div>

            {/* Interactive Controls + Daily Cost KPI Strip */}
            <ControlBar settings={settings} onChange={setSettings} />

            <HeroCostStrip
              result={result}
              profile={profile}
              settings={settings}
              isSolving={isSolving}
              onOpenPolaForFood={(foodId) => openDrawerForFood(foodId)}
            />
          </div>
        </LabFrame>

        {result && result.status !== 'error' && (
          <>
            {/* FRAME 02: BIOAVAILABILITY ASSAY */}
            <LabFrame
              id="nutrients"
              frameNumber="02"
              label="Bioavailability Assay"
              metaRight="PDCAAS · 12:1 β-Carotene · Hallberg Fe"
            >
              <NutrientBarsCard
                result={result}
                profile={profile}
                settings={settings}
              />
            </LabFrame>

            {/* FRAME 03: MEAL PROTOCOL */}
            {splitPlan && (
              <LabFrame
                id="meals"
                frameNumber="03"
                label="Meal Protocol"
                metaRight="Vit C + Fe · Dairy Separation · ≥5g Micelle Fat"
              >
                <MealPlanGrid split={splitPlan} />
              </LabFrame>
            )}

            {/* FRAME 04: GROCERY LEDGER */}
            <LabFrame
              id="ledger"
              frameNumber="04"
              label="Colombo Grocery Ledger"
              metaRight={`${pricesJson.location} · ${pricesJson.generated_at.slice(0, 10)}`}
            >
              <DailyBasketTable
                items={result.items}
                totalCostLkr={result.totalCostLkr}
                settings={settings}
                onEditPrice={(foodId) => openDrawerForFood(foodId)}
              />
            </LabFrame>
          </>
        )}

        {/* Minimalist Footer with GitHub Link */}
        <footer className="px-2 pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2 font-mono text-[11px] text-[var(--fg-subtle)]">
          <div>
            NUTRO LK · Experimental / In Progress · Retinol ≤3,000 mcg UL ·
            Client-side HiGHS WASM.
          </div>
          <a
            href={GITHUB_URL}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 text-[var(--fg-muted)] hover:text-[var(--accent-text)] transition"
          >
            <Github className="h-3 w-3" />
            <span>github.com/thebillybats1-glitch/NUTRO</span>
            <ArrowUpRight className="h-3 w-3" />
          </a>
        </footer>
      </main>

      <FloatingDock
        activeSection={activeSection}
        indicator={indicator}
        overrideCount={overrideCount}
        onCycleIndicator={cycleIndicator}
        onOpenPola={() => openDrawerForFood(null)}
      />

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
