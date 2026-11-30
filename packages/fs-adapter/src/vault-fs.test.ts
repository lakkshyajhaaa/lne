import { describe, it, expect } from 'vitest';
import {
  VaultFilesystemAdapter,
  NativeFsDirectoryHandle,
  NativeFsFileHandle,
} from './index.js';

function createMockDiskDirectory(name = 'MockVault'): {
  handle: NativeFsDirectoryHandle;
  files: Map<string, string>;
} {
  const files = new Map<string, string>();
  const dirs = new Set<string>(['']);

  const makeFileHandle = (fullPath: string): NativeFsFileHandle => ({
    kind: 'file',
    name: fullPath.split('/').pop() || '',
    async getFile() {
      const content = files.get(fullPath) ?? '';
      return new File([content], fullPath.split('/').pop() || 'file.md', {
        type: fullPath.endsWith('.md') ? 'text/markdown' : 'application/json',
        lastModified: 1700000000000,
      });
    },
    async createWritable() {
      let written = '';
      return {
        async write(data) {
          written = typeof data === 'string' ? data : new TextDecoder().decode(data);
        },
        async close() {
          files.set(fullPath, written);
        },
      };
    },
  });

  const makeDirHandle = (prefix: string, dirName: string): NativeFsDirectoryHandle => ({
    kind: 'directory',
    name: dirName,
    async *entries() {
      for (const d of dirs) {
        if (!d) continue;
        const parent = d.includes('/') ? d.slice(0, d.lastIndexOf('/')) : '';
        if (parent === prefix) {
          const childName = d.split('/').pop()!;
          yield [childName, makeDirHandle(d, childName)] as const;
        }
      }
      for (const f of files.keys()) {
        const parent = f.includes('/') ? f.slice(0, f.lastIndexOf('/')) : '';
        if (parent === prefix) {
          const childName = f.split('/').pop()!;
          yield [childName, makeFileHandle(f)] as const;
        }
      }
    },
    async getDirectoryHandle(childName, options) {
      const target = prefix ? `${prefix}/${childName}` : childName;
      if (!dirs.has(target)) {
        if (options?.create) {
          dirs.add(target);
        } else {
          throw new Error(`Directory not found: ${target}`);
        }
      }
      return makeDirHandle(target, childName);
    },
    async getFileHandle(childName, options) {
      const target = prefix ? `${prefix}/${childName}` : childName;
      if (!files.has(target)) {
        if (options?.create) {
          files.set(target, '');
        } else {
          throw new Error(`File not found: ${target}`);
        }
      }
      return makeFileHandle(target);
    },
    async removeEntry(childName) {
      const target = prefix ? `${prefix}/${childName}` : childName;
      files.delete(target);
      dirs.delete(target);
      for (const k of Array.from(files.keys())) {
        if (k.startsWith(`${target}/`)) files.delete(k);
      }
    },
  });

  return {
    handle: makeDirHandle('', name),
    files,
  };
}

describe('@lne/fs-adapter — VaultFilesystemAdapter & Disk Folder Mount', () => {
  it('supports browser store CRUD, mounting an OS directory handle, and switching back', async () => {
    const vault = new VaultFilesystemAdapter('test-vault-db');
    await vault.hydrateBrowserVault();
    expect(vault.getStorageKind()).toBe('browser');

    await vault.writeFile('/Browser Note.md', '# Browser');
    expect(await vault.readFile('/Browser Note.md')).toBe('# Browser');

    // Prepare mock OS folder with nested note
    const mockDisk = createMockDiskDirectory('ObsidianVault');
    mockDisk.files.set('Inbox.md', '# From Disk');

    const count = await vault.mountDirectoryHandle(mockDisk.handle);
    expect(count).toBe(1);
    expect(vault.getStorageKind()).toBe('disk');
    expect(vault.getVaultLabel()).toBe('ObsidianVault');
    expect(await vault.readFile('/Inbox.md')).toBe('# From Disk');

    // Writing & renaming inside mounted disk folder persists directly to mock handle
    await vault.writeFile('/Folder/New.md', '# Nested Disk Note');
    expect(mockDisk.files.get('Folder/New.md')).toBe('# Nested Disk Note');

    await vault.rename('/Folder/New.md', '/Folder/Renamed.md');
    expect(mockDisk.files.has('Folder/New.md')).toBe(false);
    expect(mockDisk.files.get('Folder/Renamed.md')).toBe('# Nested Disk Note');

    await vault.delete('/Folder/Renamed.md');
    expect(mockDisk.files.has('Folder/Renamed.md')).toBe(false);

    // Switching back restores Browser Vault contents cleanly
    vault.useBrowserVault();
    expect(vault.getStorageKind()).toBe('browser');
    expect(await vault.readFile('/Browser Note.md')).toBe('# Browser');
  });
});
