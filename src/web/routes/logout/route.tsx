import { redirectDocument, useActionData, type ActionFunctionArgs, type RouteObject } from 'react-router';
import { errorMessage, signOut } from '../../lib/auth/session.client';
import styles from '../../components/page-layout.module.css';

export async function clientAction({ request }: Pick<ActionFunctionArgs, 'request'>) {
  if (request.method !== 'POST') return { error: 'Unknown action.' };
  try {
    await signOut();
    return redirectDocument('/auth/login');
  } catch (error) {
    return { error: errorMessage(error) };
  }
}

function Logout() {
  const actionData = useActionData<typeof clientAction>();
  return (
    <main className={styles.main}>
      <h1>Sign out</h1>
      <p role="alert">{actionData?.error ?? 'Use Sign out from the application navigation.'}</p>
      <a href="/">Return to your recipes</a>
    </main>
  );
}

export const logoutRoute: RouteObject = { path: '/auth/logout', action: clientAction, Component: Logout };
