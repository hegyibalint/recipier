import { pageRoute } from '../../lib/page-data';
import { loadRecipes } from '../../lib/recipes/store.client';
import View, { HydrateFallback } from './page';

export function clientLoader() {
  return loadRecipes();
}

export const recipesRoute = pageRoute({
  path: '/', title: 'My recipes', handle: 'wide', View, loader: clientLoader, HydrateFallback,
});
