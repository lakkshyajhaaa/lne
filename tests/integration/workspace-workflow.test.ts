import { describe, it, expect } from 'vitest';
import { MemoryFilesystemAdapter } from '@lne/fs-adapter';
import { parseDocument } from '@lne/parser';
import { renderMath, renderMarkdownToHtml, exportToHtml } from '@lne/renderer';
import { SearchEngine } from '@lne/search';
import { KnowledgeGraphEngine } from '@lne/graph';
import { MockGitAdapter } from '@lne/git-adapter';

describe('Phase 1 Workspace Workflow Integration', () => {
  it('executes the full end-to-end knowledge authoring, linking, rendering, searching, and git workflow', async () => {
    // 1. Filesystem Initialization
    const fs = new MemoryFilesystemAdapter();
    expect(await fs.exists('/')).toBe(true);

    // 2. Note 1: Architecture note with LaTeX math, diagrams, tags, wikilinks
    const note1Content = `---
title: System Foundations
tags:
  - systems
  - math
---

# System Foundations

We know that $\\ln(e) = 1$.

$$\\int_0^1 x^2 dx = \\frac{1}{3}$$

Connected to [[Operating Systems]].

\`\`\`mermaid
flowchart TD
    A[Start] --> B[Compute]
    B --> C[Finish]
\`\`\`
`;
    await fs.writeFile('/System Foundations.md', note1Content);

    // 3. Note 2: Operating Systems note referencing Note 1
    const note2Content = `---
title: Operating Systems
tags:
  - systems
---

# Operating Systems

Built on top of [[System Foundations]].
Discusses deadlocks and scheduling.
`;
    await fs.writeFile('/Operating Systems.md', note2Content);

    // 4. Verify Filesystem Tree
    const tree = await fs.buildFileTree('/');
    expect(tree.length).toBe(2);

    // 5. Parse documents and extract AST metadata
    const doc1 = parseDocument('/System Foundations.md', await fs.readFile('/System Foundations.md'));
    const doc2 = parseDocument('/Operating Systems.md', await fs.readFile('/Operating Systems.md'));

    expect(doc1.title).toBe('System Foundations');
    expect(doc1.tags).toContain('systems');
    expect(doc1.tags).toContain('math');
    expect(doc1.outlinks).toContain('Operating Systems');

    expect(doc2.title).toBe('Operating Systems');
    expect(doc2.outlinks).toContain('System Foundations');

    // 6. Test Technical Visualization Pipeline (KaTeX + Mermaid)
    const mathOutput = renderMath('\\ln(e) = 1', false);
    expect(mathOutput).toContain('katex');

    const htmlOutput = renderMarkdownToHtml(doc1.rawContent);
    expect(htmlOutput).toContain('katex');
    expect(htmlOutput).toContain('mermaid-diagram-container');
    expect(htmlOutput).toContain('wikilink');
    expect(htmlOutput).toContain('Operating Systems');

    // 7. Test Export to HTML
    const exportedHtml = exportToHtml(doc1.title, doc1.rawContent);
    expect(exportedHtml).toContain('<!DOCTYPE html>');
    expect(exportedHtml).toContain('System Foundations — ln(e)');

    // 8. Test Knowledge Graph Engine (Bidirectional links & Backlinks)
    const graph = new KnowledgeGraphEngine();
    graph.updateDocuments([doc1, doc2]);

    const { nodes, edges } = graph.buildGraph();
    expect(nodes.length).toBe(2);
    expect(edges.length).toBe(2); // Mutually referencing

    const backlinksForDoc1 = graph.getBacklinks('/System Foundations.md');
    expect(backlinksForDoc1.length).toBe(1);
    expect(backlinksForDoc1[0].sourceTitle).toBe('Operating Systems');

    // 9. Test Full-Text Search Engine
    const search = new SearchEngine();
    search.indexDocument(doc1);
    search.indexDocument(doc2);

    const mathSearchResults = search.search('tag:math');
    expect(mathSearchResults.length).toBe(1);
    expect(mathSearchResults[0].title).toBe('System Foundations');

    const deadlockResults = search.search('deadlocks');
    expect(deadlockResults.length).toBe(1);
    expect(deadlockResults[0].title).toBe('Operating Systems');

    // 10. Test Git Adapter Workflow (Stage, Commit, Status)
    const git = new MockGitAdapter();
    const initialStatus = await git.getStatus('/');
    expect(initialStatus.isRepo).toBe(true);

    await git.stageFile('/', 'System Foundations.md');
    const commitResult = await git.commit('/', 'feat: add system foundations note');
    expect(commitResult).toContain('feat: add system foundations note');
  });
});
