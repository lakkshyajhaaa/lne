import { FileNode } from '@lne/core';
import { FileChangeEvent, FileStat, IFilesystemAdapter } from './interface.js';
import { IndexedDbFilesystemAdapter } from './indexeddb-fs.js';
import { DirectoryHandleFilesystemAdapter, NativeFsDirectoryHandle } from './directory-fs.js';

export type VaultStorageKind = 'browser' | 'disk';

/**
 * Stable IFilesystemAdapter proxy allowing WorkspaceContext and downstream tools
 * (Git, Terminal, Backups) to switch seamlessly between persistent IndexedDB storage
 * and a local OS directory handle without stale object references.
 */
export class VaultFilesystemAdapter implements IFilesystemAdapter {
  private browserStore: IndexedDbFilesystemAdapter;
  private diskStore: DirectoryHandleFilesystemAdapter | null = null;
  private active: IFilesystemAdapter;
  private listeners = new Set<(event: FileChangeEvent) => void>();
  private unwatchActive: (() => void) | null = null;

  constructor(dbName?: string) {
    this.browserStore = new IndexedDbFilesystemAdapter(dbName);
    this.active = this.browserStore;
    this.attachWatcher();
  }

  private attachWatcher(): void {
    if (this.unwatchActive) {
      this.unwatchActive();
    }
    this.unwatchActive = this.active.watch((evt) => {
      for (const listener of this.listeners) {
        try {
          listener(evt);
        } catch (err) {
          console.error('Vault watcher error:', err);
        }
      }
    });
  }

  public getStorageKind(): VaultStorageKind {
    return this.diskStore ? 'disk' : 'browser';
  }

  public getVaultLabel(): string {
    return this.diskStore ? this.diskStore.rootName : 'Browser Vault (IndexedDB)';
  }

  public async hydrateBrowserVault(): Promise<number> {
    return this.browserStore.hydrate();
  }

  public async resetBrowserVault(): Promise<void> {
    await this.browserStore.clearAll();
  }

  public async mountDirectoryHandle(handle: NativeFsDirectoryHandle): Promise<number> {
    const adapter = new DirectoryHandleFilesystemAdapter(handle);
    const count = await adapter.loadFromDisk();
    this.diskStore = adapter;
    this.active = adapter;
    this.attachWatcher();
    return count;
  }

  public useBrowserVault(): void {
    this.diskStore = null;
    this.active = this.browserStore;
    this.attachWatcher();
  }

  public readFile(filePath: string): Promise<string> {
    return this.active.readFile(filePath);
  }

  public writeFile(filePath: string, content: string): Promise<void> {
    return this.active.writeFile(filePath, content);
  }

  public exists(filePath: string): Promise<boolean> {
    return this.active.exists(filePath);
  }

  public stat(filePath: string): Promise<FileStat> {
    return this.active.stat(filePath);
  }

  public readDir(dirPath: string): Promise<FileStat[]> {
    return this.active.readDir(dirPath);
  }

  public mkdir(dirPath: string): Promise<void> {
    return this.active.mkdir(dirPath);
  }

  public rename(oldPath: string, newPath: string): Promise<void> {
    return this.active.rename(oldPath, newPath);
  }

  public delete(filePath: string): Promise<void> {
    return this.active.delete(filePath);
  }

  public buildFileTree(dirPath: string = '/'): Promise<FileNode[]> {
    return this.active.buildFileTree(dirPath);
  }

  public watch(callback: (event: FileChangeEvent) => void): () => void {
    this.listeners.add(callback);
    return () => {
      this.listeners.delete(callback);
    };
  }
}
