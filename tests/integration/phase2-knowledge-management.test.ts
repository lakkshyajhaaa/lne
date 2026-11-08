import { describe, it, expect } from 'vitest';
import { MemoryFilesystemAdapter } from '@lne/fs-adapter';
import { parseDocument, extractWikilinks, extractTags, buildTagTree } from '@lne/parser';
import { KnowledgeGraphEngine, applyRefactor, rollbackRefactor } from '@lne/graph';
import { BUILTIN_TEMPLATES } from '../../apps/desktop/src/templates.js';

describe('Phase 2 — Knowledge Management Integration', () => {
  it('1. parses advanced wikilinks with anchors and aliases', () => {
    const content = `
See [[Operating Systems#Deadlock Conditions|Deadlock Rules]] and [[Linear Algebra#Eigenvalues]].
`;
    const links = extractWikilinks(content);
    expect(links.length).toBe(2);

    expect(links[0].target).toBe('Operating Systems');
    expect(links[0].heading).toBe('Deadlock Conditions');
    expect(links[0].alias).toBe('Deadlock Rules');

    expect(links[1].target).toBe('Linear Algebra');
    expect(links[1].heading).toBe('Eigenvalues');
  });

  it('2. parses and builds hierarchical tag trees', () => {
    const content = `
Tagged with #cs/systems/os and #cs/algorithms and #math/calculus.
`;
    const tags = extractTags(content);
    expect(tags.length).toBe(3);

    const counts = new Map<string, number>();
    for (const t of tags) {
      counts.set(t.fullTag, (counts.get(t.fullTag) || 0) + 1);
    }

    const tree = buildTagTree(counts);
    expect(tree.length).toBe(2); // 'cs' and 'math'

    const csNode = tree.find((t) => t.segment === 'cs');
    expect(csNode).toBeDefined();
    expect(csNode?.count).toBe(2);
    expect(csNode?.children.length).toBe(2); // 'algorithms' and 'systems'
  });

  it('3. detects duplicate titles and disambiguates by directory proximity', () => {
    const doc1 = parseDocument('/cs/os/memory.md', '# Memory Management\nVirtual memory.');
    const doc2 = parseDocument('/hardware/memory.md', '# Memory Management\nPhysical RAM.');
    const doc3 = parseDocument('/cs/os/scheduler.md', '# Scheduler\nSee [[Memory Management]].');

    const graph = new KnowledgeGraphEngine();
    graph.updateDocuments([doc1, doc2, doc3]);

    // Scheduler is in /cs/os, so it should disambiguate to /cs/os/memory.md
    const resolved = graph.resolveLink('Memory Management', doc3.path);
    expect(resolved).toBe('/cs/os/memory.md');
  });

  it('4. detects broken / unresolved links across notes', () => {
    const doc1 = parseDocument('/note1.md', 'Link to [[NonExistentConcept]].');
    const doc2 = parseDocument('/note2.md', 'Link to [[note1]].');

    const graph = new KnowledgeGraphEngine();
    graph.updateDocuments([doc1, doc2]);

    const broken = graph.getBrokenLinks();
    expect(broken.length).toBe(1);
    expect(broken[0].target).toBe('NonExistentConcept');
    expect(broken[0].sourcePath).toBe('/note1.md');
  });

  it('5. executes safe, previewable, and recoverable wikilink refactoring', async () => {
    const fs = new MemoryFilesystemAdapter();

    const noteA = '# Note A\nDefines fundamental theory.';
    const noteB = '# Note B\nBuilds on [[Note A]] and [[Note A#Part 1|Theory]].';
    const noteC = '# Note C\nAlso references [[Note A]].';

    await fs.writeFile('/Note A.md', noteA);
    await fs.writeFile('/Note B.md', noteB);
    await fs.writeFile('/Note C.md', noteC);

    const docA = parseDocument('/Note A.md', noteA);
    const docB = parseDocument('/Note B.md', noteB);
    const docC = parseDocument('/Note C.md', noteC);

    const graph = new KnowledgeGraphEngine();
    graph.updateDocuments([docA, docB, docC]);

    // Preview rename: "Note A" -> "Mathematical Foundations"
    const preview = graph.previewRenameRefactor('Note A', 'Mathematical Foundations');
    expect(preview.totalOccurrences).toBe(3);
    expect(preview.affectedFiles.length).toBe(2);

    // Apply refactoring
    const snapshot = await applyRefactor(preview, fs);

    const updatedB = await fs.readFile('/Note B.md');
    expect(updatedB).toContain('[[Mathematical Foundations]]');
    expect(updatedB).toContain('[[Mathematical Foundations#Part 1|Theory]]');
    expect(updatedB).not.toContain('[[Note A]]');

    const updatedC = await fs.readFile('/Note C.md');
    expect(updatedC).toContain('[[Mathematical Foundations]]');

    // Rollback test
    await rollbackRefactor(snapshot, fs);
    const rolledBackB = await fs.readFile('/Note B.md');
    expect(rolledBackB).toContain('[[Note A]]');
    expect(rolledBackB).toContain('[[Note A#Part 1|Theory]]');
  });

  it('6. generates documents from built-in technical templates', () => {
    const specTemplate = BUILTIN_TEMPLATES.find((t) => t.id === 'tech-spec');
    expect(specTemplate).toBeDefined();

    const generated = specTemplate?.content('Distributed Cache Subsystem');
    expect(generated).toContain('# Distributed Cache Subsystem');
    expect(generated).toContain('flowchart TD');
    expect(generated).toContain('Mathematical Invariants');
  });
});
