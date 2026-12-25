import { useState } from 'react';
import {
  ChevronDown,
  FlaskConical,
  Info,
  Pill,
  ShieldAlert,
} from 'lucide-react';
import type {
  DailyOptimizationResult,
  DemographicProfile,
  OptimizerSettings,
} from '../types/nutrition';

interface NutrientBarsCardProps {
  result: DailyOptimizationResult;
  profile: DemographicProfile;
  settings: OptimizerSettings;
  horizonDays: 1 | 7;
  isSolving: boolean;
  onOpenPolaForFood: (foodId: string) => void;
}

interface BarSpec {
  id: string;
  label: string;
  mechanism: string;
  rawValue: number;
  effectiveValue: number;
  target: number;
  unit: string;
  decimals: number;
}

export function NutrientBarsCard({
  result,
  profile,
  settings,
  horizonDays,
  isSolving,
  onOpenPolaForFood,
}: NutrientBarsCardProps) {
  const [notesOpen, setNotesOpen] = useState(false);

  const t = profile.daily_targets_effective;
  const tot = result.totals;

  const displayCost = result.totalCostLkr * horizonDays;
  const monthlyLkr = Math.round(result.totalCostLkr * 30);
  const shortProfileLabel = profile.label.replace(
    /^Average Sri Lankan\s+/i,
    'SL '
  );

  const rows: BarSpec[] = [
    {
      id: 'protein',
      label: 'Protein',
      mechanism: 'PDCAAS Digestible',
      rawValue: tot.raw_protein_g,
      effectiveValue: tot.digestible_protein_g,
      target: t.digestible_protein_g,
      unit: 'g',
      decimals: 1,
    },
    {
      id: 'iron',
      label: 'Iron (Fe)',
      mechanism: settings.teaCoffeeWithMeals
        ? 'Heme + Non-Heme (0.55× Tea) + Vit C'
        : 'Heme + Non-Heme + Vit C Synergy',
      rawValue: tot.raw_iron_mg,
      effectiveValue: tot.absorbed_iron_total_mg,
      target: t.absorbed_iron_mg,
      unit: 'mg',
      decimals: 2,
    },
    {
      id: 'zinc',
      label: 'Zinc (Zn)',
      mechanism: settings.soakedPulses
        ? 'Phytate-Adjusted (Soaked Boost)'
        : 'Phytate-Adjusted',
      rawValue: tot.raw_zinc_mg,
      effectiveValue: tot.absorbed_zinc_mg,
      target: t.absorbed_zinc_mg,
      unit: 'mg',
      decimals: 2,
    },
    {
      id: 'calcium',
      label: 'Calcium (Ca)',
      mechanism: 'Oxalate-Adjusted',
      rawValue: tot.raw_calcium_mg,
      effectiveValue: tot.absorbed_calcium_mg,
      target: t.absorbed_calcium_mg,
      unit: 'mg',
      decimals: 0,
    },
    {
      id: 'vit_a',
      label: 'Vitamin A',
      mechanism: '12:1 β-Carotene + Retinol',
      rawValue: tot.retinol_mcg + tot.beta_carotene_mcg / 12,
      effectiveValue: tot.effective_vit_a_rae_mcg,
      target: t.vitamin_a_rae_mcg,
      unit: 'mcg',
      decimals: 0,
    },
    {
      id: 'vit_c',
      label: 'Vitamin C',
      mechanism:
        settings.greensPrep === 'raw_sambola'
          ? 'Raw Sambola 100%'
          : 'Cooked Mallung 50%',
      rawValue: tot.raw_vit_c_mg,
      effectiveValue: tot.effective_vit_c_mg,
      target: t.effective_vitamin_c_mg,
      unit: 'mg',
      decimals: 1,
    },
    {
      id: 'vit_b12',
      label: 'Vitamin B12',
      mechanism: result.usedB12Supplement
        ? 'Retention + B12 Tablet'
        : 'Post-Cooking Retention',
      rawValue: tot.raw_b12_mcg,
      effectiveValue: tot.effective_b12_mcg,
      target: t.vitamin_b12_mcg,
      unit: 'mcg',
      decimals: 2,
    },
  ];

  const retinolSafe = tot.retinol_mcg <= t.max_retinol_mcg + 5;
  const fiberSafe = tot.fiber_g >= t.fiber_g - 0.2;
  const sodiumSafe = tot.sodium_mg <= t.max_sodium_mg + 5;

  return (
    <div className="space-y-3">
      {/* 1. Main Assay & Cost Card */}
      <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] overflow-hidden">
        {/* Top 2-column KPI Strip */}
        <div className="grid grid-cols-2 divide-x divide-[var(--line)] border-b border-[var(--line)]">
          {/* Left KPI: Estimated Cost */}
          <div className="p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                Estimated Cost
              </span>
              {isSolving && (
                <span className="font-mono text-[10px] text-[var(--bio-green)] whitespace-nowrap">
                  Solving…
                </span>
              )}
            </div>
            <div className="mt-1 font-display text-2xl sm:text-[28px] font-bold tabular-nums leading-tight text-[var(--fg)]">
              Rs.{' '}
              {displayCost.toLocaleString('en-US', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </div>
            <div className="mt-1 font-mono text-[11px] text-[var(--muted)] tabular-nums">
              {horizonDays === 1
                ? `Daily · Rs. ${monthlyLkr.toLocaleString('en-US')}/mo`
                : `Weekly · 7d (Rs. ${Math.round(result.totalCostLkr).toLocaleString('en-US')}/day)`}
            </div>
          </div>

          {/* Right KPI: Daily Energy */}
          <div className="p-4">
            <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--muted)]">
              Daily Energy
            </div>
            <div className="mt-1 font-display text-2xl sm:text-[28px] font-bold tabular-nums leading-tight text-[var(--fg)]">
              {Math.round(tot.kcal).toLocaleString()} kcal
            </div>
            <div className="mt-1 font-mono text-[11px] text-[var(--muted)] tabular-nums">
              Target {t.kcal_min}–{t.kcal_max} kcal · {shortProfileLabel}
            </div>
          </div>
        </div>

        {/* Contextual Alerts (compact inline strips, only when applicable) */}
        {settings.dietMode === 'strict_veg' &&
          !settings.includeDairyInStrictVeg && (
            <div className="px-4 py-2.5 bg-[var(--bio-green-soft)] border-b border-[var(--bio-green-border)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div className="flex items-start gap-2 text-xs text-[var(--fg)]">
                <Pill className="h-3.5 w-3.5 text-[var(--bio-green)] shrink-0 mt-0.5" />
                <span>
                  <strong className="font-semibold text-[var(--bio-green)]">
                    Plant-Only B12 Tablet:
                  </strong>{' '}
                  1× 100 mcg tablet included to meet the 2.4 mcg effective B12
                  target without dairy or animal foods.
                </span>
              </div>
              <button
                type="button"
                onClick={() => onOpenPolaForFood('vitamin_b12_tablet')}
                className="self-start sm:self-auto shrink-0 whitespace-nowrap rounded-md border border-[var(--bio-green-border)] bg-[var(--surface)] px-2.5 py-1 font-mono text-[10px] font-semibold text-[var(--bio-green)] hover:bg-[var(--bio-green)] hover:text-[var(--on-green)] transition cursor-pointer"
              >
                Edit B12 Price
              </button>
            </div>
          )}

        {settings.teaCoffeeWithMeals && (
          <div className="px-4 py-2.5 bg-[var(--bio-amber-soft)] border-b border-[var(--bio-amber-border)] flex items-start gap-2 text-xs text-[var(--fg)]">
            <Info className="h-3.5 w-3.5 text-[var(--bio-amber)] shrink-0 mt-0.5" />
            <span>
              <strong className="font-semibold text-[var(--bio-amber)]">
                0.55× Tea/Coffee Tannin Penalty:
              </strong>{' '}
              Mealtime polyphenols cut non-heme iron absorption by 45% (heme Fe
              unaffected). Spacing tea 60+ min lowers basket cost.
            </span>
          </div>
        )}

        {result.deficits.length > 0 && (
          <div
            role="status"
            aria-live="polite"
            className="px-4 py-2.5 bg-[var(--bio-crimson-soft)] border-b border-[var(--bio-crimson-border)] space-y-1.5"
          >
            <div className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--bio-crimson)]">
              <ShieldAlert aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
              <span>Constraint Shortfall (Best-Effort Plan)</span>
            </div>
            <ul className="space-y-1">
              {result.deficits.map((d) => (
                <li
                  key={`${d.nutrientKey}-${d.direction}`}
                  className="text-xs text-[var(--fg)]"
                >
                  <span className="font-mono font-semibold tabular-nums text-[var(--bio-crimson)]">
                    {d.label}: {d.actual} {d.unit}{' '}
                    {d.direction === 'below_min' ? '<' : '>'} {d.target}{' '}
                    {d.unit}
                  </span>{' '}
                  <span className="text-[var(--muted)]">— {d.explanation}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Raw → Absorbed Bioavailability Assay Section */}
        <div className="p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-sm font-bold text-[var(--fg)] text-balance">
              Bioavailability Assay
            </h2>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[10px] text-[var(--muted)]">
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0">
                <span className="h-2 w-2.5 rounded-[2px] bg-[var(--line-strong)]" />
                Raw Label
              </span>
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0">
                <span className="h-2 w-2.5 rounded-[2px] bg-[var(--bio-green)]" />
                Effective Absorbed (daily)
              </span>
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0">
                <span className="h-3 w-0.5 bg-[var(--fg)] opacity-60" />
                Target
              </span>
            </div>
          </div>

          <div className="space-y-2.5">
            {rows.map((row) => {
              const effRatio = row.effectiveValue / Math.max(row.target, 0.001);
              const rawRatio = row.rawValue / Math.max(row.target, 0.001);
              const targetNotchPct = 70;
              const effWidthPct = Math.min(100, effRatio * targetNotchPct);
              const rawWidthPct = Math.min(100, rawRatio * targetNotchPct);
              const isMet = effRatio >= 0.99;
              const showRawGhost =
                Math.abs(row.rawValue - row.effectiveValue) > row.target * 0.02;

              return (
                <div key={row.id} className="space-y-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <div className="min-w-0 flex items-baseline gap-1.5 truncate">
                      <span className="text-xs font-semibold text-[var(--fg)] whitespace-nowrap">
                        {row.label}
                      </span>
                      <span className="font-mono text-[10px] text-[var(--subtle)] truncate">
                        {row.mechanism}
                      </span>
                    </div>

                    <div className="font-mono text-[11px] tabular-nums shrink-0 whitespace-nowrap">
                      <span
                        className={`font-bold ${
                          isMet
                            ? 'text-[var(--bio-green)]'
                            : 'text-[var(--bio-crimson)]'
                        }`}
                      >
                        {row.effectiveValue.toFixed(row.decimals)}
                      </span>
                      <span className="text-[var(--muted)]">
                        {' '}
                        / {row.target} {row.unit}
                      </span>
                      {showRawGhost && (
                        <span className="text-[10px] text-[var(--subtle)] ml-1">
                          (Raw {row.rawValue.toFixed(row.decimals)})
                        </span>
                      )}
                    </div>
                  </div>

                  <div
                    role="progressbar"
                    aria-label={`${row.label} effective absorbed`}
                    aria-valuenow={Number(row.effectiveValue.toFixed(row.decimals))}
                    aria-valuemin={0}
                    aria-valuemax={row.target}
                    aria-valuetext={`${row.effectiveValue.toFixed(row.decimals)} of ${row.target} ${row.unit} (${Math.round(effRatio * 100)}%)`}
                    className="h-2.5 w-full rounded-full bg-[var(--surface-soft)] relative overflow-hidden border border-[var(--line)]"
                  >
                    {showRawGhost && (
                      <div
                        className="absolute inset-y-0 left-0 bg-[var(--line-strong)] transition-all duration-300"
                        style={{ width: `${rawWidthPct}%` }}
                        title={`Raw Label: ${row.rawValue.toFixed(row.decimals)} ${row.unit}`}
                      />
                    )}
                    <div
                      className="absolute inset-y-0 left-0 rounded-full transition-all duration-300"
                      style={{
                        width: `${effWidthPct}%`,
                        backgroundColor: isMet
                          ? 'var(--bio-green)'
                          : 'var(--bio-crimson)',
                      }}
                    />
                    <div
                      className="absolute inset-y-0 w-0.5 bg-[var(--fg)] opacity-60 z-10"
                      style={{ left: `${targetNotchPct}%` }}
                      title={`Target: ${row.target} ${row.unit}`}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Compact 3-Pill Safety Guardrails Footer */}
        <div className="px-4 py-2.5 bg-[var(--surface-soft)] border-t border-[var(--line)] flex flex-wrap items-center gap-1.5">
          <GuardrailPill
            safe={retinolSafe}
            text={`Retinol UL: ${Math.round(tot.retinol_mcg)} / ${t.max_retinol_mcg} mcg`}
          />
          <GuardrailPill
            safe={fiberSafe}
            text={`Fiber ${tot.fiber_g.toFixed(1)}g ≥ ${t.fiber_g} g`}
          />
          <GuardrailPill
            safe={sodiumSafe}
            text={`Sodium ${Math.round(tot.sodium_mg).toLocaleString()} ≤ ${t.max_sodium_mg.toLocaleString()} mg`}
          />
        </div>
      </div>

      {/* 2. Collapsible Biochemistry Notes Accordion */}
      <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] overflow-hidden">
        <button
          type="button"
          onClick={() => setNotesOpen((prev) => !prev)}
          aria-expanded={notesOpen}
          aria-controls="biochemistry-notes-panel"
          className="w-full px-4 py-2.5 flex items-center justify-between gap-2 text-left cursor-pointer hover:bg-[var(--surface-soft)] transition-colors"
        >
          <div className="flex items-center gap-2 min-w-0">
            <FlaskConical aria-hidden="true" className="h-3.5 w-3.5 text-[var(--bio-green)] shrink-0" />
            <span className="font-display text-xs font-semibold text-[var(--fg)] whitespace-nowrap">
              Biochemistry Notes
            </span>
            <span className="font-mono text-[10px] text-[var(--subtle)] truncate">
              PDCAAS · Phytate/Oxalate · Heme Fe · Retention
            </span>
          </div>
          <ChevronDown
            aria-hidden="true"
            className={`h-4 w-4 text-[var(--muted)] shrink-0 transition-transform duration-200 ${
              notesOpen ? 'rotate-180' : ''
            }`}
          />
        </button>

        {notesOpen && (
          <div
            id="biochemistry-notes-panel"
            className="px-4 pb-3.5 pt-2.5 border-t border-[var(--line)] space-y-2 text-xs text-[var(--muted)] leading-relaxed"
          >
            <p>
              <strong className="font-semibold text-[var(--fg)]">
                Protein (PDCAAS):
              </strong>{' '}
              Weighted digestibility scaling adjusts raw label protein to
              absorbable yield (e.g. rice 0.62, dhal 0.64, egg/dairy/fish 1.00).
            </p>
            <p>
              <strong className="font-semibold text-[var(--fg)]">
                Iron (Heme vs Non-Heme &amp; Synergy):
              </strong>{' '}
              Heme iron is fixed at 25% absorption; non-heme iron is penalized
              by phytates and tea tannins (0.55×) and enhanced up to +80% by
              co-placed Vitamin C (Hallberg model).
            </p>
            <p>
              <strong className="font-semibold text-[var(--fg)]">
                Phytates, Oxalates &amp; Ca²⁺ Isolation:
              </strong>{' '}
              Soaking/sprouting boosts pulse Fe &amp; Zn availability; dairy
              Ca²⁺ is isolated to Snack/Breakfast to prevent divalent
              competition with main-meal iron.
            </p>
            <p>
              <strong className="font-semibold text-[var(--fg)]">
                Carotenoids &amp; Cooking Retention:
              </strong>{' '}
              12:1 β-carotene → RAE conversion requires ≥5 g micelle fat per
              carotenoid meal; raw greens sambola retains ~100% Vitamin C vs
              ~50% in cooked mallung; chicken liver is capped ≤25 g/day to
              respect the 3,000 mcg Retinol UL.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

function GuardrailPill({ safe, text }: { safe: boolean; text: string }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2 py-0.5 font-mono text-[10px] font-medium tabular-nums whitespace-nowrap shrink-0 ${
        safe
          ? 'border-[var(--bio-green-border)] bg-[var(--bio-green-soft)] text-[var(--bio-green)]'
          : 'border-[var(--bio-crimson-border)] bg-[var(--bio-crimson-soft)] text-[var(--bio-crimson)]'
      }`}
    >
      {text}
    </span>
  );
}
