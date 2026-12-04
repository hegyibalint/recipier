import assert from 'node:assert/strict';
import { renderToStaticMarkup } from 'react-dom/server';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { test, vi } from 'vitest';
import { loadPlanning } from '../../lib/planning/overview.client';
import { loadRecipes } from '../../lib/recipes/repository';
import { workspaceRoutes } from './route';

vi.mock('../../lib/auth/session.client', () => ({ allowedUser: async () => ({ id: 'user' }) }));
vi.mock('../../lib/auth/supabase.client', () => ({ supabase: {} }));
vi.mock('../../lib/planning/overview.client', () => ({ loadPlanning: vi.fn() }));
vi.mock('../../lib/recipes/repository', () => ({
  recipeLimit: 50,
  loadRecipes: vi.fn(async () => ({ recipes: [] })),
  loadRecipe: vi.fn(),
}));

test('the destination tab and its loading screen appear before fresh data arrives', async () => {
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
    const pending = render();
    assert.match(pending, /<h1[^>]*>Planning<\/h1>/);
    assert.match(pending, /role="status">Loading your week…/);
    assert.match(pending, /dateTime="2026-11-02"/);
    assert.match(pending, /<a(?=[^>]*href="\/planning")(?=[^>]*aria-current="page")/);
    assert.doesNotMatch(pending, /<h1[^>]*>My recipes<\/h1>/);

    finishPlanning();
    await navigation;
    assert.equal(router.state.matches[0].route.id, workspaceId);
    assert.match(render(), /<h1[^>]*>Planning<\/h1>/);
    assert.match(render(), /aria-label="Primary"/);
    assert.doesNotMatch(render(), /Loading your week…/);

    let finishRecipes!: () => void;
    vi.mocked(loadRecipes).mockReturnValueOnce(new Promise(resolve => {
      finishRecipes = () => resolve({ recipes: [], error: 'Fresh result after going back' });
    }));
    const back = router.navigate(-1);
    await vi.waitFor(() => assert.equal(router.state.navigation.location?.pathname, '/'));
    const pendingRecipes = render();
    assert.match(pendingRecipes, /<h1[^>]*>My recipes<\/h1>/);
    assert.match(pendingRecipes, /role="status">Loading your recipes…/);
    assert.match(pendingRecipes, /<div class="list" aria-hidden="true">/);
    assert.equal((pendingRecipes.match(/class="surface card skeleton"/g) ?? []).length, 4);
    assert.doesNotMatch(pendingRecipes, /No recipes yet/);

    finishRecipes();
    await back;
    assert.equal(router.state.location.pathname, '/');
    assert.match(render(), /Fresh result after going back/);
    assert.doesNotMatch(render(), /Loading your recipes…/);
  } finally {
    router.dispose();
  }
});

test('changing weeks keeps meal labels and shows loading cards for the destination week', async () => {
  const mealtimes = [
    { id: 'breakfast', name: 'Breakfast', position: 1, created_at: '', planned_meals_count: 0 },
    { id: 'lunch', name: 'Lunch', position: 2, created_at: '', planned_meals_count: 1 },
  ];
  const weekData = (date: string, title: string) => ({
    mealtimes,
    entries: [{ id: 'entry', date, mealtime_id: 'lunch', recipe_id: 'recipe', multiplier: 1, created_at: '' }],
    recipes: [{ id: 'recipe', title, subtitle: '' }],
    error: undefined,
  });
  vi.mocked(loadPlanning).mockResolvedValueOnce(weekData('2026-11-06', 'Toast'));
  const router = createMemoryRouter(workspaceRoutes(), { initialEntries: ['/planning?week=2026-11-02'] });
  const render = () => renderToStaticMarkup(<RouterProvider router={router} />);

  try {
    await vi.waitFor(() => assert.ok(router.state.initialized));
    assert.match(render(), /<li>Toast<\/li>/);

    let finishWeek!: () => void;
    vi.mocked(loadPlanning).mockReturnValueOnce(new Promise(resolve => {
      finishWeek = () => resolve(weekData('2026-11-12', 'Soup'));
    }));
    const navigation = router.navigate('?week=2026-11-09&day=2026-11-12');
    const pending = render();
    assert.match(pending, /<h1[^>]*>Planning<\/h1>/);
    assert.match(pending, /class="mealName">Breakfast/);
    assert.match(pending, /class="mealName">Lunch/);
    assert.match(pending, /class="selectedDate"><h3>Thursday, November 12, 2026/);
    assert.equal((pending.match(/class="slot slotLoading"/g) ?? []).length, 14);
    assert.doesNotMatch(pending, /Toast|mealPlaceholder|Add recipe/);

    finishWeek();
    await navigation;
    assert.match(render(), /<li>Soup<\/li>/);
    assert.doesNotMatch(render(), /slotLoading/);

    const requestCount = vi.mocked(loadPlanning).mock.calls.length;
    await router.navigate('?week=2026-11-09&day=2026-11-13');
    assert.equal(vi.mocked(loadPlanning).mock.calls.length, requestCount);
    assert.doesNotMatch(render(), /slotLoading/);
  } finally {
    router.dispose();
  }
});
