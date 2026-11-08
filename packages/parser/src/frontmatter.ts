import { DocumentMetadata } from '@lne/core';

export interface FrontmatterParseResult {
  metadata: DocumentMetadata;
  body: string;
}

/**
 * Parses YAML frontmatter fenced by `---` at the beginning of a document.
 */
export function parseFrontmatter(rawContent: string): FrontmatterParseResult {
  const defaultMeta: DocumentMetadata = {
    title: '',
    tags: [],
  };

  if (!rawContent.startsWith('---')) {
    return { metadata: defaultMeta, body: rawContent };
  }

  const lines = rawContent.split(/\r?\n/);
  if (lines[0].trim() !== '---') {
    return { metadata: defaultMeta, body: rawContent };
  }

  let endIdx = -1;
  for (let i = 1; i < lines.length; i++) {
    if (lines[i].trim() === '---') {
      endIdx = i;
      break;
    }
  }

  if (endIdx === -1) {
    return { metadata: defaultMeta, body: rawContent };
  }

  const frontmatterLines = lines.slice(1, endIdx);
  const body = lines.slice(endIdx + 1).join('\n');

  const metadata: DocumentMetadata = {
    title: '',
    tags: [],
    customProperties: {},
  };

  let currentKey = '';
  let inList = false;
  const listItems: string[] = [];

  for (const line of frontmatterLines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;

    // Check for list item e.g. "  - tag1"
    if (trimmed.startsWith('-') && inList) {
      const val = trimmed.replace(/^-\s*/, '').replace(/^['"]|['"]$/g, '');
      listItems.push(val);
      continue;
    } else if (inList) {
      // End of list
      if (currentKey === 'tags') {
        metadata.tags = [...listItems];
      } else if (currentKey === 'aliases') {
        metadata.aliases = [...listItems];
      } else if (metadata.customProperties) {
        metadata.customProperties[currentKey] = [...listItems];
      }
      inList = false;
      listItems.length = 0;
    }

    const colonIdx = line.indexOf(':');
    if (colonIdx > 0) {
      const key = line.slice(0, colonIdx).trim();
      const val = line.slice(colonIdx + 1).trim();

      if (!val) {
        currentKey = key;
        inList = true;
        continue;
      }

      const cleanVal = val.replace(/^['"]|['"]$/g, '');

      if (key === 'title') {
        metadata.title = cleanVal;
      } else if (key === 'tags') {
        // Could be [tag1, tag2] or comma separated
        if (cleanVal.startsWith('[') && cleanVal.endsWith(']')) {
          metadata.tags = cleanVal
            .slice(1, -1)
            .split(',')
            .map((t) => t.trim().replace(/^['"]|['"]$/g, ''))
            .filter(Boolean);
        } else {
          metadata.tags = cleanVal.split(',').map((t) => t.trim()).filter(Boolean);
        }
      } else if (key === 'aliases') {
        if (cleanVal.startsWith('[') && cleanVal.endsWith(']')) {
          metadata.aliases = cleanVal
            .slice(1, -1)
            .split(',')
            .map((a) => a.trim().replace(/^['"]|['"]$/g, ''))
            .filter(Boolean);
        } else {
          metadata.aliases = [cleanVal];
        }
      } else if (key === 'created') {
        metadata.created = cleanVal;
      } else if (key === 'modified') {
        metadata.modified = cleanVal;
      } else if (metadata.customProperties) {
        metadata.customProperties[key] = cleanVal;
      }
    }
  }

  // Flush trailing list if file frontmatter ended in list
  if (inList) {
    if (currentKey === 'tags') {
      metadata.tags = [...listItems];
    } else if (currentKey === 'aliases') {
      metadata.aliases = [...listItems];
    } else if (metadata.customProperties) {
      metadata.customProperties[currentKey] = [...listItems];
    }
  }

  return { metadata, body };
}
