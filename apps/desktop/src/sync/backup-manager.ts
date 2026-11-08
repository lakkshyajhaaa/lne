import { IFilesystemAdapter } from '@lne/fs-adapter';

export interface BackupFileEntry {
  path: string;
  content: string;
}

export interface WorkspaceBackupSnapshot {
  id: string;
  filePath: string;
  timestamp: string;
  noteCount: number;
  files: BackupFileEntry[];
}

export interface BackupMetadata {
  id: string;
  filePath: string;
  timestamp: string;
  noteCount: number;
}

export class BackupManager {
  public static async createBackup(fs: IFilesystemAdapter): Promise<WorkspaceBackupSnapshot> {
    const backupDir = '/.lne/backups';
    if (!(await fs.exists(backupDir))) {
      await fs.mkdir(backupDir);
    }

    const files: BackupFileEntry[] = [];

    async function scan(dir: string) {
      const items = await fs.readDir(dir);
      for (const item of items) {
        if (item.name.startsWith('.') && item.path !== '/.lne/workspace.json') continue;
        if (item.isDirectory) {
          await scan(item.path);
        } else if (item.path.endsWith('.md') || item.path.endsWith('.markdown') || item.path.endsWith('.json')) {
          const content = await fs.readFile(item.path);
          files.push({
            path: item.path,
            content,
          });
        }
      }
    }

    await scan('/');

    const now = new Date();
    const id = `backup-${now.toISOString().replace(/[:.]/g, '-').slice(0, 19)}`;
    const backupFilePath = `${backupDir}/${id}.json`;
    const snapshot: WorkspaceBackupSnapshot = {
      id,
      filePath: backupFilePath,
      timestamp: now.toISOString(),
      noteCount: files.length,
      files,
    };

    await fs.writeFile(backupFilePath, JSON.stringify(snapshot, null, 2));

    return snapshot;
  }

  public static async listBackups(fs: IFilesystemAdapter): Promise<BackupMetadata[]> {
    const backupDir = '/.lne/backups';
    if (!(await fs.exists(backupDir))) {
      return [];
    }

    const items = await fs.readDir(backupDir);
    const backups: BackupMetadata[] = [];

    for (const item of items) {
      if (item.name.endsWith('.json')) {
        try {
          const content = await fs.readFile(item.path);
          const data = JSON.parse(content);
          backups.push({
            id: data.id || item.name.replace('.json', ''),
            filePath: item.path,
            timestamp: data.timestamp || new Date().toISOString(),
            noteCount: data.noteCount || data.files?.length || 0,
          });
        } catch {
          // ignore corrupt backup
        }
      }
    }

    backups.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    return backups;
  }

  public static async restoreBackup(
    fs: IFilesystemAdapter,
    backupFilePath: string
  ): Promise<{ restoredCount: number }> {
    const content = await fs.readFile(backupFilePath);
    const snapshot: WorkspaceBackupSnapshot = JSON.parse(content);

    let count = 0;
    for (const file of snapshot.files) {
      await fs.writeFile(file.path, file.content);
      count++;
    }

    return { restoredCount: count };
  }
}
