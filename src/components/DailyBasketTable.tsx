import { Pencil } from 'lucide-react';
import type { BasketItem, OptimizerSettings } from '../types/nutrition';

interface DailyBasketTableProps {
  items: BasketItem[];
  totalCostLkr: number;
  settings: OptimizerSettings;
  horizonDays: 1 | 7;
  onEditPrice: (foodId: string) => void;
}

type TagTone = 'green' | 'amber' | 'indigo' | 'crimson';

function tagClasses(tone: TagTone): string {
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

function formatPurchaseUnitSuffix(label: string): string {
  const lead = label.split(' ')[0];
  if (label.includes('kg')) return `${lead}kg`;
  if (label.includes('bunch')) return `${lead} bunch`;
  if (label.includes('nut')) return `${lead} nut`;
  if (label.includes('tablet')) return `${lead} tab`;
  if (label.includes('egg')) return `${lead} egg`;
  return lead;
}

export function DailyBasketTable({
  items,
  totalCostLkr,
  settings,
  horizonDays,
  onEditPrice,
}: DailyBasketTableProps) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="bg-[var(--surface-soft)] border-b border-[var(--line)] font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--muted)]">
            <th className="py-2.5 pl-4 pr-3 whitespace-nowrap">
              Reagent / Item
            </th>
            <th className="py-2.5 px-3 text-right whitespace-nowrap">
              {horizonDays === 1 ? 'Daily Qty' : '7-Day Qty'}
            </th>
            <th className="py-2.5 px-3 text-right whitespace-nowrap">
              Unit Rate
            </th>
            <th className="py-2.5 px-3 text-right whitespace-nowrap">
              ABS FE / CA (daily)
            </th>
            <th className="py-2.5 pl-3 pr-4 text-right whitespace-nowrap">
              {horizonDays === 1 ? 'Daily LKR' : '7-Day LKR'}
            </th>
          </tr>
        </thead>

        <tbody className="divide-y divide-[var(--line)] text-xs">
          {items.map((item) => {
            const f = item.food;
            const qtyGrams = item.grams * horizonDays;
            const cost = item.costLkr * horizonDays;
            const qtyLabel = f.is_supplement
              ? `${Math.round(qtyGrams)} ${Math.round(qtyGrams) === 1 ? 'tab' : 'tabs'}`
              : item.discreteUnits && f.unit_display_name
                ? `${item.discreteUnits * horizonDays} ${f.unit_display_name}${item.discreteUnits * horizonDays > 1 ? 's' : ''} (${Math.round(qtyGrams)}g)`
                : qtyGrams >= 1000
                  ? `${(qtyGrams / 1000).toFixed(2)} kg`
                  : `${Math.round(qtyGrams)} g`;

            return (
              <tr
                key={f.id}
                className="hover:bg-[var(--surface-soft)] transition-colors group"
              >
                <td className="py-2.5 pl-4 pr-3">
                  <div className="font-medium text-[13px] text-[var(--fg)]">
                    {f.local_name}{' '}
                    {f.name !== f.local_name && (
                      <span className="text-[11px] font-normal text-[var(--subtle)]">
                        · {f.name}
                      </span>
                    )}
                  </div>
                  <div className="mt-1 flex flex-wrap gap-1">
                    {f.bioavailability.is_heme_iron && (
                      <Tag tone="crimson" label="Heme Fe" />
                    )}
                    {f.bioavailability.soakable && settings.soakedPulses && (
                      <Tag tone="green" label="Soaked ↑Fe/Zn" />
                    )}
                    {f.bioavailability.phytate_tier === 'high' &&
                      !settings.soakedPulses && (
                        <Tag tone="amber" label="High Phytate" />
                      )}
                    {f.bioavailability.oxalate_tier === 'high' && (
                      <Tag tone="amber" label="High Oxalate" />
                    )}
                    {f.id === 'chicken_liver' && (
                      <Tag tone="amber" label="Capped ≤25g" />
                    )}
                    {f.is_splittable_fat && (
                      <Tag tone="amber" label="Micelle Fat" />
                    )}
                    {f.is_dairy && <Tag tone="indigo" label="Dairy Ca" />}
                    {f.is_supplement && (
                      <Tag tone="green" label="B12 Supplement" />
                    )}
                  </div>
                </td>

                <td className="py-2.5 px-3 text-right font-mono text-xs tabular-nums text-[var(--fg)] whitespace-nowrap">
                  {qtyLabel}
                </td>

                <td className="py-2.5 px-3 text-right whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => onEditPrice(f.id)}
                    className="inline-flex items-center gap-1.5 rounded-md border border-transparent hover:border-[var(--line-strong)] hover:bg-[var(--surface)] px-2 py-1 text-right transition cursor-pointer"
                    title="Override price in Local Pola Drawer"
                  >
                    <div className="font-mono tabular-nums leading-tight text-right">
                      <div className="text-[11px] text-[var(--fg)]">
                        Rs. {item.resolvedPrice.purchase_unit_price_lkr.toFixed(0)}
                        <span className="text-[var(--subtle)]">
                          /{formatPurchaseUnitSuffix(f.purchase_unit_label)}
                        </span>
                      </div>
                      <div className="text-[9.5px] text-[var(--subtle)]">
                        Rs. {item.resolvedPrice.lkr_per_100g_edible.toFixed(0)}/100g
                      </div>
                    </div>
                    <SourceBadge source={item.resolvedPrice.source} />
                    <Pencil className="h-3 w-3 text-[var(--subtle)] group-hover:text-[var(--bio-green)] shrink-0" />
                  </button>
                </td>

                <td className="py-2.5 px-3 text-right font-mono text-[11px] text-[var(--muted)] tabular-nums whitespace-nowrap">
                  {item.effectiveTotals.absorbed_iron_base_mg.toFixed(2)}mg /{' '}
                  {Math.round(item.effectiveTotals.absorbed_calcium_mg)}mg
                </td>

                <td className="py-2.5 pl-3 pr-4 text-right font-mono text-xs font-semibold text-[var(--fg)] tabular-nums whitespace-nowrap">
                  Rs. {cost.toFixed(2)}
                </td>
              </tr>
            );
          })}
        </tbody>

        <tfoot>
          <tr className="border-t border-[var(--line-strong)] bg-[var(--surface-soft)]">
            <td
              colSpan={4}
              className="py-3 pl-4 pr-3 text-right font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]"
            >
              {horizonDays === 1
                ? 'Total Daily Cost'
                : 'Total 7-Day Grocery Estimate'}
            </td>
            <td className="py-3 pl-3 pr-4 text-right font-display text-base font-bold text-[var(--bio-green)] tabular-nums whitespace-nowrap">
              Rs. {(totalCostLkr * horizonDays).toFixed(2)}
            </td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}

function Tag({ tone, label }: { tone: TagTone; label: string }) {
  return (
    <span
      className={`rounded border px-1.5 py-0.5 font-mono text-[9.5px] font-medium whitespace-nowrap ${tagClasses(
        tone
      )}`}
    >
      {label}
    </span>
  );
}

function SourceBadge({ source }: { source: string }) {
  const label =
    source === 'pola_override'
      ? 'POLA'
      : source === 'cargills'
        ? 'CRG'
        : source === 'keells'
          ? 'KLS'
          : source === 'arpico'
            ? 'ARP'
            : 'SEED';

  const isPola = source === 'pola_override';

  return (
    <span
      className={`rounded border px-1.5 py-0.5 font-mono text-[9px] font-semibold whitespace-nowrap ${
        isPola
          ? 'border-[var(--bio-green-border)] bg-[var(--bio-green-soft)] text-[var(--bio-green)]'
          : 'border-[var(--line)] bg-[var(--surface-soft)] text-[var(--muted)]'
      }`}
    >
      {label}
    </span>
  );
}
