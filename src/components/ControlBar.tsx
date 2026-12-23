import {
  Coffee,
  Flame,
  Leaf,
  Scale,
  Sparkles,
  Store,
  User,
} from 'lucide-react';
import type {
  DietMode,
  GreensPrepMode,
  OptimizerSettings,
  PlateMode,
  ProfileId,
  RetailerSelection,
} from '../types/nutrition';

interface ControlBarProps {
  settings: OptimizerSettings;
  onChange: (next: OptimizerSettings) => void;
}

export function ControlBar({ settings, onChange }: ControlBarProps) {
  const update = <K extends keyof OptimizerSettings>(
    key: K,
    value: OptimizerSettings[K]
  ) => onChange({ ...settings, [key]: value });

  return (
    <div
      aria-label="Optimization Controls"
      className="lab-card rounded-2xl p-4 sm:p-5 space-y-4"
    >
      {/* Row 1: Demographic, Diet Regime, Plate Mode */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Demographic Preset */}
        <div className="lg:col-span-4 space-y-2">
          <div className="flex items-center gap-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--accent-text)]">
            <User className="h-3 w-3" />
            <span>SL MoH Baseline · BMI 21.0</span>
          </div>
          <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-black p-1 border border-[var(--line)]">
            {(
              [
                {
                  id: 'lk_male_avg',
                  label: 'SL Male',
                  meta: '2100–2300 kcal · 1.4mg Fe',
                },
                {
                  id: 'lk_female_avg',
                  label: 'SL Female',
                  meta: '1750–1950 kcal · 2.9mg Fe',
                },
              ] as Array<{ id: ProfileId; label: string; meta: string }>
            ).map((opt) => {
              const active = settings.profileId === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => update('profileId', opt.id)}
                  className={`rounded-lg px-2.5 py-2 text-left transition cursor-pointer ${
                    active
                      ? 'btn-accent'
                      : 'text-[var(--fg-muted)] hover:text-[var(--fg)] hover:bg-white/[0.03]'
                  }`}
                >
                  <div className="font-display text-xs font-bold tracking-tight">
                    {opt.label}
                  </div>
                  <div
                    className={`text-[10px] font-mono tabular-nums mt-0.5 truncate ${
                      active ? 'opacity-85' : 'text-[var(--fg-subtle)]'
                    }`}
                  >
                    {opt.meta}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* 3-Way Diet Toggle */}
        <div className="lg:col-span-5 space-y-2">
          <div className="flex items-center justify-between font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--accent-text)]">
            <span className="flex items-center gap-1.5">
              <Leaf className="h-3 w-3" />
              <span>Diet Regime</span>
            </span>
            {settings.dietMode === 'strict_veg' && (
              <button
                type="button"
                onClick={() =>
                  update(
                    'includeDairyInStrictVeg',
                    !settings.includeDairyInStrictVeg
                  )
                }
                className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] font-medium tracking-normal normal-case transition cursor-pointer ${
                  settings.includeDairyInStrictVeg
                    ? 'pill-accent-soft'
                    : 'border border-[var(--line-strong)] bg-black text-[var(--fg-muted)] hover:text-[var(--fg)]'
                }`}
              >
                Dairy:{' '}
                {settings.includeDairyInStrictVeg ? 'Included' : 'Off (Plant-Only)'}
              </button>
            )}
          </div>
          <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-black p-1 border border-[var(--line)]">
            {(
              [
                { id: 'non_veg', label: 'Non-Veg', meta: 'Fish · Meat · Egg' },
                { id: 'egg_veg', label: 'Egg-Veg', meta: 'Lacto-Ovo' },
                { id: 'strict_veg', label: 'Strict Veg', meta: 'Plant + B12' },
              ] as Array<{ id: DietMode; label: string; meta: string }>
            ).map((opt) => {
              const active = settings.dietMode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => update('dietMode', opt.id)}
                  className={`rounded-lg px-2.5 py-2 text-left transition cursor-pointer ${
                    active
                      ? 'btn-accent'
                      : 'text-[var(--fg-muted)] hover:text-[var(--fg)] hover:bg-white/[0.03]'
                  }`}
                >
                  <div className="font-display text-xs font-bold tracking-tight">
                    {opt.label}
                  </div>
                  <div
                    className={`text-[10px] font-mono mt-0.5 truncate ${
                      active ? 'opacity-85' : 'text-[var(--fg-subtle)]'
                    }`}
                  >
                    {opt.meta}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Plate Realism Mode */}
        <div className="lg:col-span-3 space-y-2">
          <div className="flex items-center gap-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--accent-text)]">
            <Scale className="h-3 w-3" />
            <span>Solver Plate Mode</span>
          </div>
          <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-black p-1 border border-[var(--line)]">
            {(
              [
                { id: 'realistic', label: 'Realistic SL', meta: 'Rice + Dhal' },
                { id: 'strict_cheapest', label: 'Strict Min', meta: 'Math-Pure' },
              ] as Array<{ id: PlateMode; label: string; meta: string }>
            ).map((opt) => {
              const active = settings.plateMode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => update('plateMode', opt.id)}
                  className={`rounded-lg px-2 py-2 text-left transition cursor-pointer ${
                    active
                      ? 'btn-accent'
                      : 'text-[var(--fg-muted)] hover:text-[var(--fg)] hover:bg-white/[0.03]'
                  }`}
                >
                  <div className="font-display text-xs font-bold tracking-tight">
                    {opt.label}
                  </div>
                  <div
                    className={`text-[10px] font-mono mt-0.5 truncate ${
                      active ? 'opacity-85' : 'text-[var(--fg-subtle)]'
                    }`}
                  >
                    {opt.meta}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Dashed analytical divider */}
      <div className="border-t border-dashed border-[var(--line)]" />

      {/* Row 2: Biochemistry Prep Modifiers + Retailer Source + Pola Drawer */}
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          {/* Soaked/Sprouted Pulses */}
          <button
            type="button"
            onClick={() => update('soakedPulses', !settings.soakedPulses)}
            aria-pressed={settings.soakedPulses}
            className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-medium transition cursor-pointer ${
              settings.soakedPulses
                ? 'pill-accent-soft'
                : 'border border-[var(--line)] bg-black text-[var(--fg-muted)] hover:border-[var(--line-strong)] hover:text-[var(--fg)]'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Soaked / Sprouted Pulses</span>
            <span className="font-mono text-[10px] opacity-85">
              {settings.soakedPulses ? 'ON · ↓Phytate' : 'OFF'}
            </span>
          </button>

          {/* Tea/Coffee with Meals */}
          <button
            type="button"
            onClick={() =>
              update('teaCoffeeWithMeals', !settings.teaCoffeeWithMeals)
            }
            aria-pressed={settings.teaCoffeeWithMeals}
            className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-medium transition cursor-pointer ${
              settings.teaCoffeeWithMeals
                ? 'border-amber-400/50 bg-amber-400/12 text-amber-300'
                : 'border-[var(--line)] bg-black text-[var(--fg-muted)] hover:border-[var(--line-strong)] hover:text-[var(--fg)]'
            }`}
          >
            <Coffee className="h-3.5 w-3.5" />
            <span>Tea / Coffee with Meals</span>
            <span className="font-mono text-[10px] opacity-85">
              {settings.teaCoffeeWithMeals ? 'ON · 0.55× Fe' : 'OFF'}
            </span>
          </button>

          {/* Raw vs Cooked Greens */}
          <button
            type="button"
            onClick={() =>
              update(
                'greensPrep',
                (settings.greensPrep === 'raw_sambola'
                  ? 'cooked_mallung'
                  : 'raw_sambola') as GreensPrepMode
              )
            }
            className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-medium transition cursor-pointer ${
              settings.greensPrep === 'raw_sambola'
                ? 'pill-accent-soft'
                : 'border-orange-400/45 bg-orange-400/10 text-orange-300'
            }`}
          >
            <Flame className="h-3.5 w-3.5" />
            <span>
              Greens:{' '}
              {settings.greensPrep === 'raw_sambola'
                ? 'Raw Sambola'
                : 'Cooked Mallung'}
            </span>
            <span className="font-mono text-[10px] opacity-85">
              {settings.greensPrep === 'raw_sambola' ? '100% C' : '50% C'}
            </span>
          </button>
        </div>

        {/* Right: Retailer Filter */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-full border border-[var(--line)] bg-black p-0.5">
            <span className="hidden sm:inline-flex items-center px-2 text-[var(--fg-subtle)]">
              <Store className="h-3 w-3" />
            </span>
            {(
              [
                { id: 'best_mix', label: 'Best Mix' },
                { id: 'cargills', label: 'Cargills' },
                { id: 'keells', label: 'Keells' },
                { id: 'arpico', label: 'Arpico' },
              ] as Array<{ id: RetailerSelection; label: string }>
            ).map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => update('retailer', r.id)}
                className={`rounded-full px-2.5 py-1 font-mono text-[11px] font-medium transition cursor-pointer ${
                  settings.retailer === r.id
                    ? 'btn-accent font-semibold'
                    : 'text-[var(--fg-muted)] hover:text-[var(--fg)]'
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
