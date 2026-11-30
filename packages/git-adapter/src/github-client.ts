export interface GitHubUser {
  login: string;
  name: string | null;
  email: string | null;
  avatarUrl: string;
  htmlUrl: string;
}

export interface GitHubRepo {
  id: number;
  name: string;
  fullName: string;
  private: boolean;
  defaultBranch: string;
  htmlUrl: string;
  cloneUrl: string;
  ownerLogin: string;
}

export interface GitHubOAuthAuthorizeOptions {
  clientId: string;
  redirectUri: string;
  state: string;
  scope?: string;
}

export interface GitHubFileChange {
  path: string;
  /** File content to write, or null to delete the path from the tree. */
  content: string | null;
}

export interface GitHubCommitSummary {
  sha: string;
  message: string;
  authorName: string;
  authorEmail: string;
  date: string;
  htmlUrl?: string;
}

export interface GitHubRepoTarget {
  owner: string;
  repo: string;
  branch: string;
}

export interface GitHubTreeBlob {
  path: string;
  sha: string;
  size?: number;
}

export interface GitHubCommitDetails {
  sha: string;
  message: string;
  authorName: string;
  authorEmail: string;
  date: string;
  htmlUrl?: string;
  treeSha: string;
  files: Array<{
    filename: string;
    status: string;
    additions: number;
    deletions: number;
    patch?: string;
  }>;
}

export interface GitHubPullRequestItem {
  number: number;
  title: string;
  state: 'open' | 'closed';
  merged: boolean;
  headBranch: string;
  baseBranch: string;
  author: string;
  createdAt: string;
  htmlUrl: string;
  body?: string;
}

export interface GitHubTagItem {
  name: string;
  sha: string;
  htmlUrl?: string;
}

export interface GitHubClientOptions {
  token: string;
  baseUrl?: string;
  fetchFn?: typeof fetch;
}

export class GitHubApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly body?: unknown
  ) {
    super(message);
    this.name = 'GitHubApiError';
  }
}

function encodeUtf8Base64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function decodeUtf8Base64(base64: string): string {
  const cleaned = base64.replace(/\s+/g, '');
  const binary = atob(cleaned);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

function encodePathSegments(filePath: string): string {
  return filePath
    .split('/')
    .filter(Boolean)
    .map((segment) => encodeURIComponent(segment))
    .join('/');
}

/**
 * Lightweight browser & Node compatible client for GitHub REST and Git Data APIs.
 * Communicates directly with api.github.com (CORS-enabled) with zero server-side file storage.
 */
export class GitHubClient {
  private readonly token: string;
  private readonly baseUrl: string;
  private readonly fetchFn: typeof fetch;

  constructor(options: GitHubClientOptions) {
    this.token = options.token.trim();
    this.baseUrl = (options.baseUrl || 'https://api.github.com').replace(/\/$/, '');
    this.fetchFn = options.fetchFn || ((...args) => globalThis.fetch(...args));
  }

  public static buildOAuthAuthorizeUrl(options: GitHubOAuthAuthorizeOptions): string {
    const params = new URLSearchParams({
      client_id: options.clientId,
      redirect_uri: options.redirectUri,
      state: options.state,
      scope: options.scope || 'repo read:user user:email',
    });
    return `https://github.com/login/oauth/authorize?${params.toString()}`;
  }

  public static async exchangeOAuthCode(
    tokenExchangeUrl: string,
    code: string,
    redirectUri?: string,
    fetchFn: typeof fetch = (...args) => globalThis.fetch(...args)
  ): Promise<{ accessToken: string }> {
    const res = await fetchFn(tokenExchangeUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        code,
        redirect_uri: redirectUri,
      }),
    });

    const data = (await res.json().catch(() => ({}))) as {
      access_token?: string;
      accessToken?: string;
      error?: string;
      error_description?: string;
      message?: string;
    };

    const token = data.access_token || data.accessToken;
    if (!res.ok || !token) {
      throw new GitHubApiError(
        data.error_description || data.message || data.error || 'Failed to exchange GitHub OAuth code',
        res.status,
        data
      );
    }

    return { accessToken: token };
  }

  private async request<T>(path: string, init: RequestInit = {}): Promise<T> {
    const url = path.startsWith('http') ? path : `${this.baseUrl}${path}`;
    const headers: Record<string, string> = {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${this.token}`,
      'X-GitHub-Api-Version': '2022-11-28',
      ...(init.headers as Record<string, string> | undefined),
    };

    if (init.body && !headers['Content-Type']) {
      headers['Content-Type'] = 'application/json';
    }

    const res = await this.fetchFn(url, { ...init, headers });

    if (res.status === 204) {
      return undefined as T;
    }

    const payload = await res.json().catch(() => ({}));
    if (!res.ok) {
      const msg =
        (payload && typeof payload === 'object' && 'message' in payload && String((payload as { message?: string }).message)) ||
        `GitHub API request failed (${res.status})`;
      throw new GitHubApiError(msg, res.status, payload);
    }

    return payload as T;
  }

  public async getAuthenticatedUser(): Promise<GitHubUser> {
    const user = await this.request<{
      login: string;
      name: string | null;
      email: string | null;
      avatar_url: string;
      html_url: string;
    }>('/user');

    let email = user.email;
    if (!email) {
      try {
        const emails = await this.request<Array<{ email: string; primary: boolean; verified: boolean }>>('/user/emails');
        const primary = emails.find((e) => e.primary && e.verified) || emails.find((e) => e.verified) || emails[0];
        email = primary?.email ?? null;
      } catch {
        // Fine-grained tokens without user:email permission will simply omit email
      }
    }

    return {
      login: user.login,
      name: user.name,
      email,
      avatarUrl: user.avatar_url,
      htmlUrl: user.html_url,
    };
  }

  public async listUserRepos(perPage = 50): Promise<GitHubRepo[]> {
    const repos = await this.request<
      Array<{
        id: number;
        name: string;
        full_name: string;
        private: boolean;
        default_branch: string;
        html_url: string;
        clone_url: string;
        owner: { login: string };
      }>
    >(`/user/repos?sort=updated&affiliation=owner,collaborator&per_page=${perPage}`);

    return repos.map((r) => ({
      id: r.id,
      name: r.name,
      fullName: r.full_name,
      private: r.private,
      defaultBranch: r.default_branch || 'main',
      htmlUrl: r.html_url,
      cloneUrl: r.clone_url,
      ownerLogin: r.owner.login,
    }));
  }

  public async createRepo(options: {
    name: string;
    description?: string;
    isPrivate?: boolean;
    autoInit?: boolean;
  }): Promise<GitHubRepo> {
    const created = await this.request<{
      id: number;
      name: string;
      full_name: string;
      private: boolean;
      default_branch: string;
      html_url: string;
      clone_url: string;
      owner: { login: string };
    }>('/user/repos', {
      method: 'POST',
      body: JSON.stringify({
        name: options.name.trim(),
        description: options.description ?? 'ln(e) technical knowledge workspace',
        private: options.isPrivate ?? true,
        auto_init: options.autoInit ?? true,
      }),
    });

    return {
      id: created.id,
      name: created.name,
      fullName: created.full_name,
      private: created.private,
      defaultBranch: created.default_branch || 'main',
      htmlUrl: created.html_url,
      cloneUrl: created.clone_url,
      ownerLogin: created.owner.login,
    };
  }

  public async listBranches(owner: string, repo: string): Promise<string[]> {
    try {
      const branches = await this.request<Array<{ name: string }>>(
        `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/branches?per_page=100`
      );
      return branches.map((b) => b.name);
    } catch (err) {
      if (err instanceof GitHubApiError && (err.status === 404 || err.status === 409)) {
        return [];
      }
      throw err;
    }
  }

  public async createBranch(owner: string, repo: string, branchName: string, fromBranch: string): Promise<void> {
    const ref = await this.request<{ object: { sha: string } }>(
      `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/git/ref/heads/${encodePathSegments(fromBranch)}`
    );
    await this.request(`/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/git/refs`, {
      method: 'POST',
      body: JSON.stringify({
        ref: `refs/heads/${branchName}`,
        sha: ref.object.sha,
      }),
    });
  }

  public async deleteBranch(owner: string, repo: string, branchName: string): Promise<void> {
    await this.request(
      `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/git/refs/heads/${encodePathSegments(branchName)}`,
      { method: 'DELETE' }
    );
  }

  public async getBranchHeadSha(owner: string, repo: string, branch: string): Promise<string | null> {
    try {
      const ref = await this.request<{ object: { sha: string } }>(
        `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/git/ref/heads/${encodePathSegments(branch)}`
      );
      return ref.object.sha;
    } catch (err) {
      if (err instanceof GitHubApiError && (err.status === 404 || err.status === 409)) {
        return null;
      }
      throw err;
    }
  }

  public async compareCommits(
    owner: string,
    repo: string,
    base: string,
    head: string
  ): Promise<{ aheadBy: number; behindBy: number; status: string }> {
    try {
      const res = await this.request<{ ahead_by: number; behind_by: number; status: string }>(
        `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/compare/${encodeURIComponent(base)}...${encodeURIComponent(head)}`
      );
      return {
        aheadBy: res.ahead_by ?? 0,
        behindBy: res.behind_by ?? 0,
        status: res.status || 'identical',
      };
    } catch (err) {
      if (err instanceof GitHubApiError && (err.status === 404 || err.status === 409)) {
        return { aheadBy: 0, behindBy: 0, status: 'unknown' };
      }
      throw err;
    }
  }

  public async getCommitDetails(owner: string, repo: string, sha: string): Promise<GitHubCommitDetails> {
    const data = await this.request<{
      sha: string;
      html_url?: string;
      commit: {
        message: string;
        tree: { sha: string };
        author?: { name?: string; email?: string; date?: string };
      };
      files?: Array<{
        filename: string;
        status: string;
        additions: number;
        deletions: number;
        patch?: string;
      }>;
    }>(`/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/commits/${encodeURIComponent(sha)}`);

    return {
      sha: data.sha,
      message: data.commit.message,
      authorName: data.commit.author?.name || owner,
      authorEmail: data.commit.author?.email || '',
      date: data.commit.author?.date || new Date().toISOString(),
      htmlUrl: data.html_url,
      treeSha: data.commit.tree.sha,
      files: (data.files || []).map((f) => ({
        filename: f.filename,
        status: f.status,
        additions: f.additions,
        deletions: f.deletions,
        patch: f.patch,
      })),
    };
  }

  /**
   * Non-destructive rollback: creates a brand-new commit on `branch` whose tree matches
   * `targetCommitSha`, preserving full Git history while reverting the repo state.
   */
  public async restoreCommitSnapshot(options: {
    owner: string;
    repo: string;
    branch: string;
    targetCommitSha: string;
    message?: string;
    author?: { name: string; email: string };
  }): Promise<{ commitSha: string; message: string }> {
    const { owner, repo, branch, targetCommitSha, author } = options;
    const encodedOwner = encodeURIComponent(owner);
    const encodedRepo = encodeURIComponent(repo);

    const [targetCommit, currentHeadSha] = await Promise.all([
      this.request<{ sha: string; commit: { tree: { sha: string } } }>(
        `/repos/${encodedOwner}/${encodedRepo}/commits/${encodeURIComponent(targetCommitSha)}`
      ),
      this.getBranchHeadSha(owner, repo, branch),
    ]);

    if (!currentHeadSha) {
      throw new Error(`Branch "${branch}" has no commits.`);
    }

    const message = options.message || `revert: rollback workspace to ${targetCommitSha.slice(0, 7)}`;
    const commitBody: Record<string, unknown> = {
      message,
      tree: targetCommit.commit.tree.sha,
      parents: [currentHeadSha],
    };
    if (author?.name && author?.email) {
      commitBody.author = {
        name: author.name,
        email: author.email,
        date: new Date().toISOString(),
      };
    }

    const createdCommit = await this.request<{ sha: string }>(
      `/repos/${encodedOwner}/${encodedRepo}/git/commits`,
      {
        method: 'POST',
        body: JSON.stringify(commitBody),
      }
    );

    await this.request(
      `/repos/${encodedOwner}/${encodedRepo}/git/refs/heads/${encodePathSegments(branch)}`,
      {
        method: 'PATCH',
        body: JSON.stringify({ sha: createdCommit.sha, force: false }),
      }
    );

    return { commitSha: createdCommit.sha, message };
  }

  /**
   * Destructive hard reset: moves `branch` HEAD directly back to `targetCommitSha`.
   */
  public async resetBranchToCommit(
    owner: string,
    repo: string,
    branch: string,
    targetCommitSha: string
  ): Promise<{ commitSha: string }> {
    const encodedOwner = encodeURIComponent(owner);
    const encodedRepo = encodeURIComponent(repo);

    await this.request(
      `/repos/${encodedOwner}/${encodedRepo}/git/refs/heads/${encodePathSegments(branch)}`,
      {
        method: 'PATCH',
        body: JSON.stringify({
          sha: targetCommitSha,
          force: true,
        }),
      }
    );

    return { commitSha: targetCommitSha };
  }

  public async listPullRequests(
    owner: string,
    repo: string,
    state: 'open' | 'closed' | 'all' = 'open'
  ): Promise<GitHubPullRequestItem[]> {
    const prs = await this.request<
      Array<{
        number: number;
        title: string;
        state: 'open' | 'closed';
        merged_at?: string | null;
        head: { ref: string };
        base: { ref: string };
        user?: { login?: string };
        created_at: string;
        html_url: string;
        body?: string;
      }>
    >(
      `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/pulls?state=${state}&per_page=30`
    );

    return prs.map((p) => ({
      number: p.number,
      title: p.title,
      state: p.state,
      merged: Boolean(p.merged_at),
      headBranch: p.head.ref,
      baseBranch: p.base.ref,
      author: p.user?.login || owner,
      createdAt: p.created_at,
      htmlUrl: p.html_url,
      body: p.body,
    }));
  }

  public async createPullRequest(
    owner: string,
    repo: string,
    options: { title: string; head: string; base: string; body?: string }
  ): Promise<GitHubPullRequestItem> {
    const p = await this.request<{
      number: number;
      title: string;
      state: 'open' | 'closed';
      merged_at?: string | null;
      head: { ref: string };
      base: { ref: string };
      user?: { login?: string };
      created_at: string;
      html_url: string;
      body?: string;
    }>(`/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/pulls`, {
      method: 'POST',
      body: JSON.stringify({
        title: options.title,
        head: options.head,
        base: options.base,
        body: options.body || '',
      }),
    });

    return {
      number: p.number,
      title: p.title,
      state: p.state,
      merged: Boolean(p.merged_at),
      headBranch: p.head.ref,
      baseBranch: p.base.ref,
      author: p.user?.login || owner,
      createdAt: p.created_at,
      htmlUrl: p.html_url,
      body: p.body,
    };
  }

  public async mergePullRequest(
    owner: string,
    repo: string,
    prNumber: number,
    mergeMethod: 'merge' | 'squash' | 'rebase' = 'merge'
  ): Promise<{ merged: boolean; message: string }> {
    const res = await this.request<{ merged: boolean; message: string }>(
      `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/pulls/${prNumber}/merge`,
      {
        method: 'PUT',
        body: JSON.stringify({ merge_method: mergeMethod }),
      }
    );
    return { merged: Boolean(res.merged), message: res.message };
  }

  public async listTags(owner: string, repo: string): Promise<GitHubTagItem[]> {
    try {
      const tags = await this.request<Array<{ name: string; commit: { sha: string } }>>(
        `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/tags?per_page=30`
      );
      return tags.map((t) => ({
        name: t.name,
        sha: t.commit.sha,
        htmlUrl: `https://github.com/${owner}/${repo}/releases/tag/${encodeURIComponent(t.name)}`,
      }));
    } catch (err) {
      if (err instanceof GitHubApiError && (err.status === 404 || err.status === 409)) {
        return [];
      }
      throw err;
    }
  }

  public async createTagOrRelease(
    owner: string,
    repo: string,
    options: {
      tagName: string;
      targetCommitish: string;
      name?: string;
      body?: string;
      createRelease?: boolean;
    }
  ): Promise<GitHubTagItem> {
    if (options.createRelease !== false) {
      const rel = await this.request<{ tag_name: string; html_url: string; target_commitish: string }>(
        `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/releases`,
        {
          method: 'POST',
          body: JSON.stringify({
            tag_name: options.tagName,
            target_commitish: options.targetCommitish,
            name: options.name || options.tagName,
            body: options.body || '',
          }),
        }
      );
      const sha = (await this.getBranchHeadSha(owner, repo, options.targetCommitish)) || options.targetCommitish;
      return {
        name: rel.tag_name,
        sha,
        htmlUrl: rel.html_url,
      };
    }

    const headSha = (await this.getBranchHeadSha(owner, repo, options.targetCommitish)) || options.targetCommitish;
    await this.request(`/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/git/refs`, {
      method: 'POST',
      body: JSON.stringify({
        ref: `refs/tags/${options.tagName}`,
        sha: headSha,
      }),
    });

    return {
      name: options.tagName,
      sha: headSha,
      htmlUrl: `https://github.com/${owner}/${repo}/releases/tag/${encodeURIComponent(options.tagName)}`,
    };
  }

  public async listCommits(owner: string, repo: string, branch: string, limit = 20): Promise<GitHubCommitSummary[]> {
    try {
      const commits = await this.request<
        Array<{
          sha: string;
          html_url?: string;
          commit: {
            message: string;
            author?: { name?: string; email?: string; date?: string };
          };
        }>
      >(
        `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/commits?sha=${encodeURIComponent(branch)}&per_page=${limit}`
      );

      return commits.map((c) => ({
        sha: c.sha,
        message: c.commit.message,
        authorName: c.commit.author?.name || owner,
        authorEmail: c.commit.author?.email || '',
        date: c.commit.author?.date || new Date().toISOString(),
        htmlUrl: c.html_url,
      }));
    } catch (err) {
      // 409 = Git Repository is empty
      if (err instanceof GitHubApiError && (err.status === 404 || err.status === 409)) {
        return [];
      }
      throw err;
    }
  }

  public async getBranchTreeEntries(
    owner: string,
    repo: string,
    branch: string,
    shouldIncludePath?: (path: string) => boolean
  ): Promise<GitHubTreeBlob[]> {
    try {
      const treeResponse = await this.request<{
        tree: Array<{ path: string; type: string; sha: string; size?: number }>;
      }>(
        `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/git/trees/${encodeURIComponent(branch)}?recursive=1`
      );
      return treeResponse.tree
        .filter((entry) => entry.type === 'blob' && (!shouldIncludePath || shouldIncludePath(entry.path)))
        .map((entry) => ({ path: entry.path, sha: entry.sha, size: entry.size }));
    } catch (err) {
      if (err instanceof GitHubApiError && (err.status === 404 || err.status === 409)) {
        return [];
      }
      throw err;
    }
  }

  public async getBlobText(owner: string, repo: string, blobSha: string): Promise<string> {
    const data = await this.request<{ content: string; encoding: string }>(
      `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/git/blobs/${blobSha}`
    );
    if (data.encoding === 'base64') {
      return decodeUtf8Base64(data.content);
    }
    return data.content;
  }

  public async getBranchFiles(
    owner: string,
    repo: string,
    branch: string,
    shouldIncludePath?: (path: string) => boolean
  ): Promise<Map<string, string>> {
    const files = new Map<string, string>();
    const blobs = await this.getBranchTreeEntries(owner, repo, branch, shouldIncludePath);

    const concurrency = 6;
    for (let i = 0; i < blobs.length; i += concurrency) {
      const batch = blobs.slice(i, i + concurrency);
      await Promise.all(
        batch.map(async (blob) => {
          const text = await this.getBlobText(owner, repo, blob.sha);
          files.set(blob.path, text);
        })
      );
    }

    return files;
  }

  /**
   * Atomically commits and pushes file additions, updates, and deletions to a branch
   * using GitHub's Git Data API (or bootstraps an empty repository first if needed).
   */
  public async commitAndPushTree(options: {
    owner: string;
    repo: string;
    branch: string;
    message: string;
    changes: GitHubFileChange[];
    author?: { name: string; email: string };
    force?: boolean;
  }): Promise<{ commitSha: string; message: string }> {
    const { owner, repo, branch, message, changes, author, force } = options;
    if (changes.length === 0) {
      throw new Error('No changes to push.');
    }

    const encodedOwner = encodeURIComponent(owner);
    const encodedRepo = encodeURIComponent(repo);

    let parentSha: string | null = null;
    try {
      const ref = await this.request<{ object: { sha: string } }>(
        `/repos/${encodedOwner}/${encodedRepo}/git/ref/heads/${encodePathSegments(branch)}`
      );
      parentSha = ref.object.sha;
    } catch (err) {
      if (!(err instanceof GitHubApiError && (err.status === 404 || err.status === 409))) {
        throw err;
      }
    }

    let remainingChanges = changes;

    // Empty repository bootstrap: GitHub's Git Data API rejects tree creation on repos with 0 commits.
    if (!parentSha) {
      const firstCreate = changes.find((c) => c.content !== null);
      if (!firstCreate || firstCreate.content === null) {
        throw new Error('Cannot delete files from an empty repository.');
      }

      const contentRes = await this.request<{ commit: { sha: string } }>(
        `/repos/${encodedOwner}/${encodedRepo}/contents/${encodePathSegments(firstCreate.path)}`,
        {
          method: 'PUT',
          body: JSON.stringify({
            message,
            content: encodeUtf8Base64(firstCreate.content),
            branch,
          }),
        }
      );

      parentSha = contentRes.commit.sha;
      remainingChanges = changes.filter((c) => c !== firstCreate);
      if (remainingChanges.length === 0) {
        return { commitSha: parentSha, message };
      }
    }

    const parentCommit = await this.request<{ tree: { sha: string } }>(
      `/repos/${encodedOwner}/${encodedRepo}/git/commits/${parentSha}`
    );

    const treeEntries: Array<{
      path: string;
      mode: '100644';
      type: 'blob';
      sha: string | null;
    }> = [];

    const concurrency = 6;
    for (let i = 0; i < remainingChanges.length; i += concurrency) {
      const batch = remainingChanges.slice(i, i + concurrency);
      const batchEntries = await Promise.all(
        batch.map(async (change) => {
          const cleanPath = change.path.replace(/^\/+/, '');
          if (change.content === null) {
            return {
              path: cleanPath,
              mode: '100644' as const,
              type: 'blob' as const,
              sha: null,
            };
          }

          const blob = await this.request<{ sha: string }>(
            `/repos/${encodedOwner}/${encodedRepo}/git/blobs`,
            {
              method: 'POST',
              body: JSON.stringify({
                content: encodeUtf8Base64(change.content),
                encoding: 'base64',
              }),
            }
          );

          return {
            path: cleanPath,
            mode: '100644' as const,
            type: 'blob' as const,
            sha: blob.sha,
          };
        })
      );
      treeEntries.push(...batchEntries);
    }

    const createdTree = await this.request<{ sha: string }>(
      `/repos/${encodedOwner}/${encodedRepo}/git/trees`,
      {
        method: 'POST',
        body: JSON.stringify({
          base_tree: parentCommit.tree.sha,
          tree: treeEntries,
        }),
      }
    );

    const commitBody: Record<string, unknown> = {
      message,
      tree: createdTree.sha,
      parents: [parentSha],
    };
    if (author?.name && author?.email) {
      commitBody.author = {
        name: author.name,
        email: author.email,
        date: new Date().toISOString(),
      };
    }

    const createdCommit = await this.request<{ sha: string }>(
      `/repos/${encodedOwner}/${encodedRepo}/git/commits`,
      {
        method: 'POST',
        body: JSON.stringify(commitBody),
      }
    );

    await this.request(
      `/repos/${encodedOwner}/${encodedRepo}/git/refs/heads/${encodePathSegments(branch)}`,
      {
        method: 'PATCH',
        body: JSON.stringify({
          sha: createdCommit.sha,
          force: Boolean(force),
        }),
      }
    );

    return {
      commitSha: createdCommit.sha,
      message,
    };
  }
}
