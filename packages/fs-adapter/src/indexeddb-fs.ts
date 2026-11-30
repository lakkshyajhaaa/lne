import { MemoryEntry, MemoryFilesystemAdapter } from './memory-fs.js';

const DEFAULT_DB_NAME = 'lne-workspace-vault';
const STORE_NAME = 'entries';

export function isIndexedDbAvailable(): boolean {
  return typeof indexedDB !== 'undefined';
}

/**
 * Browser-persistent filesystem backed by IndexedDB with an in-memory cache
 * for synchronous reads and deterministic tree traversal.
 */
export class IndexedDbFilesystemAdapter extends MemoryFilesystemAdapter {
  private dbName: string;
  private dbPromise: Promise<IDBDatabase | null> | null = null;
  private hydrated = false;

  constructor(dbName: string = DEFAULT_DB_NAME) {
    super();
    this.dbName = dbName;
  }

  private openDb(): Promise<IDBDatabase | null> {
    if (!isIndexedDbAvailable()) {
      return Promise.resolve(null);
    }
    if (!this.dbPromise) {
      this.dbPromise = new Promise<IDBDatabase | null>((resolve) => {
        try {
          const req = indexedDB.open(this.dbName, 1);
          req.onupgradeneeded = () => {
            const db = req.result;
            if (!db.objectStoreNames.contains(STORE_NAME)) {
              db.createObjectStore(STORE_NAME, { keyPath: 'path' });
            }
          };
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => resolve(null);
        } catch {
          resolve(null);
        }
      });
    }
    return this.dbPromise;
  }

  /**
   * Hydrates the in-memory store from IndexedDB. Returns count of restored non-root entries.
   */
  public async hydrate(): Promise<number> {
    if (this.hydrated) {
      return Math.max(0, this.entries.size - 1);
    }
    this.hydrated = true;

    const db = await this.openDb();
    if (!db) return 0;

    return new Promise<number>((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const req = store.getAll();
        req.onsuccess = () => {
          const rows = (req.result || []) as MemoryEntry[];
          for (const row of rows) {
            if (row && typeof row.path === 'string' && row.path !== '/') {
              this.entries.set(row.path, row);
            }
          }
          resolve(rows.filter((r) => r && r.path !== '/').length);
        };
        req.onerror = () => resolve(0);
      } catch {
        resolve(0);
      }
    });
  }

  private async persistSnapshot(): Promise<void> {
    const db = await this.openDb();
    if (!db) return;

    const snapshot = Array.from(this.entries.values()).filter((e) => e.path !== '/');
    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        store.clear();
        for (const entry of snapshot) {
          store.put(entry);
        }
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
  }

  public override async writeFile(filePath: string, content: string): Promise<void> {
    await super.writeFile(filePath, content);
    await this.persistSnapshot();
  }

  public override async mkdir(dirPath: string): Promise<void> {
    await super.mkdir(dirPath);
    await this.persistSnapshot();
  }

  public override async rename(oldPath: string, newPath: string): Promise<void> {
    await super.rename(oldPath, newPath);
    await this.persistSnapshot();
  }

  public override async delete(filePath: string): Promise<void> {
    await super.delete(filePath);
    await this.persistSnapshot();
  }

  public async clearAll(): Promise<void> {
    const root = this.entries.get('/');
    this.entries.clear();
    if (root) this.entries.set('/', root);
    await this.persistSnapshot();
  }
}
