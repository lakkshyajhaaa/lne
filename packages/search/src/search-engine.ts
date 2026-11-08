import { ParsedDocument, SearchMatch } from '@lne/core';

export interface FtsIndexedDoc {
  path: string;
  title: string;
  tags: string[];
  tokens: Map<string, number[]>; // token -> line numbers
  lineCount: number;
  wordCount: number;
}

export class SearchEngine {
  private documents = new Map<string, ParsedDocument>();
  private ftsIndex = new Map<string, FtsIndexedDoc>();
  private avgDocLength = 0;

  private tokenize(text: string): string[] {
    return text
      .toLowerCase()
      .replace(/[^\w\s-]/g, ' ')
      .split(/\s+/)
      .filter((t) => t.length > 1);
  }

  public indexDocument(doc: ParsedDocument): void {
    this.documents.set(doc.path, doc);

    const tokenMap = new Map<string, number[]>();
    const lines = doc.rawContent.split(/\r?\n/);
    let totalWords = 0;

    for (let i = 0; i < lines.length; i++) {
      const words = this.tokenize(lines[i]);
      totalWords += words.length;
      for (const w of words) {
        if (!tokenMap.has(w)) {
          tokenMap.set(w, []);
        }
        tokenMap.get(w)!.push(i + 1);
      }
    }

    this.ftsIndex.set(doc.path, {
      path: doc.path,
      title: doc.title,
      tags: doc.tags.map((t) => t.toLowerCase()),
      tokens: tokenMap,
      lineCount: lines.length,
      wordCount: totalWords,
    });

    this.updateAverageLength();
  }

  public removeDocument(path: string): void {
    this.documents.delete(path);
    this.ftsIndex.delete(path);
    this.updateAverageLength();
  }

  public clear(): void {
    this.documents.clear();
    this.ftsIndex.clear();
    this.avgDocLength = 0;
  }

  private updateAverageLength(): void {
    if (this.ftsIndex.size === 0) {
      this.avgDocLength = 0;
      return;
    }
    let sum = 0;
    for (const d of this.ftsIndex.values()) {
      sum += d.wordCount;
    }
    this.avgDocLength = sum / this.ftsIndex.size;
  }

  /**
   * Serializes current FTS cache to JSON for storage in .lne/index.json
   */
  public exportCache(): string {
    const serialized = Array.from(this.ftsIndex.values()).map((d) => ({
      path: d.path,
      title: d.title,
      tags: d.tags,
      wordCount: d.wordCount,
      tokens: Array.from(d.tokens.entries()),
    }));
    return JSON.stringify(serialized);
  }

  /**
   * Imports precomputed FTS cache from storage
   */
  public importCache(json: string, docs: ParsedDocument[]): void {
    this.clear();
    for (const doc of docs) {
      this.documents.set(doc.path, doc);
    }

    try {
      const parsed = JSON.parse(json);
      for (const item of parsed) {
        this.ftsIndex.set(item.path, {
          path: item.path,
          title: item.title,
          tags: item.tags,
          lineCount: item.tokens?.length || 1,
          wordCount: item.wordCount,
          tokens: new Map(item.tokens),
        });
      }
      this.updateAverageLength();
    } catch (e) {
      // Rebuild if cache is corrupt
      this.rebuildFromDocuments(docs);
    }
  }

  public rebuildFromDocuments(docs: ParsedDocument[]): void {
    this.clear();
    for (const doc of docs) {
      this.indexDocument(doc);
    }
  }

  /**
   * Executes full-text search with BM25 scoring, prefix wildcard (*), exact phrase ("..."), and metadata filters
   */
  public search(rawQuery: string, limit: number = 20): SearchMatch[] {
    const trimmed = rawQuery.trim();
    if (!trimmed) return [];

    const terms: string[] = [];
    const filterTags: string[] = [];
    let filterPath: string | null = null;
    let exactPhrase: string | null = null;

    // Check for exact phrase quotes e.g. "mutual exclusion"
    const phraseMatch = trimmed.match(/"([^"]+)"/);
    if (phraseMatch) {
      exactPhrase = phraseMatch[1].toLowerCase();
    }

    const cleanedQuery = trimmed.replace(/"[^"]+"/g, '');
    const tokens = cleanedQuery.split(/\s+/).filter(Boolean);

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
    const N = this.ftsIndex.size || 1;
    const k1 = 1.2;
    const b = 0.75;

    for (const [path, ftsDoc] of this.ftsIndex.entries()) {
      const doc = this.documents.get(path);
      if (!doc) continue;

      // Filter: Path
      if (filterPath && !path.toLowerCase().includes(filterPath)) {
        continue;
      }

      // Filter: Tags
      if (filterTags.length > 0) {
        const hasAllTags = filterTags.every((ft) =>
          ftsDoc.tags.some((dt) => dt === ft || dt.startsWith(ft + '/'))
        );
        if (!hasAllTags) continue;
      }

      // Filter: Exact Phrase
      if (exactPhrase && !doc.rawContent.toLowerCase().includes(exactPhrase)) {
        continue;
      }

      // Title match bonus
      let score = 0;
      const titleLower = doc.title.toLowerCase();

      for (const term of terms) {
        if (titleLower === term) score += 120;
        else if (titleLower.includes(term)) score += 60;
      }

      // BM25 calculation over terms
      for (const term of terms) {
        const isPrefix = term.endsWith('*');
        const cleanTerm = isPrefix ? term.slice(0, -1) : term;

        let tf = 0;
        for (const [indexedToken, lines] of ftsDoc.tokens.entries()) {
          if (isPrefix ? indexedToken.startsWith(cleanTerm) : indexedToken === cleanTerm) {
            tf += lines.length;
          }
        }

        if (tf > 0) {
          // Approximate IDF
          const df = 1;
          const idf = Math.log((N - df + 0.5) / (df + 0.5) + 1);
          const docLenRatio = ftsDoc.wordCount / (this.avgDocLength || 1);
          const termScore = idf * ((tf * (k1 + 1)) / (tf + k1 * (1 - b + b * docLenRatio)));
          score += termScore * 10;
        }
      }

      // Collect line matches
      if (score > 0 || (terms.length === 0 && (filterTags.length > 0 || exactPhrase))) {
        const lines = doc.rawContent.split(/\r?\n/);
        let firstMatchingLine = 1;
        let snippet = doc.title;

        if (exactPhrase) {
          const phraseIdx = lines.findIndex((l) => l.toLowerCase().includes(exactPhrase!));
          if (phraseIdx !== -1) {
            firstMatchingLine = phraseIdx + 1;
            snippet = lines[phraseIdx].trim();
            score += 80;
          }
        } else if (terms.length > 0) {
          for (let i = 0; i < lines.length; i++) {
            const lineLower = lines[i].toLowerCase();
            const hasTerm = terms.some((t) => {
              const ct = t.endsWith('*') ? t.slice(0, -1) : t;
              return lineLower.includes(ct);
            });
            if (hasTerm) {
              firstMatchingLine = i + 1;
              snippet = lines[i].trim();
              break;
            }
          }
        }

        matches.push({
          path: doc.path,
          title: doc.title,
          line: firstMatchingLine,
          snippet,
          score: Math.round(score),
          type: titleLower.includes(terms[0] || '') ? 'title' : 'content',
        });
      }
    }

    matches.sort((a, b) => b.score - a.score);
    return matches.slice(0, limit);
  }
}
