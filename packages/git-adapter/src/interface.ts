export type GitFileStatusCode = 'modified' | 'added' | 'deleted' | 'untracked' | 'renamed';

export interface GitFileStatus {
  path: string;
  status: GitFileStatusCode;
  staged: boolean;
}

export interface GitRepoStatus {
  isRepo: boolean;
  currentBranch: string;
  branches: string[];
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
  commit(dir: string, message: string): Promise<string>;
  getDiff(dir: string, file?: string): Promise<string>;
  getBranches(dir: string): Promise<{ current: string; all: string[] }>;
  createBranch(dir: string, branchName: string): Promise<void>;
  checkoutBranch(dir: string, branchName: string): Promise<void>;
}
