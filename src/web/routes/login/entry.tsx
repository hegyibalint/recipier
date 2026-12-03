import { authRoutes } from '../../components/login-layout';
import { mountPage } from '../../lib/mount-page';
import { loginRoute } from './route';

mountPage(authRoutes(loginRoute));
