import { redirectDocument, type ActionFunctionArgs, type LoaderFunctionArgs } from 'react-router';
import { tryAutoLogin } from '#login/auto-login';
import { authorizationId } from '../../lib/auth/consent';
import { allowedUser, errorMessage, signIn } from '../../lib/auth/session.client';
import { pageRoute } from '../../lib/page-route';
import View, { HydrateFallback } from './page';

export async function clientLoader({ request }: Pick<LoaderFunctionArgs, 'request'>) {
  try {
    const next = destination(request.url);
    if (await allowedUser() || await tryAutoLogin()) return redirectDocument(next);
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
