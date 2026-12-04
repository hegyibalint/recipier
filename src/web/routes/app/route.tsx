import { useEffect } from 'react';
import { matchRoutes, Outlet, redirectDocument, ScrollRestoration, useLocation, useMatches, useNavigation, useRevalidator, type RouteObject } from 'react-router';
import { allowedUser } from '../../lib/auth/session.client';
import { logoutRoute } from '../logout/route';
import { mealSlotRoute } from '../meal-slot/route';
import { planningRoute } from '../planning/route';
import { recipeDetailRoute } from '../recipe-detail/route';
import { recipesRoute } from '../recipes/route';
import { shoppingListRoute } from '../shopping-list/route';
import { AppShell } from './app-shell';

const pages = [recipesRoute, recipeDetailRoute, planningRoute, mealSlotRoute, shoppingListRoute];

export function workspaceRoutes(): RouteObject[] {
  return [{
    async loader() {
      if (!await allowedUser()) return redirectDocument('/auth/login');
      return null;
    },
    HydrateFallback: WorkspaceLoading,
    Component: WorkspaceLayout,
    children: pages,
  }, logoutRoute];
}

function WorkspaceLoading() {
  const { pathname } = useLocation();
  const page = matchRoutes(pages, pathname)?.at(-1)?.route;
  const Fallback = page?.HydrateFallback;
  return (
    <AppShell loading wide={page?.handle === 'wide'}>
      {Fallback ? <Fallback /> : <p role="status">Loading Recipier…</p>}
    </AppShell>
  );
}

function WorkspaceLayout() {
  const { pathname } = useLocation();
  const navigation = useNavigation();
  const matches = useMatches();
  const { revalidate, state } = useRevalidator();

  // Refresh after switching browser tabs, without restarting an in-flight load or save.
  useEffect(() => {
    if (navigation.state !== 'idle' || state !== 'idle') return;
    function refreshOnReturn() {
      if (document.visibilityState === 'visible') void revalidate();
    }
    document.addEventListener('visibilitychange', refreshOnReturn);
    return () => document.removeEventListener('visibilitychange', refreshOnReturn);
  }, [navigation.state, revalidate, state]);

  // Keep the current view mounted for saves and in-page controls (week, day, filters).
  const nextPathname = navigation.location?.pathname;
  const isPageLoad = navigation.state === 'loading' && (!navigation.formMethod || navigation.formMethod === 'GET');
  const pendingPage = isPageLoad && nextPathname && nextPathname !== pathname
    ? matchRoutes(pages, nextPathname)?.at(-1)?.route : undefined;
  const Fallback = pendingPage?.HydrateFallback;
  const wide = Fallback ? pendingPage.handle === 'wide' : matches.some(match => match.handle === 'wide');

  return (
    <AppShell wide={wide} pendingPathname={Fallback ? nextPathname : undefined}>
      {Fallback ? <Fallback /> : <Outlet />}
      <ScrollRestoration />
    </AppShell>
  );
}
