import { describe, it, expect } from 'vitest';
import { KnowledgeGraphEngine } from './graph-engine.js';
import { applyRefactor, rollbackRefactor } from './refactor.js';
import { MemoryFilesystemAdapter } from '@lne/fs-adapter';
import { ParsedDocument } from '@lne/core';

describe('KnowledgeGraphEngine & Refactoring', () => {
  const docs: ParsedDocument[] = [
    {
      path: '/notes/os.md',
      title: 'Operating Systems',
      rawContent: 'Covers [[Computer Architecture]] and [[Computer Architecture#ALU|Hardware ALU]]. Also broken [[NonExistentNote]].',
      frontmatter: { title: 'Operating Systems', tags: [] },
      body: 'Covers [[Computer Architecture]] and [[Computer Architecture#ALU|Hardware ALU]]. Also broken [[NonExistentNote]].',
      outlinks: ['Computer Architecture', 'NonExistentNote'],
      tags: [],
      headings: [],
    },
    {
      path: '/notes/arch.md',
      title: 'Computer Architecture',
      rawContent: 'Hardware foundations.',
      frontmatter: { title: 'Computer Architecture', tags: [] },
      body: 'Hardware foundations.',
      outlinks: [],
      tags: [],
      headings: [],
    },
    {
      path: '/notes/orphan.md',
      title: 'Orphan Note',
      rawContent: 'Isolated note without links.',
      frontmatter: { title: 'Orphan Note', tags: [] },
      body: 'Isolated note without links.',
      outlinks: [],
      tags: [],
      headings: [],
    },
  ];

  it('builds graph nodes and edges accurately', () => {
    const engine = new KnowledgeGraphEngine();
    engine.updateDocuments(docs);

    const { nodes, edges } = engine.buildGraph();
    expect(nodes.length).toBe(3);
    expect(edges.length).toBe(1); // Only resolved edges
    expect(edges[0].source).toBe('/notes/os.md');
    expect(edges[0].target).toBe('/notes/arch.md');
  });

  it('identifies broken links accurately', () => {
    const engine = new KnowledgeGraphEngine();
    engine.updateDocuments(docs);

    const broken = engine.getBrokenLinks();
    expect(broken.length).toBe(1);
    expect(broken[0].target).toBe('NonExistentNote');
    expect(broken[0].sourceTitle).toBe('Operating Systems');
  });

  it('previews and applies safe atomic wikilink refactoring when notes are renamed', async () => {
    const fs = new MemoryFilesystemAdapter();
    await fs.writeFile('/notes/os.md', docs[0].rawContent);
    await fs.writeFile('/notes/arch.md', docs[1].rawContent);

    const engine = new KnowledgeGraphEngine();
    engine.updateDocuments(docs);

    // Preview rename: "Computer Architecture" -> "Hardware Architecture"
    const preview = engine.previewRenameRefactor('Computer Architecture', 'Hardware Architecture');
    expect(preview.totalOccurrences).toBe(2);
    expect(preview.affectedFiles.length).toBe(1);
    expect(preview.affectedFiles[0].filePath).toBe('/notes/os.md');

    // Apply refactor
    const snapshot = await applyRefactor(preview, fs);
    const updatedContent = await fs.readFile('/notes/os.md');

    expect(updatedContent).toContain('[[Hardware Architecture]]');
    expect(updatedContent).toContain('[[Hardware Architecture#ALU|Hardware ALU]]');
    expect(updatedContent).not.toContain('[[Computer Architecture]]');

    // Rollback refactor
    await rollbackRefactor(snapshot, fs);
    const revertedContent = await fs.readFile('/notes/os.md');
    expect(revertedContent).toContain('[[Computer Architecture]]');
  });
});
