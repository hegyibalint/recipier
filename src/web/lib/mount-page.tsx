import { createRoot } from 'react-dom/client';
import { createBrowserRouter, isRouteErrorResponse, useRouteError, type RouteObject } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import '../components/brand.css';
import '../components/style.css';
import styles from '../components/page-layout.module.css';

// Each HTML document supplies its own routes. The router handles in-page forms and
// revalidation; ordinary links and document redirects load a different document.
export function mountPage(routes: RouteObject[]) {
  const router = createBrowserRouter(routes.map(route => ({ ...route, ErrorBoundary })));
  createRoot(document.getElementById('app')!).render(<RouterProvider router={router} />);
}

function ErrorBoundary() {
  const error = useRouteError();
  return (
    <main className={styles.main}>
      <h1>Recipier</h1>
      <p role="alert">
        {isRouteErrorResponse(error) ? `${error.status} ${error.statusText}` : 'Something went wrong.'}
      </p>
      <a href="/">Return to Recipier</a>
    </main>
  );
}
