import { describe, it, expect } from 'vitest';
import { MockGitAdapter } from './mock-git.js';
import { parseUnifiedDiff } from './diff-parser.js';

describe('Enhanced Git Adapter & Diff Parser', () => {
  it('parses unified git diff into structured lines with line numbers', () => {
    const rawDiff = `diff --git a/test.md b/test.md
--- a/test.md
+++ b/test.md
@@ -5,3 +5,4 @@
  context line
 -deleted line
 +added line
`;
    const parsed = parseUnifiedDiff(rawDiff, 'test.md');
    expect(parsed.file).toBe('test.md');
    expect(parsed.lines.length).toBeGreaterThan(0);

    const addLine = parsed.lines.find((l) => l.type === 'add');
    expect(addLine).toBeDefined();
    expect(addLine?.text).toBe('added line');

    const delLine = parsed.lines.find((l) => l.type === 'delete');
    expect(delLine).toBeDefined();
    expect(delLine?.text).toBe('deleted line');
  });

  it('manages branches, commit history logs, and remotes', async () => {
    const git = new MockGitAdapter();

    // Branches
    const branches = await git.getBranches('/');
    expect(branches.current).toBe('main');
    expect(branches.all).toContain('main');

    await git.createBranch('/', 'release/v1.0.0');
    await git.checkoutBranch('/', 'release/v1.0.0');
    const updatedBranches = await git.getBranches('/');
    expect(updatedBranches.current).toBe('release/v1.0.0');

    // Commit log
    const log = await git.getLog('/');
    expect(log.length).toBeGreaterThanOrEqual(3);
    expect(log[0].shortHash).toBeDefined();
    expect(log[0].message).toBeDefined();

    // Remotes & Push/Pull
    const remotes = await git.getRemotes('/');
    expect(remotes.length).toBe(1);
    expect(remotes[0].name).toBe('origin');

    const pushRes = await git.push('/');
    expect(pushRes.success).toBe(true);

    const pullRes = await git.pull('/');
    expect(pullRes.success).toBe(true);
  });
});
