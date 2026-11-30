export type GitFileStatusCode = 'modified' | 'added' | 'deleted' | 'untracked' | 'renamed';

export type GitRollbackMode = 'revert' | 'reset';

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
  htmlUrl?: string;
}

export interface GitCommitFileDiff {
  filename: string;
  status: string;
  additions: number;
  deletions: number;
  patch?: string;
}

export interface GitCommitDetail {
  commit: GitCommit;
  files: GitCommitFileDiff[];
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

export interface GitPullResult {
  success: boolean;
  output: string;
  conflicts?: string[];
  updatedCount?: number;
  deletedCount?: number;
}

export interface GitPullRequest {
  number: number;
  title: string;
  state: 'open' | 'closed';
  merged: boolean;
  headBranch: string;
  baseBranch: string;
  author: string;
  createdAt: string;
  htmlUrl?: string;
  body?: string;
}

export interface GitTag {
  name: string;
  sha: string;
  message?: string;
  htmlUrl?: string;
}

export interface IGitAdapter {
  isRepository(dir: string): Promise<boolean>;
  init(dir: string): Promise<void>;
  getStatus(dir: string): Promise<GitRepoStatus>;
  stageFile(dir: string, file: string): Promise<void>;
  unstageFile(dir: string, file: string): Promise<void>;
  stageAll(dir: string): Promise<void>;
  unstageAll(dir: string): Promise<void>;
  discardFile?(dir: string, file: string): Promise<void>;
  commit(dir: string, message: string): Promise<string>;
  getDiff(dir: string, file?: string): Promise<string>;
  getParsedDiff(dir: string, file?: string): Promise<ParsedDiff>;
  getBranches(dir: string): Promise<{ current: string; all: string[] }>;
  createBranch(dir: string, branchName: string): Promise<void>;
  checkoutBranch(dir: string, branchName: string): Promise<void>;
  deleteBranch?(dir: string, branchName: string): Promise<void>;
  getLog(dir: string, limit?: number): Promise<GitCommit[]>;
  getCommitDetails?(dir: string, sha: string): Promise<GitCommitDetail>;
  rollbackToCommit?(
    dir: string,
    commitSha: string,
    mode?: GitRollbackMode
  ): Promise<{ commitSha: string; output: string }>;
  getRemotes(dir: string): Promise<GitRemote[]>;
  addRemote(dir: string, name: string, url: string): Promise<void>;
  fetch?(dir: string): Promise<{ ahead: number; behind: number; output: string }>;
  push(dir: string, remote?: string, branch?: string, force?: boolean): Promise<{ success: boolean; output: string }>;
  pull(dir: string, remote?: string, branch?: string): Promise<GitPullResult>;
  listPullRequests?(dir: string, state?: 'open' | 'closed' | 'all'): Promise<GitPullRequest[]>;
  createPullRequest?(
    dir: string,
    options: { title: string; head: string; base: string; body?: string }
  ): Promise<GitPullRequest>;
  mergePullRequest?(
    dir: string,
    prNumber: number,
    method?: 'merge' | 'squash' | 'rebase'
  ): Promise<{ merged: boolean; message: string }>;
  listTags?(dir: string): Promise<GitTag[]>;
  createTagOrRelease?(
    dir: string,
    options: { tagName: string; name?: string; body?: string; createRelease?: boolean }
  ): Promise<GitTag>;
}
