import { redirectDocument, type ActionFunctionArgs, type LoaderFunctionArgs } from 'react-router';
import { pageRoute } from '../../lib/page-route';
import { loadConsentPage, submitConsent } from './consent.client';
import View, { HydrateFallback } from './page';

export async function clientLoader({ request }: Pick<LoaderFunctionArgs, 'request'>) {
  const search = new URL(request.url).search;
  const page = await loadConsentPage(search);
  if (!(page instanceof Response) && !page.signedIn && !page.error) {
    return redirectDocument('/auth/login' + search);
  }
  return page;
}

export async function clientAction({ request }: Pick<ActionFunctionArgs, 'request'>) {
  return submitConsent(await request.formData(), new URL(request.url).search);
}

export const connectRoute = pageRoute({
  path: '/auth/connect', View, loader: clientLoader, action: clientAction, HydrateFallback,
});
