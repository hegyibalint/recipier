import assert from 'node:assert/strict';
import { renderToStaticMarkup } from 'react-dom/server';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { test, vi } from 'vitest';
import { loadPlanning } from '../../lib/planning/overview.client';
import { workspaceRoutes } from './route';

vi.mock('../../lib/auth/session.client', () => ({ allowedUser: async () => ({ id: 'user' }) }));
vi.mock('../../lib/auth/supabase.client', () => ({ supabase: {} }));
vi.mock('../../lib/planning/overview.client', () => ({ loadPlanning: vi.fn() }));
vi.mock('../../lib/recipes/store.client', () => ({
  recipeLimit: 50,
  loadRecipes: async () => ({ recipes: [] }),
  loadRecipe: vi.fn(),
}));

test('workspace navigation keeps the current page visible until the next loader finishes', async () => {
  let finishPlanning!: () => void;
  vi.mocked(loadPlanning).mockReturnValueOnce(new Promise(resolve => {
    finishPlanning = () => resolve({ mealtimes: [], entries: [], recipes: [], error: undefined });
  }));
  const router = createMemoryRouter(workspaceRoutes(), { initialEntries: ['/'] });
  const render = () => renderToStaticMarkup(<RouterProvider router={router} />);

  try {
    await vi.waitFor(() => assert.ok(router.state.initialized));
    const workspaceId = router.state.matches[0].route.id;
    assert.match(render(), /<h1[^>]*>My recipes<\/h1>/);

    const navigation = router.navigate('/planning?week=2026-11-02');
    assert.equal(router.state.location.pathname, '/');
    assert.equal(router.state.navigation.location?.pathname, '/planning');
    assert.match(render(), /<h1[^>]*>My recipes<\/h1>/);
    assert.doesNotMatch(render(), /role="status">Loading/);

    finishPlanning();
    await navigation;
    assert.equal(router.state.matches[0].route.id, workspaceId);
    assert.match(render(), /<h1[^>]*>Planning<\/h1>/);
    assert.match(render(), /aria-label="Primary"/);

    await router.navigate(-1);
    await vi.waitFor(() => assert.equal(router.state.location.pathname, '/'));
    assert.match(render(), /<h1[^>]*>My recipes<\/h1>/);
  } finally {
    router.dispose();
  }
});
