import { mountPage } from '../../lib/mount-page';
import { pageRoute } from '../../lib/page-data';
import { workspaceRoutes } from '../_app/route';
import View, { clientLoader as loader, HydrateFallback } from './route';

mountPage(workspaceRoutes(pageRoute({ path: '/', View, loader, HydrateFallback }), true));
