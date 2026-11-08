export interface WikilinkToken {
  raw: string;
  target: string;
  heading?: string;
  alias?: string;
  line: number;
  column: number;
}

/**
 * Parses all wikilinks in a markdown document with support for:
 * - [[Note Title]]
 * - [[Note Title|Custom Alias]]
 * - [[Note Title#Heading Anchor]]
 * - [[Note Title#Heading Anchor|Custom Alias]]
 */
export function extractWikilinks(content: string): WikilinkToken[] {
  const links: WikilinkToken[] = [];
  const lines = content.split(/\r?\n/);
  let inCodeBlock = false;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();

    if (trimmed.startsWith('```') || trimmed.startsWith('~~~')) {
      inCodeBlock = !inCodeBlock;
      continue;
    }
    if (inCodeBlock) continue;

    const regex = /\[\[([^\]|#]+)(?:#([^\]|]+))?(?:\|([^\]]+))?\]\]/g;
    let match: RegExpExecArray | null;

    while ((match = regex.exec(line)) !== null) {
      const target = match[1].trim();
      const heading = match[2]?.trim();
      const alias = match[3]?.trim();

      if (target) {
        links.push({
          raw: match[0],
          target,
          heading: heading || undefined,
          alias: alias || undefined,
          line: i + 1,
          column: match.index + 1,
        });
      }
    }
  }

  return links;
}
