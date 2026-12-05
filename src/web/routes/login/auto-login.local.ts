import { localUser } from '../../../supabase/local-data';
import { signIn } from '../../lib/auth/session.client';

export async function tryAutoLogin(): Promise<boolean> {
  const form = new FormData();
  form.set('email', localUser.email);
  form.set('password', localUser.password);
  await signIn(form);
  return true;
}
