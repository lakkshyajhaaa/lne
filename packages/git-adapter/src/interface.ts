export type GitFileStatusCode = 'modified' | 'added' | 'deleted' | 'untracked' | 'renamed';

export interface GitFileStatus {
  path: string;
  status: GitFileStatusCode;
  staged: boolean;
}

export interface GitCommit {
  hash: string;
  shortHash: string;
  author: string;
  email: string;
  date: string;
  message: string;
  filesChanged?: string[];
}

export interface GitRemote {
  name: string;
  fetchUrl: string;
  pushUrl: string;
}

export interface DiffLine {
  type: 'add' | 'delete' | 'context' | 'header';
  oldLine?: number;
  newLine?: number;
  text: string;
}

export interface ParsedDiff {
  file: string;
  oldPath: string;
  newPath: string;
  lines: DiffLine[];
}

export interface GitRepoStatus {
  isRepo: boolean;
  currentBranch: string;
  branches: string[];
  remotes: GitRemote[];
  files: GitFileStatus[];
  ahead: number;
  behind: number;
}

export interface IGitAdapter {
  isRepository(dir: string): Promise<boolean>;
  init(dir: string): Promise<void>;
  getStatus(dir: string): Promise<GitRepoStatus>;
  stageFile(dir: string, file: string): Promise<void>;
  unstageFile(dir: string, file: string): Promise<void>;
  stageAll(dir: string): Promise<void>;
  unstageAll(dir: string): Promise<void>;
  commit(dir: string, message: string): Promise<string>;
  getDiff(dir: string, file?: string): Promise<string>;
  getParsedDiff(dir: string, file?: string): Promise<ParsedDiff>;
  getBranches(dir: string): Promise<{ current: string; all: string[] }>;
  createBranch(dir: string, branchName: string): Promise<void>;
  checkoutBranch(dir: string, branchName: string): Promise<void>;
  getLog(dir: string, limit?: number): Promise<GitCommit[]>;
  getRemotes(dir: string): Promise<GitRemote[]>;
  addRemote(dir: string, name: string, url: string): Promise<void>;
  push(dir: string, remote?: string, branch?: string): Promise<{ success: boolean; output: string }>;
  pull(dir: string, remote?: string, branch?: string): Promise<{ success: boolean; output: string }>;
}
