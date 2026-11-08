import { ParsedDocument, SearchMatch } from '@lne/core';

export interface SearchOptions {
  query: string;
  limit?: number;
}

export class SearchEngine {
  private documents = new Map<string, ParsedDocument>();

  public indexDocument(doc: ParsedDocument): void {
    this.documents.set(doc.path, doc);
  }

  public removeDocument(path: string): void {
    this.documents.delete(path);
  }

  public clear(): void {
    this.documents.clear();
  }

  public search(rawQuery: string, limit: number = 20): SearchMatch[] {
    const trimmed = rawQuery.trim();
    if (!trimmed) return [];

    // Parse filters: tag:foo or #foo, path:bar
    const terms: string[] = [];
    const filterTags: string[] = [];
    let filterPath: string | null = null;

    const tokens = trimmed.split(/\s+/);
    for (const token of tokens) {
      if (token.startsWith('tag:')) {
        filterTags.push(token.slice(4).toLowerCase());
      } else if (token.startsWith('#')) {
        filterTags.push(token.slice(1).toLowerCase());
      } else if (token.startsWith('path:')) {
        filterPath = token.slice(5).toLowerCase();
      } else {
        terms.push(token.toLowerCase());
      }
    }

    const matches: SearchMatch[] = [];

    for (const doc of this.documents.values()) {
      // Apply path filter
      if (filterPath && !doc.path.toLowerCase().includes(filterPath)) {
        continue;
      }

      // Apply tag filter
      if (filterTags.length > 0) {
        const docTagsLower = doc.tags.map((t) => t.toLowerCase());
        const hasAllTags = filterTags.every((ft) =>
          docTagsLower.some((dt) => dt === ft || dt.startsWith(ft + '/'))
        );
        if (!hasAllTags) continue;
      }

      // If no text terms, and matched tags, return document match
      if (terms.length === 0 && filterTags.length > 0) {
        matches.push({
          path: doc.path,
          title: doc.title,
          line: 1,
          snippet: `Tagged with: ${doc.tags.join(', ')}`,
          score: 10,
          type: 'tag',
        });
        continue;
      }

      // Check title match
      const titleLower = doc.title.toLowerCase();
      let titleScore = 0;
      for (const term of terms) {
        if (titleLower.includes(term)) {
          titleScore += term === titleLower ? 100 : 50;
        }
      }

      if (titleScore > 0) {
        matches.push({
          path: doc.path,
          title: doc.title,
          line: 1,
          snippet: doc.title,
          score: titleScore,
          type: 'title',
        });
      }

      // Check body line-by-line
      const lines = doc.rawContent.split(/\r?\n/);
      for (let i = 0; i < lines.length; i++) {
        const lineText = lines[i];
        const lineLower = lineText.toLowerCase();

        let lineMatchesAll = true;
        let lineScore = 0;

        for (const term of terms) {
          if (lineLower.includes(term)) {
            lineScore += 10;
          } else {
            lineMatchesAll = false;
          }
        }

        if (lineMatchesAll && terms.length > 0) {
          // Highlight match snippet
          matches.push({
            path: doc.path,
            title: doc.title,
            line: i + 1,
            snippet: lineText.trim(),
            score: lineScore,
            type: 'content',
          });
        }
      }
    }

    // Sort by score descending
    matches.sort((a, b) => b.score - a.score);

    return matches.slice(0, limit);
  }
}
