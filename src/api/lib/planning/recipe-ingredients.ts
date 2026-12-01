import type { ShoppingItem } from '../../../common/planning/shopping-list.ts';
import type { Recipe } from '../../../common/recipes/schema.ts';
import { parseTemplate } from '../../../common/recipes/template.ts';

// A flat list of usages, not an ingredient identity/reconciliation system.
// Bare mentions remain unquantified; even repeated references are preserved.
export function ingredientsForRecipe(recipe: Recipe, multiplier: number): ShoppingItem[] {
  if (!Number.isFinite(multiplier) || multiplier <= 0) throw new Error('Invalid recipe multiplier.');
  const ingredients = new Map(recipe.ingredients.map(ingredient => [ingredient.id, ingredient]));
  const items: ShoppingItem[] = [];
  for (const component of recipe.components) {
    for (const step of component.steps) {
      for (const reference of parseTemplate(step.text)) {
        // Each component's own steps are visited once; never traverse a component
        // reference or apply its amount as another scaling factor.
        if (reference.kind !== 'i') continue;
        const ingredient = ingredients.get(reference.id);
        if (!ingredient) throw new Error('Unknown ingredient reference.');
        const amount = reference.amount === undefined ? null : reference.amount * multiplier;
        if (amount !== null && (!Number.isFinite(amount) || amount <= 0)) {
          throw new Error('Scaled ingredient amount is outside the supported numeric range.');
        }
        items.push({ ...ingredient, amount, unit: reference.unit ?? null });
      }
    }
  }
  return items;
}
