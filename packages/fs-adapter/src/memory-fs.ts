import { FileNode } from '@lne/core';
import { IFilesystemAdapter, FileStat, FileChangeEvent } from './interface.js';

export interface MemoryEntry {
  path: string;
  name: string;
  isDirectory: boolean;
  content?: string;
  size: number;
  updatedAt: number;
}

export class MemoryFilesystemAdapter implements IFilesystemAdapter {
  protected entries = new Map<string, MemoryEntry>();
  protected listeners = new Set<(event: FileChangeEvent) => void>();

  constructor() {
    // Root directory always exists
    this.entries.set('/', {
      path: '/',
      name: '',
      isDirectory: true,
      size: 0,
      updatedAt: Date.now(),
    });
  }

  protected normalizePath(p: string): string {
    let clean = p.replace(/\\/g, '/').trim();
    if (!clean.startsWith('/')) {
      clean = '/' + clean;
    }
    // Remove trailing slash unless root
    if (clean.length > 1 && clean.endsWith('/')) {
      clean = clean.slice(0, -1);
    }
    return clean;
  }

  protected getParentPath(p: string): string {
    const parts = p.split('/').filter(Boolean);
    if (parts.length <= 1) return '/';
    return '/' + parts.slice(0, -1).join('/');
  }

  protected getName(p: string): string {
    const parts = p.split('/').filter(Boolean);
    return parts[parts.length - 1] || '';
  }

  protected emitChange(event: FileChangeEvent): void {
    for (const listener of this.listeners) {
      try {
        listener(event);
      } catch (err) {
        console.error('Error in fs change listener:', err);
      }
    }
  }

  public async readFile(filePath: string): Promise<string> {
    const p = this.normalizePath(filePath);
    const entry = this.entries.get(p);
    if (!entry) {
      throw new Error(`File not found: ${filePath}`);
    }
    if (entry.isDirectory) {
      throw new Error(`Cannot read directory as file: ${filePath}`);
    }
    return entry.content ?? '';
  }

  public async writeFile(filePath: string, content: string): Promise<void> {
    const p = this.normalizePath(filePath);
    const parent = this.getParentPath(p);
    if (parent !== '/' && !this.entries.has(parent)) {
      await this.mkdir(parent);
    }

    const existing = this.entries.get(p);
    const isNew = !existing;

    this.entries.set(p, {
      path: p,
      name: this.getName(p),
      isDirectory: false,
      content,
      size: new TextEncoder().encode(content).length,
      updatedAt: Date.now(),
    });

    this.emitChange({
      action: isNew ? 'create' : 'update',
      path: p,
    });
  }

  public async exists(filePath: string): Promise<boolean> {
    const p = this.normalizePath(filePath);
    return this.entries.has(p);
  }

  public async stat(filePath: string): Promise<FileStat> {
    const p = this.normalizePath(filePath);
    const entry = this.entries.get(p);
    if (!entry) {
      throw new Error(`File or directory not found: ${filePath}`);
    }
    return {
      path: entry.path,
      name: entry.name,
      isDirectory: entry.isDirectory,
      size: entry.size,
      updatedAt: entry.updatedAt,
    };
  }

  public async readDir(dirPath: string): Promise<FileStat[]> {
    const p = this.normalizePath(dirPath);
    const results: FileStat[] = [];

    for (const [entryPath, entry] of this.entries.entries()) {
      if (entryPath === p || entryPath === '/') continue;
      const parent = this.getParentPath(entryPath);
      if (parent === p) {
        results.push({
          path: entry.path,
          name: entry.name,
          isDirectory: entry.isDirectory,
          size: entry.size,
          updatedAt: entry.updatedAt,
        });
      }
    }

    return results.sort((a, b) => {
      // Directories first, then alphabetical
      if (a.isDirectory && !b.isDirectory) return -1;
      if (!a.isDirectory && b.isDirectory) return 1;
      return a.name.localeCompare(b.name);
    });
  }

  public async mkdir(dirPath: string): Promise<void> {
    const p = this.normalizePath(dirPath);
    if (this.entries.has(p)) return;

    // Ensure parents exist
    const parent = this.getParentPath(p);
    if (parent !== '/' && !this.entries.has(parent)) {
      await this.mkdir(parent);
    }

    this.entries.set(p, {
      path: p,
      name: this.getName(p),
      isDirectory: true,
      size: 0,
      updatedAt: Date.now(),
    });

    this.emitChange({
      action: 'create',
      path: p,
    });
  }

  public async rename(oldPath: string, newPath: string): Promise<void> {
    const oldP = this.normalizePath(oldPath);
    const newP = this.normalizePath(newPath);

    const entry = this.entries.get(oldP);
    if (!entry) {
      throw new Error(`Path does not exist: ${oldPath}`);
    }

    if (entry.isDirectory) {
      // Rename all child entries
      const prefix = oldP + '/';
      const toUpdate: [string, MemoryEntry][] = [];
      for (const [k, v] of this.entries.entries()) {
        if (k.startsWith(prefix)) {
          toUpdate.push([k, v]);
        }
      }

      this.entries.delete(oldP);
      this.entries.set(newP, {
        ...entry,
        path: newP,
        name: this.getName(newP),
      });

      for (const [k, v] of toUpdate) {
        this.entries.delete(k);
        const relative = k.slice(prefix.length);
        const updatedPath = `${newP}/${relative}`;
        this.entries.set(updatedPath, {
          ...v,
          path: updatedPath,
          name: this.getName(updatedPath),
        });
      }
    } else {
      this.entries.delete(oldP);
      this.entries.set(newP, {
        ...entry,
        path: newP,
        name: this.getName(newP),
      });
    }

    this.emitChange({
      action: 'rename',
      path: newP,
      oldPath: oldP,
    });
  }

  public async delete(filePath: string): Promise<void> {
    const p = this.normalizePath(filePath);
    const entry = this.entries.get(p);
    if (!entry) return;

    if (entry.isDirectory) {
      const prefix = p + '/';
      const keysToDelete: string[] = [];
      for (const k of this.entries.keys()) {
        if (k.startsWith(prefix)) {
          keysToDelete.push(k);
        }
      }
      for (const k of keysToDelete) {
        this.entries.delete(k);
      }
    }

    this.entries.delete(p);
    this.emitChange({
      action: 'delete',
      path: p,
    });
  }

  public async buildFileTree(dirPath: string = '/'): Promise<FileNode[]> {
    const normalizedDir = this.normalizePath(dirPath);
    const items = await this.readDir(normalizedDir);
    const tree: FileNode[] = [];

    for (const item of items) {
      const node: FileNode = {
        path: item.path,
        name: item.name,
        isDirectory: item.isDirectory,
        size: item.size,
        updatedAt: item.updatedAt,
      };

      if (item.isDirectory) {
        node.children = await this.buildFileTree(item.path);
      }

      tree.push(node);
    }

    return tree;
  }

  public watch(callback: (event: FileChangeEvent) => void): () => void {
    this.listeners.add(callback);
    return () => {
      this.listeners.delete(callback);
    };
  }
}
