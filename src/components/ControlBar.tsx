import { useState } from 'react';
import { ChevronDown, RefreshCw, SlidersHorizontal } from 'lucide-react';
import type {
  DietMode,
  GreensPrepMode,
  OptimizerSettings,
  PlateMode,
  ProfileId,
  RetailerSelection,
} from '../types/nutrition';

export type HorizonDays = 1 | 7;

export interface ControlBarProps {
  settings: OptimizerSettings;
  horizonDays: HorizonDays;
  isSolving: boolean;
  onChange: (next: OptimizerSettings) => void;
  onHorizonChange: (days: HorizonDays) => void;
  onReOptimize: () => void;
}

type IronBioPreset = 'standard' | 'soaked' | 'tea';

export function ControlBar({
  settings,
  horizonDays,
  isSolving,
  onChange,
  onHorizonChange,
  onReOptimize,
}: ControlBarProps) {
  const [optionsOpen, setOptionsOpen] = useState(false);

  const update = <K extends keyof OptimizerSettings>(
    key: K,
    value: OptimizerSettings[K]
  ) => onChange({ ...settings, [key]: value });

  const activeIronPreset: IronBioPreset = settings.teaCoffeeWithMeals
    ? 'tea'
    : settings.soakedPulses
      ? 'soaked'
      : 'standard';

  const applyIronPreset = (preset: IronBioPreset) => {
    if (preset === 'standard') {
      onChange({
        ...settings,
        soakedPulses: false,
        teaCoffeeWithMeals: false,
      });
    } else if (preset === 'soaked') {
      onChange({
        ...settings,
        soakedPulses: true,
        teaCoffeeWithMeals: false,
      });
    } else {
      onChange({
        ...settings,
        soakedPulses: false,
        teaCoffeeWithMeals: true,
      });
    }
  };

  const activeAdvancedCount =
    (settings.retailer !== 'best_mix' ? 1 : 0) +
    (settings.greensPrep !== 'raw_sambola' ? 1 : 0) +
    (settings.plateMode !== 'realistic' ? 1 : 0) +
    (settings.dietMode === 'strict_veg' && settings.includeDairyInStrictVeg
      ? 1
      : 0);

  return (
    <section
      aria-label="Optimization Controls"
      className="rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3 py-2.5 sm:px-3.5 sm:py-2.5"
    >
      {/* Primary Single-Row Inline Controls */}
      <div className="flex flex-wrap items-end justify-between gap-x-2.5 gap-y-2">
        {/* 1. Profile */}
        <div className="min-w-0">
          <div
            title="SL MoH BMI 21.0"
            className="mb-1 font-mono text-[10px] font-medium uppercase leading-none tracking-wider text-[var(--subtle)]"
          >
            Profile
          </div>
          <div
            role="group"
            aria-label="Demographic Profile (SL MoH BMI 21.0)"
            className="seg-track inline-flex items-center"
          >
            {(
              [
                {
                  id: 'lk_male_avg',
                  label: 'Male',
                  title: 'SL MoH BMI 21.0 — Male (2100–2300 kcal · 1.4 mg Fe)',
                },
                {
                  id: 'lk_female_avg',
                  label: 'Female',
                  title: 'SL MoH BMI 21.0 — Female (1750–1950 kcal · 2.9 mg Fe)',
                },
              ] as Array<{ id: ProfileId; label: string; title: string }>
            ).map((opt) => {
              const active = settings.profileId === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  title={opt.title}
                  aria-pressed={active}
                  onClick={() => update('profileId', opt.id)}
                  className={`cursor-pointer rounded-md px-2 py-1 text-xs font-medium leading-4 transition whitespace-nowrap ${
                    active
                      ? 'seg-btn-active font-semibold'
                      : 'border border-transparent text-[var(--muted)] hover:text-[var(--fg)]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* 2. Diet */}
        <div className="min-w-0">
          <div className="mb-1 font-mono text-[10px] font-medium uppercase leading-none tracking-wider text-[var(--subtle)]">
            Diet
          </div>
          <div
            role="group"
            aria-label="Diet Regime"
            className="seg-track inline-flex items-center"
          >
            {(
              [
                {
                  id: 'non_veg',
                  label: 'Realistic SL',
                  title: 'Realistic Sri Lankan omnivore basket (Fish · Meat · Rice & Dhal)',
                },
                {
                  id: 'strict_veg',
                  label: 'Vegetarian',
                  title: 'Plant-based vegetarian basket (with B12 support)',
                },
                {
                  id: 'egg_veg',
                  label: 'Egg-Veg',
                  title: 'Lacto-ovo vegetarian basket',
                },
              ] as Array<{ id: DietMode; label: string; title: string }>
            ).map((opt) => {
              const active = settings.dietMode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  title={opt.title}
                  aria-pressed={active}
                  onClick={() =>
                    onChange({
                      ...settings,
                      dietMode: opt.id,
                      plateMode:
                        opt.id === 'non_veg' ? 'realistic' : settings.plateMode,
                    })
                  }
                  className={`cursor-pointer rounded-md px-2 py-1 text-xs font-medium leading-4 transition whitespace-nowrap ${
                    active
                      ? 'seg-btn-active font-semibold'
                      : 'border border-transparent text-[var(--muted)] hover:text-[var(--fg)]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* 3. Iron Bio-Model */}
        <div className="min-w-0">
          <div className="mb-1 font-mono text-[10px] font-medium uppercase leading-none tracking-wider text-[var(--subtle)]">
            Iron Bio-Model
          </div>
          <div
            role="group"
            aria-label="Iron Bioavailability Model"
            className="seg-track inline-flex items-center"
          >
            {(
              [
                {
                  id: 'standard',
                  label: 'Standard',
                  title: 'Baseline phytate and non-heme absorption without mealtime tea',
                  activeAccent: '',
                },
                {
                  id: 'soaked',
                  label: 'Soaked ↑Fe',
                  title: 'Overnight soaked / sprouted pulses reduce phytate inhibition',
                  activeAccent: 'text-[var(--bio-green)]',
                },
                {
                  id: 'tea',
                  label: 'Tea 0.55×',
                  title: 'Ceylon tea / coffee polyphenols cut non-heme iron absorption to 0.55×',
                  activeAccent: 'text-[var(--bio-amber)]',
                },
              ] as Array<{
                id: IronBioPreset;
                label: string;
                title: string;
                activeAccent: string;
              }>
            ).map((opt) => {
              const active = activeIronPreset === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  title={opt.title}
                  aria-pressed={active}
                  onClick={() => applyIronPreset(opt.id)}
                  className={`cursor-pointer rounded-md px-2 py-1 text-xs font-medium leading-4 transition whitespace-nowrap ${
                    active
                      ? `seg-btn-active font-semibold ${opt.activeAccent}`
                      : 'border border-transparent text-[var(--muted)] hover:text-[var(--fg)]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* 4. Horizon */}
        <div className="min-w-0">
          <div className="mb-1 font-mono text-[10px] font-medium uppercase leading-none tracking-wider text-[var(--subtle)]">
            Horizon
          </div>
          <div
            role="group"
            aria-label="Planning Horizon"
            className="seg-track inline-flex items-center"
          >
            {(
              [
                { days: 1, label: 'Daily (1d)' },
                { days: 7, label: 'Weekly (7d)' },
              ] as Array<{ days: HorizonDays; label: string }>
            ).map((opt) => {
              const active = horizonDays === opt.days;
              return (
                <button
                  key={opt.days}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onHorizonChange(opt.days)}
                  className={`cursor-pointer rounded-md px-2 py-1 text-xs font-medium leading-4 transition whitespace-nowrap ${
                    active
                      ? 'seg-btn-active font-semibold'
                      : 'border border-transparent text-[var(--muted)] hover:text-[var(--fg)]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* 5. Right-Aligned Actions */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setOptionsOpen((prev) => !prev)}
            aria-expanded={optionsOpen}
            aria-controls="control-bar-advanced-options"
            className={`inline-flex cursor-pointer items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition whitespace-nowrap ${
              optionsOpen || activeAdvancedCount > 0
                ? 'border-[var(--line-strong)] bg-[var(--surface-soft)] text-[var(--fg)]'
                : 'border-[var(--line)] bg-[var(--surface)] text-[var(--muted)] hover:border-[var(--line-strong)] hover:text-[var(--fg)]'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" />
            <span>Options</span>
            {activeAdvancedCount > 0 && (
              <span className="pill-bio-indigo inline-flex items-center justify-center rounded-full px-1.5 py-0.5 font-mono text-[10px] font-semibold leading-none tabular-nums">
                {activeAdvancedCount}
              </span>
            )}
            <ChevronDown
              className={`h-3 w-3 shrink-0 transition-transform ${
                optionsOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          <button
            type="button"
            onClick={onReOptimize}
            disabled={isSolving}
            className="btn-bio-primary inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap disabled:cursor-wait disabled:opacity-65"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 shrink-0 ${isSolving ? 'animate-spin' : ''}`}
            />
            <span>Re-Optimize</span>
          </button>
        </div>
      </div>

      {/* Collapsible Advanced Options Sub-Strip */}
      {optionsOpen && (
        <div
          id="control-bar-advanced-options"
          className="mt-2.5 flex flex-wrap items-end gap-x-4 gap-y-2 border-t border-[var(--line)] pt-2.5"
        >
          {/* Retailer */}
          <div className="min-w-0">
            <div className="mb-1 font-mono text-[10px] font-medium uppercase leading-none tracking-wider text-[var(--subtle)]">
              Retailer
            </div>
            <div
              role="group"
              aria-label="Retailer Source"
              className="seg-track inline-flex items-center"
            >
              {(
                [
                  { id: 'best_mix', label: 'Best Mix' },
                  { id: 'cargills', label: 'Cargills' },
                  { id: 'keells', label: 'Keells' },
                  { id: 'arpico', label: 'Arpico' },
                ] as Array<{ id: RetailerSelection; label: string }>
              ).map((r) => {
                const active = settings.retailer === r.id;
                return (
                  <button
                    key={r.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => update('retailer', r.id)}
                    className={`cursor-pointer rounded-md px-2 py-1 text-xs font-medium leading-4 transition whitespace-nowrap ${
                      active
                        ? 'seg-btn-active font-semibold'
                        : 'border border-transparent text-[var(--muted)] hover:text-[var(--fg)]'
                    }`}
                  >
                    {r.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Greens Prep */}
          <div className="min-w-0">
            <div className="mb-1 font-mono text-[10px] font-medium uppercase leading-none tracking-wider text-[var(--subtle)]">
              Greens Prep
            </div>
            <div
              role="group"
              aria-label="Leafy Greens Preparation"
              className="seg-track inline-flex items-center"
            >
              {(
                [
                  {
                    id: 'raw_sambola',
                    label: 'Raw Sambola',
                    title: '100% Vitamin C retention on raw-capable greens',
                  },
                  {
                    id: 'cooked_mallung',
                    label: 'Cooked Mallung',
                    title: '50% Vitamin C retention after heat cooking',
                  },
                ] as Array<{ id: GreensPrepMode; label: string; title: string }>
              ).map((g) => {
                const active = settings.greensPrep === g.id;
                return (
                  <button
                    key={g.id}
                    type="button"
                    title={g.title}
                    aria-pressed={active}
                    onClick={() => update('greensPrep', g.id)}
                    className={`cursor-pointer rounded-md px-2 py-1 text-xs font-medium leading-4 transition whitespace-nowrap ${
                      active
                        ? 'seg-btn-active font-semibold'
                        : 'border border-transparent text-[var(--muted)] hover:text-[var(--fg)]'
                    }`}
                  >
                    {g.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Plate Mode */}
          <div className="min-w-0">
            <div className="mb-1 font-mono text-[10px] font-medium uppercase leading-none tracking-wider text-[var(--subtle)]">
              Plate
            </div>
            <div
              role="group"
              aria-label="Solver Plate Mode"
              className="seg-track inline-flex items-center"
            >
              {(
                [
                  {
                    id: 'realistic',
                    label: 'Realistic',
                    title: 'Enforces Sri Lankan rice + dhal + vegetable plate realism',
                  },
                  {
                    id: 'strict_cheapest',
                    label: 'Strict Min',
                    title: 'Pure mathematical minimum cost without culinary floors',
                  },
                ] as Array<{ id: PlateMode; label: string; title: string }>
              ).map((p) => {
                const active = settings.plateMode === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    title={p.title}
                    aria-pressed={active}
                    onClick={() => update('plateMode', p.id)}
                    className={`cursor-pointer rounded-md px-2 py-1 text-xs font-medium leading-4 transition whitespace-nowrap ${
                      active
                        ? 'seg-btn-active font-semibold'
                        : 'border border-transparent text-[var(--muted)] hover:text-[var(--fg)]'
                    }`}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Dairy in Veg */}
          <div className="min-w-0">
            <div className="mb-1 font-mono text-[10px] font-medium uppercase leading-none tracking-wider text-[var(--subtle)]">
              Dairy in Veg
            </div>
            <button
              type="button"
              aria-pressed={settings.includeDairyInStrictVeg}
              title="Include milk/curd when Vegetarian diet is selected"
              onClick={() =>
                update(
                  'includeDairyInStrictVeg',
                  !settings.includeDairyInStrictVeg
                )
              }
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium leading-4 transition whitespace-nowrap ${
                settings.includeDairyInStrictVeg
                  ? 'pill-bio-green font-semibold'
                  : 'border-[var(--line)] bg-[var(--surface-soft)] text-[var(--muted)] hover:text-[var(--fg)]'
              }`}
            >
              <span>
                {settings.includeDairyInStrictVeg ? 'Included' : 'Plant-Only'}
              </span>
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
