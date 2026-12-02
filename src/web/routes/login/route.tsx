import { Form, redirectDocument, useNavigation, type ActionFunctionArgs, type LoaderFunctionArgs } from 'react-router';
import { allowedUser, errorMessage, signIn } from '../../lib/auth/session.client';
import { authorizationId } from '../../lib/auth/consent';
import type { PageProps } from '../../lib/page-data';
import styles from './styles.module.css';

export async function clientLoader({ request }: Pick<LoaderFunctionArgs, 'request'>) {
  try {
    const next = destination(request.url);
    if (await allowedUser()) return redirectDocument(next);

    const email = import.meta.env.LOCAL_LOGIN_EMAIL;
    const password = import.meta.env.LOCAL_LOGIN_PASSWORD;
    if (import.meta.env.DEV && email && password) {
      const form = new FormData();
      form.set('email', email);
      form.set('password', password);
      await signIn(form);
      return redirectDocument(next);
    }
    return {};
  } catch (error) {
    return { error: errorMessage(error) };
  }
}

export async function clientAction({ request }: Pick<ActionFunctionArgs, 'request'>) {
  try {
    const next = destination(request.url);
    await signIn(await request.formData());
    return redirectDocument(next);
  } catch (error) {
    return { error: errorMessage(error) };
  }
}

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

function destination(url: string) {
  const id = authorizationId(new URL(url).search);
  return id ? '/auth/connect?authorization_id=' + encodeURIComponent(id) : '/';
}
