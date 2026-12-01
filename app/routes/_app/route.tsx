import { Outlet, redirectDocument, ScrollRestoration, type RouteObject } from 'react-router';
import { AppShell } from '../../components/app-shell';
import { allowedUser } from '../../lib/auth/session.client';
import { logoutRoute } from '../auth.logout/route';

export function workspaceRoutes(page: RouteObject, wide = false): RouteObject[] {
  return [{
    async loader() {
      if (!await allowedUser()) return redirectDocument('/auth/login');
      return null;
    },
    HydrateFallback: () => <AppShell wide={wide} loading><p role="status">Loading…</p></AppShell>,
    Component: () => <AppShell wide={wide}><Outlet /><ScrollRestoration /></AppShell>,
    children: [page],
  }, logoutRoute];
}
