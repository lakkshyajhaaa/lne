import { ParsedDocument, HeadingItem } from '@lne/core';
import { parseFrontmatter } from './frontmatter.js';
import { extractWikilinks } from './wikilink.js';
import { extractTags } from './tags.js';

export function parseDocument(path: string, rawContent: string): ParsedDocument {
  if (path.endsWith('.lnecanvas')) {
    let title = path.split('/').filter(Boolean).pop()?.replace(/\.lnecanvas$/i, '') || 'Untitled Canvas';
    const outlinks: string[] = [];
    const tags: string[] = ['canvas'];
    try {
      const data = JSON.parse(rawContent);
      if (data.metadata?.title) title = data.metadata.title;
      if (Array.isArray(data.elements)) {
        for (const el of data.elements) {
          if (el.wikilink) outlinks.push(el.wikilink);
          if (el.text) {
            const matches = el.text.matchAll(/\[\[([^\]|]+)(?:\|[^\]]+)?\]\]/g);
            for (const m of matches) outlinks.push(m[1].trim());
          }
        }
      }
    } catch {
      // ignore JSON parse errors
    }
    return {
      path,
      title,
      rawContent,
      frontmatter: {
        title,
        tags,
      },
      body: '',
      outlinks: Array.from(new Set(outlinks)),
      tags,
      headings: [],
    };
  }

  const { metadata, body } = parseFrontmatter(rawContent);

  const headings: HeadingItem[] = [];
  let extractedTitle = metadata.title;

  const lines = body.split(/\r?\n/);
  let inCodeBlock = false;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();

    if (trimmed.startsWith('```') || trimmed.startsWith('~~~')) {
      inCodeBlock = !inCodeBlock;
      continue;
    }
    if (inCodeBlock) continue;

    const headingMatch = line.match(/^(#{1,6})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const text = headingMatch[2].trim();
      const id = text
        .toLowerCase()
        .replace(/[^\w\s-]/g, '')
        .replace(/\s+/g, '-');

      headings.push({ level, text, id });

      if (!extractedTitle && level === 1) {
        extractedTitle = text;
      }
    }
  }

  // Fallback title from path
  if (!extractedTitle) {
    const filename = path.split('/').filter(Boolean).pop() || 'Untitled';
    extractedTitle = filename.replace(/\.(md|markdown)$/i, '');
  }

  // Extract wikilinks and tags using dedicated AST helpers
  const wikilinkTokens = extractWikilinks(body);
  const outlinks = Array.from(new Set(wikilinkTokens.map((w) => w.target)));

  const tagTokens = extractTags(body);
  const tagSet = new Set<string>(metadata.tags || []);
  for (const t of tagTokens) {
    tagSet.add(t.fullTag);
  }

  return {
    path,
    title: extractedTitle,
    rawContent,
    frontmatter: {
      ...metadata,
      title: extractedTitle,
      tags: Array.from(tagSet),
    },
    body,
    outlinks,
    tags: Array.from(tagSet),
    headings,
  };
}
