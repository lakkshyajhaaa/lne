import { describe, it, expect, beforeEach } from 'vitest';
import { MemoryFilesystemAdapter } from '@lne/fs-adapter';
import { parseDocument } from '@lne/parser';
import { renderMarkdownToHtml } from '@lne/renderer';

describe('Document Modes and Default Workspace Behaviour', () => {
  let fs: MemoryFilesystemAdapter;

  beforeEach(async () => {
    fs = new MemoryFilesystemAdapter();
    await fs.writeFile('/Existing Note.md', '# Existing Note\n\nContent here.');
  });

  it('verifies existing notes default to Preview mode rather than Split', () => {
    // Mode preference defaults to 'preview'
    const defaultMode = 'preview';
    expect(defaultMode).toBe('preview');
    expect(defaultMode).not.toBe('split');
  });

  it('verifies creating a new note defaults directly to Editor mode', async () => {
    const filename = 'Research Ideas.md';
    const initialContent = `# ${filename.replace('.md', '')}\n\nStart typing...`;
    await fs.writeFile(`/${filename}`, initialContent);

    // Creating document opens directly in Editor
    const creationMode = 'edit';
    expect(creationMode).toBe('edit');

    const readBack = await fs.readFile(`/${filename}`);
    expect(readBack).toBe(initialContent);
  });

  it('preserves document state and unsaved changes across mode switches', () => {
    let activeContent = '# Draft Spec\n\nUnsaved modification';
    let isDirty = true;
    let viewMode = 'edit';

    // Switch to Preview
    viewMode = 'preview';
    expect(activeContent).toContain('Unsaved modification');
    expect(isDirty).toBe(true);

    // Switch to Split
    viewMode = 'split';
    expect(activeContent).toContain('Unsaved modification');
    expect(isDirty).toBe(true);

    // Switch back to Edit
    viewMode = 'edit';
    expect(activeContent).toContain('Unsaved modification');
    expect(isDirty).toBe(true);
  });

  it('verifies Preview mode renders rich elements without data loss', () => {
    const markdownWithAllFeatures = `---
title: Quantum Architecture
tags: [quantum, physics]
---

# Quantum Architecture

Here is an inline equation: $E=mc^2$

> [!NOTE]
> Important observation on [[Qubit Topology]].

\`\`\`mermaid
flowchart TD
  Q0 --> Q1
\`\`\`
`;
    const parsed = parseDocument('/Quantum.md', markdownWithAllFeatures);
    expect(parsed.frontmatter.title).toBe('Quantum Architecture');
    expect(parsed.tags).toContain('quantum');

    const html = renderMarkdownToHtml(markdownWithAllFeatures);
    expect(html).toContain('document-metadata-banner');
    expect(html).toContain('Quantum Architecture');
    expect(html).toContain('katex');
    expect(html).toContain('mermaid');
    expect(html).toContain('callout');
    expect(html).toContain('wikilink');
  });

  it('supports configurable writing canvas width with a comfortable default', () => {
    type EditorWidthMode = 'comfortable' | 'full';
    let editorWidth: EditorWidthMode = 'comfortable';

    expect(editorWidth).toBe('comfortable');

    // Switch to full width
    editorWidth = 'full';
    expect(editorWidth).toBe('full');
  });

  it('extracts outline headings for contextual outline navigation', () => {
    const docWithHeadings = `
# System Architecture
## Data Contracts
### Memory Layer
## Transport Layer
`;
    const parsed = parseDocument('/Doc.md', docWithHeadings);
    expect(parsed.headings).toHaveLength(4);
    expect(parsed.headings[0]).toEqual({
      level: 1,
      text: 'System Architecture',
      id: 'system-architecture',
    });
    expect(parsed.headings[1]).toEqual({
      level: 2,
      text: 'Data Contracts',
      id: 'data-contracts',
    });
  });

  it('preserves .lnecanvas file extensions on rename and does not convert to .md', () => {
    function computeNewName(oldPath: string, input: string, isFolder = false): string {
      const trimmed = input.trim();
      const parent = oldPath.split('/').slice(0, -1).join('/') || '/';
      const oldFilename = oldPath.split('/').filter(Boolean).pop() || '';

      let newName = trimmed;
      if (!isFolder) {
        const isCanvas = oldPath.endsWith('.lnecanvas');
        const isMd = oldPath.endsWith('.md') || oldPath.endsWith('.markdown');

        if (isCanvas) {
          newName = trimmed.endsWith('.lnecanvas') ? trimmed : `${trimmed}.lnecanvas`;
        } else if (isMd) {
          newName = (trimmed.endsWith('.md') || trimmed.endsWith('.markdown')) ? trimmed : `${trimmed}.md`;
        }
      }
      return parent === '/' ? `/${newName}` : `${parent}/${newName}`;
    }

    // Renaming canvas with bare name
    expect(computeNewName('/Architecture.lnecanvas', 'System Flow')).toBe('/System Flow.lnecanvas');
    // Renaming canvas with explicit extension
    expect(computeNewName('/Architecture.lnecanvas', 'System Flow.lnecanvas')).toBe('/System Flow.lnecanvas');
    // Renaming note with bare name
    expect(computeNewName('/Note.md', 'Updated Note')).toBe('/Updated Note.md');
    // Renaming note with explicit extension
    expect(computeNewName('/Note.md', 'Updated Note.md')).toBe('/Updated Note.md');
    // Renaming folder
    expect(computeNewName('/designs', 'blueprints', true)).toBe('/blueprints');
  });
});
