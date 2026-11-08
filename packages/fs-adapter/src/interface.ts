import { FileNode } from '@lne/core';

export interface FileStat {
  path: string;
  name: string;
  isDirectory: boolean;
  size: number;
  updatedAt: number;
}

export type FileChangeAction = 'create' | 'update' | 'delete' | 'rename';

export interface FileChangeEvent {
  action: FileChangeAction;
  path: string;
  oldPath?: string;
}

export interface IFilesystemAdapter {
  readFile(filePath: string): Promise<string>;
  writeFile(filePath: string, content: string): Promise<void>;
  exists(filePath: string): Promise<boolean>;
  stat(filePath: string): Promise<FileStat>;
  readDir(dirPath: string): Promise<FileStat[]>;
  mkdir(dirPath: string): Promise<void>;
  rename(oldPath: string, newPath: string): Promise<void>;
  delete(filePath: string): Promise<void>;
  buildFileTree(dirPath: string): Promise<FileNode[]>;
  watch(callback: (event: FileChangeEvent) => void): () => void;
}
