import { useState } from 'react';
import { Link, useLocation, useNavigation, useRevalidator, useSubmit } from 'react-router';
import { Button } from '../../components/button';
import { Stepper } from '../../components/stepper';
import { calendarDate, calendarWeek, localDate, type CalendarWeek } from '../../lib/planning/calendar';
import type { MealtimeWithUsage } from '../../lib/planning/mealtimes.client';
import type { clientAction, clientLoader } from './route';
import { MealtimeEditor } from './mealtime-controls';
import { WeekCalendar, WeekCalendarLoading } from './week-calendar';
import controls from './mealtime-controls.module.css';
import type { PageProps } from '../../lib/page-route';
import styles from './styles.module.css';

export function HydrateFallback() {
  const location = useLocation();
  const navigation = useNavigation();
  const search = new URLSearchParams((navigation.location ?? location).search);
  const today = localDate();
  const week = calendarWeek(search.get('week'), today);

  return (
    <>
      <PlanningHeader week={week} loading />
      <WeekToolbar week={week} loading />
      <WeekCalendarLoading week={week} today={today} requestedDay={search.get('day')} />
    </>
  );
}

function PlanningHeader({ week, editRows, loading = false }: {
  week: CalendarWeek;
  editRows?: { active: boolean; toggle: () => void };
  loading?: boolean;
}) {
  return (
    <header className={styles.intro}>
      <h1 className={`page-title ${styles.title}`}>Planning</h1>
      <nav className={styles.actions} aria-label="Planning actions" inert={loading || undefined}>
        {(loading || editRows) && <>
          <button type="button" className={controls.toggle} aria-pressed={editRows?.active}
            onClick={editRows?.toggle}>Edit rows</button>
          <span aria-hidden="true">/</span>
        </>}
        <Link to="/planning">Go to current week</Link>
        <span aria-hidden="true">/</span>
        <Link to={`/shopping-list?from=${week.start}&through=${week.days[6]}`}>Shopping list</Link>
      </nav>
      {loading && <p className={styles.loadingStatus} role="status">Loading your week…</p>}
    </header>
  );
}

const weekLabel = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeZone: 'UTC' });

function WeekToolbar({ week, loading = false }: { week: CalendarWeek; loading?: boolean }) {
  return (
    <div className={styles.toolbar}>
      <Stepper aria-label="Week navigation"
        label={<h2 id="week-heading">{weekLabel.formatRange(calendarDate(week.start), calendarDate(week.days[6]))}</h2>}
        previous={{ label: 'Previous week', icon: '←', ...(!loading && week.previous ? { to: `?week=${week.previous}` } : { disabled: true }) }}
        next={{ label: 'Next week', icon: '→', ...(!loading && week.next ? { to: `?week=${week.next}` } : { disabled: true }) }} />
    </div>
  );
}

export default function Planning({ loaderData, actionData }: PageProps<typeof clientLoader, typeof clientAction>) {
  const location = useLocation();
  const revalidator = useRevalidator();
  const navigation = useNavigation();
  const submit = useSubmit();
  const [editingRows, setEditingRows] = useState(false);
  const [editor, setEditor] = useState<{ meal?: MealtimeWithUsage; previousResult: typeof actionData } | null>(null);
  const busy = navigation.state !== 'idle' || revalidator.state !== 'idle';
  const { week, today, mealtimes, entries, recipes, error } = loaderData;
  const pendingSearch = navigation.state === 'loading' && (!navigation.formMethod || navigation.formMethod === 'GET') &&
    navigation.location?.pathname === location.pathname ? new URLSearchParams(navigation.location.search) : undefined;
  const pendingWeek = pendingSearch && calendarWeek(pendingSearch.get('week'), today);
  const changingWeek = pendingWeek !== undefined && pendingWeek.start !== week.start;
  const visibleWeek = changingWeek ? pendingWeek : week;
  const requestedDay = (changingWeek ? pendingSearch : new URLSearchParams(location.search))?.get('day') ?? null;

  const editorResult = editor && actionData !== editor.previousResult ? actionData : undefined;
  const editorOpen = editor !== null && (busy || !editorResult?.message);

  function moveRow(index: number, step: -1 | 1) {
    const ids = mealtimes.map(meal => meal.id);
    const next = index + step;
    [ids[index], ids[next]] = [ids[next], ids[index]];
    const form = new FormData();
    form.set('intent', 'reorder');
    for (const id of ids) form.append('ids', id);
    void submit(form, { method: 'post', replace: true, preventScrollReset: true });
  }

  return (
    <>
      <PlanningHeader week={visibleWeek} editRows={!error && mealtimes.length > 0 ? {
        active: editingRows, toggle: () => setEditingRows(value => !value),
      } : undefined} />
      <WeekToolbar week={visibleWeek} />
      {actionData?.error && !editorOpen && <p role="alert">{actionData.error}</p>}
      {!busy && actionData?.message && <p role="status" className="muted">{actionData.message}</p>}
      <section aria-busy={busy} aria-labelledby="week-heading">
        {error ? (
          <>
            <p role="alert">{error}</p>
            <button type="button" disabled={busy} onClick={() => revalidator.revalidate()}>
              {busy ? 'Trying again…' : 'Try again'}
            </button>
          </>
        ) : mealtimes.length === 0 ? (
          <div className={styles.empty}>
            <h3>Give your week a rhythm</h3>
            <p>Add meal times like breakfast, lunch, and dinner to see their slots here.</p>
          </div>
        ) : (
          <WeekCalendar week={visibleWeek} today={today} requestedDay={requestedDay}
            mealtimes={mealtimes} entries={entries} recipes={recipes} loadingSlots={changingWeek}
            rowEditing={editingRows ? { busy, moveRow, rename: meal => setEditor({ meal, previousResult: actionData }) } : undefined} />
        )}
        {!error && <Button variant="secondary" className={controls.add} aria-haspopup="dialog" disabled={busy}
          onClick={() => setEditor({ previousResult: actionData })}><span aria-hidden="true">+ </span>Add meal time</Button>}
      </section>
      <MealtimeEditor open={editorOpen} meal={editor?.meal} busy={busy} error={editorResult?.error} onClose={() => setEditor(null)} />
    </>
  );
}
