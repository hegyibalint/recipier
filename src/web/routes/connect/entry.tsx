import { authRoutes } from '../../components/login-layout';
import { mountPage } from '../../lib/mount-page';
import { connectRoute } from './route';

mountPage(authRoutes(connectRoute));
