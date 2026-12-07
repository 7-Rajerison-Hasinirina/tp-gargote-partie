export type TaskMediaKind = 'photo' | 'audio';

interface StoredMedia {
  id: string;
  blob: Blob;
}

const databaseName = 'agenda-ajeris-media';
const storeName = 'task-media';
let databasePromise: Promise<IDBDatabase> | undefined;

function openDatabase(): Promise<IDBDatabase> {
  if (!globalThis.indexedDB) {
    return Promise.reject(new Error('Le stockage local des photos et audios n’est pas disponible.'));
  }
  if (databasePromise) return databasePromise;

  databasePromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(databaseName, 1);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(storeName)) {
        request.result.createObjectStore(storeName, { keyPath: 'id' });
      }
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

function mediaId(taskId: string, kind: TaskMediaKind): string {
  return `${taskId}:${kind}`;
}

export async function getTaskMedia(taskId: string, kind: TaskMediaKind): Promise<Blob | null> {
  const database = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(storeName, 'readonly');
    const request = transaction.objectStore(storeName).get(mediaId(taskId, kind));
    let media: Blob | null = null;
    request.onsuccess = () => {
      const record = request.result as StoredMedia | undefined;
      media = record?.blob ?? null;
    };
    request.onerror = () => reject(request.error ?? new Error('Impossible de lire la pièce jointe.'));
    transaction.oncomplete = () => resolve(media);
    transaction.onerror = () => reject(transaction.error ?? new Error('Impossible de lire la pièce jointe.'));
    transaction.onabort = () => reject(transaction.error ?? new Error('La lecture de la pièce jointe a été annulée.'));
  });
}

export async function saveTaskMedia(taskId: string, photo: Blob | null, audio: Blob | null): Promise<void> {
  const database = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const transaction = database.transaction(storeName, 'readwrite');
    const store = transaction.objectStore(storeName);
    for (const [kind, blob] of [['photo', photo], ['audio', audio]] as const) {
      const id = mediaId(taskId, kind);
      if (blob) store.put({ id, blob } satisfies StoredMedia);
      else store.delete(id);
    }
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error ?? new Error('Impossible d’enregistrer les pièces jointes.'));
    transaction.onabort = () => reject(transaction.error ?? new Error('L’enregistrement des pièces jointes a été annulé.'));
  });
}

export async function deleteTaskMedia(taskId: string): Promise<void> {
  const database = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const transaction = database.transaction(storeName, 'readwrite');
    const store = transaction.objectStore(storeName);
    store.delete(mediaId(taskId, 'photo'));
    store.delete(mediaId(taskId, 'audio'));
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error ?? new Error('Impossible de supprimer les pièces jointes.'));
    transaction.onabort = () => reject(transaction.error ?? new Error('La suppression des pièces jointes a été annulée.'));
  });
}
