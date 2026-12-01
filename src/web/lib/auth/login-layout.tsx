import { Outlet, type RouteObject } from 'react-router';
import styles from '../../root.module.css';

export function authRoutes(page: RouteObject): RouteObject[] {
  return [{ Component: () => <main className={styles.main}><Outlet /></main>, children: [page] }];
}
