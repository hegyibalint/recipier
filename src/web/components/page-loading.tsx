import styles from './page-loading.module.css';

export function PageLoading({ title, message }: { title: string; message: string }) {
  return (
    <>
      <h1 className="page-title">{title}</h1>
      <p className="muted" role="status">{message}</p>
      <div className={styles.skeleton} aria-hidden="true">
        {[0, 1, 2].map(index => <div key={index} className={styles.placeholder} />)}
      </div>
    </>
  );
}
