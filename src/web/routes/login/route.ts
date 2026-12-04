import { redirectDocument, type ActionFunctionArgs, type LoaderFunctionArgs } from 'react-router';
import { authorizationId } from '../../lib/auth/consent';
import { allowedUser, errorMessage, signIn } from '../../lib/auth/session.client';
import { pageRoute } from '../../lib/page-route';
import View, { HydrateFallback } from './page';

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

function destination(url: string) {
  const id = authorizationId(new URL(url).search);
  return id ? '/auth/connect?authorization_id=' + encodeURIComponent(id) : '/';
}

export const loginRoute = pageRoute({
  path: '/auth/login', View, loader: clientLoader, action: clientAction, HydrateFallback,
});
