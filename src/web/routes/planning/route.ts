import type { ActionFunctionArgs, LoaderFunctionArgs, ShouldRevalidateFunctionArgs } from 'react-router';
import { pageRoute } from '../../lib/page-route';
import { calendarWeek, localDate, shiftDate } from '../../lib/planning/calendar';
import { deleteMealtime, reorderMealtimes, saveMealtime } from '../../lib/planning/mealtimes.client';
import { loadPlanning } from '../../lib/planning/overview.client';
import View, { HydrateFallback } from './page';

export async function clientLoader({ request }: Pick<LoaderFunctionArgs, 'request'>) {
  const today = localDate();
  const week = calendarWeek(new URL(request.url).searchParams.get('week'), today);
  const result = await loadPlanning({ from: week.start, to: shiftDate(week.start, 7) });
  if (result instanceof Response) return result;
  return { ...result, week, today };
}

export async function clientAction({ request }: Pick<ActionFunctionArgs, 'request'>) {
  if (request.method !== 'POST') return { error: 'Unknown action.' };
  const form = await request.formData();
  const intent = form.get('intent');
  const id = form.get('id');
  if (intent === 'delete' && typeof id === 'string') return deleteMealtime(id);
  if (intent === 'reorder') return reorderMealtimes(form.getAll('ids'));
  if (intent !== 'create' && intent !== 'update') return { error: 'Unknown action.' };
  if (intent === 'update' && typeof id !== 'string') return { error: 'This meal time isn’t available.' };
  return saveMealtime(intent === 'update' ? id as string : null, { name: form.get('name') });
}

// Changing the compact view's day reuses the already loaded week.
export function shouldRevalidate({ currentUrl, nextUrl, formMethod, defaultShouldRevalidate }: ShouldRevalidateFunctionArgs) {
  const current = new URL(currentUrl);
  const next = new URL(nextUrl);
  current.searchParams.delete('day');
  next.searchParams.delete('day');
  if (!formMethod && current.href === next.href && currentUrl.searchParams.get('day') !== nextUrl.searchParams.get('day')) {
    return false;
  }
  return defaultShouldRevalidate;
}

export const planningRoute = pageRoute({
  path: '/planning', title: 'Planning', handle: 'wide', View,
  loader: clientLoader, action: clientAction, HydrateFallback, shouldRevalidate,
});
