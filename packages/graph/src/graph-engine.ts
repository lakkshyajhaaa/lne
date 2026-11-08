import { ParsedDocument, GraphNode, GraphEdge, BacklinkItem } from '@lne/core';

export class KnowledgeGraphEngine {
  private docs = new Map<string, ParsedDocument>();
  private titleToPath = new Map<string, string>();
  private aliasToPath = new Map<string, string>();

  public updateDocuments(documents: ParsedDocument[]): void {
    this.docs.clear();
    this.titleToPath.clear();
    this.aliasToPath.clear();

    for (const doc of documents) {
      this.docs.set(doc.path, doc);
      this.titleToPath.set(doc.title.toLowerCase(), doc.path);

      // Also map filename without extension
      const filename = doc.path.split('/').filter(Boolean).pop()?.replace(/\.(md|markdown)$/i, '') || '';
      if (filename) {
        this.titleToPath.set(filename.toLowerCase(), doc.path);
      }

      if (doc.frontmatter.aliases) {
        for (const alias of doc.frontmatter.aliases) {
          this.aliasToPath.set(alias.toLowerCase(), doc.path);
        }
      }
    }
  }

  public resolveLink(target: string): string | null {
    const clean = target.trim().toLowerCase();
    return this.titleToPath.get(clean) || this.aliasToPath.get(clean) || null;
  }

  public buildGraph(): { nodes: GraphNode[]; edges: GraphEdge[] } {
    const nodes: GraphNode[] = [];
    const edges: GraphEdge[] = [];
    const linkCounts = new Map<string, number>();

    // Initialize node link counts
    for (const doc of this.docs.values()) {
      linkCounts.set(doc.path, 0);
    }

    // Build edges from wikilinks
    for (const doc of this.docs.values()) {
      for (const outlink of doc.outlinks) {
        const targetPath = this.resolveLink(outlink);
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

    // Build nodes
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
        const wikilinkRegex = /\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g;
        let match: RegExpExecArray | null;

        while ((match = wikilinkRegex.exec(line)) !== null) {
          const linkTarget = match[1].trim().toLowerCase();
          const resolved = this.resolveLink(linkTarget);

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
            break; // One match per line
          }
        }
      }
    }

    return backlinks;
  }

  public getOrphans(): GraphNode[] {
    const { nodes } = this.buildGraph();
    return nodes.filter((n) => n.type === 'orphan');
  }
}
