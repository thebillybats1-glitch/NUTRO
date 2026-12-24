import { useEffect, useMemo, useState } from 'react';
import { RotateCcw, Search, Store, X } from 'lucide-react';
import type {
  FoodItem,
  PricesDataset,
  ResolvedPrice,
  UserPriceOverride,
} from '../types/nutrition';
import { purchasePriceToPer100gEdible } from '../engine/price_resolver';

export interface PolaOverrideDrawerProps {
  isOpen: boolean;
  focusFoodId: string | null;
  foods: FoodItem[];
  pricesDataset: PricesDataset;
  resolvedPrices: Record<string, ResolvedPrice>;
  overrides: Record<string, UserPriceOverride>;
  onSaveOverride: (food: FoodItem, purchaseUnitPriceLkr: number) => void;
  onRemoveOverride: (foodId: string) => void;
  onResetAll: () => void;
  onClose: () => void;
}

type FilterTab =
  | 'all'
  | 'grain_staple'
  | 'pulse_legume'
  | 'leafy_green'
  | 'vegetable'
  | 'protein_animal'
  | 'fat_coconut'
  | 'overridden';

const TABS: Array<{ id: FilterTab; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'grain_staple', label: 'Grains' },
  { id: 'pulse_legume', label: 'Pulses & Soy' },
  { id: 'leafy_green', label: 'Greens / Pala' },
  { id: 'vegetable', label: 'Vegetables' },
  { id: 'protein_animal', label: 'Fish, Eggs & Dairy' },
  { id: 'fat_coconut', label: 'Pol & Oils' },
  { id: 'overridden', label: 'Overrides' },
];

export function PolaOverrideDrawer({
  isOpen,
  focusFoodId,
  foods,
  pricesDataset,
  resolvedPrices,
  overrides,
  onSaveOverride,
  onRemoveOverride,
  onResetAll,
  onClose,
}: PolaOverrideDrawerProps) {
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState<FilterTab>('all');
  const [draftValues, setDraftValues] = useState<Record<string, string>>({});

  useEffect(() => {
    if (isOpen && focusFoodId) {
      const target = foods.find((f) => f.id === focusFoodId);
      if (target) {
        setQuery(target.local_name);
        setTab('all');
      }
    }
  }, [isOpen, focusFoodId, foods]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const filteredFoods = useMemo(() => {
    const q = query.trim().toLowerCase();
    return foods.filter((f) => {
      if (tab === 'overridden') {
        if (!overrides[f.id] && !resolvedPrices[f.id]?.is_overridden) return false;
      } else if (tab === 'pulse_legume') {
        if (f.category !== 'pulse_legume' && f.category !== 'packaged_protein')
          return false;
      } else if (tab === 'protein_animal') {
        if (
          f.category !== 'fish_seafood' &&
          f.category !== 'meat_poultry' &&
          f.category !== 'egg' &&
          f.category !== 'dairy' &&
          f.category !== 'supplement'
        )
          return false;
      } else if (tab !== 'all') {
        if (f.category !== tab) return false;
      }

      if (!q) return true;
      return (
        f.name.toLowerCase().includes(q) ||
        f.local_name.toLowerCase().includes(q) ||
        f.id.toLowerCase().includes(q) ||
        f.category.toLowerCase().includes(q)
      );
    });
  }, [foods, query, tab, overrides, resolvedPrices]);

  if (!isOpen) return null;

  const overrideCount = Object.keys(overrides).length;

  const commitDraft = (food: FoodItem) => {
    const raw = draftValues[food.id];
    if (raw === undefined) return;
    const parsed = Number(raw);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setDraftValues((prev) => {
        const copy = { ...prev };
        delete copy[food.id];
        return copy;
      });
      return;
    }
    onSaveOverride(food, parsed);
    setDraftValues((prev) => {
      const copy = { ...prev };
      delete copy[food.id];
      return copy;
    });
  };

  const handleRemoveOverride = (foodId: string) => {
    setDraftValues((prev) => {
      if (!(foodId in prev)) return prev;
      const copy = { ...prev };
      delete copy[foodId];
      return copy;
    });
    onRemoveOverride(foodId);
  };

  const handleResetAll = () => {
    setDraftValues({});
    onResetAll();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/35 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Pola & Custom Price Overrides"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-xl bg-[var(--surface)] text-[var(--fg)] border-l border-[var(--line)] shadow-2xl h-full flex flex-col">
        {/* Header */}
        <div className="px-5 py-4 border-b border-[var(--line)] flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--subtle)]">
              <Store className="h-3 w-3 text-[var(--bio-green)] shrink-0" />
              <span>LOCAL POLA CALIBRATION</span>
            </div>
            <h2 className="font-display text-lg font-bold text-[var(--fg)] mt-1 leading-tight">
              Pola &amp; Custom Price Overrides
            </h2>
            <p className="text-xs text-[var(--muted)] mt-0.5 truncate">
              Override any quote locally; solver recalculates instantly in LKR/100g edible.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {overrideCount > 0 && (
              <button
                type="button"
                onClick={handleResetAll}
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--bio-crimson-border)] bg-[var(--bio-crimson-soft)] px-2.5 py-1.5 font-mono text-[11px] font-medium text-[var(--bio-crimson)] hover:opacity-90 transition cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="h-3 w-3" />
                Reset ({overrideCount})
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close drawer"
              className="rounded-lg border border-[var(--line)] bg-[var(--surface)] p-1.5 text-[var(--muted)] hover:border-[var(--line-strong)] hover:text-[var(--fg)] transition cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Search & Category Filter Bar */}
        <div className="p-4 border-b border-[var(--line)] bg-[var(--surface-soft)] space-y-2.5">
          <div className="relative">
            <Search className="h-3.5 w-3.5 text-[var(--subtle)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search local name or item (e.g. Gotukola, Parippu, Pol, Lanka Soy, B12)..."
              className="w-full rounded-lg border border-[var(--line-strong)] bg-[var(--surface)] pl-9 pr-8 py-2 text-xs text-[var(--fg)] placeholder:text-[var(--subtle)] focus:outline-none focus:border-[var(--bio-green)] transition"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-[var(--subtle)] hover:text-[var(--fg)] transition cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {TABS.map((t) => {
              const isActive = tab === t.id;
              const label =
                t.id === 'overridden' && overrideCount > 0
                  ? `${t.label} (${overrideCount})`
                  : t.label;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`whitespace-nowrap rounded-full border px-2.5 py-1 font-mono text-[11px] font-medium transition cursor-pointer ${
                    isActive
                      ? 'bg-[var(--bio-green)] text-[var(--on-green)] border-[var(--bio-green)] font-semibold'
                      : 'bg-[var(--surface)] text-[var(--muted)] border-[var(--line)] hover:border-[var(--line-strong)] hover:text-[var(--fg)]'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Food List */}
        <div className="flex-1 overflow-y-auto divide-y divide-[var(--line)] px-4">
          {filteredFoods.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <p className="text-xs text-[var(--muted)]">
                No food items match your current filter.
              </p>
              {(query || tab !== 'all') && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    setTab('all');
                  }}
                  className="inline-flex items-center rounded-lg border border-[var(--line-strong)] bg-[var(--surface)] px-3 py-1.5 font-mono text-[11px] font-medium text-[var(--fg)] hover:bg-[var(--surface-soft)] transition cursor-pointer"
                >
                  Show all items
                </button>
              )}
            </div>
          ) : (
            filteredFoods.map((food) => {
              const resolved = resolvedPrices[food.id];
              const entry = pricesDataset.items[food.id];
              const hasDirectOverride = Boolean(overrides[food.id]);
              const isDerivedOverride =
                !hasDirectOverride && Boolean(resolved?.is_overridden);

              const basePurchasePrice = resolved?.purchase_unit_price_lkr ?? 0;
              const basePer100g = resolved?.lkr_per_100g_edible ?? 0;

              const inputVal =
                draftValues[food.id] ?? String(Math.round(basePurchasePrice));

              const previewPer100g =
                draftValues[food.id] && Number(draftValues[food.id]) > 0
                  ? purchasePriceToPer100gEdible(
                      Number(draftValues[food.id]),
                      food
                    )
                  : basePer100g;

              return (
                <div
                  key={food.id}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-display text-sm font-semibold text-[var(--fg)]">
                        {food.local_name}
                      </span>
                      {food.name !== food.local_name && (
                        <span className="text-xs text-[var(--muted)]">
                          {food.name}
                        </span>
                      )}
                      {hasDirectOverride && (
                        <span className="rounded border border-[color-mix(in_srgb,var(--bio-green)_28%,transparent)] bg-[var(--bio-green-soft,color-mix(in_srgb,var(--bio-green)_10%,transparent))] px-1.5 py-0.5 font-mono text-[9.5px] font-semibold tracking-wide text-[var(--bio-green)]">
                          POLA
                        </span>
                      )}
                      {isDerivedOverride && (
                        <span className="rounded border border-[color-mix(in_srgb,var(--bio-green)_28%,transparent)] bg-[var(--bio-green-soft,color-mix(in_srgb,var(--bio-green)_10%,transparent))] px-1.5 py-0.5 font-mono text-[9.5px] font-semibold tracking-wide text-[var(--bio-green)]">
                          SYNCED FROM POL
                        </span>
                      )}
                    </div>

                    {entry && (
                      <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 font-mono text-[10px] text-[var(--subtle)] tabular-nums">
                        <span>Unit: {food.purchase_unit_label}</span>
                        {entry.quotes.cargills && (
                          <span>
                            · CRG Rs. {entry.quotes.cargills.raw_price_lkr}
                          </span>
                        )}
                        {entry.quotes.keells && (
                          <span>
                            · KLS Rs. {entry.quotes.keells.raw_price_lkr}
                          </span>
                        )}
                        {entry.quotes.arpico && (
                          <span>
                            · ARP Rs. {entry.quotes.arpico.raw_price_lkr}
                          </span>
                        )}
                      </div>
                    )}

                    {food.id === 'pol_grated_fresh' && (
                      <p className="font-mono text-[10px] text-[var(--bio-green)]">
                        Editing coconut nut price automatically updates
                        fresh-squeezed Pol Kiri (1 nut → 400ml extract).
                      </p>
                    )}
                  </div>

                  {/* Editable LKR Input */}
                  <div className="flex items-center gap-2 shrink-0">
                    <div className="flex flex-col items-end">
                      <div className="flex items-center rounded-lg border border-[var(--line-strong)] bg-[var(--surface)] px-2.5 py-1.5 focus-within:border-[var(--bio-green)] transition">
                        <span className="font-mono text-[11px] text-[var(--subtle)] mr-1.5">
                          Rs.
                        </span>
                        <input
                          type="number"
                          min={1}
                          step={1}
                          value={inputVal}
                          onChange={(e) =>
                            setDraftValues((prev) => ({
                              ...prev,
                              [food.id]: e.target.value,
                            }))
                          }
                          onBlur={() => commitDraft(food)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') commitDraft(food);
                          }}
                          aria-label={`Price for ${food.name}`}
                          className="w-20 bg-transparent font-mono text-xs font-semibold text-[var(--fg)] text-right focus:outline-none tabular-nums"
                        />
                      </div>
                      <span className="mt-1 font-mono text-[10px] text-[var(--subtle)] tabular-nums">
                        {food.is_supplement
                          ? `Rs. ${Number(inputVal || 0).toFixed(0)} / tablet`
                          : `Rs. ${previewPer100g.toFixed(1)} / 100g edible`}
                      </span>
                    </div>

                    {hasDirectOverride && (
                      <button
                        type="button"
                        onClick={() => handleRemoveOverride(food.id)}
                        title="Revert to supermarket price"
                        aria-label={`Revert ${food.name} to supermarket price`}
                        className="rounded-lg border border-[var(--line)] bg-[var(--surface)] p-2 text-[var(--muted)] hover:border-[var(--bio-crimson-border)] hover:bg-[var(--bio-crimson-soft)] hover:text-[var(--bio-crimson)] transition cursor-pointer"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-3.5 border-t border-[var(--line)] bg-[var(--surface-soft)] flex items-center justify-between gap-3 font-mono text-[11px] text-[var(--muted)]">
          <span className="truncate">
            Baseline: {pricesDataset.location} ·{' '}
            {new Date(pricesDataset.generated_at).toLocaleDateString()}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-[var(--bio-green)] text-[var(--on-green)] px-4 py-1.5 font-sans text-xs font-semibold hover:opacity-95 transition cursor-pointer shrink-0"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
