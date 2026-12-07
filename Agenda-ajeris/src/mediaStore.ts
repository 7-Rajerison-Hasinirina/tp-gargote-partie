export type TaskMediaKind = 'photo' | 'audio';

export interface TaskMediaAttachment {
  id: string;
  blob: Blob;
  durationSeconds?: number;
}

interface StoredMedia extends TaskMediaAttachment {
  taskId: string;
  kind: TaskMediaKind;
}

const databaseName = 'agenda-ajeris-media';
const storeName = 'task-media';
const taskKindIndex = 'task-kind';
let databasePromise: Promise<IDBDatabase> | undefined;

function openDatabase(): Promise<IDBDatabase> {
  if (!globalThis.indexedDB) {
    return Promise.reject(new Error('Le stockage local des photos et audios n’est pas disponible.'));
  }
  if (databasePromise) return databasePromise;

  databasePromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(databaseName, 2);
    request.onupgradeneeded = () => {
      const database = request.result;
      const transaction = request.transaction;
      if (!transaction) throw new Error('Impossible de préparer le stockage des pièces jointes.');
      const store = database.objectStoreNames.contains(storeName)
        ? transaction.objectStore(storeName)
        : database.createObjectStore(storeName, { keyPath: 'id' });
      if (!store.indexNames.contains(taskKindIndex)) {
        store.createIndex(taskKindIndex, ['taskId', 'kind']);
      }
      const cursorRequest = store.openCursor();
      cursorRequest.onsuccess = () => {
        const cursor = cursorRequest.result;
        if (!cursor) return;
        const record = cursor.value as Partial<StoredMedia>;
        if (!record.taskId || !record.kind) {
          const separator = record.id?.lastIndexOf(':') ?? -1;
          const kind = record.id?.slice(separator + 1);
          if (separator > 0 && (kind === 'photo' || kind === 'audio')) {
            cursor.update({ ...record, taskId: record.id?.slice(0, separator), kind });
          }
        }
        cursor.continue();
      };
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => {
      databasePromise = undefined;
      reject(request.error ?? new Error('Impossible d’ouvrir le stockage des pièces jointes.'));
    };
    request.onblocked = () => {
      databasePromise = undefined;
      reject(new Error('Le stockage des pièces jointes est bloqué par un autre onglet.'));
    };
  });
  return databasePromise;
}

export async function getTaskMedia(taskId: string, kind: TaskMediaKind): Promise<TaskMediaAttachment[]> {
  const database = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(storeName, 'readonly');
    const request = transaction.objectStore(storeName)
      .index(taskKindIndex)
      .getAll(IDBKeyRange.only([taskId, kind]));
    let media: TaskMediaAttachment[] = [];
    request.onsuccess = () => {
      media = (request.result as StoredMedia[]).map(({ id, blob, durationSeconds }) => ({
        id,
        blob,
        durationSeconds,
      }));
    };
    request.onerror = () => reject(request.error ?? new Error('Impossible de lire les pièces jointes.'));
    transaction.oncomplete = () => resolve(media);
    transaction.onerror = () => reject(transaction.error ?? new Error('Impossible de lire les pièces jointes.'));
    transaction.onabort = () => reject(transaction.error ?? new Error('La lecture des pièces jointes a été annulée.'));
  });
}

export async function saveTaskAttachments(
  taskId: string,
  photos: TaskMediaAttachment[],
  audios: TaskMediaAttachment[],
): Promise<void> {
  const database = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const transaction = database.transaction(storeName, 'readwrite');
    const store = transaction.objectStore(storeName);
    const index = store.index(taskKindIndex);
    const saveKind = (kind: TaskMediaKind, attachments: TaskMediaAttachment[]) => {
      const request = index.openCursor(IDBKeyRange.only([taskId, kind]));
      request.onsuccess = () => {
        const cursor = request.result;
        if (cursor) {
          cursor.delete();
          cursor.continue();
          return;
        }
        for (const attachment of attachments) {
          store.put({
            id: attachment.id,
            taskId,
            kind,
            blob: attachment.blob,
            ...(attachment.durationSeconds === undefined ? {} : { durationSeconds: attachment.durationSeconds }),
          } satisfies StoredMedia);
        }
      };
      request.onerror = () => reject(request.error ?? new Error('Impossible de mettre à jour les pièces jointes.'));
    };
    saveKind('photo', photos);
    saveKind('audio', audios);
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error ?? new Error('Impossible d’enregistrer les pièces jointes.'));
    transaction.onabort = () => reject(transaction.error ?? new Error('L’enregistrement des pièces jointes a été annulé.'));
  });
}

export async function deleteTaskMedia(taskId: string): Promise<void> {
  const database = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const transaction = database.transaction(storeName, 'readwrite');
    const index = transaction.objectStore(storeName).index(taskKindIndex);
    for (const kind of ['photo', 'audio'] as const) {
      const request = index.openCursor(IDBKeyRange.only([taskId, kind]));
      request.onsuccess = () => {
        const cursor = request.result;
        if (!cursor) return;
        cursor.delete();
        cursor.continue();
      };
      request.onerror = () => reject(request.error ?? new Error('Impossible de supprimer les pièces jointes.'));
    }
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error ?? new Error('Impossible de supprimer les pièces jointes.'));
    transaction.onabort = () => reject(transaction.error ?? new Error('La suppression des pièces jointes a été annulée.'));
  });
}
