import { useEffect, useState } from 'react';
import { Link, useNavigation, useRevalidator } from 'react-router';
import { PageLoading } from '../../components/page-loading';
import { calendarDate, calendarWeek } from '../../lib/planning/calendar';
import type { clientAction, clientLoader } from './route';
import type { PageProps } from '../../lib/page-route';
import { AssignedRecipes } from './assigned-recipes';
import { RecipePicker } from './recipe-picker';
import styles from './styles.module.css';

const dateLabel = new Intl.DateTimeFormat(undefined, { dateStyle: 'full', timeZone: 'UTC' });
const weekPath = (date: string) => `/planning?week=${calendarWeek(date).start}&day=${date}`;

export function HydrateFallback() {
  return <PageLoading title="Meal slot" message="Loading your meal slot…" />;
}

export default function MealSlotPage({ loaderData, actionData }: PageProps<typeof clientLoader, typeof clientAction>) {
  // Keep the search draft on the page while a submission revalidates the slot.
  const [query, setQuery] = useState('');
  const navigation = useNavigation();
  const revalidator = useRevalidator();
  const busy = navigation.state !== 'idle' || revalidator.state !== 'idle';
  const submittedRecipe = navigation.state === 'idle' ? null : navigation.formData?.get('recipe_id');
  const { date, meal, entries, recipes, error, notFound } = loaderData;
  const title = meal?.name ?? 'Meal slot';
  useEffect(() => { document.title = `${title} · Planning · Recipier`; }, [title]);

  return (
    <div aria-busy={busy}>
      <nav className={styles.back} aria-label="Planning">
        <Link to={date ? weekPath(date) : '/planning'}>← Back to week</Link>
      </nav>
      <header className={styles.intro}>
        <h1 className={`page-title ${styles.title}`}>{meal?.name ?? 'Meal slot'}</h1>
        {date && <p><time dateTime={date}>{dateLabel.format(calendarDate(date))}</time></p>}
      </header>
      {actionData?.error && <p role="alert">{actionData.error}</p>}
      {error ? (
        <>
          <p role="alert">{error}</p>
          <button type="button" disabled={busy} onClick={() => revalidator.revalidate()}>{busy ? 'Trying again…' : 'Try again'}</button>
        </>
      ) : notFound ? (
        <p>This meal slot isn’t available. The meal time may have been removed.</p>
      ) : meal && (
        <>
          <AssignedRecipes entries={entries} recipes={recipes} busy={busy} />
          <RecipePicker
            recipes={recipes}
            mealName={meal.name}
            query={query}
            onQueryChange={setQuery}
            busy={busy}
            addingRecipeId={typeof submittedRecipe === 'string' ? submittedRecipe : undefined}
          />
        </>
      )}
    </div>
  );
}
