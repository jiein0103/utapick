export interface StoredRecording {
  id: string;
  title: string;
  createdAt: string;
  durationSec: number;
  sizeBytes: number;
  blob: Blob;
}

const DB_NAME = 'utapick-recordings-db';
const DB_VERSION = 1;
const RECORDINGS_STORE = 'recordings';

function openRecordingsDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('このブラウザでは録音フォルダの保存に対応していません。'));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(RECORDINGS_STORE)) {
        db.createObjectStore(RECORDINGS_STORE, { keyPath: 'id' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error ?? new Error('録音フォルダを開けませんでした。'));
  });
}

export async function listRecordings(): Promise<StoredRecording[]> {
  const db = await openRecordingsDb();
  try {
    return await new Promise<StoredRecording[]>((resolve, reject) => {
      const tx = db.transaction(RECORDINGS_STORE, 'readonly');
      const store = tx.objectStore(RECORDINGS_STORE);
      const req = store.getAll();
      req.onsuccess = () => {
        const items = (req.result as StoredRecording[]) ?? [];
        items.sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
        resolve(items);
      };
      req.onerror = () =>
        reject(req.error ?? new Error('録音一覧の読み込みに失敗しました。'));
    });
  } finally {
    db.close();
  }
}

export async function saveRecordingToFolder(
  recording: StoredRecording
): Promise<void> {
  const db = await openRecordingsDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(RECORDINGS_STORE, 'readwrite');
      tx.objectStore(RECORDINGS_STORE).put(recording);
      tx.oncomplete = () => resolve();
      tx.onerror = () =>
        reject(tx.error ?? new Error('録音の保存に失敗しました。'));
    });
  } finally {
    db.close();
  }
}

export async function renameRecordingInFolder(
  id: string,
  nextTitle: string
): Promise<void> {
  const db = await openRecordingsDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(RECORDINGS_STORE, 'readwrite');
      const store = tx.objectStore(RECORDINGS_STORE);
      const getReq = store.get(id);
      getReq.onsuccess = () => {
        const item = getReq.result as StoredRecording | undefined;
        if (!item) {
          resolve();
          return;
        }
        store.put({ ...item, title: nextTitle });
      };
      tx.oncomplete = () => resolve();
      tx.onerror = () =>
        reject(tx.error ?? new Error('録音名の変更に失敗しました。'));
    });
  } finally {
    db.close();
  }
}

export async function deleteRecordingFromFolder(id: string): Promise<void> {
  const db = await openRecordingsDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(RECORDINGS_STORE, 'readwrite');
      tx.objectStore(RECORDINGS_STORE).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () =>
        reject(tx.error ?? new Error('録音の削除に失敗しました。'));
    });
  } finally {
    db.close();
  }
}

export async function clearRecordingFolder(): Promise<void> {
  const db = await openRecordingsDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(RECORDINGS_STORE, 'readwrite');
      tx.objectStore(RECORDINGS_STORE).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () =>
        reject(tx.error ?? new Error('録音フォルダの削除に失敗しました。'));
    });
  } finally {
    db.close();
  }
}
