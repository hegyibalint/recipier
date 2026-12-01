import { z } from 'zod';
import { idSchema } from './schema.ts';

const quantitySchema = z.object({ amount: z.number().positive(), unit: z.string().nullable() });
const labelSchema = z.object({ name: z.string(), description: z.string().optional() });
const shoppingItemSchema = labelSchema.extend({
  id: z.string(), original_name: z.string().optional(),
  amount: quantitySchema.shape.amount.nullable(), unit: quantitySchema.shape.unit,
});
const sourcedItemSchema = shoppingItemSchema.extend({
  source: z.object({ id: idSchema, title: z.string() }),
});
export const shoppingListSchema = z.object({ items: z.array(sourcedItemSchema) });

export const shoppingTotalSchema = labelSchema.extend({
  id: z.string(),
  original_names: z.array(z.string()).optional(),
  quantities: z.array(quantitySchema),
  hasUnquantifiedMentions: z.boolean(),
});

export type ShoppingItem = z.infer<typeof shoppingItemSchema>;
export type ShoppingTotal = z.infer<typeof shoppingTotalSchema>;
type Tally = { amounts: Map<string | null, number>; hasUnquantifiedMentions: boolean };

export function summarizeShoppingList(items: ShoppingItem[]): ShoppingTotal[] {
  return Array.from(groupIngredients(items).values(), summarizeIngredient);
}

export function shoppingListWithContributions(items: z.infer<typeof sourcedItemSchema>[]) {
  return Array.from(groupIngredients(items), ([key, usages]) => {
    const byRecipe = groupBy(usages, item => item.source.id);
    const recipes = Array.from(byRecipe.values(), recipeUsages => ({
      ...recipeUsages[0].source,
      ...sumUsages(recipeUsages),
    }));
    return { key, ...summarizeIngredient(usages), recipes };
  });
}

// An ID alone doesn't make two ingredients interchangeable. A description that
// is missing or different stays separate from a specified description.
function groupIngredients<T extends ShoppingItem>(items: T[]) {
  return groupBy(items, ({ id, name, description }) => JSON.stringify([
    id, name.trim().toLowerCase(), description?.trim().toLowerCase() || null,
  ]));
}

function groupBy<T>(items: T[], keyOf: (item: T) => string) {
  const groups = new Map<string, T[]>();
  for (const item of items) {
    const key = keyOf(item);
    const group = groups.get(key);
    if (group) group.push(item);
    else groups.set(key, [item]);
  }
  return groups;
}

function summarizeIngredient(items: ShoppingItem[]): ShoppingTotal {
  const { id, name, description } = items[0];
  const detail = description?.trim();
  const nameKey = name.trim().toLowerCase();
  const originalNames = new Set<string>();
  for (const item of items) {
    const original = item.original_name?.trim();
    if (original && original.toLowerCase() !== nameKey) originalNames.add(original);
  }
  return {
    id, name: capitalize(name.trim()), ...(detail && { description: capitalize(detail) }),
    ...(originalNames.size > 0 && { original_names: [...originalNames] }),
    ...sumUsages(items),
  };
}

function sumUsages(items: ShoppingItem[]) {
  const tally: Tally = { amounts: new Map(), hasUnquantifiedMentions: false };
  for (const item of items) addUsage(tally, item);
  return toTotals(tally);
}

function capitalize(label: string) {
  return label.replace(/^./u, first => first.toUpperCase());
}

function addUsage(tally: Tally, { amount, unit }: ShoppingItem) {
  if (amount === null) {
    tally.hasUnquantifiedMentions = true;
    return;
  }
  const key = unit?.trim() ?? null;
  const total = (tally.amounts.get(key) ?? 0) + amount;
  if (!Number.isFinite(total)) throw new Error('Shopping total is outside the supported numeric range.');
  tally.amounts.set(key, total);
}

function toTotals({ amounts, hasUnquantifiedMentions }: Tally) {
  return { quantities: Array.from(amounts, ([unit, amount]) => ({ amount, unit })), hasUnquantifiedMentions };
}
