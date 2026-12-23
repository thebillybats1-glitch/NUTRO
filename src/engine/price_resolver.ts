import type {
  FoodItem,
  PricesDataset,
  ResolvedPrice,
  RetailerId,
  RetailerSelection,
  UserPriceOverride,
} from '../types/nutrition';

const RETAILERS: RetailerId[] = ['cargills', 'keells', 'arpico'];

export function purchasePriceToPer100gEdible(
  purchaseUnitPriceLkr: number,
  food: FoodItem
): number {
  const edibleUnits = food.purchase_unit_edible_g / 100;
  if (edibleUnits <= 0) return 0;
  return Number((purchaseUnitPriceLkr / edibleUnits).toFixed(2));
}

export function per100gEdibleToPurchasePrice(
  lkrPer100gEdible: number,
  food: FoodItem
): number {
  const edibleUnits = food.purchase_unit_edible_g / 100;
  return Number((lkrPer100gEdible * edibleUnits).toFixed(2));
}

export function resolveFoodPrice(
  food: FoodItem,
  prices: PricesDataset,
  retailerSelection: RetailerSelection,
  overrides: Record<string, UserPriceOverride>
): ResolvedPrice {
  // 1. Direct user local Pola override
  const directOverride = overrides[food.id];
  if (directOverride && directOverride.lkr_per_100g_edible > 0) {
    return {
      food_id: food.id,
      lkr_per_100g_edible: directOverride.lkr_per_100g_edible,
      purchase_unit_price_lkr: directOverride.purchase_unit_price_lkr,
      source: 'pola_override',
      status: 'user_override',
      pack_label: food.purchase_unit_label,
      last_verified_at: directOverride.updated_at,
      is_overridden: true,
    };
  }

  // 2. Derived coconut milk (pol_kiri_fresh) inherits local Pola override from whole coconut (pol_grated_fresh)
  if (food.derived_from_food_id) {
    const parentOverride = overrides[food.derived_from_food_id];
    if (parentOverride && parentOverride.purchase_unit_price_lkr > 0) {
      const derivedPer100g = purchasePriceToPer100gEdible(
        parentOverride.purchase_unit_price_lkr,
        food
      );
      return {
        food_id: food.id,
        lkr_per_100g_edible: derivedPer100g,
        purchase_unit_price_lkr: parentOverride.purchase_unit_price_lkr,
        source: 'pola_override',
        status: 'user_override',
        pack_label: food.purchase_unit_label,
        last_verified_at: parentOverride.updated_at,
        is_overridden: true,
      };
    }
  }

  const entry = prices.items[food.id];
  if (!entry) {
    return {
      food_id: food.id,
      lkr_per_100g_edible: 100,
      purchase_unit_price_lkr: per100gEdibleToPurchasePrice(100, food),
      source: 'seed',
      status: 'seed_fallback',
      pack_label: food.purchase_unit_label,
      last_verified_at: prices.generated_at,
      is_overridden: false,
    };
  }

  // 3. Single-supermarket mode
  if (retailerSelection !== 'best_mix') {
    const quote = entry.quotes[retailerSelection];
    if (quote && quote.lkr_per_100g_edible > 0) {
      return {
        food_id: food.id,
        lkr_per_100g_edible: quote.lkr_per_100g_edible,
        purchase_unit_price_lkr: quote.raw_price_lkr,
        source: retailerSelection,
        status: quote.status,
        pack_label: quote.pack_label,
        last_verified_at: quote.last_verified_at,
        is_overridden: false,
      };
    }
  }

  // 4. Best Mix mode: cheapest valid quote across Cargills, Keells, Arpico (or seed)
  let bestPer100g = entry.seed.lkr_per_100g_edible;
  let bestPurchase = entry.seed.raw_price_lkr;
  let bestSource: RetailerId | 'seed' = 'seed';
  let bestStatus = entry.seed.status;
  let bestPack = entry.seed.pack_label;
  let bestVerified = entry.seed.last_verified_at;

  for (const r of RETAILERS) {
    const q = entry.quotes[r];
    if (q && q.lkr_per_100g_edible > 0 && q.lkr_per_100g_edible <= bestPer100g) {
      bestPer100g = q.lkr_per_100g_edible;
      bestPurchase = q.raw_price_lkr;
      bestSource = r;
      bestStatus = q.status;
      bestPack = q.pack_label;
      bestVerified = q.last_verified_at;
    }
  }

  return {
    food_id: food.id,
    lkr_per_100g_edible: bestPer100g,
    purchase_unit_price_lkr: bestPurchase,
    source: bestSource,
    status: bestStatus,
    pack_label: bestPack,
    last_verified_at: bestVerified,
    is_overridden: false,
  };
}

export function resolveAllPrices(
  foods: FoodItem[],
  prices: PricesDataset,
  retailerSelection: RetailerSelection,
  overrides: Record<string, UserPriceOverride>
): Record<string, ResolvedPrice> {
  const out: Record<string, ResolvedPrice> = {};
  for (const food of foods) {
    out[food.id] = resolveFoodPrice(food, prices, retailerSelection, overrides);
  }
  return out;
}
