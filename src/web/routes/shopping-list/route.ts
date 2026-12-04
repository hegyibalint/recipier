import type { ActionFunctionArgs, LoaderFunctionArgs } from 'react-router';
import type { ShoppingRange } from '@recipier/common/planning/schema';
import { shoppingListSchema, shoppingListWithContributions } from '@recipier/common/planning/shopping-list';
import { pageRoute } from '../../lib/page-route';
import { planningRequest } from '../../lib/planning/api.client';
import { changeExtras, loadExtras } from './extras.client';
import View, { HydrateFallback } from './page';
import { shoppingSelection } from './range';

export async function clientLoader({ request }: Pick<LoaderFunctionArgs, 'request'>) {
  const selected = shoppingSelection(new URL(request.url).searchParams);
  const [planned, extras] = await Promise.all([loadPlanned(selected.range), loadExtras()]);
  if (planned instanceof Response) return planned;
  if (extras instanceof Response) return extras;
  return { ...selected, ...planned, ...extras };
}

export function clientAction({ request }: Pick<ActionFunctionArgs, 'request'>) {
  return changeExtras(request);
}

async function loadPlanned(range?: ShoppingRange): Promise<Response | {
  totals?: ReturnType<typeof shoppingListWithContributions>;
  loadError?: string;
}> {
  if (!range) return {};

  try {
    const response = await planningRequest('shopping-list', {
      method: 'POST', body: JSON.stringify(range),
    });
    if (response.status === 302) return response;
    if (!response.ok) throw new Error();
    const { items } = shoppingListSchema.parse(await response.json());
    const totals = shoppingListWithContributions(items).sort((a, b) =>
      a.name.localeCompare(b.name) || (a.description ?? '').localeCompare(b.description ?? ''));
    return { totals };
  } catch {
    return { loadError: 'Could not load your shopping list. Please try again.' };
  }
}

export const shoppingListRoute = pageRoute({
  path: '/shopping-list', title: 'Shopping list', View, loader: clientLoader, action: clientAction, HydrateFallback,
});
