import { mountPage } from '../../lib/mount-page';
import { pageRoute } from '../../lib/page-data';
import { workspaceRoutes } from '../../lib/workspace';
import View, { clientLoader as loader, clientAction as action, HydrateFallback } from './route';

mountPage(workspaceRoutes(pageRoute({ path: '/recipes/:recipeId', View, loader, action, HydrateFallback })));
