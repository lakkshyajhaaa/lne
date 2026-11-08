import {
  IGitAdapter,
  GitRepoStatus,
  GitFileStatus,
  GitCommit,
  GitRemote,
  ParsedDiff,
} from './interface.js';
import { parseUnifiedDiff } from './diff-parser.js';

export class MockGitAdapter implements IGitAdapter {
  private repoInitialized = true;
  private currentBranch = 'main';
  private branchesList = ['main', 'feature/latex-math', 'feature/knowledge-graph'];
  private remotesList: GitRemote[] = [
    {
      name: 'origin',
      fetchUrl: 'https://github.com/lne-workspace/notes.git',
      pushUrl: 'https://github.com/lne-workspace/notes.git',
    },
  ];

  private commitHistory: GitCommit[] = [
    {
      hash: '3d28ba6a1c89f41b2c4d9e0f1a2b3c4d5e6f7a8b',
      shortHash: '3d28ba6',
      author: 'ln(e) Architect',
      email: 'dev@lne.org',
      date: new Date(Date.now() - 86400000 * 3).toISOString(),
      message: 'docs: complete software architecture and ADRs',
      filesChanged: ['docs/ARCHITECTURE.md', 'README.md'],
    },
    {
      hash: '19adc3bf2e4d5c6b7a8091f2e3d4c5b6a708192a',
      shortHash: '19adc3b',
      author: 'ln(e) Architect',
      email: 'dev@lne.org',
      date: new Date(Date.now() - 86400000 * 2).toISOString(),
      message: 'feat: implement core subsystems with unit test suite',
      filesChanged: ['packages/core', 'packages/parser', 'packages/renderer'],
    },
    {
      hash: '7d2fdf3e1a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d',
      shortHash: '7d2fdf3',
      author: 'ln(e) Architect',
      email: 'dev@lne.org',
      date: new Date(Date.now() - 86400000 * 1).toISOString(),
      message: 'feat: complete Phase 1 MVP implementation and end-to-end integration',
      filesChanged: ['apps/desktop/src', 'package.json'],
    },
  ];

  private files: GitFileStatus[] = [
    { path: 'Computer Science/Operating Systems.md', status: 'modified', staged: false },
    { path: 'Mathematics/Information Theory & Entropy.md', status: 'modified', staged: true },
    { path: 'Distributed Systems/Consensus Protocols.md', status: 'added', staged: true },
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
      remotes: [...this.remotesList],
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

  public async stageAll(_dir: string): Promise<void> {
    for (const f of this.files) {
      f.staged = true;
    }
  }

  public async unstageAll(_dir: string): Promise<void> {
    for (const f of this.files) {
      f.staged = false;
    }
  }

  public async commit(_dir: string, message: string): Promise<string> {
    const stagedFiles = this.files.filter((f) => f.staged);
    if (stagedFiles.length === 0) {
      throw new Error('No staged changes to commit. Use stageFile first.');
    }

    const fullHash = Array.from({ length: 40 }, () => Math.floor(Math.random() * 16).toString(16)).join('');
    const shortHash = fullHash.slice(0, 7);

    const newCommit: GitCommit = {
      hash: fullHash,
      shortHash,
      author: 'ln(e) Developer',
      email: 'dev@lne.org',
      date: new Date().toISOString(),
      message,
      filesChanged: stagedFiles.map((f) => f.path),
    };

    this.commitHistory.unshift(newCommit);
    this.files = this.files.filter((f) => !f.staged);

    return `[${this.currentBranch} ${shortHash}] ${message}`;
  }

  public async getDiff(_dir: string, file?: string): Promise<string> {
    const target = file || 'Computer Science/Operating Systems.md';
    return `diff --git a/${target} b/${target}
--- a/${target}
+++ b/${target}
@@ -10,4 +10,6 @@
 ## Deadlock Conditions
  1. Mutual Exclusion
  2. Hold and Wait
+ 3. No Preemption
+ 4. Circular Wait
`;
  }

  public async getParsedDiff(_dir: string, file?: string): Promise<ParsedDiff> {
    const raw = await this.getDiff(_dir, file);
    return parseUnifiedDiff(raw, file || 'file.md');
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

  public async getLog(_dir: string, limit: number = 20): Promise<GitCommit[]> {
    return this.commitHistory.slice(0, limit);
  }

  public async getRemotes(_dir: string): Promise<GitRemote[]> {
    return [...this.remotesList];
  }

  public async addRemote(_dir: string, name: string, url: string): Promise<void> {
    this.remotesList.push({
      name,
      fetchUrl: url,
      pushUrl: url,
    });
  }

  public async push(_dir: string, remote: string = 'origin', branch: string = this.currentBranch): Promise<{ success: boolean; output: string }> {
    return {
      success: true,
      output: `Everything up-to-date with ${remote}/${branch}.`,
    };
  }

  public async pull(_dir: string, remote: string = 'origin', branch: string = this.currentBranch): Promise<{ success: boolean; output: string }> {
    return {
      success: true,
      output: `Already up to date with ${remote}/${branch}.`,
    };
  }
}
