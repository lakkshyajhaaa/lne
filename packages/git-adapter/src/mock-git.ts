import { IGitAdapter, GitRepoStatus, GitFileStatus } from './interface.js';

export class MockGitAdapter implements IGitAdapter {
  private repoInitialized = true;
  private currentBranch = 'main';
  private branchesList = ['main', 'feature/latex-math'];
  private files: GitFileStatus[] = [
    { path: 'Computer Science/Operating Systems.md', status: 'modified', staged: false },
    { path: 'Mathematics/Linear Algebra.md', status: 'added', staged: true },
    { path: 'draft.md', status: 'untracked', staged: false },
  ];

  public async isRepository(_dir: string): Promise<boolean> {
    return this.repoInitialized;
  }

  public async init(_dir: string): Promise<void> {
    this.repoInitialized = true;
  }

  public async getStatus(_dir: string): Promise<GitRepoStatus> {
    return {
      isRepo: this.repoInitialized,
      currentBranch: this.currentBranch,
      branches: [...this.branchesList],
      files: [...this.files],
      ahead: 1,
      behind: 0,
    };
  }

  public async stageFile(_dir: string, file: string): Promise<void> {
    const item = this.files.find((f) => f.path === file);
    if (item) {
      item.staged = true;
    } else {
      this.files.push({ path: file, status: 'added', staged: true });
    }
  }

  public async unstageFile(_dir: string, file: string): Promise<void> {
    const item = this.files.find((f) => f.path === file);
    if (item) {
      item.staged = false;
    }
  }

  public async commit(_dir: string, message: string): Promise<string> {
    const stagedCount = this.files.filter((f) => f.staged).length;
    if (stagedCount === 0) {
      throw new Error('No staged changes to commit');
    }
    this.files = this.files.filter((f) => !f.staged);
    const hash = Math.random().toString(16).slice(2, 9);
    return `[${this.currentBranch} ${hash}] ${message}`;
  }

  public async getDiff(_dir: string, file?: string): Promise<string> {
    const target = file || 'Computer Science/Operating Systems.md';
    return `diff --git a/${target} b/${target}
--- a/${target}
+++ b/${target}
@@ -12,4 +12,6 @@
 ## Deadlock Conditions
 1. Mutual Exclusion
 2. Hold and Wait
+3. No Preemption
+4. Circular Wait
`;
  }

  public async getBranches(_dir: string): Promise<{ current: string; all: string[] }> {
    return {
      current: this.currentBranch,
      all: [...this.branchesList],
    };
  }

  public async createBranch(_dir: string, branchName: string): Promise<void> {
    if (!this.branchesList.includes(branchName)) {
      this.branchesList.push(branchName);
    }
  }

  public async checkoutBranch(_dir: string, branchName: string): Promise<void> {
    if (!this.branchesList.includes(branchName)) {
      this.branchesList.push(branchName);
    }
    this.currentBranch = branchName;
  }
}
