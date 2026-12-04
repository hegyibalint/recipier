import { useEffect, useRef, useState } from 'react';
import { useFetcher } from 'react-router';
import { Button, IconButton } from '../../components/button';
import { ConfirmDelete } from '../../components/confirm-delete';
import { PencilIcon } from '../../components/pencil-icon';
import { extraIngredientLimits as limits, type ExtraIngredient } from '@recipier/common/planning/shopping-extras';
import type { ExtrasActionResult } from './extras.client';
import { ExtraIngredientEditor } from './extra-ingredient-editor';
import { Quantities } from './quantities';
import { TrashIcon } from './trash-icon';
import styles from './styles.module.css';

type Props = {
  items?: ExtraIngredient[];
  loadError?: string;
  result?: ExtrasActionResult;
  busy: boolean;
  retry: () => void;
};

export function ShoppingExtras({ items, loadError, result, busy: pageBusy, retry }: Props) {
  const add = useFetcher<ExtrasActionResult>();
  const addForm = useRef<HTMLFormElement>(null);
  const name = useRef<HTMLInputElement>(null);
  const adding = add.state !== 'idle';
  const addResult = add.data;
  const busy = pageBusy || adding;
  const [editor, setEditor] = useState<{ item: ExtraIngredient; previousResult: typeof result } | null>(null);
  const editorResult = editor && result !== editor.previousResult ? result : undefined;
  const editorOpen = editor !== null && (busy || !editorResult || 'error' in editorResult);

  useEffect(() => {
    if (!adding && addResult && 'message' in addResult) {
      addForm.current?.reset();
      name.current?.focus({ preventScroll: true });
    }
  }, [adding, addResult]);

  return (
    <section className={styles.extras} aria-labelledby="extras-heading" aria-busy={busy}>
      <h2 id="extras-heading" className="section-title">Other things to buy</h2>
      <p>Add anything else you need, from dish soap to diapers. Items stay on your list until you remove them.</p>
      {loadError && <>
        <p role="alert">{loadError}</p>
        <Button variant="secondary" disabled={busy} onClick={retry}>Try again</Button>
      </>}
      <add.Form ref={addForm} method="post" preventScrollReset className={styles.quickAdd}>
        <input type="hidden" name="intent" value="add" />
        <label>What
          <input ref={name} name="name" required maxLength={limits.name} readOnly={busy} />
        </label>
        <label>How much (optional)
          <input name="amount_text" maxLength={limits.amountText} readOnly={busy} />
        </label>
        <Button type="submit" disabled={busy}>Add</Button>
      </add.Form>
      {!busy && addResult && ('error' in addResult
        ? <p role="alert">{addResult.error}</p>
        : <p role="status">{addResult.message}</p>)}
      {!busy && result && ('error' in result
        ? !editorOpen && <p role="alert">{result.error}</p>
        : <p role="status">{result.message}</p>)}
      {items?.length ? (
        <ul className={styles.items}>
          {items.map(item => <li key={item.id} className={styles.extraRow}>
            <div className={`${styles.itemHeading} ${styles.extraHeading}`}>
              <span>
                <strong>{item.name}</strong>{item.original_name && ` (${item.original_name})`}
                {item.description && <span className={styles.detail}>{item.description}</span>}
              </span>
              {(item.amount_text || item.quantities.length > 0) && <span className={styles.quantities}>
                {item.amount_text && <span className={styles.amountText}>{item.amount_text}</span>}
                {item.quantities.length > 0 && <Quantities quantities={item.quantities} hasUnquantifiedMentions={false} />}
              </span>}
            </div>
            <div className={styles.extraActions}>
              <IconButton label={`Edit ${item.name}`} disabled={busy} aria-haspopup="dialog"
                onClick={() => setEditor({ item, previousResult: result })}><PencilIcon /></IconButton>
              <ConfirmDelete itemName={item.name} fields={{ id: item.id }} disabled={busy} preventScrollReset iconOnly
                actionLabel="Remove" description="This removes it from your shopping list."
                aria-label={`Remove ${item.name}`}><TrashIcon /></ConfirmDelete>
            </div>
          </li>)}
        </ul>
      ) : !loadError && <p>No other items yet.</p>}
      <ExtraIngredientEditor item={editor?.item} open={editorOpen} busy={busy}
        error={editorResult && 'error' in editorResult ? editorResult.error : undefined}
        onClose={() => setEditor(null)} />
    </section>
  );
}
