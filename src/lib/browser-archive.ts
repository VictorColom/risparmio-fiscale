import { workspaceSchema, type Workspace } from './domain';

type Snapshot = { revision: number; data: Workspace };

async function withArchive<T>(
  mode: IDBTransactionMode,
  operation: (store: IDBObjectStore, resolve: (value: T) => void, reject: (error: unknown) => void) => void,
): Promise<T> {
  const database = await new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('risparmio-fiscale', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('archive');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  try {
    return await new Promise<T>((resolve, reject) => {
      const transaction = database.transaction('archive', mode);
      let result: T;
      transaction.oncomplete = () => resolve(result);
      transaction.onabort = () => reject(transaction.error ?? new Error('Operazione annullata'));
      operation(transaction.objectStore('archive'), value => { result = value; }, error => {
        reject(error);
        transaction.abort();
      });
    });
  } finally {
    database.close();
  }
}

export function readBrowserArchive() {
  return withArchive<Snapshot>('readonly', (store, done, fail) => {
    const request = store.get('workspace');
    request.onsuccess = () => {
      try {
        const stored = request.result as Snapshot | undefined;
        done(stored
          ? { revision: stored.revision, data: workspaceSchema.parse(stored.data) }
          : { revision: 0, data: { companies: [], scenarios: [] } });
      } catch (error) {
        fail(error);
      }
    };
  });
}

export function saveBrowserArchive(revision: number, data: Workspace) {
  const validated = workspaceSchema.parse(data);
  return withArchive<number>('readwrite', (store, done, fail) => {
    const request = store.get('workspace');
    request.onsuccess = () => {
      if ((request.result?.revision ?? 0) !== revision) {
        fail(new Error('Dati modificati in un’altra scheda. Ricarica il portale prima di salvare.'));
        return;
      }
      const nextRevision = revision + 1;
      store.put({ revision: nextRevision, data: validated }, 'workspace');
      done(nextRevision);
    };
  });
}
