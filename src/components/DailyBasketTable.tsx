import { useState } from 'react';
import { Pencil } from 'lucide-react';
import type { BasketItem, OptimizerSettings } from '../types/nutrition';

interface DailyBasketTableProps {
  items: BasketItem[];
  totalCostLkr: number;
  settings: OptimizerSettings;
  onEditPrice: (foodId: string) => void;
}

export function DailyBasketTable({
  items,
  totalCostLkr,
  settings,
  onEditPrice,
}: DailyBasketTableProps) {
  const [days, setDays] = useState<1 | 7>(1);

  return (
    <div className="space-y-5">
      {/* Header + 1d / 7d Accent Toggle */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[var(--fg)]">
            Colombo Grocery Ledger ({items.length} Reagents)
          </h2>
          <p className="text-sm text-[var(--fg-muted)] mt-1">
            Normalized edible weights, anti-nutrient flags, and live retailer or
            local <span className="italic">pola</span> unit pricing.
          </p>
        </div>

        <div className="inline-flex items-center rounded-full border border-[var(--line)] bg-black p-1 self-start sm:self-auto">
          {([1, 7] as const).map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setDays(d)}
              className={`rounded-full px-3.5 py-1 font-mono text-[11px] font-medium transition cursor-pointer ${
                days === d
                  ? 'btn-accent font-semibold'
                  : 'text-[var(--fg-muted)] hover:text-[var(--fg)]'
              }`}
            >
              {d === 1 ? 'Daily (1d)' : 'Weekly Shop (7d)'}
            </button>
          ))}
        </div>
      </div>

      {/* Ledger Table Card */}
      <div className="lab-card rounded-2xl p-5 overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-dashed border-[var(--line-strong)] font-mono text-[10px] font-semibold uppercase tracking-[0.11em] text-[var(--accent-text)]">
              <th className="py-2.5 pr-3">Item & Bio-Metadata</th>
              <th className="py-2.5 px-3 text-right">
                {days === 1 ? 'Daily Qty' : '7-Day Qty'}
              </th>
              <th className="py-2.5 px-3 text-right">Unit Rate</th>
              <th className="py-2.5 px-3 text-right">Abs Fe / Ca</th>
              <th className="py-2.5 pl-3 text-right">
                {days === 1 ? 'Daily LKR' : '7-Day LKR'}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--line)] text-xs">
            {items.map((item) => {
              const f = item.food;
              const qtyGrams = item.grams * days;
              const cost = item.costLkr * days;
              const qtyLabel = f.is_supplement
                ? `${Math.round(qtyGrams)} ${Math.round(qtyGrams) === 1 ? 'tab' : 'tabs'}`
                : item.discreteUnits && f.unit_display_name
                  ? `${item.discreteUnits * days} ${f.unit_display_name}${item.discreteUnits * days > 1 ? 's' : ''} (${Math.round(qtyGrams)}g)`
                  : qtyGrams >= 1000
                    ? `${(qtyGrams / 1000).toFixed(2)} kg`
                    : `${Math.round(qtyGrams)} g`;

              return (
                <tr
                  key={f.id}
                  className="hover:bg-white/[0.025] transition-colors group"
                >
                  <td className="py-3 pr-3">
                    <div className="font-medium text-[var(--fg)]">
                      {f.local_name}{' '}
                      {f.name !== f.local_name && (
                        <span className="text-[var(--fg-subtle)] font-normal">
                          · {f.name}
                        </span>
                      )}
                    </div>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {f.bioavailability.is_heme_iron && (
                        <Tag variant="rose" label="Heme Fe" />
                      )}
                      {f.bioavailability.soakable && settings.soakedPulses && (
                        <Tag variant="accent" label="Soaked ↑Fe/Zn" />
                      )}
                      {f.bioavailability.phytate_tier === 'high' &&
                        !settings.soakedPulses && (
                          <Tag variant="amber" label="High Phytate" />
                        )}
                      {f.bioavailability.oxalate_tier === 'high' && (
                        <Tag variant="amber" label="High Oxalate" />
                      )}
                      {f.is_splittable_fat && (
                        <Tag variant="accent" label="Micelle Fat" />
                      )}
                      {f.is_dairy && <Tag variant="neutral" label="Dairy Ca" />}
                      {f.id === 'chicken_liver' && (
                        <Tag variant="amber" label="Capped ≤25g" />
                      )}
                      {f.is_supplement && (
                        <Tag variant="accent" label="B12 Supplement" />
                      )}
                    </div>
                  </td>

                  <td className="py-3 px-3 text-right font-mono tabular-nums text-[var(--fg)] whitespace-nowrap">
                    {qtyLabel}
                  </td>

                  <td className="py-3 px-3 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => onEditPrice(f.id)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-transparent hover:border-[var(--line-strong)] hover:bg-black px-2 py-1 text-right transition cursor-pointer"
                      title="Override price in Local Pola Drawer"
                    >
                      <span className="font-mono text-[11px] text-[var(--fg-muted)] tabular-nums">
                        Rs. {item.resolvedPrice.purchase_unit_price_lkr.toFixed(0)}
                        <span className="text-[var(--fg-subtle)]">
                          /{f.purchase_unit_label.split(' ')[0]}
                          {f.purchase_unit_label.includes('kg')
                            ? 'kg'
                            : f.purchase_unit_label.includes('bunch')
                              ? ' bunch'
                              : f.purchase_unit_label.includes('nut')
                                ? ' nut'
                                : f.purchase_unit_label.includes('tablet')
                                  ? ' tab'
                                  : f.purchase_unit_label.includes('egg')
                                    ? ' egg'
                                    : ''}
                        </span>
                      </span>
                      <SourceBadge source={item.resolvedPrice.source} />
                      <Pencil className="h-3 w-3 text-[var(--fg-subtle)] group-hover:text-[var(--accent-text)]" />
                    </button>
                  </td>

                  <td className="py-3 px-3 text-right font-mono text-[11px] text-[var(--fg-muted)] tabular-nums whitespace-nowrap">
                    {item.effectiveTotals.absorbed_iron_base_mg.toFixed(2)}mg /{' '}
                    {Math.round(item.effectiveTotals.absorbed_calcium_mg)}mg
                  </td>

                  <td className="py-3 pl-3 text-right font-mono font-semibold text-[var(--accent-text)] tabular-nums whitespace-nowrap">
                    Rs. {cost.toFixed(2)}
                  </td>
                </tr>
              );
            })}
          </tbody>
          <tfoot>
            <tr className="border-t border-dashed border-[var(--line-strong)] font-mono text-xs">
              <td
                colSpan={4}
                className="pt-3.5 text-right uppercase tracking-wider text-[11px] text-[var(--fg-muted)]"
              >
                {days === 1
                  ? 'Total Daily Cost'
                  : 'Total 7-Day Grocery Estimate'}
              </td>
              <td className="pt-3.5 pl-3 text-right font-display font-bold text-[var(--accent-text)] text-base tabular-nums">
                Rs. {(totalCostLkr * days).toFixed(2)}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}

function Tag({
  variant,
  label,
}: {
  variant: 'accent' | 'amber' | 'rose' | 'neutral';
  label: string;
}) {
  const cls =
    variant === 'accent'
      ? 'pill-accent-soft'
      : variant === 'amber'
        ? 'border border-amber-400/35 bg-amber-400/10 text-amber-300'
        : variant === 'rose'
          ? 'border border-rose-400/35 bg-rose-400/10 text-rose-300'
          : 'border border-[var(--line)] bg-black text-[var(--fg-muted)]';
  return (
    <span className={`rounded px-1.5 py-0.25 font-mono text-[9.5px] ${cls}`}>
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

  return (
    <span
      className={`rounded px-1.5 py-0.25 font-mono text-[9px] font-semibold ${
        source === 'pola_override'
          ? 'pill-accent-soft'
          : 'border border-[var(--line)] bg-black text-[var(--fg-subtle)]'
      }`}
    >
      {label}
    </span>
  );
}
