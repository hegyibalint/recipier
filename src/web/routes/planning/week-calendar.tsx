import type { ReactNode } from 'react';
import { Link } from 'react-router';
import type { PlanEntry } from '../../lib/planning/entries.client';
import type { RecipeChoice } from '../../lib/recipes/choices.client';
import type { MealtimeWithUsage } from '../../lib/planning/mealtimes.client';
import { calendarDate, type CalendarWeek } from '../../lib/planning/calendar';
import { MealtimeControls } from './mealtime-controls';
import { MealSlotLink, MealSlotPlaceholder } from './meal-slot-link';
import styles from './week-calendar.module.css';

const weekday = new Intl.DateTimeFormat(undefined, { weekday: 'short', timeZone: 'UTC' });
const dayNumber = new Intl.DateTimeFormat(undefined, { day: 'numeric', timeZone: 'UTC' });
const fullDate = new Intl.DateTimeFormat(undefined, { dateStyle: 'full', timeZone: 'UTC' });

export function WeekCalendar({ week, today, requestedDay, mealtimes, entries, recipes, loadingSlots, rowEditing }: {
  week: CalendarWeek;
  today: string;
  requestedDay: string | null;
  mealtimes: MealtimeWithUsage[];
  entries: PlanEntry[];
  recipes: RecipeChoice[];
  loadingSlots: boolean;
  rowEditing?: {
    busy: boolean;
    moveRow: (index: number, step: -1 | 1) => void;
    rename: (meal: MealtimeWithUsage) => void;
  };
}) {
  const selectedDay = selectDay(week, today, requestedDay);
  const recipeNames = new Map(recipes.map(recipe => [recipe.id, recipe.title]));
  const slots = new Map<string, PlanEntry[]>();
  for (const entry of entries) {
    const key = `${entry.date}/${entry.mealtime_id}`;
    const slot = slots.get(key) ?? [];
    slot.push(entry);
    slots.set(key, slot);
  }
  return (
    <CalendarFrame week={week} today={today} selectedDay={selectedDay}>
      {mealtimes.map((meal, index) => (
        <div key={meal.id} className={styles.mealRow} role="row">
          <div className={styles.mealLabel} role="rowheader">
            <span className={styles.mealName}>{meal.name}</span>
            {rowEditing && <MealtimeControls meal={meal} busy={rowEditing.busy} first={index === 0}
              last={index === mealtimes.length - 1} onMove={step => rowEditing.moveRow(index, step)}
              onRename={() => rowEditing.rename(meal)} />}
          </div>
          {week.days.map(day => (
            <div key={day} className={styles.dayCell} role="cell" data-selected={day === selectedDay}>
              {loadingSlots ? <MealSlotPlaceholder /> : (
                <MealSlotLink day={day} meal={meal} entries={slots.get(`${day}/${meal.id}`) ?? []} recipeNames={recipeNames} />
              )}
            </div>
          ))}
        </div>
      ))}
    </CalendarFrame>
  );
}

export function WeekCalendarLoading({ week, today, requestedDay }: {
  week: CalendarWeek;
  today: string;
  requestedDay: string | null;
}) {
  const selectedDay = selectDay(week, today, requestedDay);
  return (
    <div aria-hidden="true">
      <CalendarFrame week={week} today={today} selectedDay={selectedDay} loading>
        <div className={styles.mealRow} role="row">
          <div className={styles.mealLabel} role="rowheader"><span className={styles.mealPlaceholder} /></div>
          {week.days.map(day => (
            <div key={day} className={styles.dayCell} role="cell" data-selected={day === selectedDay}>
              <MealSlotPlaceholder />
            </div>
          ))}
        </div>
      </CalendarFrame>
    </div>
  );
}

function selectDay(week: CalendarWeek, today: string, requestedDay: string | null) {
  if (requestedDay && week.days.includes(requestedDay)) return requestedDay;
  return week.days.includes(today) ? today : week.start;
}

function CalendarFrame({ week, today, selectedDay, loading = false, children }: {
  week: CalendarWeek;
  today: string;
  selectedDay: string;
  loading?: boolean;
  children: ReactNode;
}) {
  const DayPicker = loading ? 'div' : 'nav';
  return (
    <>
      <DayPicker className={styles.dayPicker} aria-label={loading ? undefined : 'Choose a day'}>
        {week.days.map(day => {
          const date = calendarDate(day);
          const labels = <><span>{weekday.format(date)}</span><time dateTime={day}>{dayNumber.format(date)}</time></>;
          const props = { className: styles.dayChoice, 'aria-current': day === selectedDay ? 'page' as const : undefined, 'data-today': day === today };
          return loading ? <span key={day} {...props}>{labels}</span> : (
            <Link key={day} to={`?week=${week.start}&day=${day}`} preventScrollReset {...props}
              aria-label={fullDate.format(date)}>{labels}</Link>
          );
        })}
      </DayPicker>
      <div className={styles.selectedDate}>
        <h3>{fullDate.format(calendarDate(selectedDay))}</h3>
        {selectedDay === today && <span>Today</span>}
      </div>
      <div className={styles.calendar} role="table" aria-labelledby="week-heading">
        <div className={styles.dayHeaders} role="row">
          <div className={styles.corner} role="columnheader">Meal</div>
          {week.days.map(day => (
            <div key={day} className={styles.dayHeader} role="columnheader"
              data-selected={day === selectedDay} aria-current={day === today ? 'date' : undefined}>
              <span className={styles.weekday}>{weekday.format(calendarDate(day))}</span>
              <time dateTime={day}>{dayNumber.format(calendarDate(day))}</time>
            </div>
          ))}
        </div>
        {children}
      </div>
    </>
  );
}
