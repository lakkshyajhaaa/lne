import { describe, it, expect, vi } from 'vitest';
import { MemoryFilesystemAdapter } from '@lne/fs-adapter';
import { GitHubClient } from './github-client.js';
import {
  GitHubGitAdapter,
  computeGitBlobSha,
  shouldTrackWorkspacePath,
} from './github-git-adapter.js';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('GitHubClient & GitHubGitAdapter', () => {
  it('builds OAuth authorize URL and exchanges OAuth code via stateless endpoint', async () => {
    const authUrl = GitHubClient.buildOAuthAuthorizeUrl({
      clientId: 'Iv1.testclient',
      redirectUri: 'http://localhost:5173/',
      state: 'csrf-state-123',
    });
    expect(authUrl).toContain('https://github.com/login/oauth/authorize?');
    expect(authUrl).toContain('client_id=Iv1.testclient');
    expect(authUrl).toContain('state=csrf-state-123');

    const mockFetch = vi.fn(async () =>
      jsonResponse({ access_token: 'gho_mock_token_123' })
    ) as unknown as typeof fetch;

    const exchanged = await GitHubClient.exchangeOAuthCode(
      '/api/github/oauth',
      'code-xyz',
      'http://localhost:5173/',
      mockFetch
    );
    expect(exchanged.accessToken).toBe('gho_mock_token_123');
  });

  it('creates a private repository on the user account and tracks only workspace files', async () => {
    expect(shouldTrackWorkspacePath('Notes/Hello.md')).toBe(true);
    expect(shouldTrackWorkspacePath('.lne/backups/snap.json')).toBe(false);
    expect(shouldTrackWorkspacePath('.lne/index.json')).toBe(false);
    expect(shouldTrackWorkspacePath('.git/HEAD')).toBe(false);

    const calls: Array<{ url: string; method: string; body?: string }> = [];
    const mockFetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      const method = init?.method || 'GET';
      calls.push({ url, method, body: typeof init?.body === 'string' ? init.body : undefined });

      if (url.endsWith('/user') && method === 'GET') {
        return jsonResponse({
          login: 'octodev',
          name: 'Octo Dev',
          email: 'octo@example.com',
          avatar_url: 'https://avatars.githubusercontent.com/u/1',
          html_url: 'https://github.com/octodev',
        });
      }
      if (url.endsWith('/user/repos') && method === 'POST') {
        return jsonResponse({
          id: 42,
          name: 'lne-notes',
          full_name: 'octodev/lne-notes',
          private: true,
          default_branch: 'main',
          html_url: 'https://github.com/octodev/lne-notes',
          clone_url: 'https://github.com/octodev/lne-notes.git',
          owner: { login: 'octodev' },
        }, 201);
      }
      return jsonResponse({}, 404);
    }) as unknown as typeof fetch;

    const client = new GitHubClient({ token: 'ghp_test', fetchFn: mockFetch });
    const user = await client.getAuthenticatedUser();
    expect(user.login).toBe('octodev');

    const repo = await client.createRepo({ name: 'lne-notes', isPrivate: true });
    expect(repo.fullName).toBe('octodev/lne-notes');
    expect(repo.private).toBe(true);
    const createCall = calls.find((c) => c.url.endsWith('/user/repos') && c.method === 'POST');
    expect(createCall).toBeDefined();
    expect(JSON.parse(createCall!.body!)).toMatchObject({
      name: 'lne-notes',
      private: true,
      auto_init: true,
    });
  });

  it('detects changes by Git blob SHA, computes diffs, commits, pushes, and pulls', async () => {
    const fs = new MemoryFilesystemAdapter();
    const existingRemoteContent = '# Existing Note\n\nInitial line.\n';
    const existingRemoteSha = await computeGitBlobSha(existingRemoteContent);

    await fs.writeFile('/Existing.md', '# Existing Note\n\nUpdated line!\n');
    await fs.writeFile('/New Note.md', '# New Note\n\nHello GitHub.\n');
    await fs.writeFile('/.lne/backups/backup-1.json', '{"ignored": true}');
    await fs.writeFile('/.lne/index.json', '{}');

    let headCommitSha = 'commit-111';
    let treeEntries: Array<{ path: string; type: string; sha: string }> = [
      { path: 'Existing.md', type: 'blob', sha: existingRemoteSha },
    ];
    const blobs = new Map<string, string>([
      [existingRemoteSha, Buffer.from(existingRemoteContent, 'utf-8').toString('base64')],
    ]);
    let pushedPayloads: Array<{ message: string; treeCount: number }> = [];

    const mockFetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      const method = init?.method || 'GET';
      const body = typeof init?.body === 'string' ? JSON.parse(init.body) : undefined;

      if (url.includes('/branches') && method === 'GET') {
        return jsonResponse([{ name: 'main' }]);
      }
      if (url.includes('/git/trees/main?recursive=1') && method === 'GET') {
        return jsonResponse({ tree: treeEntries });
      }
      if (url.includes('/commits?sha=main') && method === 'GET') {
        return jsonResponse([
          {
            sha: headCommitSha,
            commit: {
              message: 'chore: initial commit',
              author: { name: 'Octo Dev', email: 'octo@example.com', date: '2026-11-25T10:00:00Z' },
            },
          },
        ]);
      }
      if (url.includes('/git/blobs/') && method === 'GET') {
        const sha = url.split('/git/blobs/')[1];
        return jsonResponse({ content: blobs.get(sha) || '', encoding: 'base64' });
      }
      if (url.includes('/git/ref/heads/main') && method === 'GET') {
        return jsonResponse({ object: { sha: headCommitSha } });
      }
      if (url.includes(`/git/commits/${headCommitSha}`) && method === 'GET') {
        return jsonResponse({ tree: { sha: 'base-tree-111' } });
      }
      if (url.endsWith('/git/blobs') && method === 'POST') {
        const raw = Buffer.from(body.content, 'base64').toString('utf-8');
        const sha = await computeGitBlobSha(raw);
        blobs.set(sha, body.content);
        return jsonResponse({ sha }, 201);
      }
      if (url.endsWith('/git/trees') && method === 'POST') {
        // Update simulated remote tree with pushed files
        const nextMap = new Map(treeEntries.map((e) => [e.path, e.sha]));
        for (const entry of body.tree as Array<{ path: string; sha: string | null }>) {
          if (entry.sha === null) {
            nextMap.delete(entry.path);
          } else {
            nextMap.set(entry.path, entry.sha);
          }
        }
        treeEntries = Array.from(nextMap.entries()).map(([p, sha]) => ({
          path: p,
          type: 'blob',
          sha,
        }));
        pushedPayloads.push({ message: 'tree', treeCount: body.tree.length });
        return jsonResponse({ sha: 'new-tree-222' }, 201);
      }
      if (url.endsWith('/git/commits') && method === 'POST') {
        pushedPayloads.push({ message: body.message, treeCount: 0 });
        return jsonResponse({ sha: 'commit-222' }, 201);
      }
      if (url.includes('/git/refs/heads/main') && method === 'PATCH') {
        headCommitSha = body.sha;
        return jsonResponse({ object: { sha: headCommitSha } });
      }

      return jsonResponse({}, 404);
    }) as unknown as typeof fetch;

    const client = new GitHubClient({ token: 'ghp_test', fetchFn: mockFetch });
    const adapter = new GitHubGitAdapter({
      fs,
      client,
      owner: 'octodev',
      repo: 'lne-notes',
      branch: 'main',
    });

    const status = await adapter.getStatus('/');
    expect(status.files.map((f) => f.path)).toEqual(['Existing.md', 'New Note.md']);
    expect(status.files.find((f) => f.path === 'Existing.md')?.status).toBe('modified');
    expect(status.files.find((f) => f.path === 'New Note.md')?.status).toBe('added');

    const diff = await adapter.getParsedDiff('/', 'Existing.md');
    expect(diff.lines.some((l) => l.type === 'delete' && l.text === 'Initial line.')).toBe(true);
    expect(diff.lines.some((l) => l.type === 'add' && l.text === 'Updated line!')).toBe(true);

    await adapter.stageAll('/');
    await adapter.commit('/', 'sync: update notes');
    const prePush = await adapter.getStatus('/');
    expect(prePush.ahead).toBe(1);
    expect(prePush.files).toEqual([]);

    const pushRes = await adapter.push('/');
    expect(pushRes.success).toBe(true);
    expect(pushedPayloads.some((p) => p.message === 'sync: update notes')).toBe(true);

    const postPush = await adapter.getStatus('/');
    expect(postPush.ahead).toBe(0);
    expect(postPush.files).toEqual([]);

    // Pull updates back into a fresh filesystem
    const freshFs = new MemoryFilesystemAdapter();
    const pullAdapter = new GitHubGitAdapter({
      fs: freshFs,
      client,
      owner: 'octodev',
      repo: 'lne-notes',
      branch: 'main',
    });
    const pullRes = await pullAdapter.pull('/');
    expect(pullRes.success).toBe(true);
    expect(await freshFs.readFile('/New Note.md')).toBe('# New Note\n\nHello GitHub.\n');
  });

  it('bootstraps an empty repository when branch ref does not exist yet', async () => {
    const putBodies: Array<{ path: string; message: string }> = [];
    const mockFetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      const method = init?.method || 'GET';
      const body = typeof init?.body === 'string' ? JSON.parse(init.body) : undefined;

      if (url.includes('/git/ref/heads/main') && method === 'GET') {
        return jsonResponse({ message: 'Git Repository is empty.' }, 409);
      }
      if (url.includes('/contents/') && method === 'PUT') {
        putBodies.push({ path: url.split('/contents/')[1], message: body.message });
        return jsonResponse({ commit: { sha: 'boot-commit-1' } }, 201);
      }
      return jsonResponse({}, 404);
    }) as unknown as typeof fetch;

    const client = new GitHubClient({ token: 'ghp_test', fetchFn: mockFetch });
    const res = await client.commitAndPushTree({
      owner: 'octodev',
      repo: 'empty-repo',
      branch: 'main',
      message: 'feat: initial commit',
      changes: [{ path: 'README.md', content: '# Hello\n' }],
    });

    expect(res.commitSha).toBe('boot-commit-1');
    expect(putBodies).toEqual([{ path: 'README.md', message: 'feat: initial commit' }]);
  });

  it('supports fetch, file discard, rollback (safe revert & hard reset), PRs, and tags/releases', async () => {
    const fs = new MemoryFilesystemAdapter();
    const v1Text = '# Note\n\nVersion 1\n';
    const v2Text = '# Note\n\nVersion 2\n';
    const v1Sha = await computeGitBlobSha(v1Text);
    const v2Sha = await computeGitBlobSha(v2Text);

    await fs.writeFile('/Note.md', '# Note\n\nDirty local edit\n');
    await fs.writeFile('/Extra.md', 'untracked local file');

    let headSha = 'commit-v2';
    let currentRemoteText = v2Text;
    let currentRemoteSha = v2Sha;
    const blobs = new Map<string, string>([
      [v1Sha, Buffer.from(v1Text, 'utf-8').toString('base64')],
      [v2Sha, Buffer.from(v2Text, 'utf-8').toString('base64')],
    ]);

    const mockFetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      const method = init?.method || 'GET';
      const body = typeof init?.body === 'string' ? JSON.parse(init.body) : undefined;

      if (url.includes('/branches') && method === 'GET') {
        return jsonResponse([{ name: 'main' }, { name: 'feature/notes' }]);
      }
      if (url.includes('/git/trees/main?recursive=1') && method === 'GET') {
        return jsonResponse({
          tree: [{ path: 'Note.md', type: 'blob', sha: currentRemoteSha }],
        });
      }
      if (url.includes('/git/ref/heads/main') && method === 'GET') {
        return jsonResponse({ object: { sha: headSha } });
      }
      if (url.includes('/git/refs/heads/main') && method === 'PATCH') {
        headSha = body.sha;
        if (headSha === 'commit-v1') {
          currentRemoteText = v1Text;
          currentRemoteSha = v1Sha;
        }
        return jsonResponse({ object: { sha: headSha } });
      }
      if (url.includes('/commits?sha=main') && method === 'GET') {
        return jsonResponse([
          {
            sha: headSha,
            commit: {
              message: headSha === 'commit-v1' ? 'v1' : 'v2',
              author: { name: 'Octo', email: 'octo@example.com', date: '2026-11-25T10:00:00Z' },
            },
          },
        ]);
      }
      if (url.includes('/commits/commit-v1') && method === 'GET') {
        return jsonResponse({
          sha: 'commit-v1',
          commit: {
            message: 'v1',
            tree: { sha: 'tree-v1' },
            author: { name: 'Octo', email: 'octo@example.com', date: '2026-11-25T09:00:00Z' },
          },
          files: [{ filename: 'Note.md', status: 'modified', additions: 1, deletions: 1 }],
        });
      }
      if (url.endsWith('/git/commits') && method === 'POST') {
        currentRemoteText = v1Text;
        currentRemoteSha = v1Sha;
        return jsonResponse({ sha: 'commit-revert-v1' }, 201);
      }
      if (url.includes('/git/blobs/') && method === 'GET') {
        const sha = url.split('/git/blobs/')[1];
        return jsonResponse({
          content: blobs.get(sha) || Buffer.from(currentRemoteText, 'utf-8').toString('base64'),
          encoding: 'base64',
        });
      }
      if (url.includes('/compare/') && method === 'GET') {
        return jsonResponse({ ahead_by: 0, behind_by: 2, status: 'behind' });
      }
      if (url.includes('/pulls') && method === 'GET') {
        return jsonResponse([
          {
            number: 7,
            title: 'Add quantum notes',
            state: 'open',
            merged_at: null,
            head: { ref: 'feature/notes' },
            base: { ref: 'main' },
            user: { login: 'octodev' },
            created_at: '2026-11-25T10:00:00Z',
            html_url: 'https://github.com/octodev/lne-notes/pull/7',
          },
        ]);
      }
      if (url.includes('/pulls/7/merge') && method === 'PUT') {
        return jsonResponse({ merged: true, message: 'Pull Request successfully merged' });
      }
      if (url.includes('/releases') && method === 'POST') {
        return jsonResponse({
          tag_name: body.tag_name,
          target_commitish: body.target_commitish,
          html_url: 'https://github.com/octodev/lne-notes/releases/tag/v1.0.0',
        }, 201);
      }
      if (url.includes('/tags') && method === 'GET') {
        return jsonResponse([{ name: 'v1.0.0', commit: { sha: headSha } }]);
      }
      return jsonResponse({}, 404);
    }) as unknown as typeof fetch;

    const client = new GitHubClient({ token: 'ghp_test', fetchFn: mockFetch });
    const adapter = new GitHubGitAdapter({
      fs,
      client,
      owner: 'octodev',
      repo: 'lne-notes',
      branch: 'main',
    });

    // Discard modified file and added untracked file
    await adapter.syncRemoteMetadata();
    await adapter.discardFile('/', 'Note.md');
    await adapter.discardFile('/', 'Extra.md');
    expect(await fs.readFile('/Note.md')).toBe(v2Text);
    expect(await fs.exists('/Extra.md')).toBe(false);

    // Fetch detects incoming remote commits when remote HEAD moves
    headSha = 'commit-v3-remote';
    const fetchRes = await adapter.fetch('/');
    expect(fetchRes.behind).toBe(2);

    // Inspect commit details
    const details = await adapter.getCommitDetails('/', 'commit-v1');
    expect(details.commit.hash).toBe('commit-v1');
    expect(details.files[0].filename).toBe('Note.md');

    // Safe rollback (revert) restores v1 into workspace
    const revertRes = await adapter.rollbackToCommit('/', 'commit-v1', 'revert');
    expect(revertRes.commitSha).toBe('commit-revert-v1');
    expect(await fs.readFile('/Note.md')).toBe(v1Text);

    // Hard reset branch moves HEAD to commit-v1
    const resetRes = await adapter.rollbackToCommit('/', 'commit-v1', 'reset');
    expect(resetRes.commitSha).toBe('commit-v1');
    expect(headSha).toBe('commit-v1');

    // Pull requests & releases
    const prs = await adapter.listPullRequests('/', 'open');
    expect(prs[0].number).toBe(7);
    const mergeRes = await adapter.mergePullRequest('/', 7, 'squash');
    expect(mergeRes.merged).toBe(true);

    const release = await adapter.createTagOrRelease('/', { tagName: 'v1.0.0', createRelease: true });
    expect(release.name).toBe('v1.0.0');
    const tags = await adapter.listTags('/');
    expect(tags[0].name).toBe('v1.0.0');
  });
});
