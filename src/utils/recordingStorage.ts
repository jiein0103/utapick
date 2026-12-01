export interface StoredRecording {
  id: string;
  title: string;
  createdAt: string;
  durationSec: number;
  sizeBytes: number;
  blob: Blob;
}

export interface DirectoryHandleLike {
  name: string;
  getFileHandle: (
    name: string,
    options?: { create?: boolean }
  ) => Promise<{
    createWritable: () => Promise<{
      write: (data: Blob) => Promise<void>;
      close: () => Promise<void>;
    }>;
  }>;
  queryPermission?: (descriptor?: {
    mode?: 'read' | 'readwrite';
  }) => Promise<'granted' | 'denied' | 'prompt'>;
  requestPermission?: (descriptor?: {
    mode?: 'read' | 'readwrite';
  }) => Promise<'granted' | 'denied' | 'prompt'>;
}

interface DirectoryPickerWindow extends Window {
  showDirectoryPicker?: (options?: {
    mode?: 'read' | 'readwrite';
  }) => Promise<DirectoryHandleLike>;
}

const DB_NAME = 'utapick-recordings-db';
const DB_VERSION = 1;
const RECORDINGS_STORE = 'recordings';
const META_STORE = 'meta';
const LOCAL_FOLDER_KEY = 'local-folder-handle';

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
      if (!db.objectStoreNames.contains(META_STORE)) {
        db.createObjectStore(META_STORE);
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

export function supportsLocalFolderPicker(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof (window as unknown as DirectoryPickerWindow).showDirectoryPicker ===
      'function'
  );
}

export async function loadSavedLocalFolderHandle(): Promise<DirectoryHandleLike | null> {
  if (!supportsLocalFolderPicker()) return null;
  try {
    const db = await openRecordingsDb();
    try {
      return await new Promise<DirectoryHandleLike | null>((resolve) => {
        const tx = db.transaction(META_STORE, 'readonly');
        const req = tx.objectStore(META_STORE).get(LOCAL_FOLDER_KEY);
        req.onsuccess = () =>
          resolve((req.result as DirectoryHandleLike | undefined) ?? null);
        req.onerror = () => resolve(null);
      });
    } finally {
      db.close();
    }
  } catch {
    return null;
  }
}

export async function pickAndSaveLocalFolder(): Promise<DirectoryHandleLike | null> {
  const picker = (window as unknown as DirectoryPickerWindow)
    .showDirectoryPicker;
  if (typeof picker !== 'function') return null;

  const handle = await picker({ mode: 'readwrite' });
  const db = await openRecordingsDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(META_STORE, 'readwrite');
      tx.objectStore(META_STORE).put(handle, LOCAL_FOLDER_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
  return handle;
}

export async function clearSavedLocalFolder(): Promise<void> {
  const db = await openRecordingsDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(META_STORE, 'readwrite');
      tx.objectStore(META_STORE).delete(LOCAL_FOLDER_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

export async function writeMp3ToLocalFolder(
  handle: DirectoryHandleLike,
  fileNameBase: string,
  mp3Blob: Blob
): Promise<boolean> {
  try {
    if (handle.queryPermission) {
      const status = await handle.queryPermission({ mode: 'readwrite' });
      if (status !== 'granted') {
        if (!handle.requestPermission) return false;
        const requested = await handle.requestPermission({ mode: 'readwrite' });
        if (requested !== 'granted') return false;
      }
    }
    const fileHandle = await handle.getFileHandle(`${fileNameBase}.mp3`, {
      create: true,
    });
    const writable = await fileHandle.createWritable();
    await writable.write(mp3Blob);
    await writable.close();
    return true;
  } catch {
    return false;
  }
}
