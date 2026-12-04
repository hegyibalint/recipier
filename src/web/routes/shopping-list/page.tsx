import { Link, useNavigation, useRevalidator } from 'react-router';
import { Button } from '../../components/button';
import { PageLoading } from '../../components/page-loading';
import { Stepper } from '../../components/stepper';
import { calendarDate, shiftDate } from '../../lib/planning/calendar';
import type { ShoppingRange } from '@recipier/common/planning/schema';
import type { shoppingListWithContributions } from '@recipier/common/planning/shopping-list';
import type { clientAction, clientLoader } from './route';
import { ShoppingExtras } from './extras';
import { Quantities } from './quantities';
import { maxShoppingDays, type ShoppingMode } from './range';
import type { PageProps } from '../../lib/page-route';
import styles from './styles.module.css';

const formatDate = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeZone: 'UTC' });

export function HydrateFallback() {
  return <PageLoading title="Shopping list" message="Loading your shopping list…" />;
}

export default function ShoppingList({ loaderData, actionData }: PageProps<typeof clientLoader, typeof clientAction>) {
  const { selection, range, rangeError, loadError, totals, extras, extrasError } = loaderData;
  const navigation = useNavigation();
  const revalidator = useRevalidator();
  const busy = navigation.state !== 'idle' || revalidator.state !== 'idle';

  return (
    <>
      <h1 className="page-title">Shopping list</h1>
      <ShoppingPeriods {...selection} />
      {range && <p>{rangeLabel(range)}</p>}
      <section aria-label="Ingredients" aria-busy={busy}>
        {rangeError ? <p role="alert">{rangeError}</p> : loadError ? (
          <>
            <p role="alert">{loadError}</p>
            <Button variant="secondary" disabled={busy} onClick={() => revalidator.revalidate()}>Try again</Button>
          </>
        ) : totals?.length ? (
          <ul className={styles.items}>
            {totals.map(({ key, ...item }) => <IngredientRow key={key} {...item} />)}
          </ul>
        ) : (
          <p>No ingredients found for these dates. <Link to={range ? `/planning?week=${range.from}` : '/planning'}>View meal plan</Link></p>
        )}
      </section>
      <ShoppingExtras items={extras} loadError={extrasError} result={actionData} busy={busy}
        retry={() => revalidator.revalidate()} />
    </>
  );
}

function shoppingPeriodUrl(mode: Exclude<ShoppingMode, 'linked'>, days: number) {
  return `?mode=${mode}&days=${days}`;
}

function ShoppingPeriods({ mode, days }: { mode: ShoppingMode; days: number }) {
  const periods = [
    ['days', 'Days ahead'],
    ['next-week', 'Next week'],
    ['all', 'All upcoming'],
  ] as const;
  return (
    <div className={styles.periods}>
      <nav aria-label="Shopping period" className={styles.options}>
        {periods.map(([value, label]) => (
          <Link key={value} to={shoppingPeriodUrl(value, days)} aria-current={mode === value ? 'true' : undefined}>
            {label}
          </Link>
        ))}
      </nav>
      {mode === 'days' && <Stepper aria-label="Days to shop for" className={styles.dayCount}
        label={`${days} ${days === 1 ? 'day' : 'days'}`}
        previous={{
          label: 'Shop for one fewer day', icon: '−',
          ...(days > 1 ? { to: shoppingPeriodUrl('days', days - 1) } : { disabled: true }),
        }}
        next={{
          label: 'Shop for one more day', icon: '+',
          ...(days < maxShoppingDays ? { to: shoppingPeriodUrl('days', days + 1) } : { disabled: true }),
        }}
      />}
    </div>
  );
}

function rangeLabel({ from, to }: ShoppingRange) {
  const start = calendarDate(from);
  if (!to) return `All planned recipes from ${formatDate.format(start)} onward.`;
  const last = shiftDate(to, -1);
  return `Ingredients for ${from === last ? formatDate.format(start) : formatDate.formatRange(start, calendarDate(last))}.`;
}

type Ingredient = Omit<ReturnType<typeof shoppingListWithContributions>[number], 'key'>;

function IngredientRow({ name, description, original_names, recipes, ...total }: Ingredient) {
  return (
    <li>
      <details className={styles.ingredient}>
        <summary>
          <span className={styles.itemHeading}>
            <span>
              <strong>{name}</strong>{original_names?.length ? ` (${original_names.join(' / ')})` : ''}
              {description && <span className={styles.detail}>{description}</span>}
            </span>
            <Quantities {...total} />
          </span>
        </summary>
        <ul className={styles.contributions} aria-label="Recipe contributions">
          {recipes.map(({ id, title, ...contribution }) => (
            <li key={id}>
              <Link to={`/recipes/${id}`}>{title}</Link>
              <Quantities {...contribution} />
            </li>
          ))}
        </ul>
      </details>
    </li>
  );
}
