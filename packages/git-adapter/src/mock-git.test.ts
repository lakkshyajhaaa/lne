import { describe, it, expect } from 'vitest';
import { MockGitAdapter } from './mock-git.js';

describe('MockGitAdapter', () => {
  it('returns initial git status with modified and staged files', async () => {
    const git = new MockGitAdapter();
    const status = await git.getStatus('/workspace');

    expect(status.isRepo).toBe(true);
    expect(status.currentBranch).toBe('main');
    expect(status.files.length).toBeGreaterThan(0);
  });

  it('stages and unstages files properly', async () => {
    const git = new MockGitAdapter();
    await git.stageFile('/workspace', 'Computer Science/Operating Systems.md');

    let status = await git.getStatus('/workspace');
    let target = status.files.find((f) => f.path === 'Computer Science/Operating Systems.md');
    expect(target?.staged).toBe(true);

    await git.unstageFile('/workspace', 'Computer Science/Operating Systems.md');
    status = await git.getStatus('/workspace');
    target = status.files.find((f) => f.path === 'Computer Science/Operating Systems.md');
    expect(target?.staged).toBe(false);
  });

  it('creates commits from staged changes', async () => {
    const git = new MockGitAdapter();
    const commitMsg = await git.commit('/workspace', 'feat: update linear algebra notes');
    expect(commitMsg).toContain('feat: update linear algebra notes');

    const status = await git.getStatus('/workspace');
    const remainingStaged = status.files.filter((f) => f.staged);
    expect(remainingStaged.length).toBe(0);
  });
});
