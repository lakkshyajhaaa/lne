import { describe, it, expect, beforeEach } from 'vitest';
import { MemoryFilesystemAdapter } from '@lne/fs-adapter';
import { SearchEngine } from '@lne/search';
import { parseDocument } from '@lne/parser';
import { ConflictResolver } from '../../apps/desktop/src/sync/conflict-resolver.js';
import { BackupManager } from '../../apps/desktop/src/sync/backup-manager.js';
import { PluginHost, PluginManifest } from '../../apps/desktop/src/plugins/plugin-host.js';

describe('Phase 4: Platform Reliability & Storage Synchronization', () => {
  let fs: MemoryFilesystemAdapter;
  let searchEngine: SearchEngine;
  let pluginHost: PluginHost;

  beforeEach(() => {
    fs = new MemoryFilesystemAdapter();
    searchEngine = new SearchEngine();
    pluginHost = new PluginHost();
  });

  describe('1. Full-Text Search (FTS5 / BM25) and Index Cache', () => {
    it('ranks documents using BM25, exact phrases, and wildcard prefix searches', async () => {
      const doc1 = parseDocument(
        '/doc1.md',
        `# Operating Systems Architecture
Concurrency and thread synchronization in modern operating systems.
Threads share address space while processes do not.`
      );

      const doc2 = parseDocument(
        '/doc2.md',
        `# Database Internals
Concurrency control protocols: two-phase locking, MVCC, and snapshot isolation.
Concurrency concurrency concurrency high frequency topic.`
      );

      const doc3 = parseDocument(
        '/doc3.md',
        `# Compilers
Lexical analysis and abstract syntax tree generation.`
      );

      searchEngine.indexDocument(doc1);
      searchEngine.indexDocument(doc2);
      searchEngine.indexDocument(doc3);

      // BM25 term weighting: doc2 has more occurrences of "concurrency"
      const results = searchEngine.search('concurrency');
      expect(results.length).toBe(2);
      expect(results[0].path).toBe('/doc2.md');
      expect(results[1].path).toBe('/doc1.md');

      // Exact phrase quoting: "two-phase locking"
      const phraseResults = searchEngine.search('"two-phase locking"');
      expect(phraseResults.length).toBe(1);
      expect(phraseResults[0].path).toBe('/doc2.md');

      // Prefix wildcard: "synchro*" matches "synchronization"
      const wildcardResults = searchEngine.search('synchro*');
      expect(wildcardResults.length).toBe(1);
      expect(wildcardResults[0].path).toBe('/doc1.md');
    });

    it('exports index cache to .lne/index.json and restores without re-parsing raw files', async () => {
      const doc = parseDocument(
        '/algorithms.md',
        `# Graph Algorithms
Dijkstra, A-star, and Bellman-Ford shortest path algorithms.`
      );
      searchEngine.indexDocument(doc);

      const cachedJson = searchEngine.exportCache();
      expect(cachedJson).toContain('algorithms.md');
      expect(cachedJson).toContain('bellman-ford');

      // Write cache to fs under .lne/index.json
      await fs.writeFile('/.lne/index.json', cachedJson);
      expect(await fs.exists('/.lne/index.json')).toBe(true);

      // Fresh search engine restoring from cache
      const freshEngine = new SearchEngine();
      const readCache = await fs.readFile('/.lne/index.json');
      freshEngine.importCache(readCache, [doc]);

      const searchHits = freshEngine.search('bellman-ford');
      expect(searchHits.length).toBe(1);
      expect(searchHits[0].path).toBe('/algorithms.md');
    });
  });

  describe('2. External File Modification & 3-Way Conflict Resolution', () => {
    it('detects external disk modifications when memory buffer is dirty', () => {
      const filePath = '/Distributed.md';
      const memoryContent = 'Version 1: Paxos consensus with multi-paxos additions.';
      const diskContent = 'Version 1: Paxos consensus with Raft comparisons.';

      const conflict = ConflictResolver.detectConflict(filePath, memoryContent, diskContent, true);
      expect(conflict).not.toBeNull();
      expect(conflict?.filePath).toBe(filePath);
      expect(conflict?.memoryContent).toBe(memoryContent);
      expect(conflict?.diskContent).toBe(diskContent);
    });

    it('does not trigger conflict if buffer is not dirty', () => {
      const filePath = '/Distributed.md';
      const memoryContent = 'Version 1';
      const diskContent = 'Version 2 updated on disk';

      // Clean buffer can be safely overwritten by disk
      const conflict = ConflictResolver.detectConflict(filePath, memoryContent, diskContent, false);
      expect(conflict).toBeNull();
    });

    it('resolves conflict with "keep_memory" by overwriting disk', async () => {
      const filePath = '/test.md';
      await fs.writeFile(filePath, 'External change');

      const conflict = {
        filePath,
        memoryContent: 'My memory edits',
        diskContent: 'External change',
        timestamp: Date.now(),
      };

      const result = await ConflictResolver.resolveConflict(conflict, 'keep_memory', fs);
      expect(result.resolvedContent).toBe('My memory edits');
      expect(await fs.readFile(filePath)).toBe('My memory edits');
    });

    it('resolves conflict with "accept_disk" by discarding memory edits', async () => {
      const filePath = '/test.md';
      await fs.writeFile(filePath, 'External change from disk');

      const conflict = {
        filePath,
        memoryContent: 'Unsaved local edit',
        diskContent: 'External change from disk',
        timestamp: Date.now(),
      };

      const result = await ConflictResolver.resolveConflict(conflict, 'accept_disk', fs);
      expect(result.resolvedContent).toBe('External change from disk');
      expect(await fs.readFile(filePath)).toBe('External change from disk');
    });

    it('resolves conflict with "save_both" by creating .conflict copy', async () => {
      const filePath = '/test.md';
      await fs.writeFile(filePath, 'Disk version');

      const conflict = {
        filePath,
        memoryContent: 'Local memory version',
        diskContent: 'Disk version',
        timestamp: Date.now(),
      };

      const result = await ConflictResolver.resolveConflict(conflict, 'save_both', fs);
      expect(result.createdCopyPath).toBeDefined();
      expect(result.createdCopyPath).toContain('.conflict-');

      // The conflict copy holds the memory edits, and original file keeps disk content
      expect(await fs.readFile(filePath)).toBe('Disk version');
      expect(await fs.readFile(result.createdCopyPath!)).toBe('Local memory version');
    });
  });

  describe('3. Workspace Backup and Disaster Recovery', () => {
    it('creates, lists, and restores workspace snapshots', async () => {
      await fs.writeFile('/Note1.md', '# Note 1\nFirst note.');
      await fs.writeFile('/Folder/Note2.md', '# Note 2\nSecond note.');

      // Create backup
      const backupMeta = await BackupManager.createBackup(fs);
      expect(backupMeta.noteCount).toBe(2);
      expect(backupMeta.filePath).toBeDefined();
      expect(await fs.exists(backupMeta.filePath)).toBe(true);

      // List backups
      const list = await BackupManager.listBackups(fs);
      expect(list.length).toBe(1);
      expect(list[0].id).toBe(backupMeta.id);

      // Mutate workspace files
      await fs.writeFile('/Note1.md', '# Corrupted or deleted content');
      await fs.delete('/Folder/Note2.md');
      expect(await fs.exists('/Folder/Note2.md')).toBe(false);

      // Restore from backup
      const restoreResult = await BackupManager.restoreBackup(fs, backupMeta.filePath);
      expect(restoreResult.restoredCount).toBe(2);

      // Verify files were restored to snapshot state
      expect(await fs.readFile('/Note1.md')).toBe('# Note 1\nFirst note.');
      expect(await fs.exists('/Folder/Note2.md')).toBe(true);
      expect(await fs.readFile('/Folder/Note2.md')).toBe('# Note 2\nSecond note.');
    });
  });

  describe('4. Sandboxed Plugin and Extension Host', () => {
    it('loads plugins and enforces permission boundaries', () => {
      const customPlugin: PluginManifest = {
        id: 'word-counter',
        name: 'Word Counter',
        version: '1.0.0',
        description: 'Counts words in documents',
        author: 'Test Developer',
        permissions: ['fs:read'],
        enabled: true,
      };

      pluginHost.registerPlugin(customPlugin);
      expect(pluginHost.hasPermission('word-counter', 'fs:read')).toBe(true);
      expect(pluginHost.hasPermission('word-counter', 'fs:write')).toBe(false);

      // Check permission helper
      expect(() => {
        pluginHost.checkPermission('word-counter', 'fs:write');
      }).toThrow(/Permission denied/);

      // Toggle plugin disabled
      pluginHost.togglePlugin('word-counter');
      expect(pluginHost.isPluginEnabled('word-counter')).toBe(false);
      expect(pluginHost.hasPermission('word-counter', 'fs:read')).toBe(false);
    });
  });
});
