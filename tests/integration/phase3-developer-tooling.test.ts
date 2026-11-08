import { describe, it, expect, vi } from 'vitest';
import { MemoryFilesystemAdapter } from '@lne/fs-adapter';
import { MockGitAdapter, parseUnifiedDiff } from '@lne/git-adapter';
import { SearchEngine } from '@lne/search';
import { TerminalSessionManager } from '../../apps/desktop/src/terminal/terminal-session.js';

describe('Phase 3 — Developer Tooling & Git Integration', () => {
  it('1. performs comprehensive git staging, branch management, and commit log operations', async () => {
    const git = new MockGitAdapter();
    const status = await git.getStatus('/');
    expect(status.isRepo).toBe(true);

    // Staging operations
    await git.stageAll('/');
    let updatedStatus = await git.getStatus('/');
    expect(updatedStatus.files.every((f) => f.staged)).toBe(true);

    await git.unstageAll('/');
    updatedStatus = await git.getStatus('/');
    expect(updatedStatus.files.every((f) => !f.staged)).toBe(true);

    await git.stageFile('/', 'Computer Science/Operating Systems.md');
    const commitHash = await git.commit('/', 'feat(os): refine banker algorithm explanation');
    expect(commitHash).toContain('feat(os)');

    // Commit log
    const log = await git.getLog('/');
    expect(log[0].message).toBe('feat(os): refine banker algorithm explanation');
    expect(log[0].filesChanged).toContain('Computer Science/Operating Systems.md');

    // Branch management
    await git.createBranch('/', 'feature/v1-terminal');
    await git.checkoutBranch('/', 'feature/v1-terminal');
    const branchStatus = await git.getBranches('/');
    expect(branchStatus.current).toBe('feature/v1-terminal');
  });

  it('2. accurately parses unified git diff chunks with line numbers and token states', () => {
    const rawDiff = `diff --git a/notes/raft.md b/notes/raft.md
--- a/notes/raft.md
+++ b/notes/raft.md
@@ -10,3 +10,4 @@
  Leader elections are randomized.
 -State machine invariants.
 +State machine replication invariants.
 +Heartbeat interval is 50ms.
`;
    const parsed = parseUnifiedDiff(rawDiff, 'notes/raft.md');
    expect(parsed.file).toBe('notes/raft.md');

    const additions = parsed.lines.filter((l) => l.type === 'add');
    const deletions = parsed.lines.filter((l) => l.type === 'delete');
    const context = parsed.lines.filter((l) => l.type === 'context');

    expect(additions.length).toBe(2);
    expect(deletions.length).toBe(1);
    expect(context.length).toBe(1);

    expect(additions[0].newLine).toBe(11);
    expect(additions[1].newLine).toBe(12);
  });

  it('3. manages multiple terminal sessions and executes lne and git commands', async () => {
    const fs = new MemoryFilesystemAdapter();
    const git = new MockGitAdapter();
    const search = new SearchEngine();
    const openMock = vi.fn();
    const refreshMock = vi.fn();

    const terminalManager = new TerminalSessionManager(fs, git, search, openMock, refreshMock);

    // Initial session
    const sessions = terminalManager.getSessions();
    expect(sessions.length).toBe(1);

    // Create second session
    const session2 = terminalManager.createSession('pwsh');
    expect(terminalManager.getSessions().length).toBe(2);
    expect(terminalManager.getActiveSession().id).toBe(session2.id);

    // Execute lne new command
    await terminalManager.executeCommand('lne new "Quantum Computing"');
    expect(await fs.exists('/Quantum Computing.md')).toBe(true);
    expect(openMock).toHaveBeenCalledWith('/Quantum Computing.md');

    // Execute filesystem commands
    await terminalManager.executeCommand('ls');
    const active = terminalManager.getActiveSession();
    expect(active.output.some((o) => o.text.includes('Quantum Computing.md'))).toBe(true);

    // Execute git status in terminal
    await terminalManager.executeCommand('git status');
    expect(active.output.some((o) => o.text.includes('On branch'))).toBe(true);

    // Switch and close session
    terminalManager.setActiveSession(sessions[0].id);
    terminalManager.closeSession(session2.id);
    expect(terminalManager.getSessions().length).toBe(1);
  });
});
