import type { ActionFunctionArgs, LoaderFunctionArgs } from 'react-router';
import { pageRoute } from '../../lib/page-data';
import { deleteRecipe, loadRecipe, renameRecipe } from '../../lib/recipes/store.client';
import View, { HydrateFallback } from './page';

export function clientLoader({ params }: Pick<LoaderFunctionArgs, 'params'>) {
  return loadRecipe(params.recipeId ?? '');
}

export async function clientAction({ request, params }: Pick<ActionFunctionArgs, 'request' | 'params'>) {
  if (request.method !== 'POST') return { error: 'Unknown action.' };
  const form = await request.formData();
  const id = params.recipeId ?? '';
  if (form.get('intent') === 'rename') return renameRecipe(id, form.get('title'));
  if (form.get('intent') === 'delete') return deleteRecipe(id);
  return { error: 'Unknown action.' };
}

export const recipeDetailRoute = pageRoute({
  path: '/recipes/:recipeId', View, loader: clientLoader, action: clientAction, HydrateFallback,
});
