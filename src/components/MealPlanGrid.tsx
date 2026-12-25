import {
  AlertTriangle,
  Droplets,
  Shield,
  Sparkles,
} from 'lucide-react';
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

const SLOT_INDEX: Record<MealSlotId, string> = {
  breakfast: '01',
  lunch: '02',
  snack: '03',
  dinner: '04',
};

type PigmentTone = 'green' | 'amber' | 'indigo' | 'crimson';

function pillClasses(tone: PigmentTone): string {
  switch (tone) {
    case 'green':
      return 'border-[var(--bio-green-border)] bg-[var(--bio-green-soft)] text-[var(--bio-green)]';
    case 'amber':
      return 'border-[var(--bio-amber-border)] bg-[var(--bio-amber-soft)] text-[var(--bio-amber)]';
    case 'indigo':
      return 'border-[var(--bio-indigo-border)] bg-[var(--bio-indigo-soft)] text-[var(--bio-indigo)]';
    case 'crimson':
      return 'border-[var(--bio-crimson-border)] bg-[var(--bio-crimson-soft)] text-[var(--bio-crimson)]';
  }
}

function getInlineBadgeMeta(badge: MealBiochemBadge): {
  label: string;
  tone: PigmentTone;
  isWarning: boolean;
} {
  switch (badge.type) {
    case 'vit_c_synergy':
      return {
        label: '+ Vit C · Fe Synergy',
        tone: 'amber',
        isWarning: false,
      };
    case 'dairy_separated':
      return {
        label: 'Ca²⁺ Isolated',
        tone: 'indigo',
        isWarning: false,
      };
    case 'fat_carotenoid_ok':
      return {
        label: '≥ 5 g Micelle Fat',
        tone: 'amber',
        isWarning: false,
      };
    case 'fat_warning':
      return {
        label: 'Low Micelle Fat',
        tone: 'crimson',
        isWarning: true,
      };
    case 'ca_fe_display_warning':
      return {
        label: 'Ca²⁺/Fe Audit',
        tone: 'crimson',
        isWarning: true,
      };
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
      {/* Compact top bio-timing summary strip */}
      <div className="px-4 py-2 bg-[var(--surface-soft)] border-b border-[var(--line)] flex flex-wrap items-center gap-1.5">
        <SummaryPill
          tone={rulesSummary.vitCPlacedWithPrimaryIron ? 'amber' : 'crimson'}
          icon={<Sparkles aria-hidden="true" className="h-3 w-3 shrink-0" />}
          text="+ Vit C · Fe Synergy"
          title={
            rulesSummary.vitCPlacedWithPrimaryIron
              ? `Vitamin C enhancer co-placed with primary iron meal (${rulesSummary.primaryIronMeal}).`
              : 'No Vitamin C enhancer co-placed with primary iron meal.'
          }
        />
        <SummaryPill
          tone={rulesSummary.dairySeparated ? 'indigo' : 'crimson'}
          icon={<Shield aria-hidden="true" className="h-3 w-3 shrink-0" />}
          text="Ca²⁺ Isolated"
          title={
            rulesSummary.dairySeparated
              ? 'Dairy calcium isolated from iron-dominant Lunch & Dinner.'
              : 'Dairy calcium overlaps with an iron-rich main meal.'
          }
        />
        <SummaryPill
          tone={rulesSummary.allCarotenoidMealsHaveFat ? 'amber' : 'crimson'}
          icon={<Droplets aria-hidden="true" className="h-3 w-3 shrink-0" />}
          text="≥ 5 g Micelle Fat"
          title={
            rulesSummary.allCarotenoidMealsHaveFat
              ? 'Every carotenoid-rich meal contains at least 5 g dietary fat for micelle absorption.'
              : 'One or more carotenoid meals have less than 5 g fat.'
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

function SummaryPill({
  tone,
  icon,
  text,
  title,
}: {
  tone: PigmentTone;
  icon: React.ReactNode;
  text: string;
  title: string;
}) {
  return (
    <span
      title={title}
      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[10px] font-medium whitespace-nowrap shrink-0 ${pillClasses(
        tone
      )}`}
    >
      {icon}
      <span>{text}</span>
    </span>
  );
}

function MealSlotRow({ meal }: { meal: SplitMeal }) {
  const isEmpty = meal.portions.length === 0;

  return (
    <section className="px-4 py-2.5">
      {/* Compact per-slot header row */}
      <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1 mb-1.5">
        <div className="flex items-center gap-2 flex-wrap min-w-0">
          <span className="whitespace-nowrap shrink-0 font-mono text-[10px] font-semibold tabular-nums px-1.5 py-0.5 rounded bg-[var(--surface-soft)] border border-[var(--line)] text-[var(--muted)]">
            SLOT {SLOT_INDEX[meal.id]}
          </span>
          <h3 className="font-display text-sm font-bold text-[var(--fg)] whitespace-nowrap">
            {meal.title}
          </h3>
          {meal.badges.map((badge, idx) => {
            const meta = getInlineBadgeMeta(badge);
            return (
              <span
                key={`${meal.id}-badge-${idx}`}
                title={badge.detail}
                className={`inline-flex items-center gap-1 rounded-full border px-1.5 py-0.5 font-mono text-[10px] font-medium whitespace-nowrap shrink-0 ${pillClasses(
                  meta.tone
                )}`}
              >
                {meta.isWarning && (
                  <AlertTriangle aria-hidden="true" className="h-2.5 w-2.5 shrink-0" />
                )}
                <span>{meta.label}</span>
              </span>
            );
          })}
        </div>

        <div className="flex items-center gap-2 font-mono tabular-nums shrink-0 whitespace-nowrap ml-auto">
          <span className="text-xs font-semibold text-[var(--fg)]">
            Rs. {Math.round(meal.costLkr)}
          </span>
          <span className="text-[11px] text-[var(--muted)]">
            {meal.totals.kcal} kcal · {meal.totals.digestible_protein_g}g prot
          </span>
        </div>
      </div>

      {/* Compact portion list */}
      {isEmpty ? (
        <p className="py-1 text-xs italic text-[var(--subtle)]">
          {meal.id === 'snack'
            ? "No dairy or snack fruit in today's optimal basket — activates automatically to isolate dairy Ca²⁺."
            : 'No portions allocated to this meal slot.'}
        </p>
      ) : (
        <ul className="divide-y divide-[var(--line)]">
          {meal.portions.map((portion) => (
            <li
              key={`${meal.id}-${portion.food.id}`}
              className="py-1.5 flex items-center justify-between gap-3"
            >
              <div className="min-w-0 flex flex-col sm:flex-row sm:items-baseline sm:gap-1.5">
                <span className="font-medium text-[13px] text-[var(--fg)] leading-snug sm:shrink-0">
                  {portion.food.local_name}
                </span>
                {portion.food.name !== portion.food.local_name && (
                  <span className="text-[11px] text-[var(--subtle)] leading-snug truncate">
                    <span className="hidden sm:inline">· </span>
                    {portion.food.name}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <span className="font-mono text-xs font-medium text-[var(--fg)] tabular-nums whitespace-nowrap">
                  {portion.displayAmount}
                </span>
                <span className="font-mono text-[11px] text-[var(--subtle)] tabular-nums whitespace-nowrap w-14 text-right">
                  Rs. {Math.round(portion.costLkr)}
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
