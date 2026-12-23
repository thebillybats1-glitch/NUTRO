import { ShieldCheck } from 'lucide-react';
import type {
  DailyOptimizationResult,
  DemographicProfile,
  OptimizerSettings,
} from '../types/nutrition';

interface NutrientBarsCardProps {
  result: DailyOptimizationResult;
  profile: DemographicProfile;
  settings: OptimizerSettings;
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
  isUpperLimit?: boolean;
  extraNote?: string;
}

export function NutrientBarsCard({
  result,
  profile,
  settings,
}: NutrientBarsCardProps) {
  const t = profile.daily_targets_effective;
  const tot = result.totals;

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
      extraNote: `${Math.round((tot.digestible_protein_g / Math.max(tot.raw_protein_g, 0.1)) * 100)}% weighted PDCAAS`,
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
      extraNote:
        result.ironVitCBonusMg > 0.01
          ? `Base ${tot.absorbed_iron_base_mg.toFixed(2)} + ${result.ironVitCBonusMg.toFixed(2)}mg Vit C (${((tot.absorbed_iron_total_mg / Math.max(tot.raw_iron_mg, 0.01)) * 100).toFixed(1)}% eff)`
          : `${((tot.absorbed_iron_total_mg / Math.max(tot.raw_iron_mg, 0.01)) * 100).toFixed(1)}% absorbed`,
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
      extraNote: `${((tot.absorbed_zinc_mg / Math.max(tot.raw_zinc_mg, 0.01)) * 100).toFixed(0)}% absorbed`,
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
      extraNote: `${((tot.absorbed_calcium_mg / Math.max(tot.raw_calcium_mg, 0.01)) * 100).toFixed(0)}% absorbed`,
    },
    {
      id: 'vit_a',
      label: 'Vitamin A',
      mechanism: '12:1 β-Carotene → RAE + Retinol',
      rawValue: tot.retinol_mcg + tot.beta_carotene_mcg / 12,
      effectiveValue: tot.effective_vit_a_rae_mcg,
      target: t.vitamin_a_rae_mcg,
      unit: 'mcg',
      decimals: 0,
      extraNote: `Retinol ${Math.round(tot.retinol_mcg)} / ${t.max_retinol_mcg} UL · β-car ${Math.round(tot.beta_carotene_mcg)} mcg`,
    },
    {
      id: 'vit_c',
      label: 'Vitamin C',
      mechanism:
        settings.greensPrep === 'raw_sambola'
          ? 'Post-Cooking (Raw Sambola 100%)'
          : 'Post-Cooking (Cooked Mallung 50%)',
      rawValue: tot.raw_vit_c_mg,
      effectiveValue: tot.effective_vit_c_mg,
      target: t.effective_vitamin_c_mg,
      unit: 'mg',
      decimals: 1,
      extraNote: `${Math.round((tot.effective_vit_c_mg / Math.max(tot.raw_vit_c_mg, 0.01)) * 100)}% retained after prep`,
    },
    {
      id: 'vit_b12',
      label: 'Vitamin B12',
      mechanism: result.usedB12Supplement
        ? 'Post-Cooking + B12 Tablet'
        : 'Post-Cooking Retention',
      rawValue: tot.raw_b12_mcg,
      effectiveValue: tot.effective_b12_mcg,
      target: t.vitamin_b12_mcg,
      unit: 'mcg',
      decimals: 2,
      extraNote: result.usedB12Supplement
        ? 'Includes 1× 100mcg tablet (2.5mcg eff)'
        : `${Math.round((tot.effective_b12_mcg / Math.max(tot.raw_b12_mcg, 0.01)) * 100)}% retained`,
    },
    {
      id: 'fiber',
      label: 'Dietary Fiber',
      mechanism: 'Hard Floor ≥ 25g',
      rawValue: tot.fiber_g,
      effectiveValue: tot.fiber_g,
      target: t.fiber_g,
      unit: 'g',
      decimals: 1,
    },
    {
      id: 'sodium',
      label: 'Sodium (UL)',
      mechanism: 'Hard Ceiling ≤ 2,300mg',
      rawValue: tot.sodium_mg,
      effectiveValue: tot.sodium_mg,
      target: t.max_sodium_mg,
      unit: 'mg',
      decimals: 0,
      isUpperLimit: true,
    },
  ];

  return (
    <div className="space-y-5">
      {/* Frame Section Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[var(--fg)]">
            Raw Label vs. Effective Absorbed Yield
          </h2>
          <p className="text-sm text-[var(--fg-muted)] mt-1">
            Side-by-side bioavailability assay accounting for PDCAAS, phytates,
            oxalates, cooking losses, and Vitamin C synergy.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] text-[var(--fg-muted)]">
          <span className="inline-flex items-center gap-1.5">
            <span
              className="h-2 w-3 rounded-xs"
              style={{ backgroundColor: 'var(--accent)' }}
            />
            Effective Absorbed
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-3 rounded-xs bg-slate-400/25 border border-slate-400/50" />
            Raw Label
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-0.5 bg-white/80" />
            Target
          </span>
        </div>
      </div>

      {/* Main Assay Card */}
      <div className="lab-card rounded-2xl p-5 space-y-4">
        <div className="space-y-3.5">
          {rows.map((row) => {
            const effRatio = row.effectiveValue / Math.max(row.target, 0.001);
            const rawRatio = row.rawValue / Math.max(row.target, 0.001);

            const targetNotchPct = 70;
            const effWidthPct = Math.min(100, effRatio * targetNotchPct);
            const rawWidthPct = Math.min(100, rawRatio * targetNotchPct);

            let barStyle: React.CSSProperties = {
              width: `${effWidthPct}%`,
              backgroundColor: 'var(--accent)',
            };
            let valueColor = 'text-[var(--accent-text)]';

            if (row.isUpperLimit) {
              if (effRatio > 1.005) {
                barStyle = { width: `${effWidthPct}%`, backgroundColor: '#f43f5e' };
                valueColor = 'text-rose-400';
              } else if (effRatio > 0.85) {
                barStyle = { width: `${effWidthPct}%`, backgroundColor: '#f59e0b' };
                valueColor = 'text-amber-300';
              } else {
                barStyle = {
                  width: `${effWidthPct}%`,
                  backgroundColor: 'var(--accent)',
                  opacity: 0.78,
                };
                valueColor = 'text-[var(--fg)]';
              }
            } else if (effRatio < 0.99) {
              barStyle = { width: `${effWidthPct}%`, backgroundColor: '#f43f5e' };
              valueColor = 'text-rose-400';
            }

            const showRawGhost =
              !row.isUpperLimit &&
              Math.abs(row.rawValue - row.effectiveValue) > row.target * 0.02;

            return (
              <div
                key={row.id}
                className="grid grid-cols-1 sm:grid-cols-12 gap-1.5 sm:gap-4 items-center"
              >
                {/* Left label */}
                <div className="sm:col-span-4 min-w-0">
                  <div className="flex items-baseline gap-2 flex-wrap">
                    <span className="font-display text-sm font-semibold text-[var(--fg)]">
                      {row.label}
                    </span>
                    <span className="font-mono text-[10px] text-[var(--fg-subtle)] truncate">
                      {row.mechanism}
                    </span>
                  </div>
                  {row.extraNote && (
                    <div className="font-mono text-[10px] text-[var(--fg-muted)] truncate mt-0.5">
                      {row.extraNote}
                    </div>
                  )}
                </div>

                {/* Center layered bar */}
                <div className="sm:col-span-5">
                  <div className="relative h-3.5 w-full rounded-full bg-black border border-[var(--line)] overflow-hidden">
                    {showRawGhost && (
                      <div
                        className="absolute inset-y-0 left-0 bg-slate-400/20 border-r border-slate-300/45 transition-all duration-300"
                        style={{ width: `${rawWidthPct}%` }}
                        title={`Raw Label: ${row.rawValue.toFixed(row.decimals)} ${row.unit}`}
                      />
                    )}
                    <div
                      className="absolute inset-y-0 left-0 rounded-full transition-all duration-300"
                      style={barStyle}
                    />
                    <div
                      className="absolute inset-y-0 w-0.5 bg-white/85 z-10"
                      style={{ left: `${targetNotchPct}%` }}
                      title={`Target: ${row.target} ${row.unit}`}
                    />
                  </div>
                </div>

                {/* Right tabular numbers */}
                <div className="sm:col-span-3 flex sm:flex-col sm:items-end justify-between font-mono tabular-nums">
                  <div className="text-xs">
                    <span className={`font-bold ${valueColor}`}>
                      {row.effectiveValue.toFixed(row.decimals)}
                    </span>
                    <span className="text-[var(--fg-subtle)]">
                      {' '}
                      / {row.target} {row.unit}
                    </span>
                  </div>
                  {showRawGhost && (
                    <div className="text-[10px] text-[var(--fg-subtle)]">
                      Raw {row.rawValue.toFixed(row.decimals)} {row.unit}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Retinol Safety Footer */}
        <div className="pt-3.5 border-t border-dashed border-[var(--line)] flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-[var(--fg-muted)]">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-[var(--accent-text)]" />
            Preformed Retinol Toxicity Guard:{' '}
            <strong className="text-[var(--fg)]">
              {Math.round(tot.retinol_mcg)} / {t.max_retinol_mcg} mcg UL
            </strong>
          </span>
          <span className="text-[10px] text-[var(--fg-subtle)]">
            Chicken liver hard-capped ≤25g/day · Saturated fat display-only (
            {tot.saturated_fat_g.toFixed(1)}g)
          </span>
        </div>
      </div>
    </div>
  );
}
