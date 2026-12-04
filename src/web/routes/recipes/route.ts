import { pageRoute } from '../../lib/page-route';
import { loadRecipes } from '../../lib/recipes/repository';
import View, { HydrateFallback } from './page';

export function clientLoader() {
  return loadRecipes();
}

export const recipesRoute = pageRoute({
  path: '/', title: 'My recipes', handle: 'wide', View, loader: clientLoader, HydrateFallback,
});
