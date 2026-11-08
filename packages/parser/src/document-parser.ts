import { ParsedDocument, HeadingItem } from '@lne/core';
import { parseFrontmatter } from './frontmatter.js';

export function parseDocument(path: string, rawContent: string): ParsedDocument {
  const { metadata, body } = parseFrontmatter(rawContent);

  const headings: HeadingItem[] = [];
  const outlinks: string[] = [];
  const tagsSet = new Set<string>(metadata.tags || []);
  let extractedTitle = metadata.title;

  const lines = body.split(/\r?\n/);
  let inCodeBlock = false;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();

    // Toggle fenced code block
    if (trimmed.startsWith('```') || trimmed.startsWith('~~~')) {
      inCodeBlock = !inCodeBlock;
      continue;
    }

    if (inCodeBlock) continue;

    // Headings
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

    // Wikilinks: [[Target Note]] or [[Target Note|Custom Alias]]
    const wikilinkRegex = /\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g;
    let linkMatch: RegExpExecArray | null;
    while ((linkMatch = wikilinkRegex.exec(line)) !== null) {
      const target = linkMatch[1].trim();
      if (target && !outlinks.includes(target)) {
        outlinks.push(target);
      }
    }

    // Inline tags: e.g. #cs/algorithms or #react
    // Avoid hex colors (#ffffff) or markdown headings (already checked)
    const tagRegex = /(?:^|\s)#([a-zA-Z0-9_\-\/]+)(?=\s|$|[.,;:!?])/g;
    let tagMatch: RegExpExecArray | null;
    while ((tagMatch = tagRegex.exec(line)) !== null) {
      const tag = tagMatch[1];
      // Don't treat standalone numbers as tags
      if (!/^\d+$/.test(tag)) {
        tagsSet.add(tag);
      }
    }
  }

  // Fallback title from path if none found
  if (!extractedTitle) {
    const filename = path.split('/').filter(Boolean).pop() || 'Untitled';
    extractedTitle = filename.replace(/\.(md|markdown)$/i, '');
  }

  return {
    path,
    title: extractedTitle,
    rawContent,
    frontmatter: {
      ...metadata,
      title: extractedTitle,
      tags: Array.from(tagsSet),
    },
    body,
    outlinks,
    tags: Array.from(tagsSet),
    headings,
  };
}
