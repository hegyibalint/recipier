import { mountPage } from '../../lib/mount-page';
import { pageRoute } from '../../lib/page-data';
import { workspaceRoutes } from '../../lib/workspace';
import View, { clientLoader as loader, HydrateFallback } from './route';

mountPage(workspaceRoutes(pageRoute({ path: '/', View, loader, HydrateFallback }), true));
