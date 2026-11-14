import { describe, it, expect } from 'vitest';
import { parseDocument } from './document-parser.js';

describe('Document Parser', () => {
  it('extracts frontmatter, title, and headings', () => {
    const raw = `---
title: Operating Systems
tags:
  - systems
  - computer-science
aliases:
  - OS
---

# Introduction to OS

## Memory Management

### Virtual Memory
`;
    const doc = parseDocument('/notes/os.md', raw);

    expect(doc.title).toBe('Operating Systems');
    expect(doc.tags).toContain('systems');
    expect(doc.tags).toContain('computer-science');
    expect(doc.headings.length).toBe(3);
    expect(doc.headings[0].text).toBe('Introduction to OS');
    expect(doc.headings[0].level).toBe(1);
    expect(doc.headings[1].text).toBe('Memory Management');
    expect(doc.headings[1].level).toBe(2);
    expect(doc.headings[2].text).toBe('Virtual Memory');
    expect(doc.headings[2].level).toBe(3);
  });

  it('extracts wikilinks with targets and aliases', () => {
    const raw = `
Check out [[Computer Architecture]] and [[Distributed Systems|Distributed Architecture]].
Also refer to [[Computer Architecture]] again.
`;
    const doc = parseDocument('/notes/test.md', raw);

    expect(doc.outlinks).toHaveLength(2);
    expect(doc.outlinks).toContain('Computer Architecture');
    expect(doc.outlinks).toContain('Distributed Systems');
  });

  it('extracts inline tags with nested namespaces', () => {
    const raw = `
This discusses #algorithms and #cs/trees and #graph-theory.
`;
    const doc = parseDocument('/notes/ds.md', raw);

    expect(doc.tags).toContain('algorithms');
    expect(doc.tags).toContain('cs/trees');
    expect(doc.tags).toContain('graph-theory');
  });

  it('falls back to filename if no frontmatter or H1 is present', () => {
    const raw = `Just some thoughts without heading.`;
    const doc = parseDocument('/courses/Linear Algebra.md', raw);
    expect(doc.title).toBe('Linear Algebra');
  });

  it('parses .lnecanvas files and indexes their wikilinks and canvas tag', () => {
    const rawCanvas = JSON.stringify({
      version: 1,
      metadata: { title: 'Network Topology' },
      elements: [
        { id: '1', type: 'rectangle', wikilink: 'Computer Science/Networking' },
        { id: '2', type: 'text', text: 'Connects to [[Operating Systems]]' },
      ],
    });

    const doc = parseDocument('/diagrams/network.lnecanvas', rawCanvas);
    expect(doc.title).toBe('Network Topology');
    expect(doc.tags).toContain('canvas');
    expect(doc.outlinks).toContain('Computer Science/Networking');
    expect(doc.outlinks).toContain('Operating Systems');
  });
});
