export interface TagItem {
  fullTag: string;
  segments: string[];
  line?: number;
}

export interface TagTreeNode {
  segment: string;
  fullPath: string;
  count: number;
  children: Map<string, TagTreeNode>;
}

export interface SerializableTagNode {
  segment: string;
  fullPath: string;
  count: number;
  children: SerializableTagNode[];
}

export function extractTags(content: string): TagItem[] {
  const tags: TagItem[] = [];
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

    const regex = /(?:^|\s)#([a-zA-Z0-9_\-\/]+)(?=\s|$|[.,;:!?])/g;
    let match: RegExpExecArray | null;

    while ((match = regex.exec(line)) !== null) {
      const fullTag = match[1];
      if (!/^\d+$/.test(fullTag)) {
        const segments = fullTag.split('/').filter(Boolean);
        tags.push({ fullTag, segments, line: i + 1 });
      }
    }
  }

  return tags;
}

export function buildTagTree(tagCounts: Map<string, number>): SerializableTagNode[] {
  const root = new Map<string, TagTreeNode>();

  for (const [tag, count] of tagCounts.entries()) {
    const segments = tag.split('/').filter(Boolean);
    let currentMap = root;
    let accumulatedPath = '';

    for (let i = 0; i < segments.length; i++) {
      const seg = segments[i];
      accumulatedPath = accumulatedPath ? `${accumulatedPath}/${seg}` : seg;

      if (!currentMap.has(seg)) {
        currentMap.set(seg, {
          segment: seg,
          fullPath: accumulatedPath,
          count: 0,
          children: new Map(),
        });
      }

      const node = currentMap.get(seg)!;
      // Increment count for this level
      node.count += count;
      currentMap = node.children;
    }
  }

  function serialize(nodesMap: Map<string, TagTreeNode>): SerializableTagNode[] {
    return Array.from(nodesMap.values())
      .map((node) => ({
        segment: node.segment,
        fullPath: node.fullPath,
        count: node.count,
        children: serialize(node.children),
      }))
      .sort((a, b) => a.segment.localeCompare(b.segment));
  }

  return serialize(root);
}
