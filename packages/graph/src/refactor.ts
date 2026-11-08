import { IFilesystemAdapter } from '@lne/fs-adapter';

export interface LinkReplacement {
  line: number;
  oldRaw: string;
  newRaw: string;
  oldLineText: string;
  newLineText: string;
}

export interface FileRefactorPreview {
  filePath: string;
  replacements: LinkReplacement[];
}

export interface RefactorPreview {
  oldTitle: string;
  newTitle: string;
  affectedFiles: FileRefactorPreview[];
  totalOccurrences: number;
}

export interface RefactorSnapshot {
  timestamp: number;
  files: { path: string; previousContent: string }[];
}

/**
 * Generates replacement wikilink preserving anchors and aliases:
 * [[OldTitle]] -> [[NewTitle]]
 * [[OldTitle|Alias]] -> [[NewTitle|Alias]]
 * [[OldTitle#Anchor]] -> [[NewTitle#Anchor]]
 * [[OldTitle#Anchor|Alias]] -> [[NewTitle#Anchor|Alias]]
 */
export function replaceWikilinkTarget(rawLink: string, oldTarget: string, newTarget: string): string {
  const regex = new RegExp(`^\\[\\[${escapeRegex(oldTarget)}(#[^\\]|]+)?(\\|[^\\]]+)?\\]\\]$`, 'i');
  const match = rawLink.match(regex);
  if (!match) return rawLink;

  const anchor = match[1] || '';
  const alias = match[2] || '';
  return `[[${newTarget}${anchor}${alias}]]`;
}

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export async function applyRefactor(
  preview: RefactorPreview,
  fs: IFilesystemAdapter
): Promise<RefactorSnapshot> {
  const snapshot: RefactorSnapshot = {
    timestamp: Date.now(),
    files: [],
  };

  for (const fileChange of preview.affectedFiles) {
    const originalContent = await fs.readFile(fileChange.filePath);
    snapshot.files.push({
      path: fileChange.filePath,
      previousContent: originalContent,
    });

    const lines = originalContent.split(/\r?\n/);
    for (const rep of fileChange.replacements) {
      if (lines[rep.line - 1]) {
        lines[rep.line - 1] = lines[rep.line - 1].replace(rep.oldRaw, rep.newRaw);
      }
    }

    await fs.writeFile(fileChange.filePath, lines.join('\n'));
  }

  return snapshot;
}

export async function rollbackRefactor(
  snapshot: RefactorSnapshot,
  fs: IFilesystemAdapter
): Promise<void> {
  for (const file of snapshot.files) {
    await fs.writeFile(file.path, file.previousContent);
  }
}
