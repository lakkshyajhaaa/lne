import { describe, it, expect, vi } from 'vitest';
import { MemoryFilesystemAdapter } from './memory-fs.js';

describe('MemoryFilesystemAdapter', () => {
  it('writes, reads, and checks existence of files', async () => {
    const fs = new MemoryFilesystemAdapter();
    expect(await fs.exists('/note.md')).toBe(false);

    await fs.writeFile('/note.md', '# Hello ln(e)');
    expect(await fs.exists('/note.md')).toBe(true);

    const content = await fs.readFile('/note.md');
    expect(content).toBe('# Hello ln(e)');
  });

  it('creates nested directories automatically on write', async () => {
    const fs = new MemoryFilesystemAdapter();
    await fs.writeFile('/docs/notes/os.md', 'Operating Systems');

    expect(await fs.exists('/docs')).toBe(true);
    expect(await fs.exists('/docs/notes')).toBe(true);
    expect(await fs.exists('/docs/notes/os.md')).toBe(true);

    const items = await fs.readDir('/docs');
    expect(items.length).toBe(1);
    expect(items[0].name).toBe('notes');
    expect(items[0].isDirectory).toBe(true);
  });

  it('builds a hierarchical file tree', async () => {
    const fs = new MemoryFilesystemAdapter();
    await fs.writeFile('/root.md', 'root file');
    await fs.writeFile('/cs/algorithms.md', 'algorithms');
    await fs.writeFile('/cs/systems/os.md', 'os');

    const tree = await fs.buildFileTree('/');
    expect(tree.length).toBe(2); // cs/ and root.md

    const csDir = tree.find((t) => t.name === 'cs');
    expect(csDir).toBeDefined();
    expect(csDir?.isDirectory).toBe(true);
    expect(csDir?.children?.length).toBe(2); // algorithms.md and systems/
  });

  it('emits change events when files are created, updated, or deleted', async () => {
    const fs = new MemoryFilesystemAdapter();
    const listener = vi.fn();
    const unsub = fs.watch(listener);

    await fs.writeFile('/test.md', 'v1');
    expect(listener).toHaveBeenCalledWith({ action: 'create', path: '/test.md' });

    await fs.writeFile('/test.md', 'v2');
    expect(listener).toHaveBeenCalledWith({ action: 'update', path: '/test.md' });

    await fs.delete('/test.md');
    expect(listener).toHaveBeenCalledWith({ action: 'delete', path: '/test.md' });

    unsub();
  });

  it('renames files and directories accurately', async () => {
    const fs = new MemoryFilesystemAdapter();
    await fs.writeFile('/folder/doc.md', 'content');

    await fs.rename('/folder/doc.md', '/folder/renamed.md');
    expect(await fs.exists('/folder/doc.md')).toBe(false);
    expect(await fs.exists('/folder/renamed.md')).toBe(true);
    expect(await fs.readFile('/folder/renamed.md')).toBe('content');

    // Rename entire directory
    await fs.rename('/folder', '/new-folder');
    expect(await fs.exists('/folder')).toBe(false);
    expect(await fs.exists('/new-folder/renamed.md')).toBe(true);
  });
});
