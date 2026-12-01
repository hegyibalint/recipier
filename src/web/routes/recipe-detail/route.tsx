import { useEffect } from 'react';
import { useNavigation, useRevalidator, type ActionFunctionArgs, type LoaderFunctionArgs } from 'react-router';
import { ConfirmDelete } from '../../components/confirm-delete';
import { Stepper } from '../../components/stepper';
import { RecipeContents } from '../../components/recipe-contents';
import { EditableTitle } from './editable-title';
import { deleteRecipe, loadRecipe, renameRecipe } from '../../lib/recipes/store.client';
import type { PageProps } from '../../lib/page-data';
import styles from './styles.module.css';

export function clientLoader({ params }: Pick<LoaderFunctionArgs, 'params'>) {
  return loadRecipe(params.recipeId ?? '');
}

export async function clientAction({ request, params }: Pick<ActionFunctionArgs, 'request' | 'params'>) {
  if (request.method !== 'POST') return { error: 'Unknown action.' };
  const form = await request.formData();
  const id = params.recipeId ?? '';
  if (form.get('intent') === 'rename') return renameRecipe(id, form.get('title'));
  if (form.get('intent') === 'delete') return deleteRecipe(id);
  return { error: 'Unknown action.' };
}

export function HydrateFallback() {
  return (
    <>
      <nav className={styles.navigation} aria-label="Recipes"><a href="/">← My recipes</a></nav>
      <h1 className={styles.title}>Recipe</h1>
      <p role="status">Loading your recipe…</p>
    </>
  );
}

export default function Recipe({ loaderData, actionData }: PageProps<typeof clientLoader, typeof clientAction>) {
  const revalidator = useRevalidator();
  const navigation = useNavigation();
  const busy = navigation.state !== 'idle' || revalidator.state !== 'idle';
  const deleting = navigation.state !== 'idle' && navigation.formData?.get('intent') === 'delete';
  const row = loaderData.recipe;
  const title = row?.document.title ?? (loaderData.notFound ? 'Recipe not found' : 'Recipe');
  useEffect(() => { document.title = `${title} · Recipier`; }, [title]);
  return (
    <>
      <nav className={styles.navigation} aria-label="Recipes">
        <a href="/">← My recipes</a>
      </nav>
      {actionData?.error && <p role="alert">{actionData.error}</p>}
      {row ? (
        <article aria-busy={busy}>
          <header className={styles.intro}>
            <div className={styles.titleRow}>
              <div className={styles.titleGroup}>
                <EditableTitle key={row.id} title={row.document.title} busy={busy}
                  saving={navigation.state !== 'idle' && navigation.formData?.get('intent') === 'rename'}
                  result={actionData} />
                <p className={styles.subtitle}>{row.document.subtitle}</p>
              </div>
              {row.document.yield && (
                <Stepper className={styles.yieldControl} aria-label="Recipe yield"
                  title="Yield adjustment is coming soon"
                  label={<>{row.document.yield.amount} {row.document.yield.unit}</>}
                  previous={{ label: 'Decrease yield', icon: '−', disabled: true }}
                  next={{ label: 'Increase yield', icon: '+', disabled: true }} />
              )}
            </div>
            <p className={`recipe-text ${styles.description}`}>{row.document.description}</p>
          </header>
          <RecipeContents recipe={row.document} className={styles.contents} />
          <footer className={styles.actions}>
            <p className={styles.savedAt}>Saved <time dateTime={row.created_at}>
              {new Date(row.created_at).toLocaleDateString()}
            </time></p>
            <ConfirmDelete key={row.id} itemName={row.document.title} actionLabel="Delete recipe"
              className={styles.deleteButton} disabled={busy}>
              {deleting ? 'Deleting…' : 'Delete recipe'}
            </ConfirmDelete>
          </footer>
        </article>
      ) : loaderData.notFound ? (
        <section>
          <h1 className={styles.title}>Recipe not found</h1>
          <p>This recipe isn’t available. It may not exist, or you may not have access to it.</p>
        </section>
      ) : (
        <section aria-busy={busy}>
          <h1 className={styles.title}>Could not load recipe</h1>
          <p role="alert">{loaderData.error}</p>
          <button type="button" onClick={() => revalidator.revalidate()} disabled={busy}>
            {busy ? 'Trying again…' : 'Try again'}
          </button>
        </section>
      )}
    </>
  );
}
