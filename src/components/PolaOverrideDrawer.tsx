import { useEffect, useMemo, useState } from 'react';
import { RotateCcw, Search, Store, X } from 'lucide-react';
import type {
  FoodItem,
  PricesDataset,
  ResolvedPrice,
  UserPriceOverride,
} from '../types/nutrition';
import { purchasePriceToPer100gEdible } from '../engine/price_resolver';

interface PolaOverrideDrawerProps {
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
  | 'leafy_green'
  | 'vegetable'
  | 'grain_staple'
  | 'pulse_legume'
  | 'fat_coconut'
  | 'protein_animal'
  | 'overridden';

const TABS: Array<{ id: FilterTab; label: string }> = [
  { id: 'all', label: 'All (83)' },
  { id: 'leafy_green', label: 'Greens / Pala' },
  { id: 'vegetable', label: 'Vegetables' },
  { id: 'grain_staple', label: 'Grains' },
  { id: 'pulse_legume', label: 'Pulses & Soy' },
  { id: 'fat_coconut', label: 'Pol & Oils' },
  { id: 'protein_animal', label: 'Fish, Egg, Dairy' },
  { id: 'overridden', label: 'My Overrides' },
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

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/85 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Local Pola Price Overrides"
    >
      <div className="w-full max-w-2xl bg-[#050508] border-l border-dashed border-[var(--line-strong)] h-full flex flex-col">
        {/* Header */}
        <div className="p-5 border-b border-dashed border-[var(--line)] flex items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--accent-text)]">
              <Store className="h-3.5 w-3.5" />
              <span>IndexedDB Local Calibration</span>
            </div>
            <h2 className="font-display text-xl font-bold text-[var(--fg)] mt-1">
              Local <span className="italic">Pola</span> & Custom Price Overrides
            </h2>
            <p className="text-xs text-[var(--fg-muted)] mt-0.5">
              Override any supermarket quote locally. Solver re-runs instantly in
              LKR/100g edible.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {overrideCount > 0 && (
              <button
                type="button"
                onClick={onResetAll}
                className="inline-flex items-center gap-1 rounded-full border border-rose-500/35 bg-rose-500/10 px-3 py-1.5 font-mono text-[11px] font-medium text-rose-300 hover:bg-rose-500/20 transition cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" />
                Reset ({overrideCount})
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close drawer"
              className="rounded-full border border-[var(--line-strong)] bg-black p-2 text-[var(--fg-muted)] hover:text-[var(--fg)] transition cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="lab-ruler-ticks h-2.5 w-full opacity-70" />

        {/* Search & Category Tabs */}
        <div className="p-4 border-b border-dashed border-[var(--line)] space-y-3 bg-black/60">
          <div className="relative">
            <Search className="h-4 w-4 text-[var(--fg-subtle)] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search local name or item (e.g. Gotukola, Parippu, Pol, Lanka Soy, B12)..."
              className="w-full rounded-xl border border-[var(--line-strong)] bg-black pl-10 pr-4 py-2 text-xs text-[var(--fg)] placeholder:text-[var(--fg-subtle)] focus:outline-none focus:border-[var(--accent)]"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`shrink-0 rounded-full px-3 py-1 font-mono text-[11px] font-medium transition cursor-pointer ${
                  tab === t.id
                    ? 'btn-accent font-semibold'
                    : 'bg-black text-[var(--fg-muted)] border border-[var(--line)] hover:text-[var(--fg)]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* List */}
        <div className="flex-1 overflow-y-auto divide-y divide-[var(--line)] px-4">
          {filteredFoods.map((food) => {
            const resolved = resolvedPrices[food.id];
            const entry = pricesDataset.items[food.id];
            const hasDirectOverride = Boolean(overrides[food.id]);
            const isDerivedOverride =
              !hasDirectOverride && resolved?.is_overridden;

            const inputVal =
              draftValues[food.id] ??
              String(Math.round(resolved.purchase_unit_price_lkr));

            const previewPer100g =
              draftValues[food.id] && Number(draftValues[food.id]) > 0
                ? purchasePriceToPer100gEdible(
                    Number(draftValues[food.id]),
                    food
                  )
                : resolved.lkr_per_100g_edible;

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
                      <span className="text-[11px] text-[var(--fg-subtle)]">
                        {food.name}
                      </span>
                    )}
                    {hasDirectOverride && (
                      <span className="pill-accent-soft rounded px-1.5 py-0.25 font-mono text-[9.5px] font-semibold">
                        POLA OVERRIDE
                      </span>
                    )}
                    {isDerivedOverride && (
                      <span className="pill-accent-soft rounded px-1.5 py-0.25 font-mono text-[9.5px]">
                        SYNCED FROM POL NUT
                      </span>
                    )}
                  </div>

                  {entry && (
                    <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] text-[var(--fg-subtle)] tabular-nums">
                      <span>Unit: {food.purchase_unit_label}</span>
                      <span>·</span>
                      {entry.quotes.cargills && (
                        <span>CRG Rs.{entry.quotes.cargills.raw_price_lkr}</span>
                      )}
                      {entry.quotes.keells && (
                        <span>KLS Rs.{entry.quotes.keells.raw_price_lkr}</span>
                      )}
                      {entry.quotes.arpico && (
                        <span>ARP Rs.{entry.quotes.arpico.raw_price_lkr}</span>
                      )}
                    </div>
                  )}

                  {food.id === 'pol_grated_fresh' && (
                    <p className="font-mono text-[10px] text-[var(--accent-text)] opacity-85">
                      Editing coconut nut price automatically updates
                      fresh-squeezed Pol Kiri (1 nut → 400ml extract).
                    </p>
                  )}
                </div>

                {/* Editable LKR Input */}
                <div className="flex items-center gap-2 shrink-0">
                  <div className="flex flex-col items-end">
                    <div className="flex items-center rounded-xl border border-[var(--line-strong)] bg-black px-2.5 py-1.5 focus-within:border-[var(--accent)]">
                      <span className="font-mono text-[11px] text-[var(--fg-subtle)] mr-1.5">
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
                    <span className="mt-0.5 font-mono text-[10px] text-[var(--fg-subtle)] tabular-nums">
                      {food.is_supplement
                        ? `Rs. ${Number(inputVal || 0).toFixed(0)} / tablet`
                        : `Rs. ${previewPer100g.toFixed(1)} / 100g edible`}
                    </span>
                  </div>

                  {hasDirectOverride && (
                    <button
                      type="button"
                      onClick={() => onRemoveOverride(food.id)}
                      title="Revert to supermarket price"
                      className="rounded-lg border border-[var(--line)] bg-black p-2 text-[var(--fg-muted)] hover:text-rose-300 hover:border-rose-500/40 transition cursor-pointer"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-dashed border-[var(--line)] bg-black/80 flex items-center justify-between font-mono text-[11px] text-[var(--fg-muted)]">
          <span>
            Baseline: {pricesDataset.location} ·{' '}
            {new Date(pricesDataset.generated_at).toLocaleDateString()}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="btn-accent rounded-full px-5 py-1.5 text-xs font-semibold transition cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
