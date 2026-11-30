import { MemoryEntry, MemoryFilesystemAdapter } from './memory-fs.js';

export interface NativeFsWritableStream {
  write(data: string | Uint8Array): Promise<void>;
  close(): Promise<void>;
}

export interface NativeFsFileHandle {
  kind: 'file';
  name: string;
  getFile(): Promise<File>;
  createWritable(): Promise<NativeFsWritableStream>;
}

export interface NativeFsDirectoryHandle {
  kind: 'directory';
  name: string;
  entries(): AsyncIterable<[string, NativeFsHandle]>;
  getDirectoryHandle(name: string, options?: { create?: boolean }): Promise<NativeFsDirectoryHandle>;
  getFileHandle(name: string, options?: { create?: boolean }): Promise<NativeFsFileHandle>;
  removeEntry(name: string, options?: { recursive?: boolean }): Promise<void>;
}

export type NativeFsHandle = NativeFsFileHandle | NativeFsDirectoryHandle;

const IGNORED_NAMES = new Set(['.git', 'node_modules', '.DS_Store', 'dist', '.next']);
const TEXT_EXTENSIONS = new Set([
  'md',
  'markdown',
  'lnecanvas',
  'txt',
  'json',
  'yaml',
  'yml',
  'css',
  'ts',
  'tsx',
  'js',
  'jsx',
]);
const IMAGE_EXTENSIONS = new Set(['png', 'jpg', 'jpeg', 'webp', 'gif', 'svg']);

export function supportsDirectoryPicker(): boolean {
  return typeof window !== 'undefined' && typeof (window as unknown as { showDirectoryPicker?: unknown }).showDirectoryPicker === 'function';
}

function getExt(filename: string): string {
  const parts = filename.split('.');
  return parts.length > 1 ? parts[parts.length - 1].toLowerCase() : '';
}

async function fileToVaultString(file: File): Promise<string | null> {
  const ext = getExt(file.name);
  if (TEXT_EXTENSIONS.has(ext) || file.type.startsWith('text/')) {
    return file.text();
  }
  if (IMAGE_EXTENSIONS.has(ext) || file.type.startsWith('image/')) {
    const buffer = await file.arrayBuffer();
    const bytes = new Uint8Array(buffer);
    let binary = '';
    for (let i = 0; i < bytes.length; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    const base64 = btoa(binary);
    const mime = file.type || (ext === 'svg' ? 'image/svg+xml' : `image/${ext === 'jpg' ? 'jpeg' : ext}`);
    return `data:${mime};base64,${base64}`;
  }
  return null;
}

/**
 * Local OS folder filesystem adapter backed by the browser File System Access API
 * (`window.showDirectoryPicker`), keeping an in-memory mirror synchronized with disk.
 */
export class DirectoryHandleFilesystemAdapter extends MemoryFilesystemAdapter {
  public readonly rootName: string;
  private rootHandle: NativeFsDirectoryHandle;

  constructor(rootHandle: NativeFsDirectoryHandle) {
    super();
    this.rootHandle = rootHandle;
    this.rootName = rootHandle.name || 'Local Vault';
  }

  public async loadFromDisk(): Promise<number> {
    const rootEntry = this.entries.get('/');
    this.entries.clear();
    if (rootEntry) {
      this.entries.set('/', rootEntry);
    }

    let fileCount = 0;
    const walk = async (dirHandle: NativeFsDirectoryHandle, prefix: string) => {
      for await (const [name, handle] of dirHandle.entries()) {
        if (IGNORED_NAMES.has(name)) continue;
        const entryPath = prefix === '/' ? `/${name}` : `${prefix}/${name}`;
        if (handle.kind === 'directory') {
          const dirEntry: MemoryEntry = {
            path: entryPath,
            name,
            isDirectory: true,
            size: 0,
            updatedAt: Date.now(),
          };
          this.entries.set(entryPath, dirEntry);
          await walk(handle, entryPath);
        } else {
          const file = await handle.getFile();
          const content = await fileToVaultString(file);
          if (content === null) continue;
          this.entries.set(entryPath, {
            path: entryPath,
            name,
            isDirectory: false,
            content,
            size: file.size,
            updatedAt: file.lastModified || Date.now(),
          });
          fileCount++;
        }
      }
    };

    await walk(this.rootHandle, '/');
    return fileCount;
  }

  private async resolveDirHandle(
    dirPath: string,
    create: boolean
  ): Promise<NativeFsDirectoryHandle> {
    const clean = this.normalizePath(dirPath);
    if (clean === '/') return this.rootHandle;
    const parts = clean.split('/').filter(Boolean);
    let current = this.rootHandle;
    for (const part of parts) {
      current = await current.getDirectoryHandle(part, { create });
    }
    return current;
  }

  public override async writeFile(filePath: string, content: string): Promise<void> {
    const p = this.normalizePath(filePath);
    const parentPath = this.getParentPath(p);
    const fileName = this.getName(p);
    const parentHandle = await this.resolveDirHandle(parentPath, true);
    const fileHandle = await parentHandle.getFileHandle(fileName, { create: true });
    const writable = await fileHandle.createWritable();

    if (content.startsWith('data:') && content.includes(';base64,')) {
      const b64 = content.split(';base64,')[1] || '';
      const raw = atob(b64);
      const bytes = new Uint8Array(raw.length);
      for (let i = 0; i < raw.length; i++) {
        bytes[i] = raw.charCodeAt(i);
      }
      await writable.write(bytes);
    } else {
      await writable.write(content);
    }
    await writable.close();
    await super.writeFile(p, content);
  }

  public override async mkdir(dirPath: string): Promise<void> {
    const p = this.normalizePath(dirPath);
    await this.resolveDirHandle(p, true);
    await super.mkdir(p);
  }

  public override async rename(oldPath: string, newPath: string): Promise<void> {
    const oldP = this.normalizePath(oldPath);
    const newP = this.normalizePath(newPath);
    const existing = this.entries.get(oldP);
    if (!existing) {
      throw new Error(`Path does not exist: ${oldPath}`);
    }

    if (existing.isDirectory) {
      const children = Array.from(this.entries.values()).filter(
        (e) => e.path.startsWith(`${oldP}/`) && !e.isDirectory
      );
      await this.mkdir(newP);
      for (const child of children) {
        const rel = child.path.slice(oldP.length + 1);
        await this.writeFile(`${newP}/${rel}`, child.content ?? '');
      }
      await this.delete(oldP);
    } else {
      await this.writeFile(newP, existing.content ?? '');
      await this.delete(oldP);
    }

    this.emitChange({ action: 'rename', path: newP, oldPath: oldP });
  }

  public override async delete(filePath: string): Promise<void> {
    const p = this.normalizePath(filePath);
    if (p === '/') return;
    const parentPath = this.getParentPath(p);
    const name = this.getName(p);
    try {
      const parentHandle = await this.resolveDirHandle(parentPath, false);
      await parentHandle.removeEntry(name, { recursive: true });
    } catch {
      // Ignore if already absent on disk
    }
    await super.delete(p);
  }
}
