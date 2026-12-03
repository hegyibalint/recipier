import { Outlet, redirectDocument, ScrollRestoration, useMatches, type RouteObject } from 'react-router';
import { AppShell } from '../../components/app-shell';
import { allowedUser } from '../../lib/auth/session.client';
import { logoutRoute } from '../logout/route';
import { mealSlotRoute } from '../meal-slot/route';
import { planningRoute } from '../planning/route';
import { recipeDetailRoute } from '../recipe-detail/route';
import { recipesRoute } from '../recipes/route';
import { shoppingListRoute } from '../shopping-list/route';

export function workspaceRoutes(): RouteObject[] {
  return [{
    async loader() {
      if (!await allowedUser()) return redirectDocument('/auth/login');
      return null;
    },
    HydrateFallback: () => <AppShell loading><p role="status">Loading Recipier…</p></AppShell>,
    Component: WorkspaceLayout,
    children: [recipesRoute, recipeDetailRoute, planningRoute, mealSlotRoute, shoppingListRoute],
  }, logoutRoute];
}

function WorkspaceLayout() {
  const wide = useMatches().some(match => match.handle === 'wide');
  return <AppShell wide={wide}><Outlet /><ScrollRestoration /></AppShell>;
}
