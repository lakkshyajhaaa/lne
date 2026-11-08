import { ParsedDiff, DiffLine } from './interface.js';

export function parseUnifiedDiff(rawDiff: string, targetFile: string = ''): ParsedDiff {
  const lines = rawDiff.split(/\r?\n/);
  const diffLines: DiffLine[] = [];

  let oldLineCounter = 0;
  let newLineCounter = 0;
  let oldPath = targetFile;
  let newPath = targetFile;

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed) continue;

    if (trimmed.startsWith('diff --git') || trimmed.startsWith('index ')) {
      continue;
    }

    if (trimmed.startsWith('--- ')) {
      oldPath = trimmed.replace(/^---\s+(a\/)?/, '');
      continue;
    }

    if (trimmed.startsWith('+++ ')) {
      newPath = trimmed.replace(/^\+\+\+\s+(b\/)?/, '');
      continue;
    }

    if (trimmed.startsWith('@@')) {
      diffLines.push({
        type: 'header',
        text: trimmed,
      });

      const chunkMatch = trimmed.match(/@@\s*-(\d+)(?:,\d+)?\s*\+(\d+)(?:,\d+)?\s*@@/);
      if (chunkMatch) {
        oldLineCounter = parseInt(chunkMatch[1], 10);
        newLineCounter = parseInt(chunkMatch[2], 10);
      }
      continue;
    }

    if (trimmed.startsWith('+')) {
      diffLines.push({
        type: 'add',
        newLine: newLineCounter++,
        text: trimmed.slice(1),
      });
    } else if (trimmed.startsWith('-')) {
      diffLines.push({
        type: 'delete',
        oldLine: oldLineCounter++,
        text: trimmed.slice(1),
      });
    } else {
      diffLines.push({
        type: 'context',
        oldLine: oldLineCounter++,
        newLine: newLineCounter++,
        text: trimmed.startsWith(' ') ? trimmed.slice(1) : trimmed,
      });
    }
  }

  return {
    file: targetFile || newPath,
    oldPath,
    newPath,
    lines: diffLines,
  };
}
