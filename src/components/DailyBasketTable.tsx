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
  if (label.includes('bunch')) return `${lead} bch`;
  if (label.includes('nut')) return `${lead} nut`;
  if (label.includes('tablet')) return `${lead} tab`;
  if (label.includes('egg')) return `${lead} egg`;
  return lead;
}

function formatLkr(amount: number): string {
  return amount.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function getQtyLabel(item: BasketItem, horizonDays: 1 | 7): string {
  const f = item.food;
  const qtyGrams = item.grams * horizonDays;
  if (f.is_supplement) {
    const count = Math.round(qtyGrams);
    return `${count} ${count === 1 ? 'tab' : 'tabs'}`;
  }
  if (item.discreteUnits && f.unit_display_name) {
    const units = item.discreteUnits * horizonDays;
    return `${units} ${f.unit_display_name}${units > 1 ? 's' : ''} (${Math.round(qtyGrams)}g)`;
  }
  return qtyGrams >= 1000
    ? `${(qtyGrams / 1000).toFixed(2)} kg`
    : `${Math.round(qtyGrams)} g`;
}

export function DailyBasketTable({
  items,
  totalCostLkr,
  settings,
  horizonDays,
  onEditPrice,
}: DailyBasketTableProps) {
  const formattedTotal = formatLkr(totalCostLkr * horizonDays);

  return (
    <div>
      {/* Mobile (<sm): Stacked Ledger Cards so prices, edit buttons, and totals are 100% visible */}
      <div className="sm:hidden divide-y divide-[var(--line)]">
        {items.map((item) => {
          const f = item.food;
          const cost = item.costLkr * horizonDays;
          const qtyLabel = getQtyLabel(item, horizonDays);

          return (
            <div key={f.id} className="px-4 py-3 space-y-2">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-medium text-[13px] text-[var(--fg)] leading-snug">
                    {f.local_name}
                  </div>
                  {f.name !== f.local_name && (
                    <div className="text-[11px] text-[var(--subtle)] leading-snug">
                      {f.name}
                    </div>
                  )}
                </div>
                <div className="text-right shrink-0 font-mono tabular-nums">
                  <div className="text-xs font-semibold text-[var(--fg)] whitespace-nowrap">
                    Rs. {formatLkr(cost)}
                  </div>
                  <div className="text-[11px] text-[var(--muted)] whitespace-nowrap">
                    {qtyLabel}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1">
                  <ItemTags item={item} settings={settings} />
                  <span className="font-mono text-[10px] text-[var(--subtle)] tabular-nums whitespace-nowrap">
                    Fe {item.effectiveTotals.absorbed_iron_base_mg.toFixed(2)}mg · Ca{' '}
                    {Math.round(item.effectiveTotals.absorbed_calcium_mg)}mg
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => onEditPrice(f.id)}
                  aria-label={`Override price for ${f.local_name}, currently Rs. ${item.resolvedPrice.purchase_unit_price_lkr.toFixed(0)} per ${formatPurchaseUnitSuffix(f.purchase_unit_label)}`}
                  className="inline-flex items-center gap-1.5 rounded-md border border-[var(--line)] bg-[var(--surface-soft)] px-2 py-1 font-mono text-[10.5px] tabular-nums text-[var(--fg)] hover:border-[var(--line-strong)] transition cursor-pointer whitespace-nowrap"
                >
                  <span>
                    Rs. {item.resolvedPrice.purchase_unit_price_lkr.toFixed(0)}/
                    {formatPurchaseUnitSuffix(f.purchase_unit_label)}
                  </span>
                  <SourceBadge source={item.resolvedPrice.source} />
                  <Pencil
                    aria-hidden="true"
                    className="h-3 w-3 text-[var(--muted)] shrink-0"
                  />
                </button>
              </div>
            </div>
          );
        })}

        <div className="px-4 py-3 bg-[var(--surface-soft)] border-t border-[var(--line-strong)] flex items-center justify-between gap-3">
          <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
            {horizonDays === 1 ? 'Total Daily Cost' : 'Total 7-Day Estimate'}
          </span>
          <span className="font-display text-base font-bold text-[var(--bio-green)] tabular-nums whitespace-nowrap">
            Rs. {formattedTotal}
          </span>
        </div>
      </div>

      {/* Tablet & Desktop (sm+): Compact 4-column table that fits 100% inside left card without clipping */}
      <div className="hidden sm:block">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-[var(--surface-soft)] border-b border-[var(--line)] font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--muted)]">
              <th scope="col" className="py-2.5 pl-4 pr-2">
                Reagent / Item
              </th>
              <th scope="col" className="py-2.5 px-2 text-right whitespace-nowrap">
                {horizonDays === 1 ? 'Daily Qty' : '7-Day Qty'}
              </th>
              <th scope="col" className="py-2.5 px-2 text-right whitespace-nowrap">
                Unit Rate
              </th>
              <th scope="col" className="py-2.5 pl-2 pr-4 text-right whitespace-nowrap">
                {horizonDays === 1 ? 'Daily LKR' : '7-Day LKR'}
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-[var(--line)] text-xs">
            {items.map((item) => {
              const f = item.food;
              const cost = item.costLkr * horizonDays;
              const qtyLabel = getQtyLabel(item, horizonDays);

              return (
                <tr
                  key={f.id}
                  className="hover:bg-[var(--surface-soft)] transition-colors group"
                >
                  <td className="py-2.5 pl-4 pr-2">
                    <div className="font-medium text-[13px] text-[var(--fg)] leading-snug">
                      {f.local_name}{' '}
                      {f.name !== f.local_name && (
                        <span className="text-[11px] font-normal text-[var(--subtle)]">
                          · {f.name}
                        </span>
                      )}
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-1">
                      <ItemTags item={item} settings={settings} />
                      <span className="font-mono text-[10px] text-[var(--subtle)] tabular-nums whitespace-nowrap">
                        Fe {item.effectiveTotals.absorbed_iron_base_mg.toFixed(2)}mg · Ca{' '}
                        {Math.round(item.effectiveTotals.absorbed_calcium_mg)}mg
                      </span>
                    </div>
                  </td>

                  <td className="py-2.5 px-2 text-right font-mono text-xs tabular-nums text-[var(--fg)] whitespace-nowrap">
                    {qtyLabel}
                  </td>

                  <td className="py-2.5 px-2 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => onEditPrice(f.id)}
                      aria-label={`Override price for ${f.local_name}, currently Rs. ${item.resolvedPrice.purchase_unit_price_lkr.toFixed(0)} per ${formatPurchaseUnitSuffix(f.purchase_unit_label)}`}
                      className="inline-flex items-center gap-1.5 rounded-md border border-transparent hover:border-[var(--line-strong)] hover:bg-[var(--surface)] px-1.5 py-1 text-right transition cursor-pointer"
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
                      <Pencil
                        aria-hidden="true"
                        className="h-3 w-3 text-[var(--subtle)] group-hover:text-[var(--bio-green)] shrink-0"
                      />
                    </button>
                  </td>

                  <td className="py-2.5 pl-2 pr-4 text-right font-mono text-xs font-semibold text-[var(--fg)] tabular-nums whitespace-nowrap">
                    Rs. {formatLkr(cost)}
                  </td>
                </tr>
              );
            })}
          </tbody>

          <tfoot>
            <tr className="border-t border-[var(--line-strong)] bg-[var(--surface-soft)]">
              <td
                colSpan={3}
                className="py-3 pl-4 pr-2 text-right font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]"
              >
                {horizonDays === 1
                  ? 'Total Daily Cost'
                  : 'Total 7-Day Grocery Estimate'}
              </td>
              <td className="py-3 pl-2 pr-4 text-right font-display text-base font-bold text-[var(--bio-green)] tabular-nums whitespace-nowrap">
                Rs. {formattedTotal}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}

function ItemTags({
  item,
  settings,
}: {
  item: BasketItem;
  settings: OptimizerSettings;
}) {
  const f = item.food;
  return (
    <>
      {f.bioavailability.is_heme_iron && <Tag tone="crimson" label="Heme Fe" />}
      {f.bioavailability.soakable && settings.soakedPulses && (
        <Tag tone="green" label="Soaked ↑Fe/Zn" />
      )}
      {f.bioavailability.phytate_tier === 'high' && !settings.soakedPulses && (
        <Tag tone="amber" label="High Phytate" />
      )}
      {f.bioavailability.oxalate_tier === 'high' && (
        <Tag tone="amber" label="High Oxalate" />
      )}
      {f.id === 'chicken_liver' && <Tag tone="amber" label="Capped ≤25g" />}
      {f.is_splittable_fat && <Tag tone="amber" label="Micelle Fat" />}
      {f.is_dairy && <Tag tone="indigo" label="Dairy Ca" />}
      {f.is_supplement && <Tag tone="green" label="B12 Supplement" />}
    </>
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
