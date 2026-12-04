import { Form, useNavigation } from 'react-router';
import type { clientAction, clientLoader } from './route';
import type { PageProps } from '../../lib/page-route';
import styles from './styles.module.css';

function Introduction() {
  return (
    <header>
      <p className={styles.betaBadge}>Invite-only beta</p>
      <h1>Your recipes, in one place.</h1>
      <p>Recipier is only available by invitation. Sign in to see the recipes you’ve saved from ChatGPT.</p>
    </header>
  );
}

export function HydrateFallback() {
  return (
    <section className={styles.panel}>
      <Introduction />
      <p role="status">Checking your session…</p>
    </section>
  );
}

export default function Login({ loaderData, actionData }: PageProps<typeof clientLoader, typeof clientAction>) {
  const busy = useNavigation().state !== 'idle';
  const error = actionData?.error ?? loaderData.error;
  return (
    <section className={styles.panel}>
      <Introduction />
      {error && <p role="alert">{error}</p>}
      <Form method="post" replace aria-busy={busy}>
        <fieldset disabled={busy}>
          <label>Email
            <input name="email" type="email" autoComplete="username" required autoFocus />
          </label>
          <label>Password
            <input name="password" type="password" autoComplete="current-password" required />
          </label>
          <button type="submit">{busy ? 'Signing in…' : 'Sign in'}</button>
        </fieldset>
      </Form>
    </section>
  );
}
