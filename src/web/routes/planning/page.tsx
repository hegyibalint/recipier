import { mountPage } from '../../lib/mount-page';
import { pageRoute } from '../../lib/page-data';
import { workspaceRoutes } from '../../lib/workspace';
import View, { clientLoader as loader, clientAction as action, HydrateFallback, shouldRevalidate } from './route';

mountPage(workspaceRoutes(pageRoute({
  path: '/planning', View, loader, action, HydrateFallback, shouldRevalidate,
}), true));
