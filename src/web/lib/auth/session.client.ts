import { isAuthSessionMissingError } from '@supabase/supabase-js';
import { supabase } from './supabase.client';

export async function allowedUser() {
  // A missing session means signed out; verification failures are errors.
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error && !isAuthSessionMissingError(error)) {
    throw new Error('Could not verify your session. Please try again.');
  }

  if (user?.is_anonymous) {
    await supabase.auth.signOut({ scope: 'local' });
    throw new Error('This account is not allowed.');
  }
  return user;
}

export async function signIn(form: FormData) {
  const { error } = await supabase.auth.signInWithPassword({
    email: String(form.get('email') ?? '').trim(),
    password: String(form.get('password') ?? ''),
  });
  if (error) throw new Error('Sign-in failed. Check your credentials.');

  if (!await allowedUser()) throw new Error('Could not verify your session. Please try again.');
}

export async function signOut() {
  const { error } = await supabase.auth.signOut({ scope: 'local' });
  if (error) throw new Error('Could not sign out.');
}

export function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Something went wrong.';
}
