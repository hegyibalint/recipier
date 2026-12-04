import type { ActionFunctionArgs, LoaderFunctionArgs } from 'react-router';
import { z } from 'zod';
import { dateSchema, idSchema } from '@recipier/common/planning/schema';
import { pageRoute } from '../../lib/page-route';
import { shiftDate } from '../../lib/planning/calendar';
import { addEntry, loadEntries, removeEntry, type PlanEntry } from '../../lib/planning/entries.client';
import type { Mealtime } from '../../lib/planning/mealtimes.client';
import { loadPlanning } from '../../lib/planning/overview.client';
import type { RecipeChoice } from '../../lib/recipes/choices.client';
import View, { HydrateFallback } from './page';

const slotParams = z.object({ date: dateSchema, mealtimeId: idSchema });

type SlotData = {
  date: string | null;
  meal: Mealtime | null;
  entries: PlanEntry[];
  recipes: RecipeChoice[];
  error?: string;
  notFound?: boolean;
};

export async function clientLoader({ params }: Pick<LoaderFunctionArgs, 'params'>): Promise<SlotData | Response> {
  const empty: SlotData = { date: null, meal: null, entries: [], recipes: [] };
  const parsed = slotParams.safeParse(params);
  if (!parsed.success) return { ...empty, notFound: true };
  const { date, mealtimeId } = parsed.data;
  const result = await loadPlanning({ from: date, to: shiftDate(date, 1) });
  if (result instanceof Response) return result;
  const meal = result.mealtimes.find(value => value.id === mealtimeId) ?? null;
  return {
    date, meal, recipes: result.recipes, error: result.error,
    entries: result.entries.filter(entry => entry.mealtime_id === mealtimeId),
    notFound: !result.error && !meal,
  };
}

export async function clientAction({ request, params }: Pick<ActionFunctionArgs, 'request' | 'params'>): Promise<{ error?: string } | Response> {
  if (request.method !== 'POST') return { error: 'Unknown action.' };
  const parsed = slotParams.safeParse(params);
  if (!parsed.success) return { error: 'This meal slot isn’t available.' };
  const { date, mealtimeId } = parsed.data;
  const form = await request.formData();
  const intent = form.get('intent');
  let result;
  if (intent === 'add') {
    // Date and mealtime always come from the page URL, not hidden form fields.
    result = await addEntry({ date, mealtime_id: mealtimeId, recipe_id: form.get('recipe_id') });
  } else if (intent === 'remove' && idSchema.safeParse(form.get('entry_id')).success) {
    const id = form.get('entry_id') as string;
    const current = await loadEntries({ from: date, to: shiftDate(date, 1) });
    if (current instanceof Response) return current;
    if (current.error) return { error: current.error };
    if (!current.entries.some(entry => entry.id === id && entry.mealtime_id === mealtimeId)) {
      return { error: 'This planned recipe isn’t in this slot. Refresh the page.' };
    }
    result = await removeEntry(id);
  } else {
    return { error: 'Unknown action.' };
  }
  if (result instanceof Response || result.error) return result;
  // Returning action data revalidates this slot without navigating away or
  // resetting the recipe search, so more recipes can be added in one visit.
  return {};
}

export const mealSlotRoute = pageRoute({
  path: '/planning/:date/:mealtimeId', View, loader: clientLoader, action: clientAction, HydrateFallback,
});
