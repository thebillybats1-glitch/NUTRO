import { useRef, useState } from 'react';
import { ChevronDown, RefreshCw, SlidersHorizontal } from 'lucide-react';
import type {
  DietMode,
  GreensPrepMode,
  OptimizerSettings,
  PlateMode,
  ProfileId,
  RetailerSelection,
} from '../types/nutrition';
import type { HorizonDays } from '../storage/settings';

export type { HorizonDays };

export interface ControlBarProps {
  settings: OptimizerSettings;
  horizonDays: HorizonDays;
  isSolving: boolean;
  onChange: (next: OptimizerSettings) => void;
  onHorizonChange: (days: HorizonDays) => void;
  onReOptimize: () => void;
}

type IronBioPreset = 'standard' | 'soaked' | 'tea';

interface SegmentOption<T extends string | number> {
  id: T;
  label: string;
  title?: string;
  activeAccent?: string;
}

function SegmentedTablist<T extends string | number>({
  ariaLabel,
  options,
  value,
  onSelect,
}: {
  ariaLabel: string;
  options: Array<SegmentOption<T>>;
  value: T;
  onSelect: (next: T) => void;
}) {
  const buttonRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const handleKeyDown = (
    event: React.KeyboardEvent<HTMLButtonElement>,
    index: number
  ) => {
    let nextIndex = -1;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      nextIndex = (index + 1) % options.length;
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      nextIndex = (index - 1 + options.length) % options.length;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = options.length - 1;
    }

    if (nextIndex !== -1) {
      event.preventDefault();
      onSelect(options[nextIndex].id);
      buttonRefs.current[nextIndex]?.focus();
    }
  };

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className="seg-track inline-flex max-w-full items-center"
    >
      {options.map((opt, idx) => {
        const active = value === opt.id;
        return (
          <button
            key={String(opt.id)}
            ref={(el) => {
              buttonRefs.current[idx] = el;
            }}
            type="button"
            role="tab"
            title={opt.title}
            aria-selected={active}
            tabIndex={active ? 0 : -1}
            onClick={() => onSelect(opt.id)}
            onKeyDown={(e) => handleKeyDown(e, idx)}
            className={`cursor-pointer rounded-md px-2 py-1 text-xs font-medium leading-4 transition whitespace-nowrap ${
              active
                ? `seg-btn-active font-semibold ${opt.activeAccent ?? ''}`
                : 'border border-transparent text-[var(--muted)] hover:text-[var(--fg)]'
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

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
      {/* Primary Inline Controls */}
      <div className="flex flex-wrap items-end justify-between gap-x-2.5 gap-y-2.5">
        {/* 1. Profile */}
        <div className="min-w-0">
          <div
            title="SL MoH BMI 21.0"
            className="mb-1 font-mono text-[10px] font-medium uppercase leading-none tracking-wider text-[var(--subtle)]"
          >
            Profile
          </div>
          <SegmentedTablist<ProfileId>
            ariaLabel="Demographic Profile (SL MoH BMI 21.0)"
            value={settings.profileId}
            onSelect={(id) => update('profileId', id)}
            options={[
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
            ]}
          />
        </div>

        {/* 2. Diet */}
        <div className="min-w-0">
          <div className="mb-1 font-mono text-[10px] font-medium uppercase leading-none tracking-wider text-[var(--subtle)]">
            Diet
          </div>
          <SegmentedTablist<DietMode>
            ariaLabel="Diet Regime"
            value={settings.dietMode}
            onSelect={(id) =>
              onChange({
                ...settings,
                dietMode: id,
                plateMode: id === 'non_veg' ? 'realistic' : settings.plateMode,
              })
            }
            options={[
              {
                id: 'non_veg',
                label: 'Realistic SL',
                title:
                  'Realistic Sri Lankan omnivore basket (Fish · Meat · Rice & Dhal)',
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
            ]}
          />
        </div>

        {/* 3. Iron Bio-Model */}
        <div className="min-w-0">
          <div className="mb-1 font-mono text-[10px] font-medium uppercase leading-none tracking-wider text-[var(--subtle)]">
            Iron Bio-Model
          </div>
          <SegmentedTablist<IronBioPreset>
            ariaLabel="Iron Bioavailability Model"
            value={activeIronPreset}
            onSelect={applyIronPreset}
            options={[
              {
                id: 'standard',
                label: 'Standard',
                title:
                  'Baseline phytate and non-heme absorption without mealtime tea',
              },
              {
                id: 'soaked',
                label: 'Soaked ↑Fe',
                title:
                  'Overnight soaked / sprouted pulses reduce phytate inhibition',
                activeAccent: 'text-[var(--bio-green)]',
              },
              {
                id: 'tea',
                label: 'Tea 0.55×',
                title:
                  'Ceylon tea / coffee polyphenols cut non-heme iron absorption to 0.55×',
                activeAccent: 'text-[var(--bio-amber)]',
              },
            ]}
          />
        </div>

        {/* 4. Horizon */}
        <div className="min-w-0">
          <div className="mb-1 font-mono text-[10px] font-medium uppercase leading-none tracking-wider text-[var(--subtle)]">
            Horizon
          </div>
          <SegmentedTablist<HorizonDays>
            ariaLabel="Planning Horizon"
            value={horizonDays}
            onSelect={onHorizonChange}
            options={[
              { id: 1, label: 'Daily (1d)' },
              { id: 7, label: 'Weekly (7d)' },
            ]}
          />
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
            <SlidersHorizontal aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
            <span>Options</span>
            {activeAdvancedCount > 0 && (
              <span className="pill-bio-indigo inline-flex items-center justify-center rounded-full px-1.5 py-0.5 font-mono text-[10px] font-semibold leading-none tabular-nums">
                {activeAdvancedCount}
              </span>
            )}
            <ChevronDown
              aria-hidden="true"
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
              aria-hidden="true"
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
          className="mt-2.5 flex flex-wrap items-end gap-x-4 gap-y-2.5 border-t border-[var(--line)] pt-2.5"
        >
          {/* Retailer */}
          <div className="min-w-0">
            <div className="mb-1 font-mono text-[10px] font-medium uppercase leading-none tracking-wider text-[var(--subtle)]">
              Retailer
            </div>
            <SegmentedTablist<RetailerSelection>
              ariaLabel="Retailer Source"
              value={settings.retailer}
              onSelect={(id) => update('retailer', id)}
              options={[
                { id: 'best_mix', label: 'Best Mix' },
                { id: 'cargills', label: 'Cargills' },
                { id: 'keells', label: 'Keells' },
                { id: 'arpico', label: 'Arpico' },
              ]}
            />
          </div>

          {/* Greens Prep */}
          <div className="min-w-0">
            <div className="mb-1 font-mono text-[10px] font-medium uppercase leading-none tracking-wider text-[var(--subtle)]">
              Greens Prep
            </div>
            <SegmentedTablist<GreensPrepMode>
              ariaLabel="Leafy Greens Preparation"
              value={settings.greensPrep}
              onSelect={(id) => update('greensPrep', id)}
              options={[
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
              ]}
            />
          </div>

          {/* Plate Mode */}
          <div className="min-w-0">
            <div className="mb-1 font-mono text-[10px] font-medium uppercase leading-none tracking-wider text-[var(--subtle)]">
              Plate
            </div>
            <SegmentedTablist<PlateMode>
              ariaLabel="Solver Plate Mode"
              value={settings.plateMode}
              onSelect={(id) => update('plateMode', id)}
              options={[
                {
                  id: 'realistic',
                  label: 'Realistic',
                  title:
                    'Enforces Sri Lankan rice + dhal + vegetable plate realism',
                },
                {
                  id: 'strict_cheapest',
                  label: 'Strict Min',
                  title:
                    'Pure mathematical minimum cost without culinary floors',
                },
              ]}
            />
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
