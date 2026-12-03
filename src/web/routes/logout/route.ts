import { redirectDocument, type ActionFunctionArgs, type RouteObject } from 'react-router';
import { errorMessage, signOut } from '../../lib/auth/session.client';
import Logout from './page';

export async function clientAction({ request }: Pick<ActionFunctionArgs, 'request'>) {
  if (request.method !== 'POST') return { error: 'Unknown action.' };
  try {
    await signOut();
    return redirectDocument('/auth/login');
  } catch (error) {
    return { error: errorMessage(error) };
  }
}

export const logoutRoute: RouteObject = { path: '/auth/logout', action: clientAction, Component: Logout };
