import {
  IGitAdapter,
  GitRepoStatus,
  GitFileStatus,
  GitCommit,
  GitCommitDetail,
  GitRemote,
  ParsedDiff,
  GitRollbackMode,
  GitPullResult,
  GitPullRequest,
  GitTag,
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

  private pullRequests: GitPullRequest[] = [
    {
      number: 1,
      title: 'feat(math): add information entropy derivations',
      state: 'open',
      merged: false,
      headBranch: 'feature/latex-math',
      baseBranch: 'main',
      author: 'lne-demo',
      createdAt: new Date(Date.now() - 3600000 * 12).toISOString(),
      body: 'Adds Shannon entropy proofs and KaTeX blocks.',
    },
  ];

  private tags: GitTag[] = [
    {
      name: 'v0.1.0',
      sha: '7d2fdf3e1a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d',
      message: 'Initial workspace snapshot',
    },
  ];

  private aheadCount = 1;
  private behindCount = 0;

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
      ahead: this.aheadCount,
      behind: this.behindCount,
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

  public async discardFile(_dir: string, file: string): Promise<void> {
    this.files = this.files.filter((f) => f.path !== file);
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
    this.aheadCount++;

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

  public async deleteBranch(_dir: string, branchName: string): Promise<void> {
    if (branchName === this.currentBranch) {
      throw new Error(`Cannot delete active branch "${branchName}".`);
    }
    this.branchesList = this.branchesList.filter((b) => b !== branchName);
  }

  public async getLog(_dir: string, limit: number = 20): Promise<GitCommit[]> {
    return this.commitHistory.slice(0, limit);
  }

  public async getCommitDetails(_dir: string, sha: string): Promise<GitCommitDetail> {
    const found = this.commitHistory.find((c) => c.hash === sha || c.shortHash === sha) || this.commitHistory[0];
    return {
      commit: found,
      files: (found.filesChanged || []).map((f) => ({
        filename: f,
        status: 'modified',
        additions: 4,
        deletions: 1,
      })),
    };
  }

  public async rollbackToCommit(
    _dir: string,
    commitSha: string,
    mode: GitRollbackMode = 'revert'
  ): Promise<{ commitSha: string; output: string }> {
    const idx = this.commitHistory.findIndex((c) => c.hash === commitSha || c.shortHash === commitSha);
    if (idx === -1) {
      throw new Error(`Commit not found: ${commitSha}`);
    }

    if (mode === 'reset') {
      this.commitHistory = this.commitHistory.slice(idx);
      this.files = [];
      return {
        commitSha,
        output: `Reset ${this.currentBranch} to ${commitSha.slice(0, 7)} (demo mode).`,
      };
    }

    const fullHash = Array.from({ length: 40 }, () => Math.floor(Math.random() * 16).toString(16)).join('');
    this.commitHistory.unshift({
      hash: fullHash,
      shortHash: fullHash.slice(0, 7),
      author: 'ln(e) Developer',
      email: 'dev@lne.org',
      date: new Date().toISOString(),
      message: `revert: rollback workspace to ${commitSha.slice(0, 7)}`,
      filesChanged: this.commitHistory[idx].filesChanged,
    });
    this.aheadCount++;

    return {
      commitSha: fullHash,
      output: `Created rollback commit ${fullHash.slice(0, 7)} restoring ${commitSha.slice(0, 7)}.`,
    };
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

  public async fetch(_dir: string): Promise<{ ahead: number; behind: number; output: string }> {
    return {
      ahead: this.aheadCount,
      behind: this.behindCount,
      output: `Fetched origin (${this.currentBranch}): ${this.behindCount} incoming commit(s).`,
    };
  }

  public async push(
    _dir: string,
    remote: string = 'origin',
    branch: string = this.currentBranch,
    force = false
  ): Promise<{ success: boolean; output: string }> {
    this.aheadCount = 0;
    return {
      success: true,
      output: `${force ? 'Force-pushed' : 'Pushed'} ${remote}/${branch}.`,
    };
  }

  public async pull(_dir: string, remote: string = 'origin', branch: string = this.currentBranch): Promise<GitPullResult> {
    this.behindCount = 0;
    return {
      success: true,
      updatedCount: 0,
      deletedCount: 0,
      output: `Already up to date with ${remote}/${branch}.`,
    };
  }

  public async listPullRequests(_dir: string, state: 'open' | 'closed' | 'all' = 'open'): Promise<GitPullRequest[]> {
    if (state === 'all') return [...this.pullRequests];
    return this.pullRequests.filter((p) => p.state === state);
  }

  public async createPullRequest(
    _dir: string,
    options: { title: string; head: string; base: string; body?: string }
  ): Promise<GitPullRequest> {
    const nextNum = this.pullRequests.reduce((max, p) => Math.max(max, p.number), 0) + 1;
    const pr: GitPullRequest = {
      number: nextNum,
      title: options.title,
      state: 'open',
      merged: false,
      headBranch: options.head,
      baseBranch: options.base,
      author: 'lne-demo',
      createdAt: new Date().toISOString(),
      body: options.body,
    };
    this.pullRequests.unshift(pr);
    return pr;
  }

  public async mergePullRequest(
    _dir: string,
    prNumber: number,
    method: 'merge' | 'squash' | 'rebase' = 'merge'
  ): Promise<{ merged: boolean; message: string }> {
    const pr = this.pullRequests.find((p) => p.number === prNumber);
    if (!pr) throw new Error(`Pull request #${prNumber} not found.`);
    pr.state = 'closed';
    pr.merged = true;
    return {
      merged: true,
      message: `Merged PR #${prNumber} via ${method}.`,
    };
  }

  public async listTags(_dir: string): Promise<GitTag[]> {
    return [...this.tags];
  }

  public async createTagOrRelease(
    _dir: string,
    options: { tagName: string; name?: string; body?: string }
  ): Promise<GitTag> {
    const tag: GitTag = {
      name: options.tagName,
      sha: this.commitHistory[0]?.hash || '0000000',
      message: options.name || options.body,
    };
    this.tags.unshift(tag);
    return tag;
  }
}
