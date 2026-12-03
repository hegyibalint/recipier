import { useActionData } from 'react-router';
import type { clientAction } from './route';
import styles from '../../components/page-layout.module.css';

export default function Logout() {
  const actionData = useActionData<typeof clientAction>();
  return (
    <main className={styles.main}>
      <h1>Sign out</h1>
      <p role="alert">{actionData?.error ?? 'Use Sign out from the application navigation.'}</p>
      <a href="/">Return to your recipes</a>
    </main>
  );
}
