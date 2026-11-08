import { IFilesystemAdapter } from '@lne/fs-adapter';

export type ConflictResolutionChoice = 'keep_memory' | 'accept_disk' | 'save_both';

export interface ConflictInfo {
  filePath: string;
  memoryContent: string;
  diskContent: string;
  timestamp: number;
}

export class ConflictResolver {
  public static detectConflict(
    filePath: string,
    memoryContent: string,
    diskContent: string,
    isDirty: boolean
  ): ConflictInfo | null {
    if (memoryContent === diskContent) {
      return null;
    }

    if (!isDirty) {
      // Clean buffer can be safely auto-reloaded from disk
      return null;
    }

    // In-memory buffer is dirty AND disk content has diverged
    return {
      filePath,
      memoryContent,
      diskContent,
      timestamp: Date.now(),
    };
  }

  public static async resolveConflict(
    conflict: ConflictInfo,
    choice: ConflictResolutionChoice,
    fs: IFilesystemAdapter
  ): Promise<{ resolvedContent: string; createdCopyPath?: string }> {
    const { filePath, memoryContent, diskContent } = conflict;

    if (choice === 'keep_memory') {
      await fs.writeFile(filePath, memoryContent);
      return { resolvedContent: memoryContent };
    }

    if (choice === 'accept_disk') {
      return { resolvedContent: diskContent };
    }

    if (choice === 'save_both') {
      const now = new Date();
      const dateStr = now.toISOString().replace(/[:.]/g, '-').slice(0, 19);
      const copyPath = filePath.replace(/\.(md|markdown)$/i, `.conflict-${dateStr}.md`);

      // Write user unsaved buffer to conflict copy file
      await fs.writeFile(copyPath, memoryContent);
      // Keep disk content in original file
      return {
        resolvedContent: diskContent,
        createdCopyPath: copyPath,
      };
    }

    throw new Error(`Unknown conflict resolution choice: ${choice}`);
  }
}
