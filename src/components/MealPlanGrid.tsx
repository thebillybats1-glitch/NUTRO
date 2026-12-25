import { AlertTriangle } from 'lucide-react';
import type {
  MealBiochemBadge,
  MealPlanSplitResult,
  MealSlotId,
  SplitMeal,
} from '../types/nutrition';

interface MealPlanGridProps {
  split: MealPlanSplitResult;
}

const CHRONOLOGICAL_ORDER: MealSlotId[] = [
  'breakfast',
  'lunch',
  'snack',
  'dinner',
];

const SLOT_NUMBER: Record<MealSlotId, string> = {
  breakfast: '1',
  lunch: '2',
  snack: '3',
  dinner: '4',
};

function formatLkr(amount: number): string {
  return Math.round(amount).toLocaleString('en-US');
}

function getInlineNoteMeta(badge: MealBiochemBadge): {
  label: string;
  isWarning: boolean;
} {
  switch (badge.type) {
    case 'vit_c_synergy':
      return { label: 'Vit C + Fe paired', isWarning: false };
    case 'dairy_separated':
      return { label: 'Ca²⁺ isolated', isWarning: false };
    case 'fat_carotenoid_ok':
      return { label: '≥ 5 g micelle fat', isWarning: false };
    case 'fat_warning':
      return { label: 'Low micelle fat', isWarning: true };
    case 'ca_fe_display_warning':
      return { label: 'Ca²⁺/Fe audit', isWarning: true };
  }
}

export function MealPlanGrid({ split }: MealPlanGridProps) {
  const { rulesSummary, meals } = split;

  const mealsById = new Map<MealSlotId, SplitMeal>(
    meals.map((meal) => [meal.id, meal])
  );
  const orderedMeals = CHRONOLOGICAL_ORDER.map((id) => mealsById.get(id)).filter(
    (meal): meal is SplitMeal => meal !== undefined
  );

  return (
    <div>
      {/* Quiet biochemistry timing strip */}
      <div className="px-4 py-2 bg-[var(--surface-soft)] border-b border-[var(--line)] flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-xs text-[var(--muted)]">
        <TimingCheck
          ok={rulesSummary.vitCPlacedWithPrimaryIron}
          text="Vit C + Fe paired"
          title={
            rulesSummary.vitCPlacedWithPrimaryIron
              ? `Vitamin C enhancer co-placed with primary iron meal (${rulesSummary.primaryIronMeal})`
              : 'No Vitamin C enhancer co-placed with primary iron meal'
          }
        />
        <TimingCheck
          ok={rulesSummary.dairySeparated}
          text="Ca²⁺ isolated"
          title={
            rulesSummary.dairySeparated
              ? 'Dairy calcium isolated from iron-dominant Lunch and Dinner'
              : 'Dairy calcium overlaps with an iron-rich main meal'
          }
        />
        <TimingCheck
          ok={rulesSummary.allCarotenoidMealsHaveFat}
          text="≥ 5 g micelle fat"
          title={
            rulesSummary.allCarotenoidMealsHaveFat
              ? 'Every carotenoid-rich meal contains at least 5 g dietary fat for micelle absorption'
              : 'One or more carotenoid meals have less than 5 g fat'
          }
        />
      </div>

      {/* 4 chronological meal slots separated by 1px hairlines */}
      <div className="divide-y divide-[var(--line)]">
        {orderedMeals.map((meal) => (
          <MealSlotRow key={meal.id} meal={meal} />
        ))}
      </div>
    </div>
  );
}

function TimingCheck({
  ok,
  text,
  title,
}: {
  ok: boolean;
  text: string;
  title: string;
}) {
  return (
    <span
      title={title}
      className={`inline-flex items-center gap-2 whitespace-nowrap ${
        ok ? 'text-[var(--muted)]' : 'text-[var(--bio-crimson)]'
      }`}
    >
      <span
        aria-hidden="true"
        className={`h-1.5 w-1.5 shrink-0 rounded-full ${
          ok ? 'bg-[var(--bio-green)]' : 'bg-[var(--bio-crimson)]'
        }`}
      />
      <span>{text}</span>
    </span>
  );
}

function MealSlotRow({ meal }: { meal: SplitMeal }) {
  const isEmpty = meal.portions.length === 0;

  return (
    <section className="px-4 py-3">
      {/* Per-slot header row */}
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 mb-2">
        <div className="flex items-baseline gap-2 flex-wrap min-w-0">
          <span className="font-mono text-xs text-[var(--subtle)] tabular-nums shrink-0">
            {SLOT_NUMBER[meal.id]}
          </span>
          <h3 className="font-display text-sm font-medium text-[var(--fg)] whitespace-nowrap">
            {meal.title}
          </h3>
          {meal.badges.map((badge, idx) => {
            const meta = getInlineNoteMeta(badge);
            return (
              <span
                key={`${meal.id}-badge-${idx}`}
                title={badge.detail}
                className={`inline-flex items-center gap-1 font-mono text-[11px] whitespace-nowrap shrink-0 ${
                  meta.isWarning
                    ? 'rounded-[4px] border border-[var(--bio-crimson-border)] bg-[var(--bio-crimson-soft)] px-1.5 py-0.5 text-[var(--bio-crimson)]'
                    : 'text-[var(--subtle)]'
                }`}
              >
                {meta.isWarning && (
                  <AlertTriangle
                    aria-hidden="true"
                    strokeWidth={1.5}
                    className="h-3.5 w-3.5 shrink-0"
                  />
                )}
                <span>
                  {meta.isWarning ? meta.label : `· ${meta.label}`}
                </span>
              </span>
            );
          })}
        </div>

        <div className="flex items-center gap-2 font-mono tabular-nums shrink-0 whitespace-nowrap ml-auto">
          <span className="text-xs font-medium text-[var(--fg)]">
            Rs. {formatLkr(meal.costLkr)}
          </span>
          <span className="text-xs text-[var(--muted)]">
            {meal.totals.kcal.toLocaleString('en-US')} kcal ·{' '}
            {meal.totals.digestible_protein_g} g prot
          </span>
        </div>
      </div>

      {/* Portion list */}
      {isEmpty ? (
        <p className="py-1 text-xs text-[var(--subtle)]">
          {meal.id === 'snack'
            ? "No dairy or snack fruit in today's optimal basket — activates automatically to isolate dairy Ca²⁺"
            : 'No portions allocated to this meal slot'}
        </p>
      ) : (
        <ul className="divide-y divide-[var(--line)]">
          {meal.portions.map((portion) => (
            <li
              key={`${meal.id}-${portion.food.id}`}
              className="py-2 flex items-center justify-between gap-3"
            >
              <div className="min-w-0 flex flex-col sm:flex-row sm:items-baseline sm:gap-2">
                <span className="font-medium text-sm text-[var(--fg)] leading-5 sm:shrink-0">
                  {portion.food.local_name}
                </span>
                {portion.food.name !== portion.food.local_name && (
                  <span className="text-xs text-[var(--subtle)] leading-4 truncate">
                    <span className="hidden sm:inline">· </span>
                    {portion.food.name}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <span className="font-mono text-xs text-[var(--fg)] tabular-nums whitespace-nowrap">
                  {portion.displayAmount}
                </span>
                <span className="font-mono text-xs text-[var(--muted)] tabular-nums whitespace-nowrap w-16 text-right">
                  Rs. {formatLkr(portion.costLkr)}
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
