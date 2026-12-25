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
            className={`h-7 cursor-pointer rounded-[6px] px-2.5 text-xs leading-4 transition-colors duration-150 whitespace-nowrap ${
              active
                ? 'seg-btn-active font-medium'
                : 'border border-transparent font-normal text-[var(--muted)] hover:text-[var(--fg)]'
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
      className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4"
    >
      {/* Primary Single-Row Inline Controls (fits on one row at 1280px) */}
      <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
        <div className="flex flex-wrap items-end gap-x-4 gap-y-3">
          {/* 1. Profile */}
          <div className="min-w-0">
            <div
              title="SL MoH BMI 21.0"
              className="mb-1 text-xs font-normal leading-4 text-[var(--muted)]"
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
                  title: 'SL MoH BMI 21.0 — Male (2,100–2,300 kcal · 1.4 mg Fe)',
                },
                {
                  id: 'lk_female_avg',
                  label: 'Female',
                  title: 'SL MoH BMI 21.0 — Female (1,750–1,950 kcal · 2.9 mg Fe)',
                },
              ]}
            />
          </div>

          {/* 2. Diet */}
          <div className="min-w-0">
            <div className="mb-1 text-xs font-normal leading-4 text-[var(--muted)]">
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

          {/* 3. Iron model */}
          <div className="min-w-0">
            <div className="mb-1 text-xs font-normal leading-4 text-[var(--muted)]">
              Iron model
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
                    'Overnight soaked or sprouted pulses reduce phytate inhibition',
                },
                {
                  id: 'tea',
                  label: 'Tea 0.55×',
                  title:
                    'Ceylon tea or coffee polyphenols cut non-heme iron absorption to 0.55×',
                },
              ]}
            />
          </div>

          {/* 4. Horizon */}
          <div className="min-w-0">
            <div className="mb-1 text-xs font-normal leading-4 text-[var(--muted)]">
              Horizon
            </div>
            <SegmentedTablist<HorizonDays>
              ariaLabel="Planning Horizon"
              value={horizonDays}
              onSelect={onHorizonChange}
              options={[
                { id: 1, label: 'Daily' },
                { id: 7, label: 'Weekly' },
              ]}
            />
          </div>
        </div>

        {/* 5. Right-Aligned Actions */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setOptionsOpen((prev) => !prev)}
            aria-expanded={optionsOpen}
            aria-controls="control-bar-advanced-options"
            className={`inline-flex h-8 cursor-pointer items-center gap-2 rounded-lg border px-3 text-xs font-medium transition-colors duration-150 active:scale-[0.98] whitespace-nowrap ${
              optionsOpen || activeAdvancedCount > 0
                ? 'border-[var(--line-strong)] bg-[var(--surface-soft)] text-[var(--fg)]'
                : 'border-[var(--line)] bg-[var(--surface)] text-[var(--muted)] hover:border-[var(--line-strong)] hover:text-[var(--fg)]'
            }`}
          >
            <SlidersHorizontal
              aria-hidden="true"
              strokeWidth={1.5}
              className="h-4 w-4 shrink-0 text-[var(--muted)]"
            />
            <span>Options</span>
            {activeAdvancedCount > 0 && (
              <span className="font-mono text-xs font-medium text-[var(--fg)] tabular-nums">
                {activeAdvancedCount}
              </span>
            )}
            <ChevronDown
              aria-hidden="true"
              strokeWidth={1.5}
              className={`h-4 w-4 shrink-0 text-[var(--muted)] transition-transform duration-150 ${
                optionsOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          <button
            type="button"
            onClick={onReOptimize}
            disabled={isSolving}
            className="btn-bio-primary inline-flex h-8 cursor-pointer items-center gap-2 rounded-lg px-3.5 text-xs font-medium whitespace-nowrap disabled:cursor-wait disabled:opacity-65"
          >
            <RefreshCw
              aria-hidden="true"
              strokeWidth={1.5}
              className={`h-4 w-4 shrink-0 ${isSolving ? 'animate-spin' : ''}`}
            />
            <span>Re-optimize</span>
          </button>
        </div>
      </div>

      {/* Collapsible Advanced Options Sub-Strip */}
      {optionsOpen && (
        <div
          id="control-bar-advanced-options"
          className="mt-4 flex flex-wrap items-end gap-x-4 gap-y-3 border-t border-[var(--line)] pt-4"
        >
          {/* Retailer */}
          <div className="min-w-0">
            <div className="mb-1 text-xs font-normal leading-4 text-[var(--muted)]">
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

          {/* Greens prep */}
          <div className="min-w-0">
            <div className="mb-1 text-xs font-normal leading-4 text-[var(--muted)]">
              Greens prep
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

          {/* Plate mode */}
          <div className="min-w-0">
            <div className="mb-1 text-xs font-normal leading-4 text-[var(--muted)]">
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
            <div className="mb-1 text-xs font-normal leading-4 text-[var(--muted)]">
              Dairy in veg
            </div>
            <button
              type="button"
              aria-pressed={settings.includeDairyInStrictVeg}
              title="Include milk or curd when Vegetarian diet is selected"
              onClick={() =>
                update(
                  'includeDairyInStrictVeg',
                  !settings.includeDairyInStrictVeg
                )
              }
              className={`inline-flex h-8 cursor-pointer items-center gap-2 rounded-lg border px-3 text-xs font-medium transition-colors duration-150 whitespace-nowrap ${
                settings.includeDairyInStrictVeg
                  ? 'border-[var(--bio-green-border)] bg-[var(--bio-green-soft)] text-[var(--bio-green)]'
                  : 'border-[var(--line)] bg-[var(--surface-soft)] text-[var(--muted)] hover:text-[var(--fg)]'
              }`}
            >
              <span>
                {settings.includeDairyInStrictVeg ? 'Included' : 'Plant-only'}
              </span>
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
