import { ParsedDocument, GraphNode, GraphEdge, BacklinkItem } from '@lne/core';
import { RefactorPreview, FileRefactorPreview, replaceWikilinkTarget } from './refactor.js';

export interface BrokenLinkItem {
  sourcePath: string;
  sourceTitle: string;
  target: string;
  line: number;
}

export class KnowledgeGraphEngine {
  private docs = new Map<string, ParsedDocument>();
  private titleToPaths = new Map<string, string[]>();
  private aliasToPath = new Map<string, string>();

  public updateDocuments(documents: ParsedDocument[]): void {
    this.docs.clear();
    this.titleToPaths.clear();
    this.aliasToPath.clear();

    for (const doc of documents) {
      this.docs.set(doc.path, doc);

      // Add title mapping
      const titleLower = doc.title.toLowerCase();
      if (!this.titleToPaths.has(titleLower)) {
        this.titleToPaths.set(titleLower, []);
      }
      this.titleToPaths.get(titleLower)!.push(doc.path);

      // Also map filename without extension
      const filename = doc.path.split('/').filter(Boolean).pop()?.replace(/\.(md|markdown)$/i, '') || '';
      if (filename && filename.toLowerCase() !== titleLower) {
        const fnLower = filename.toLowerCase();
        if (!this.titleToPaths.has(fnLower)) {
          this.titleToPaths.set(fnLower, []);
        }
        this.titleToPaths.get(fnLower)!.push(doc.path);
      }

      // Aliases
      if (doc.frontmatter.aliases) {
        for (const alias of doc.frontmatter.aliases) {
          this.aliasToPath.set(alias.toLowerCase(), doc.path);
        }
      }
    }
  }

  /**
   * Resolves a wikilink target to an exact document path.
   * Handles paths, duplicate titles with directory proximity, and anchor tags (#anchor).
   */
  public resolveLink(rawTarget: string, fromPath?: string): string | null {
    if (!rawTarget) return null;

    // Strip heading anchor if present: "Note#Heading" -> "Note"
    const target = rawTarget.split('#')[0].trim().toLowerCase();
    if (!target) return null;

    // 1. Direct path check
    if (target.startsWith('/')) {
      for (const p of this.docs.keys()) {
        const pLower = p.toLowerCase();
        if (pLower === target || pLower === `${target}.md` || pLower === `${target}.markdown`) {
          return p;
        }
      }
    }

    // 2. Relative or nested path check (e.g. "cs/operating systems")
    if (target.includes('/')) {
      for (const p of this.docs.keys()) {
        const pNormalized = p.toLowerCase().replace(/^\//, '');
        if (pNormalized === target || pNormalized === `${target}.md` || pNormalized === `${target}.markdown`) {
          return p;
        }
      }
    }

    // 3. Alias check
    if (this.aliasToPath.has(target)) {
      return this.aliasToPath.get(target)!;
    }

    // 4. Title / Filename check
    const matches = this.titleToPaths.get(target);
    if (!matches || matches.length === 0) {
      return null;
    }

    if (matches.length === 1 || !fromPath) {
      return matches[0];
    }

    // Disambiguate by directory proximity if multiple documents have the exact same title
    const fromDir = fromPath.split('/').slice(0, -1).join('/') || '/';
    const closest = matches.find((m) => m.startsWith(fromDir));
    return closest || matches[0];
  }

  public buildGraph(): { nodes: GraphNode[]; edges: GraphEdge[] } {
    const nodes: GraphNode[] = [];
    const edges: GraphEdge[] = [];
    const linkCounts = new Map<string, number>();

    for (const doc of this.docs.values()) {
      linkCounts.set(doc.path, 0);
    }

    for (const doc of this.docs.values()) {
      for (const outlink of doc.outlinks) {
        const targetPath = this.resolveLink(outlink, doc.path);
        if (targetPath) {
          edges.push({
            source: doc.path,
            target: targetPath,
            type: 'wikilink',
          });
          linkCounts.set(doc.path, (linkCounts.get(doc.path) || 0) + 1);
          linkCounts.set(targetPath, (linkCounts.get(targetPath) || 0) + 1);
        }
      }
    }

    for (const doc of this.docs.values()) {
      const count = linkCounts.get(doc.path) || 0;
      nodes.push({
        id: doc.path,
        label: doc.title,
        path: doc.path,
        type: count === 0 ? 'orphan' : 'note',
        linkCount: count,
      });
    }

    return { nodes, edges };
  }

  public getBacklinks(targetPathOrTitle: string): BacklinkItem[] {
    const targetDoc = this.docs.get(targetPathOrTitle);
    const targetTitle = targetDoc?.title.toLowerCase() || targetPathOrTitle.toLowerCase();
    const targetPath = targetDoc?.path || this.resolveLink(targetPathOrTitle);

    const backlinks: BacklinkItem[] = [];

    for (const doc of this.docs.values()) {
      if (doc.path === targetPath) continue;

      const lines = doc.rawContent.split(/\r?\n/);
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        const regex = /\[\[([^\]|#]+)(?:#([^\]|]+))?(?:\|([^\]]+))?\]\]/g;
        let match: RegExpExecArray | null;

        while ((match = regex.exec(line)) !== null) {
          const linkTarget = match[1].trim().toLowerCase();
          const resolved = this.resolveLink(linkTarget, doc.path);

          if (
            linkTarget === targetTitle ||
            (targetPath && resolved === targetPath)
          ) {
            backlinks.push({
              sourcePath: doc.path,
              sourceTitle: doc.title,
              contextSnippet: line.trim(),
              lineNumber: i + 1,
            });
            break;
          }
        }
      }
    }

    return backlinks;
  }

  public getBrokenLinks(): BrokenLinkItem[] {
    const broken: BrokenLinkItem[] = [];

    for (const doc of this.docs.values()) {
      const lines = doc.rawContent.split(/\r?\n/);
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        const regex = /\[\[([^\]|#]+)(?:#([^\]|]+))?(?:\|([^\]]+))?\]\]/g;
        let match: RegExpExecArray | null;

        while ((match = regex.exec(line)) !== null) {
          const rawTarget = match[1].trim();
          const resolved = this.resolveLink(rawTarget, doc.path);

          if (!resolved) {
            broken.push({
              sourcePath: doc.path,
              sourceTitle: doc.title,
              target: rawTarget,
              line: i + 1,
            });
          }
        }
      }
    }

    return broken;
  }

  public getOrphans(): GraphNode[] {
    const { nodes } = this.buildGraph();
    return nodes.filter((n) => n.type === 'orphan');
  }

  /**
   * Previews all files and lines that will be updated when a note is renamed.
   */
  public previewRenameRefactor(oldTitle: string, newTitle: string): RefactorPreview {
    const affectedFiles: FileRefactorPreview[] = [];
    let totalOccurrences = 0;

    const regex = new RegExp(`\\[\\[${oldTitle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(#[^\\]|]+)?(\\|[^\\]]+)?\\]\\]`, 'gi');

    for (const doc of this.docs.values()) {
      const lines = doc.rawContent.split(/\r?\n/);
      const replacements = [];

      for (let i = 0; i < lines.length; i++) {
        const lineText = lines[i];
        if (regex.test(lineText)) {
          // Reset regex state
          regex.lastIndex = 0;
          let m: RegExpExecArray | null;
          while ((m = regex.exec(lineText)) !== null) {
            const oldRaw = m[0];
            const newRaw = replaceWikilinkTarget(oldRaw, oldTitle, newTitle);
            replacements.push({
              line: i + 1,
              oldRaw,
              newRaw,
              oldLineText: lineText.trim(),
              newLineText: lineText.replace(oldRaw, newRaw).trim(),
            });
            totalOccurrences++;
          }
        }
      }

      if (replacements.length > 0) {
        affectedFiles.push({
          filePath: doc.path,
          replacements,
        });
      }
    }

    return {
      oldTitle,
      newTitle,
      affectedFiles,
      totalOccurrences,
    };
  }
}
