import { describe, it, expect } from 'vitest';
import { SearchEngine } from './search-engine.js';
import { ParsedDocument } from '@lne/core';

describe('SearchEngine', () => {
  const doc1: ParsedDocument = {
    path: '/notes/os.md',
    title: 'Operating Systems',
    rawContent: '# Operating Systems\nDeadlock happens when processes block.\nAvoidance using Banker algorithm.',
    frontmatter: { title: 'Operating Systems', tags: ['systems', 'cs'] },
    body: 'Deadlock happens when processes block.\nAvoidance using Banker algorithm.',
    outlinks: [],
    tags: ['systems', 'cs'],
    headings: [{ level: 1, text: 'Operating Systems', id: 'operating-systems' }],
  };

  const doc2: ParsedDocument = {
    path: '/notes/db.md',
    title: 'Relational Databases',
    rawContent: '# Relational Databases\nACID properties guarantee reliability.\nDeadlock detection in transactions.',
    frontmatter: { title: 'Relational Databases', tags: ['databases', 'cs'] },
    body: 'ACID properties guarantee reliability.\nDeadlock detection in transactions.',
    outlinks: [],
    tags: ['databases', 'cs'],
    headings: [{ level: 1, text: 'Relational Databases', id: 'relational-databases' }],
  };

  it('finds documents matching search terms', () => {
    const engine = new SearchEngine();
    engine.indexDocument(doc1);
    engine.indexDocument(doc2);

    const results = engine.search('deadlock');
    expect(results.length).toBeGreaterThanOrEqual(2);
    expect(results.some((r) => r.path === '/notes/os.md')).toBe(true);
    expect(results.some((r) => r.path === '/notes/db.md')).toBe(true);
  });

  it('filters results by tag', () => {
    const engine = new SearchEngine();
    engine.indexDocument(doc1);
    engine.indexDocument(doc2);

    const results = engine.search('tag:systems');
    expect(results.length).toBe(1);
    expect(results[0].path === '/notes/os.md').toBe(true);
  });

  it('filters results by path prefix', () => {
    const engine = new SearchEngine();
    engine.indexDocument(doc1);
    engine.indexDocument(doc2);

    const results = engine.search('path:db deadlock');
    expect(results.length).toBe(1);
    expect(results[0].path).toBe('/notes/db.md');
  });
});
