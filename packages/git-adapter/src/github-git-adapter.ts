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
import { GitHubClient, GitHubFileChange, GitHubUser } from './github-client.js';

export interface GitHubFileSystemBridge {
  readFile(filePath: string): Promise<string>;
  writeFile(filePath: string, content: string): Promise<void>;
  exists(filePath: string): Promise<boolean>;
  readDir(dirPath: string): Promise<Array<{ path: string; name: string; isDirectory: boolean; size: number }>>;
  delete(filePath: string): Promise<void>;
}

export interface GitHubGitAdapterOptions {
  fs: GitHubFileSystemBridge;
  client: GitHubClient;
  owner: string;
  repo: string;
  branch?: string;
  user?: GitHubUser | null;
}

interface PendingCommit {
  hash: string;
  shortHash: string;
  author: string;
  email: string;
  date: string;
  message: string;
  changes: GitHubFileChange[];
  targetShas: Map<string, string | null>;
}

const MAX_TRACKED_FILE_BYTES = 25 * 1024 * 1024; // 25 MiB safety cap per GitHub web/content guidelines

export function normalizeRepoRelativePath(p: string): string {
  return p.replace(/\\/g, '/').replace(/^\/+/, '');
}

export function shouldTrackWorkspacePath(relPath: string): boolean {
  const clean = normalizeRepoRelativePath(relPath);
  if (!clean) return false;
  if (
    clean === '.git' ||
    clean.startsWith('.git/') ||
    clean === '.lne/backups' ||
    clean.startsWith('.lne/backups/') ||
    clean === '.lne/index.json' ||
    clean === 'node_modules' ||
    clean.startsWith('node_modules/')
  ) {
    return false;
  }
  return true;
}

/**
 * Computes the standard Git blob SHA-1 hash for a UTF-8 string so local workspace
 * files can be compared against GitHub tree blob SHAs without keeping duplicate copies in RAM.
 */
export async function computeGitBlobSha(content: string): Promise<string> {
  const body = new TextEncoder().encode(content);
  const header = new TextEncoder().encode(`blob ${body.byteLength}\0`);
  const full = new Uint8Array(header.byteLength + body.byteLength);
  full.set(header, 0);
  full.set(body, header.byteLength);
  const digest = await globalThis.crypto.subtle.digest('SHA-1', full);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function buildUnifiedDiff(relPath: string, oldText: string, newText: string): string {
  const oldLines = oldText === '' ? [] : oldText.split('\n');
  const newLines = newText === '' ? [] : newText.split('\n');

  const lines: string[] = [
    `diff --git a/${relPath} b/${relPath}`,
    `--- a/${relPath}`,
    `+++ b/${relPath}`,
    `@@ -1,${oldLines.length} +1,${newLines.length} @@`,
  ];

  let prefix = 0;
  while (prefix < oldLines.length && prefix < newLines.length && oldLines[prefix] === newLines[prefix]) {
    prefix++;
  }

  let suffix = 0;
  while (
    suffix < oldLines.length - prefix &&
    suffix < newLines.length - prefix &&
    oldLines[oldLines.length - 1 - suffix] === newLines[newLines.length - 1 - suffix]
  ) {
    suffix++;
  }

  for (let i = 0; i < prefix; i++) {
    lines.push(`  ${oldLines[i]}`);
  }
  for (let i = prefix; i < oldLines.length - suffix; i++) {
    lines.push(` -${oldLines[i]}`);
  }
  for (let i = prefix; i < newLines.length - suffix; i++) {
    lines.push(` +${newLines[i]}`);
  }
  for (let i = oldLines.length - suffix; i < oldLines.length; i++) {
    lines.push(`  ${oldLines[i]}`);
  }

  return lines.join('\n');
}

/**
 * Git adapter backed by a user's own GitHub repository via the GitHub REST / Git Data API.
 */
export class GitHubGitAdapter implements IGitAdapter {
  private readonly fs: GitHubFileSystemBridge;
  private readonly client: GitHubClient;
  private readonly owner: string;
  private readonly repo: string;
  private currentBranch: string;
  private readonly user: GitHubUser | null;

  private branchesList: string[] = [];
  private remoteBlobShas = new Map<string, string>();
  private committedHeadShas = new Map<string, string>();
  private stagedPaths = new Set<string>();
  private pendingCommits: PendingCommit[] = [];
  private remoteCommits: GitCommit[] = [];
  private lastSyncedHeadSha: string | null = null;
  private behindCount = 0;
  private hasSyncedRemote = false;

  constructor(options: GitHubGitAdapterOptions) {
    this.fs = options.fs;
    this.client = options.client;
    this.owner = options.owner;
    this.repo = options.repo;
    this.currentBranch = options.branch || 'main';
    this.user = options.user ?? null;
  }

  public getRepoFullName(): string {
    return `${this.owner}/${this.repo}`;
  }

  public getCurrentBranchName(): string {
    return this.currentBranch;
  }

  public async syncRemoteMetadata(): Promise<void> {
    const [branches, treeBlobs, commits, headSha] = await Promise.all([
      this.client.listBranches(this.owner, this.repo),
      this.client.getBranchTreeEntries(this.owner, this.repo, this.currentBranch, shouldTrackWorkspacePath),
      this.client.listCommits(this.owner, this.repo, this.currentBranch, 30),
      this.client.getBranchHeadSha(this.owner, this.repo, this.currentBranch),
    ]);

    this.branchesList = branches.length > 0 ? branches : [this.currentBranch];
    if (!this.branchesList.includes(this.currentBranch)) {
      this.branchesList.unshift(this.currentBranch);
    }

    this.remoteBlobShas.clear();
    this.committedHeadShas.clear();
    for (const blob of treeBlobs) {
      const clean = normalizeRepoRelativePath(blob.path);
      this.remoteBlobShas.set(clean, blob.sha);
      this.committedHeadShas.set(clean, blob.sha);
    }

    for (const pending of this.pendingCommits) {
      for (const [p, sha] of pending.targetShas.entries()) {
        if (sha === null) {
          this.committedHeadShas.delete(p);
        } else {
          this.committedHeadShas.set(p, sha);
        }
      }
    }

    this.remoteCommits = commits.map((c) => ({
      hash: c.sha,
      shortHash: c.sha.slice(0, 7),
      author: c.authorName,
      email: c.authorEmail,
      date: c.date,
      message: c.message,
      htmlUrl: c.htmlUrl,
    }));

    this.lastSyncedHeadSha = headSha;
    this.behindCount = 0;
    this.hasSyncedRemote = true;
  }

  private async scanLocalTrackedFiles(): Promise<Map<string, string>> {
    const localFiles = new Map<string, string>();

    const walk = async (dir: string): Promise<void> => {
      const entries = await this.fs.readDir(dir);
      for (const entry of entries) {
        const rel = normalizeRepoRelativePath(entry.path);
        if (!shouldTrackWorkspacePath(rel)) continue;
        if (entry.isDirectory) {
          await walk(entry.path);
        } else if (entry.size <= MAX_TRACKED_FILE_BYTES) {
          localFiles.set(rel, entry.path);
        }
      }
    };

    await walk('/');
    return localFiles;
  }

  private async computeWorkingTreeChanges(): Promise<GitFileStatus[]> {
    if (!this.hasSyncedRemote) {
      await this.syncRemoteMetadata();
    }

    const localFiles = await this.scanLocalTrackedFiles();
    const statuses: GitFileStatus[] = [];

    for (const [relPath, fsPath] of localFiles.entries()) {
      const content = await this.fs.readFile(fsPath);
      const localSha = await computeGitBlobSha(content);
      const headSha = this.committedHeadShas.get(relPath);

      if (!headSha) {
        statuses.push({
          path: relPath,
          status: 'added',
          staged: this.stagedPaths.has(relPath),
        });
      } else if (headSha !== localSha) {
        statuses.push({
          path: relPath,
          status: 'modified',
          staged: this.stagedPaths.has(relPath),
        });
      }
    }

    for (const headPath of this.committedHeadShas.keys()) {
      if (!localFiles.has(headPath)) {
        statuses.push({
          path: headPath,
          status: 'deleted',
          staged: this.stagedPaths.has(headPath),
        });
      }
    }

    const activeSet = new Set(statuses.map((s) => s.path));
    for (const staged of Array.from(this.stagedPaths)) {
      if (!activeSet.has(staged)) {
        this.stagedPaths.delete(staged);
      }
    }

    return statuses.sort((a, b) => a.path.localeCompare(b.path));
  }

  public async isRepository(_dir: string): Promise<boolean> {
    return true;
  }

  public async init(_dir: string): Promise<void> {
    await this.syncRemoteMetadata();
  }

  public async getStatus(_dir: string): Promise<GitRepoStatus> {
    const files = await this.computeWorkingTreeChanges();
    return {
      isRepo: true,
      currentBranch: this.currentBranch,
      branches: this.branchesList.length > 0 ? [...this.branchesList] : [this.currentBranch],
      remotes: await this.getRemotes(_dir),
      files,
      ahead: this.pendingCommits.length,
      behind: this.behindCount,
    };
  }

  public async stageFile(_dir: string, file: string): Promise<void> {
    this.stagedPaths.add(normalizeRepoRelativePath(file));
  }

  public async unstageFile(_dir: string, file: string): Promise<void> {
    this.stagedPaths.delete(normalizeRepoRelativePath(file));
  }

  public async stageAll(_dir: string): Promise<void> {
    const files = await this.computeWorkingTreeChanges();
    for (const f of files) {
      this.stagedPaths.add(f.path);
    }
  }

  public async unstageAll(_dir: string): Promise<void> {
    this.stagedPaths.clear();
  }

  public async discardFile(_dir: string, file: string): Promise<void> {
    if (!this.hasSyncedRemote) {
      await this.syncRemoteMetadata();
    }
    const rel = normalizeRepoRelativePath(file);
    this.stagedPaths.delete(rel);
    const fsPath = `/${rel}`;

    const baseSha = this.remoteBlobShas.get(rel);
    if (baseSha) {
      const baseText = await this.client.getBlobText(this.owner, this.repo, baseSha);
      await this.fs.writeFile(fsPath, baseText);
      this.committedHeadShas.set(rel, baseSha);
    } else if (await this.fs.exists(fsPath)) {
      await this.fs.delete(fsPath);
      this.committedHeadShas.delete(rel);
    }
  }

  public async commit(_dir: string, message: string): Promise<string> {
    const files = await this.computeWorkingTreeChanges();
    const stagedFiles = files.filter((f) => f.staged);
    if (stagedFiles.length === 0) {
      throw new Error('No staged changes to commit.');
    }

    const changes: GitHubFileChange[] = [];
    const targetShas = new Map<string, string | null>();

    for (const f of stagedFiles) {
      const fsPath = `/${f.path}`;
      if (f.status === 'deleted' || !(await this.fs.exists(fsPath))) {
        changes.push({ path: f.path, content: null });
        targetShas.set(f.path, null);
        this.committedHeadShas.delete(f.path);
      } else {
        const content = await this.fs.readFile(fsPath);
        const sha = await computeGitBlobSha(content);
        changes.push({ path: f.path, content });
        targetShas.set(f.path, sha);
        this.committedHeadShas.set(f.path, sha);
      }
      this.stagedPaths.delete(f.path);
    }

    const shortId = Math.random().toString(16).slice(2, 9);
    const fullHash = `pending-${Date.now().toString(16)}-${shortId}`;
    const pending: PendingCommit = {
      hash: fullHash,
      shortHash: shortId,
      author: this.user?.name || this.user?.login || this.owner,
      email: this.user?.email || `${this.owner}@users.noreply.github.com`,
      date: new Date().toISOString(),
      message,
      changes,
      targetShas,
    };

    this.pendingCommits.push(pending);
    return `[${this.currentBranch} ${pending.shortHash}] ${message}`;
  }

  public async getDiff(_dir: string, file?: string): Promise<string> {
    const targetRel = file ? normalizeRepoRelativePath(file) : undefined;
    if (!targetRel) {
      const files = await this.computeWorkingTreeChanges();
      if (files.length === 0) return '';
      const chunks = await Promise.all(files.map((f) => this.getDiff(_dir, f.path)));
      return chunks.filter(Boolean).join('\n');
    }

    if (!this.hasSyncedRemote) {
      await this.syncRemoteMetadata();
    }

    const remoteSha = this.remoteBlobShas.get(targetRel);
    const oldText = remoteSha ? await this.client.getBlobText(this.owner, this.repo, remoteSha) : '';
    const fsPath = `/${targetRel}`;
    const newText = (await this.fs.exists(fsPath)) ? await this.fs.readFile(fsPath) : '';

    return buildUnifiedDiff(targetRel, oldText, newText);
  }

  public async getParsedDiff(_dir: string, file?: string): Promise<ParsedDiff> {
    const rawDiff = await this.getDiff(_dir, file);
    return parseUnifiedDiff(rawDiff, file || '');
  }

  public async getBranches(_dir: string): Promise<{ current: string; all: string[] }> {
    if (!this.hasSyncedRemote) {
      await this.syncRemoteMetadata();
    }
    return {
      current: this.currentBranch,
      all: [...this.branchesList],
    };
  }

  public async createBranch(_dir: string, branchName: string): Promise<void> {
    await this.client.createBranch(this.owner, this.repo, branchName, this.currentBranch);
    if (!this.branchesList.includes(branchName)) {
      this.branchesList.push(branchName);
    }
  }

  public async checkoutBranch(_dir: string, branchName: string): Promise<void> {
    this.currentBranch = branchName;
    if (!this.branchesList.includes(branchName)) {
      this.branchesList.push(branchName);
    }
    this.pendingCommits = [];
    this.stagedPaths.clear();
    this.hasSyncedRemote = false;
    await this.pull(_dir, 'origin', branchName);
  }

  public async deleteBranch(_dir: string, branchName: string): Promise<void> {
    if (branchName === this.currentBranch) {
      throw new Error(`Cannot delete active branch "${branchName}". Switch branches first.`);
    }
    await this.client.deleteBranch(this.owner, this.repo, branchName);
    this.branchesList = this.branchesList.filter((b) => b !== branchName);
  }

  public async getLog(_dir: string, limit = 20): Promise<GitCommit[]> {
    if (!this.hasSyncedRemote) {
      await this.syncRemoteMetadata();
    }
    const pendingAsLog: GitCommit[] = [...this.pendingCommits]
      .reverse()
      .map((p) => ({
        hash: p.hash,
        shortHash: `${p.shortHash} (local)`,
        author: p.author,
        email: p.email,
        date: p.date,
        message: p.message,
        filesChanged: p.changes.map((c) => c.path),
      }));

    return [...pendingAsLog, ...this.remoteCommits].slice(0, limit);
  }

  public async getCommitDetails(_dir: string, sha: string): Promise<GitCommitDetail> {
    const pending = this.pendingCommits.find((p) => p.hash === sha);
    if (pending) {
      return {
        commit: {
          hash: pending.hash,
          shortHash: pending.shortHash,
          author: pending.author,
          email: pending.email,
          date: pending.date,
          message: pending.message,
          filesChanged: pending.changes.map((c) => c.path),
        },
        files: pending.changes.map((c) => ({
          filename: c.path,
          status: c.content === null ? 'removed' : 'modified',
          additions: c.content ? c.content.split('\n').length : 0,
          deletions: 0,
        })),
      };
    }

    const details = await this.client.getCommitDetails(this.owner, this.repo, sha);
    return {
      commit: {
        hash: details.sha,
        shortHash: details.sha.slice(0, 7),
        author: details.authorName,
        email: details.authorEmail,
        date: details.date,
        message: details.message,
        filesChanged: details.files.map((f) => f.filename),
        htmlUrl: details.htmlUrl,
      },
      files: details.files,
    };
  }

  public async rollbackToCommit(
    _dir: string,
    commitSha: string,
    mode: GitRollbackMode = 'revert'
  ): Promise<{ commitSha: string; output: string }> {
    // Allow rolling back a local unpushed pending commit directly
    const pendingIdx = this.pendingCommits.findIndex((p) => p.hash === commitSha);
    if (pendingIdx !== -1) {
      this.pendingCommits = this.pendingCommits.slice(0, pendingIdx);
      this.stagedPaths.clear();
      await this.syncRemoteMetadata();
      const targetFiles = await this.client.getBranchFiles(
        this.owner,
        this.repo,
        this.currentBranch,
        shouldTrackWorkspacePath
      );
      await this.applySnapshotToWorkspace(targetFiles);
      return {
        commitSha,
        output: `Rolled back local pending commits before ${commitSha.slice(0, 7)}.`,
      };
    }

    let resultSha: string;
    if (mode === 'reset') {
      const res = await this.client.resetBranchToCommit(
        this.owner,
        this.repo,
        this.currentBranch,
        commitSha
      );
      resultSha = res.commitSha;
    } else {
      const res = await this.client.restoreCommitSnapshot({
        owner: this.owner,
        repo: this.repo,
        branch: this.currentBranch,
        targetCommitSha: commitSha,
        author: this.user
          ? {
              name: this.user.name || this.user.login,
              email: this.user.email || `${this.user.login}@users.noreply.github.com`,
            }
          : undefined,
      });
      resultSha = res.commitSha;
    }

    this.pendingCommits = [];
    this.stagedPaths.clear();
    await this.syncRemoteMetadata();

    const snapshotFiles = await this.client.getBranchFiles(
      this.owner,
      this.repo,
      this.currentBranch,
      shouldTrackWorkspacePath
    );
    await this.applySnapshotToWorkspace(snapshotFiles);

    return {
      commitSha: resultSha,
      output:
        mode === 'reset'
          ? `Hard-reset ${this.currentBranch} to ${commitSha.slice(0, 7)} and synced workspace.`
          : `Created rollback commit ${resultSha.slice(0, 7)} restoring snapshot ${commitSha.slice(0, 7)}.`,
    };
  }

  private async applySnapshotToWorkspace(remoteFiles: Map<string, string>): Promise<void> {
    const normalizedRemote = new Map<string, string>();
    for (const [p, content] of remoteFiles.entries()) {
      normalizedRemote.set(normalizeRepoRelativePath(p), content);
    }

    const localFiles = await this.scanLocalTrackedFiles();
    for (const [relPath, fsPath] of localFiles.entries()) {
      if (!normalizedRemote.has(relPath)) {
        await this.fs.delete(fsPath);
      }
    }

    for (const [relPath, content] of normalizedRemote.entries()) {
      await this.fs.writeFile(`/${relPath}`, content);
    }
  }

  public async getRemotes(_dir: string): Promise<GitRemote[]> {
    const url = `https://github.com/${this.owner}/${this.repo}.git`;
    return [
      {
        name: 'origin',
        fetchUrl: url,
        pushUrl: url,
      },
    ];
  }

  public async addRemote(_dir: string, _name: string, _url: string): Promise<void> {
    // Target repository is managed directly through GitHubGitAdapter options
  }

  public async fetch(_dir: string): Promise<{ ahead: number; behind: number; output: string }> {
    const [branches, latestHead, commits] = await Promise.all([
      this.client.listBranches(this.owner, this.repo),
      this.client.getBranchHeadSha(this.owner, this.repo, this.currentBranch),
      this.client.listCommits(this.owner, this.repo, this.currentBranch, 30),
    ]);

    if (branches.length > 0) {
      this.branchesList = branches;
    }

    this.remoteCommits = commits.map((c) => ({
      hash: c.sha,
      shortHash: c.sha.slice(0, 7),
      author: c.authorName,
      email: c.authorEmail,
      date: c.date,
      message: c.message,
      htmlUrl: c.htmlUrl,
    }));

    if (this.lastSyncedHeadSha && latestHead && this.lastSyncedHeadSha !== latestHead) {
      const cmp = await this.client.compareCommits(
        this.owner,
        this.repo,
        this.lastSyncedHeadSha,
        this.currentBranch
      );
      this.behindCount = cmp.behindBy > 0 ? cmp.behindBy : cmp.aheadBy;
    } else {
      this.behindCount = 0;
    }

    return {
      ahead: this.pendingCommits.length,
      behind: this.behindCount,
      output:
        this.behindCount > 0
          ? `Fetched ${this.owner}/${this.repo}: ${this.behindCount} incoming commit(s) on ${this.currentBranch}.`
          : `Fetched ${this.owner}/${this.repo}: ${this.currentBranch} is up-to-date.`,
    };
  }

  public async push(
    _dir: string,
    _remote?: string,
    branch?: string,
    force = false
  ): Promise<{ success: boolean; output: string }> {
    const targetBranch = branch || this.currentBranch;
    if (this.pendingCommits.length === 0) {
      return {
        success: true,
        output: `Everything up-to-date on ${this.owner}/${this.repo} (${targetBranch})`,
      };
    }

    let lastSha = '';
    const pushedCount = this.pendingCommits.length;

    while (this.pendingCommits.length > 0) {
      const nextCommit = this.pendingCommits[0];
      const res = await this.client.commitAndPushTree({
        owner: this.owner,
        repo: this.repo,
        branch: targetBranch,
        message: nextCommit.message,
        changes: nextCommit.changes,
        force,
        author: {
          name: nextCommit.author,
          email: nextCommit.email,
        },
      });
      lastSha = res.commitSha;
      this.pendingCommits.shift();
    }

    await this.syncRemoteMetadata();
    return {
      success: true,
      output: `Pushed ${pushedCount} commit(s) to https://github.com/${this.owner}/${this.repo} (${targetBranch} @ ${lastSha.slice(0, 7)})`,
    };
  }

  public async pull(_dir: string, _remote?: string, branch?: string): Promise<GitPullResult> {
    const targetBranch = branch || this.currentBranch;
    const localFiles = await this.scanLocalTrackedFiles();
    const dirtyLocalPaths = new Set<string>();

    for (const [relPath, fsPath] of localFiles.entries()) {
      const content = await this.fs.readFile(fsPath);
      const localSha = await computeGitBlobSha(content);
      const baseSha = this.remoteBlobShas.get(relPath);
      if (baseSha && baseSha !== localSha) {
        dirtyLocalPaths.add(relPath);
      }
    }

    const remoteEntries = await this.client.getBranchTreeEntries(
      this.owner,
      this.repo,
      targetBranch,
      shouldTrackWorkspacePath
    );
    const remoteEntryMap = new Map(remoteEntries.map((e) => [normalizeRepoRelativePath(e.path), e.sha]));
    const remoteFiles = await this.client.getBranchFiles(
      this.owner,
      this.repo,
      targetBranch,
      shouldTrackWorkspacePath
    );

    const conflicts: string[] = [];
    let updatedCount = 0;
    let deletedCount = 0;

    for (const [rawPath, content] of remoteFiles.entries()) {
      const relPath = normalizeRepoRelativePath(rawPath);
      const fsPath = `/${relPath}`;
      const newRemoteSha = remoteEntryMap.get(relPath);
      const prevRemoteSha = this.remoteBlobShas.get(relPath);

      if (dirtyLocalPaths.has(relPath) && prevRemoteSha !== newRemoteSha) {
        conflicts.push(relPath);
        continue;
      }

      const currentLocal = (await this.fs.exists(fsPath)) ? await this.fs.readFile(fsPath) : null;
      if (currentLocal !== content) {
        await this.fs.writeFile(fsPath, content);
        updatedCount++;
      }
    }

    // Delete local files that were previously tracked on remote and deleted upstream (unless modified locally)
    for (const prevPath of this.remoteBlobShas.keys()) {
      if (!remoteEntryMap.has(prevPath)) {
        if (dirtyLocalPaths.has(prevPath)) {
          conflicts.push(prevPath);
        } else if (await this.fs.exists(`/${prevPath}`)) {
          await this.fs.delete(`/${prevPath}`);
          deletedCount++;
        }
      }
    }

    await this.syncRemoteMetadata();
    const conflictNote =
      conflicts.length > 0 ? ` (${conflicts.length} conflict(s) kept locally: ${conflicts.join(', ')})` : '';

    return {
      success: conflicts.length === 0,
      conflicts,
      updatedCount,
      deletedCount,
      output: `Pulled ${updatedCount} updated, ${deletedCount} deleted file(s) from ${this.owner}/${this.repo} (${targetBranch})${conflictNote}`,
    };
  }

  public async listPullRequests(
    _dir: string,
    state: 'open' | 'closed' | 'all' = 'open'
  ): Promise<GitPullRequest[]> {
    return this.client.listPullRequests(this.owner, this.repo, state);
  }

  public async createPullRequest(
    _dir: string,
    options: { title: string; head: string; base: string; body?: string }
  ): Promise<GitPullRequest> {
    return this.client.createPullRequest(this.owner, this.repo, options);
  }

  public async mergePullRequest(
    _dir: string,
    prNumber: number,
    method: 'merge' | 'squash' | 'rebase' = 'merge'
  ): Promise<{ merged: boolean; message: string }> {
    const res = await this.client.mergePullRequest(this.owner, this.repo, prNumber, method);
    await this.syncRemoteMetadata();
    return res;
  }

  public async listTags(_dir: string): Promise<GitTag[]> {
    return this.client.listTags(this.owner, this.repo);
  }

  public async createTagOrRelease(
    _dir: string,
    options: { tagName: string; name?: string; body?: string; createRelease?: boolean }
  ): Promise<GitTag> {
    return this.client.createTagOrRelease(this.owner, this.repo, {
      tagName: options.tagName,
      targetCommitish: this.currentBranch,
      name: options.name,
      body: options.body,
      createRelease: options.createRelease,
    });
  }
}
