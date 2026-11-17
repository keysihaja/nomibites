import { convertUnit } from "./utils";

// ---------------------------------------------------------------------------
// Automatic Material Calculator
// Core formulas (from the Bites Numi requirements):
//   Total Required    = Recipe Quantity × Production Multiplier (batches)
//   Purchase Quantity = MAX(0, Total Required − Available Stock)
// All quantities are compared in the ingredient's base unit.
// ---------------------------------------------------------------------------

export interface CalculatorIngredientInput {
  ingredientId: string;
  name: string;
  unit: string; // ingredient's base unit (storage unit)
  currentStock: number;
  minStock?: number;
  purchasePrice?: number;
  /** quantity needed per ONE recipe batch, in the ingredient's base unit */
  quantityPerBatch: number;
  /** optional display unit the admin entered the recipe qty in (already converted upstream) */
}

export interface MaterialRequirement {
  ingredientId: string;
  name: string;
  unit: string;
  /** recipe qty × batches */
  totalRequired: number;
  currentStock: number;
  /** MAX(0, totalRequired − stock) */
  shortage: number;
  mustPurchase: boolean;
  sufficient: boolean;
  purchasePrice: number;
  estimatedCost: number;
  /** low-stock warning after production (stock − required < minStock) */
  willBeLowAfterProduction: boolean;
  minStock: number;
}

export interface CalculationResult {
  batches: number;
  requirements: MaterialRequirement[];
  allSufficient: boolean;
  totalEstimatedPurchaseCost: number;
}

export function calculateMaterialRequirements(
  ingredients: CalculatorIngredientInput[],
  batches: number
): CalculationResult {
  const requirements: MaterialRequirement[] = ingredients.map((ing) => {
    const totalRequired = ing.quantityPerBatch * batches;
    const shortage = Math.max(0, totalRequired - ing.currentStock);
    const remaining = ing.currentStock - totalRequired;
    return {
      ingredientId: ing.ingredientId,
      name: ing.name,
      unit: ing.unit,
      totalRequired,
      currentStock: ing.currentStock,
      shortage,
      mustPurchase: shortage > 0,
      sufficient: shortage === 0,
      purchasePrice: ing.purchasePrice ?? 0,
      estimatedCost: shortage * (ing.purchasePrice ?? 0),
      willBeLowAfterProduction:
        remaining >= 0 && ing.minStock !== undefined && remaining < ing.minStock,
      minStock: ing.minStock ?? 0,
    };
  });

  return {
    batches,
    requirements,
    allSufficient: requirements.every((r) => r.sufficient),
    totalEstimatedPurchaseCost: requirements.reduce(
      (sum, r) => sum + r.estimatedCost,
      0
    ),
  };
}

// ---------------------------------------------------------------------------
// Production multiplier helper — converts between "batches" and "output pcs"
// ---------------------------------------------------------------------------

export function batchesFromTargetOutput(
  targetOutput: number,
  batchOutputQty: number
): number {
  if (batchOutputQty <= 0) throw new Error("Recipe batch output must be positive");
  return Math.ceil((targetOutput / batchOutputQty) * 10000) / 10000;
}

export function expectedOutput(batches: number, batchOutputQty: number): number {
  return batches * batchOutputQty;
}

// ---------------------------------------------------------------------------
// Recipe form helper — convert a display-unit entry into the base unit
// ---------------------------------------------------------------------------

export function toBaseQuantity(
  quantity: number,
  displayUnit: string,
  baseUnit: string
): number {
  return convertUnit(quantity, displayUnit, baseUnit);
}
