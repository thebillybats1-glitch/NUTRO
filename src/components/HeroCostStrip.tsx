import {
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Info,
  Pill,
  ShieldAlert,
} from 'lucide-react';
import type {
  DailyOptimizationResult,
  DemographicProfile,
  OptimizerSettings,
} from '../types/nutrition';

interface HeroCostStripProps {
  result: DailyOptimizationResult | null;
  profile: DemographicProfile;
  settings: OptimizerSettings;
  isSolving: boolean;
  onOpenPolaForFood: (foodId: string) => void;
}

export function HeroCostStrip({
  result,
  profile,
  settings,
  isSolving,
  onOpenPolaForFood,
}: HeroCostStripProps) {
  if (!result) {
    return (
      <div className="lab-card rounded-2xl p-6 animate-pulse">
        <div className="h-10 w-52 rounded bg-white/10" />
      </div>
    );
  }

  const t = profile.daily_targets_effective;
  const monthlyLkr = Math.round(result.totalCostLkr * 30);
  const allMet = result.status === 'optimal' && result.deficits.length === 0;

  return (
    <div className="space-y-3.5">
      {/* Main KPI Strip */}
      <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-12">
        {/* Daily LKR Cost Analytical Readout */}
        <div className="lg:col-span-5 lab-card rounded-2xl p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--accent-text)]">
              Minimum Bioavailable Cost
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--line)] bg-black px-2.5 py-0.5 font-mono text-[10px] text-[var(--fg-muted)]">
              <Cpu className="h-3 w-3 text-[var(--accent-text)]" />
              {isSolving
                ? 'Solving…'
                : `HiGHS · ${Math.round(result.solveTimeMs)} ms`}
            </span>
          </div>

          <div className="mt-3 flex items-baseline gap-2.5">
            <div className="font-display text-4xl sm:text-[46px] font-bold tracking-tight text-[var(--fg)] tabular-nums leading-none">
              <span className="font-mono text-lg text-[var(--accent-text)] mr-1.5 font-semibold">
                LKR
              </span>
              {result.totalCostLkr.toFixed(2)}
            </div>
            <span className="font-mono text-xs text-[var(--fg-subtle)]">
              / day
            </span>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-dashed border-[var(--line)]">
            <span className="font-mono text-[11px] text-[var(--fg-muted)] tabular-nums">
              30-day projection{' '}
              <strong className="text-[var(--fg)]">
                Rs. {monthlyLkr.toLocaleString()}
              </strong>
            </span>
            {allMet ? (
              <span className="pill-accent-soft inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-mono text-[10px] font-semibold">
                <CheckCircle2 className="h-3 w-3" />
                All Effective Targets Met
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-500/15 border border-rose-500/40 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-rose-300">
                <AlertTriangle className="h-3 w-3" />
                {result.deficits.length}{' '}
                {result.deficits.length === 1
                  ? 'Constraint Deficit'
                  : 'Constraint Deficits'}
              </span>
            )}
          </div>
        </div>

        {/* Structured Analytical Sub-Panels (PROBLEM/SOLUTION lab grid aesthetic) */}
        <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-3">
          <KpiTile
            label="CALORIES"
            value={`${Math.round(result.totals.kcal)}`}
            unit="kcal"
            sub={`Window ${t.kcal_min}–${t.kcal_max}`}
            state="accent"
          />
          <KpiTile
            label="DIGESTIBLE PROTEIN"
            value={result.totals.digestible_protein_g.toFixed(1)}
            unit="g"
            sub={`Raw ${result.totals.raw_protein_g.toFixed(1)}g · PDCAAS`}
            state={
              result.totals.digestible_protein_g >= t.digestible_protein_g - 0.3
                ? 'ok'
                : 'danger'
            }
          />
          <KpiTile
            label="ABSORBED IRON"
            value={result.totals.absorbed_iron_total_mg.toFixed(2)}
            unit="mg"
            sub={`Raw ${result.totals.raw_iron_mg.toFixed(1)}mg · +${result.ironVitCBonusMg.toFixed(2)} C`}
            state={
              result.totals.absorbed_iron_total_mg >= t.absorbed_iron_mg - 0.03
                ? 'ok'
                : 'danger'
            }
          />
          <KpiTile
            label="MICELLE FAT"
            value={result.totals.fat_g.toFixed(1)}
            unit="g"
            sub={`Splittable ${result.totals.splittable_fat_g.toFixed(1)}g (≥15g)`}
            state={
              result.totals.splittable_fat_g >= t.min_splittable_fat_g - 0.2
                ? 'ok'
                : 'warn'
            }
          />
          <KpiTile
            label="FIBER / SODIUM"
            value={`${result.totals.fiber_g.toFixed(1)}g`}
            unit=""
            sub={`Na ${Math.round(result.totals.sodium_mg)} / ${t.max_sodium_mg} mg`}
            state={
              result.totals.fiber_g >= t.fiber_g - 0.2 &&
              result.totals.sodium_mg <= t.max_sodium_mg + 5
                ? 'ok'
                : 'danger'
            }
          />
          <KpiTile
            label="SATURATED FAT"
            value={result.totals.saturated_fat_g.toFixed(1)}
            unit="g"
            sub="Display-only (pol/coconut)"
            state="neutral"
          />
        </div>
      </div>

      {/* Contextual Notice: Strict Veg B12 Supplement */}
      {settings.dietMode === 'strict_veg' && !settings.includeDairyInStrictVeg && (
        <div
          className="rounded-xl border px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
          style={{
            borderColor: 'var(--accent-border)',
            backgroundColor: 'var(--accent-soft)',
          }}
        >
          <div className="flex items-start gap-2.5 text-xs text-[var(--fg)]">
            <Pill className="h-4 w-4 text-[var(--accent-text)] shrink-0 mt-0.5" />
            <div>
              <span className="font-mono text-[11px] uppercase tracking-wider font-semibold text-[var(--accent-text)]">
                Strict Veg (Plant-Only) Vitamin B12 Note:
              </span>{' '}
              Without dairy or animal foods, it is not biologically possible to
              meet the daily <span className="font-mono">2.4 mcg</span> Vitamin
              B12 target from unfortified whole plant foods alone. An explicit{' '}
              <span className="font-mono text-[var(--accent-text)]">
                Vitamin B12 Tablet (100 mcg)
              </span>{' '}
              is included in this mode (default Rs. 30/day).
            </div>
          </div>
          <button
            type="button"
            onClick={() => onOpenPolaForFood('vitamin_b12_tablet')}
            className="shrink-0 rounded-full border border-[var(--accent-border)] bg-black/70 px-3 py-1 font-mono text-[11px] font-medium text-[var(--accent-text)] hover:bg-black transition cursor-pointer"
          >
            Edit B12 Price
          </button>
        </div>
      )}

      {/* Contextual Notice: Tea/Coffee Tannin Penalty Active */}
      {settings.teaCoffeeWithMeals && (
        <div className="rounded-xl border border-amber-400/35 bg-amber-400/8 px-4 py-2.5 flex items-start gap-2.5 text-xs text-amber-100">
          <Info className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
          <div>
            <span className="font-mono text-[11px] uppercase tracking-wider font-semibold text-amber-300">
              Tea/Coffee Tannin Penalty Active (0.55× Non-Heme Iron):
            </span>{' '}
            Polyphenols taken with meals cut plant/egg iron absorption by 45%
            (heme iron in fish/meat is unaffected). Separating Ceylon tea by 60+
            minutes from meals lowers daily food cost.
          </div>
        </div>
      )}

      {/* Goal-Programming Deficit Alerts */}
      {result.deficits.length > 0 && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 space-y-2">
          <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider font-semibold text-rose-300">
            <ShieldAlert className="h-4 w-4 text-rose-400" />
            <span>
              Biochemistry Constraint Shortfall (Best-Effort Plan Returned)
            </span>
          </div>
          <ul className="space-y-1.5">
            {result.deficits.map((d) => (
              <li
                key={`${d.nutrientKey}-${d.direction}`}
                className="text-xs text-rose-100/90 flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-2"
              >
                <span className="font-mono font-semibold text-rose-300 shrink-0">
                  {d.label}: {d.actual} {d.unit}{' '}
                  {d.direction === 'below_min' ? '<' : '>'} {d.target} {d.unit}
                </span>
                <span className="text-[var(--fg-muted)]">— {d.explanation}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function KpiTile({
  label,
  value,
  unit,
  sub,
  state,
}: {
  label: string;
  value: string;
  unit: string;
  sub: string;
  state: 'accent' | 'ok' | 'warn' | 'danger' | 'neutral';
}) {
  const valueClass =
    state === 'accent'
      ? 'text-[var(--accent-text)]'
      : state === 'ok'
        ? 'text-[var(--fg)]'
        : state === 'warn'
          ? 'text-amber-300'
          : state === 'danger'
            ? 'text-rose-400'
            : 'text-[var(--fg-muted)]';

  return (
    <div className="lab-card rounded-2xl p-3.5 flex flex-col justify-between">
      <div className="font-mono text-[10px] font-medium uppercase tracking-[0.11em] text-[var(--accent-text)]">
        {label}
      </div>
      <div className="mt-1.5 flex items-baseline gap-1 font-display tabular-nums">
        <span className={`text-2xl font-bold tracking-tight ${valueClass}`}>
          {value}
        </span>
        {unit && (
          <span className="font-mono text-[11px] text-[var(--fg-subtle)]">
            {unit}
          </span>
        )}
      </div>
      <div className="mt-1 font-mono text-[10px] text-[var(--fg-subtle)] truncate">
        {sub}
      </div>
    </div>
  );
}
