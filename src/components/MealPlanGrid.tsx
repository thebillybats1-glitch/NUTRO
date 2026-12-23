import {
  AlertTriangle,
  CheckCircle2,
  Droplets,
  Shield,
  Sparkles,
} from 'lucide-react';
import type { MealPlanSplitResult, SplitMeal } from '../types/nutrition';

interface MealPlanGridProps {
  split: MealPlanSplitResult;
}

const SLOT_INDEX: Record<string, string> = {
  breakfast: '01',
  lunch: '02',
  dinner: '03',
  snack: '04',
};

export function MealPlanGrid({ split }: MealPlanGridProps) {
  const { rulesSummary, meals } = split;

  return (
    <div className="space-y-5">
      {/* Header + 3 Hard Biochemistry Rules Verification Pills */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[var(--fg)]">
            Biochemistry-Aware Meal Protocol
          </h2>
          <p className="text-sm text-[var(--fg-muted)] mt-1">
            Deterministic 4-slot grouping pairing Vitamin C with non-heme iron,
            separating dairy calcium, and ensuring micelle fat for carotenoids.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
          <RulePill
            ok={rulesSummary.vitCPlacedWithPrimaryIron}
            icon={<Sparkles className="h-3 w-3" />}
            text={`Vit C + Fe (${rulesSummary.primaryIronMeal})`}
          />
          <RulePill
            ok={rulesSummary.dairySeparated}
            icon={<Shield className="h-3 w-3" />}
            text="Dairy Ca Separated"
          />
          <RulePill
            ok={rulesSummary.allCarotenoidMealsHaveFat}
            icon={<Droplets className="h-3 w-3" />}
            text="Carotenoid Fat ≥ 5g"
          />
        </div>
      </div>

      {/* 2x2 Analytical Meal Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {meals.map((meal) => (
          <MealCard key={meal.id} meal={meal} />
        ))}
      </div>
    </div>
  );
}

function RulePill({
  ok,
  icon,
  text,
}: {
  ok: boolean;
  icon: React.ReactNode;
  text: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-medium ${
        ok
          ? 'pill-accent-soft'
          : 'border border-amber-400/40 bg-amber-400/10 text-amber-300'
      }`}
    >
      {icon}
      <span>{text}</span>
    </span>
  );
}

function MealCard({ meal }: { meal: SplitMeal }) {
  const isEmpty = meal.portions.length === 0;

  return (
    <article className="lab-card rounded-2xl p-5 flex flex-col justify-between gap-4">
      <div className="space-y-3.5">
        {/* Card Header with portfolio-style tag + Bricolage title */}
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-dashed border-[var(--line)]">
          <div>
            <div className="flex items-center gap-2">
              <span className="pill-accent-soft rounded-md px-1.5 py-0.5 font-mono text-[10px] font-semibold">
                SLOT {SLOT_INDEX[meal.id] ?? '00'}
              </span>
              <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--fg-subtle)]">
                {meal.subtitle}
              </span>
            </div>
            <h3 className="font-display text-xl font-bold tracking-tight text-[var(--fg)] mt-1.5">
              {meal.title}
            </h3>
          </div>
          <div className="text-right font-mono tabular-nums shrink-0">
            <div className="font-display text-lg font-bold text-[var(--accent-text)]">
              Rs. {meal.costLkr.toFixed(0)}
            </div>
            <div className="text-[10px] text-[var(--fg-muted)]">
              {meal.totals.kcal} kcal · {meal.totals.digestible_protein_g}g prot
            </div>
          </div>
        </div>

        {/* Portions List inside nested .lab-subpanel */}
        {isEmpty ? (
          <div className="lab-subpanel rounded-xl border-dashed p-4 text-xs text-[var(--fg-subtle)] leading-relaxed">
            {meal.id === 'snack'
              ? 'No dairy or snack fruit in today’s optimal basket. This slot activates automatically whenever milk powder, curd, yoghurt, or snack fruit is selected to separate dairy Ca²⁺ from iron-rich Lunch & Dinner.'
              : 'No portions allocated to this meal slot.'}
          </div>
        ) : (
          <div className="lab-subpanel rounded-xl p-3.5">
            <ul className="divide-y divide-[var(--line)]">
              {meal.portions.map((p) => (
                <li
                  key={`${meal.id}-${p.food.id}`}
                  className="py-2 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-baseline gap-1.5 flex-wrap">
                      <span className="text-xs font-semibold text-[var(--fg)]">
                        {p.food.local_name}
                      </span>
                      {p.food.name !== p.food.local_name && (
                        <span className="text-[11px] text-[var(--fg-subtle)] truncate">
                          · {p.food.name}
                        </span>
                      )}
                    </div>
                    {p.reasonTag && (
                      <span className="pill-accent-soft inline-block mt-1 rounded px-1.5 py-0.25 font-mono text-[9.5px] font-medium">
                        {p.reasonTag}
                      </span>
                    )}
                  </div>
                  <div className="text-right font-mono tabular-nums shrink-0">
                    <div className="text-xs font-semibold text-[var(--fg)]">
                      {p.displayAmount}
                    </div>
                    <div className="text-[10px] text-[var(--fg-subtle)]">
                      Rs. {p.costLkr.toFixed(0)}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Footer: Micro Telemetry + Biochemistry Badges */}
      {!isEmpty && (
        <div className="space-y-2.5 pt-2.5 border-t border-dashed border-[var(--line)]">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[10px] text-[var(--fg-muted)] tabular-nums">
            <span>FAT {meal.totals.fat_g}g</span>
            <span>·</span>
            <span>FIBER {meal.totals.fiber_g}g</span>
            <span>·</span>
            <span>
              ABS Fe{' '}
              <strong
                className={
                  meal.caFeDisplayPenaltyApplied
                    ? 'text-amber-300'
                    : 'text-[var(--fg)]'
                }
              >
                {meal.caFeDisplayPenaltyApplied
                  ? `${meal.totals.display_adjusted_absorbed_iron_mg}mg (LP ${meal.totals.absorbed_iron_mg})`
                  : `${meal.totals.absorbed_iron_mg}mg`}
              </strong>
            </span>
            <span>·</span>
            <span>Ca {meal.totals.raw_calcium_mg}mg</span>
            {meal.totals.effective_vit_c_mg > 1 && (
              <>
                <span>·</span>
                <span>Vit C {meal.totals.effective_vit_c_mg}mg</span>
              </>
            )}
          </div>

          {meal.badges.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {meal.badges.map((b, i) => (
                <span
                  key={`${meal.id}-badge-${i}`}
                  title={b.detail}
                  className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-mono text-[10px] font-medium ${
                    b.severity === 'ok'
                      ? 'pill-accent-soft'
                      : b.severity === 'warning'
                        ? 'border border-amber-400/40 bg-amber-400/12 text-amber-300'
                        : 'border border-[var(--line-strong)] bg-black text-[var(--fg-muted)]'
                  }`}
                >
                  {b.severity === 'warning' ? (
                    <AlertTriangle className="h-3 w-3 shrink-0" />
                  ) : (
                    <CheckCircle2 className="h-3 w-3 shrink-0" />
                  )}
                  <span>{b.label}</span>
                </span>
              ))}
            </div>
          )}
        </div>
      )}
    </article>
  );
}
