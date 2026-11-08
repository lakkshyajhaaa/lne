import { describe, it, expect } from 'vitest';
import { KnowledgeGraphEngine } from './graph-engine.js';
import { ParsedDocument } from '@lne/core';

describe('KnowledgeGraphEngine', () => {
  const docs: ParsedDocument[] = [
    {
      path: '/notes/os.md',
      title: 'Operating Systems',
      rawContent: 'Covers [[Computer Architecture]] and memory.',
      frontmatter: { title: 'Operating Systems', tags: [] },
      body: 'Covers [[Computer Architecture]] and memory.',
      outlinks: ['Computer Architecture'],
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
    expect(edges.length).toBe(1);
    expect(edges[0].source).toBe('/notes/os.md');
    expect(edges[0].target).toBe('/notes/arch.md');
  });

  it('identifies backlinks with surrounding context', () => {
    const engine = new KnowledgeGraphEngine();
    engine.updateDocuments(docs);

    const backlinks = engine.getBacklinks('/notes/arch.md');
    expect(backlinks.length).toBe(1);
    expect(backlinks[0].sourcePath).toBe('/notes/os.md');
    expect(backlinks[0].contextSnippet).toContain('Covers [[Computer Architecture]]');
  });

  it('detects orphan notes accurately', () => {
    const engine = new KnowledgeGraphEngine();
    engine.updateDocuments(docs);

    const orphans = engine.getOrphans();
    expect(orphans.length).toBe(1);
    expect(orphans[0].id).toBe('/notes/orphan.md');
  });
});
