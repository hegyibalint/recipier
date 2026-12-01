import { mountPage } from '../../lib/mount-page';
import { pageRoute } from '../../lib/page-data';
import { workspaceRoutes } from '../../lib/workspace';
import View, { clientLoader as loader, clientAction as action, HydrateFallback } from './route';

mountPage(workspaceRoutes(pageRoute({ path: '/planning/:date/:mealtimeId', View, loader, action, HydrateFallback })));
