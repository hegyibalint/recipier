import { authRoutes } from '../../components/login-layout';
import { mountPage } from '../../lib/mount-page';
import { pageRoute } from '../../lib/page-data';
import View, { clientLoader as loader, clientAction as action, HydrateFallback } from './route';

mountPage(authRoutes(pageRoute({ path: '/auth/connect', View, loader, action, HydrateFallback })));
