import React, { useState, useRef, useEffect } from 'react';
import {
  Terminal as TerminalIcon,
  GitBranch,
  History,
  Activity,
  X,
  Plus,
  Minus,
  Check,
  Send,
  PlusCircle,
  FolderGit2,
  Github,
  RotateCcw,
  Trash2,
  GitPullRequest,
  Tag,
  GitMerge,
  ExternalLink,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext.js';
import { DiffViewer } from './DiffViewer.js';
import { CommitHistory } from './CommitHistory.js';

export const BottomPanel: React.FC = () => {
  const {
    gitStatus,
    commitLog,
    activeCommitDetail,
    pullRequests,
    tags,
    activeDiff,
    isGitOpen,
    isTerminalOpen,
    activeBottomTab,
    setActiveBottomTab,
    terminalManager,
    setIsGitOpen,
    setIsTerminalOpen,
    stageFile,
    unstageFile,
    stageAllFiles,
    unstageAllFiles,
    discardFile,
    commitChanges,
    loadDiff,
    createBranch,
    checkoutBranch,
    deleteBranch,
    fetchRemote,
    pushRemote,
    pullRemote,
    pushAllChangesToGitHub,
    loadCommitDetails,
    rollbackToCommit,
    refreshPullRequests,
    createPullRequest,
    mergePullRequest,
    createTagOrRelease,
    connectedGitHubRepo,
    setIsGitHubModalOpen,
    notify,
    confirmAction,
  } = useWorkspace();

  const [terminalInput, setTerminalInput] = useState('');
  const [commitMessage, setCommitMessage] = useState('');
  const [newBranchInput, setNewBranchInput] = useState('');
  const [isCreatingBranch, setIsCreatingBranch] = useState(false);
  const [prTitle, setPrTitle] = useState('');
  const [prBase, setPrBase] = useState('main');
  const [prBody, setPrBody] = useState('');
  const [prFeedback, setPrFeedback] = useState<string | null>(null);
  const [tagInput, setTagInput] = useState('');
  const [releaseTitle, setReleaseTitle] = useState('');
  const [, setRerender] = useState(0);
  const terminalOutputRef = useRef<HTMLDivElement>(null);

  const activeSession = terminalManager.getActiveSession();
  const sessions = terminalManager.getSessions();

  useEffect(() => {
    if (activeBottomTab === 'terminal' && terminalOutputRef.current) {
      terminalOutputRef.current.scrollTop = terminalOutputRef.current.scrollHeight;
    }
  }, [activeBottomTab, activeSession.output.length]);

  if (!isGitOpen && !isTerminalOpen) {
    return null;
  }

  const handleCommandSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cmd = terminalInput.trim();
    if (!cmd) return;

    await terminalManager.executeCommand(cmd);
    setTerminalInput('');
    setRerender((v) => v + 1);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      const history = activeSession.history;
      if (history.length > 0) {
        const nextIdx = activeSession.historyIndex === -1 ? history.length - 1 : Math.max(0, activeSession.historyIndex - 1);
        activeSession.historyIndex = nextIdx;
        setTerminalInput(history[nextIdx]);
      }
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      const history = activeSession.history;
      if (activeSession.historyIndex !== -1) {
        const nextIdx = activeSession.historyIndex + 1;
        if (nextIdx >= history.length) {
          activeSession.historyIndex = -1;
          setTerminalInput('');
        } else {
          activeSession.historyIndex = nextIdx;
          setTerminalInput(history[nextIdx]);
        }
      }
    }
  };

  const handleCommitSubmit = async () => {
    if (!commitMessage.trim()) {
      notify('Enter a commit message first', 'info');
      return;
    }
    try {
      await commitChanges(commitMessage.trim());
      setCommitMessage('');
      notify('Committed staged changes', 'success');
    } catch (err: any) {
      notify(err.message || 'Commit failed', 'error');
    }
  };

  const handleCreateBranch = async () => {
    if (!newBranchInput.trim()) return;
    await createBranch(newBranchInput.trim());
    setNewBranchInput('');
    setIsCreatingBranch(false);
  };

  const tabClass = (active: boolean) =>
    `h-7 px-3 rounded-[6px] text-xs font-medium flex items-center gap-1.5 whitespace-nowrap ws-transition ${
      active
        ? 'bg-[var(--ws-active-bg)] text-[var(--ws-active-text)]'
        : 'text-[var(--ws-text-secondary)] hover:text-[var(--ws-text-primary)] hover:bg-[var(--ws-raised)]/60'
    }`;

  return (
    <div className="h-64 sm:h-72 max-h-[48vh] border-t border-[var(--ws-border)] bg-[var(--ws-surface)] flex flex-col shrink-0 select-none text-xs ws-transition">
      {/* Top Tab Bar */}
      <div className="flex items-center justify-between border-b border-[var(--ws-border)] bg-[var(--ws-bg-deep)] px-3 py-1.5 gap-2">
        <div className="flex items-center bg-[var(--ws-surface)] dark:bg-[#20201D] p-1 rounded-[10px] border border-[var(--ws-border)] gap-1 overflow-x-auto">
          <button
            onClick={() => {
              setActiveBottomTab('terminal');
              setIsTerminalOpen(true);
            }}
            className={tabClass(activeBottomTab === 'terminal')}
          >
            <TerminalIcon className="w-4 h-4" strokeWidth={1.5} />
            <span>Terminal</span>
          </button>

          <button
            onClick={() => {
              setActiveBottomTab('git');
              setIsGitOpen(true);
            }}
            className={tabClass(activeBottomTab === 'git')}
          >
            <GitBranch className="w-4 h-4" strokeWidth={1.5} />
            <span>Git staging</span>
            {gitStatus?.files && gitStatus.files.length > 0 && (
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--ws-accent)]" />
            )}
          </button>

          <button
            onClick={() => {
              setActiveBottomTab('history');
              setIsGitOpen(true);
            }}
            className={tabClass(activeBottomTab === 'history')}
          >
            <History className="w-4 h-4" strokeWidth={1.5} />
            <span>Commits</span>
          </button>

          <button
            onClick={() => {
              setActiveBottomTab('prs');
              setIsGitOpen(true);
              refreshPullRequests('open');
            }}
            className={tabClass(activeBottomTab === 'prs')}
          >
            <GitPullRequest className="w-4 h-4" strokeWidth={1.5} />
            <span>PRs & releases</span>
            {pullRequests.length > 0 && (
              <span className="font-mono text-[11px] text-[var(--ws-text-muted)] tabular-nums">
                {pullRequests.length}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveBottomTab('diagnostics')}
            className={tabClass(activeBottomTab === 'diagnostics')}
          >
            <Activity className="w-4 h-4" strokeWidth={1.5} />
            <span>Diagnostics</span>
          </button>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => setIsGitHubModalOpen(true)}
            className="h-7 flex items-center gap-1.5 px-2.5 rounded-lg text-xs font-mono border border-[var(--ws-border)] bg-[var(--ws-surface)] dark:bg-[var(--ws-raised)] text-[var(--ws-text-secondary)] hover:text-[var(--ws-text-primary)] ws-transition"
            title="Configure GitHub repository"
          >
            <Github className="w-3.5 h-3.5" strokeWidth={1.5} />
            <span className="hidden sm:inline">
              {connectedGitHubRepo
                ? `${connectedGitHubRepo.owner}/${connectedGitHubRepo.repo}`
                : 'Connect GitHub'}
            </span>
          </button>

          <button
            onClick={() => {
              setIsGitOpen(false);
              setIsTerminalOpen(false);
            }}
            className="w-7 h-7 flex items-center justify-center text-[var(--ws-text-muted)] hover:text-[var(--ws-text-primary)] hover:bg-[var(--ws-raised)] rounded-lg ws-transition"
            title="Close panel"
          >
            <X className="w-4 h-4" strokeWidth={1.5} />
          </button>
        </div>
      </div>

      {/* Panel Body */}
      <div className="flex-1 overflow-hidden">
        {/* TERMINAL TAB */}
        {activeBottomTab === 'terminal' && (
          <div className="h-full flex flex-col font-mono text-xs bg-[var(--ws-bg)] overflow-hidden select-text">
            <div className="flex items-center justify-between border-b border-[var(--ws-border)] bg-[var(--ws-surface)] px-3 py-1 font-sans">
              <div className="flex items-center gap-1 overflow-x-auto">
                {sessions.map((s) => {
                  const isActive = s.id === activeSession.id;
                  return (
                    <div
                      key={s.id}
                      onClick={() => {
                        terminalManager.setActiveSession(s.id);
                        setRerender((v) => v + 1);
                      }}
                      className={`h-7 flex items-center gap-2 px-2.5 rounded-md cursor-pointer ws-transition font-mono text-xs ${
                        isActive
                          ? 'bg-[var(--ws-raised)] text-[var(--ws-text-primary)] border border-[var(--ws-border)]'
                          : 'text-[var(--ws-text-muted)] hover:text-[var(--ws-text-primary)] hover:bg-[var(--ws-raised)]'
                      }`}
                    >
                      <span>{s.name}</span>
                      {sessions.length > 1 && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            terminalManager.closeSession(s.id);
                            setRerender((v) => v + 1);
                          }}
                          className="hover:text-[var(--ws-negative)] rounded"
                        >
                          <X className="w-3 h-3" strokeWidth={1.5} />
                        </button>
                      )}
                    </div>
                  );
                })}
                <button
                  onClick={() => {
                    terminalManager.createSession('lne');
                    setRerender((v) => v + 1);
                  }}
                  className="w-7 h-7 flex items-center justify-center hover:bg-[var(--ws-raised)] text-[var(--ws-text-muted)] hover:text-[var(--ws-text-primary)] rounded-md ws-transition"
                  title="New terminal session"
                >
                  <Plus className="w-4 h-4" strokeWidth={1.5} />
                </button>
              </div>

              <span className="text-xs text-[var(--ws-text-muted)] font-mono shrink-0 ml-2">
                cwd: {activeSession.cwd}
              </span>
            </div>

            <div ref={terminalOutputRef} className="flex-1 p-3 overflow-y-auto space-y-1 text-[var(--ws-text-primary)] font-mono text-xs leading-relaxed">
              {activeSession.output.map((line) => {
                if (line.type === 'input') {
                  return (
                    <div key={line.id} className="text-[var(--ws-accent)] font-medium">
                      {line.text}
                    </div>
                  );
                }
                if (line.type === 'error') {
                  return (
                    <div key={line.id} className="text-[var(--ws-negative)]">
                      {line.text}
                    </div>
                  );
                }
                if (line.type === 'success') {
                  return (
                    <div key={line.id} className="text-[var(--ws-positive)] font-medium">
                      {line.text}
                    </div>
                  );
                }
                if (line.type === 'info') {
                  return (
                    <div key={line.id} className="text-[var(--ws-text-muted)]">
                      {line.text}
                    </div>
                  );
                }
                return (
                  <div key={line.id} className="text-[var(--ws-text-secondary)] whitespace-pre-wrap">
                    {line.text}
                  </div>
                );
              })}
            </div>

            <form onSubmit={handleCommandSubmit} className="flex items-center gap-2 px-3 py-2 border-t border-[var(--ws-border)] bg-[var(--ws-surface)]">
              <span className="text-[var(--ws-accent)] font-medium">$</span>
              <input
                type="text"
                value={terminalInput}
                onChange={(e) => setTerminalInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="lne search, lne new, git status, ls"
                className="ws-no-focus-ring flex-1 bg-transparent text-[var(--ws-text-primary)] outline-none font-mono text-xs"
                autoFocus
              />
              <button
                type="submit"
                className="p-1 text-[var(--ws-text-muted)] hover:text-[var(--ws-text-primary)] ws-transition"
                title="Run command"
              >
                <Send className="w-4 h-4" strokeWidth={1.5} />
              </button>
            </form>
          </div>
        )}

        {/* GIT TAB */}
        {activeBottomTab === 'git' && (
          <div className="h-full flex flex-col md:flex-row divide-y md:divide-y-0 md:divide-x divide-[var(--ws-border)] overflow-hidden">
            <div className="w-full md:w-80 shrink-0 max-h-[55%] md:max-h-none p-3 flex flex-col overflow-y-auto bg-[var(--ws-bg)] font-mono text-xs">
              {/* Branch Selector */}
              <div className="flex items-center justify-between mb-3 pb-2 border-b border-[var(--ws-border)]">
                <div className="flex items-center gap-2 text-[var(--ws-text-primary)]">
                  <FolderGit2 className="w-4 h-4 text-[var(--ws-text-secondary)]" strokeWidth={1.5} />
                  <select
                    value={gitStatus?.currentBranch}
                    onChange={(e) => checkoutBranch(e.target.value)}
                    className="h-7 bg-[var(--ws-surface)] border border-[var(--ws-border)] rounded-lg px-2 text-xs text-[var(--ws-text-primary)] outline-none"
                  >
                    {gitStatus?.branches.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </div>

                {isCreatingBranch ? (
                  <div className="flex items-center gap-1">
                    <input
                      type="text"
                      placeholder="Branch name"
                      value={newBranchInput}
                      onChange={(e) => setNewBranchInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleCreateBranch();
                        if (e.key === 'Escape') setIsCreatingBranch(false);
                      }}
                      autoFocus
                      className="w-28 h-7 bg-[var(--ws-surface)] border border-[var(--ws-accent)] rounded-lg px-2 text-xs text-[var(--ws-text-primary)] outline-none"
                    />
                    <button
                      onClick={handleCreateBranch}
                      className="p-1 text-[var(--ws-accent)] hover:opacity-80"
                    >
                      <Check className="w-4 h-4" strokeWidth={1.5} />
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => setIsCreatingBranch(true)}
                      className="h-7 flex items-center gap-1 px-2 rounded-lg text-xs font-sans text-[var(--ws-text-secondary)] hover:text-[var(--ws-text-primary)] hover:bg-[var(--ws-raised)] ws-transition"
                      title="Create branch"
                    >
                      <PlusCircle className="w-4 h-4" strokeWidth={1.5} />
                      <span>Branch</span>
                    </button>
                    {gitStatus && gitStatus.branches.length > 1 && (
                      <button
                        onClick={async () => {
                          const target = gitStatus.branches.find((b) => b !== gitStatus.currentBranch);
                          if (!target) return;
                          const ok = await confirmAction({
                            title: 'Delete branch',
                            message: `Delete branch "${target}"?`,
                            confirmLabel: 'Delete',
                            destructive: true,
                          });
                          if (ok) {
                            await deleteBranch(target);
                            notify(`Deleted branch ${target}`, 'info');
                          }
                        }}
                        className="p-1 rounded-lg text-[var(--ws-text-muted)] hover:text-[var(--ws-negative)] ws-transition"
                        title="Delete branch"
                      >
                        <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Staged Files */}
              <div className="mb-3">
                <div className="flex items-center justify-between text-xs font-sans font-medium text-[var(--ws-text-muted)] mb-1.5 tabular-nums">
                  <span>Staged ({gitStatus?.files.filter((f) => f.staged).length || 0})</span>
                  {gitStatus?.files.some((f) => f.staged) && (
                    <button
                      onClick={unstageAllFiles}
                      className="text-xs text-[var(--ws-text-secondary)] hover:text-[var(--ws-text-primary)]"
                    >
                      Unstage all
                    </button>
                  )}
                </div>
                <div className="space-y-1">
                  {gitStatus?.files
                    .filter((f) => f.staged)
                    .map((file) => (
                      <div
                        key={file.path}
                        className="flex items-center justify-between h-8 px-2 rounded-lg bg-[var(--ws-surface)] border border-[var(--ws-border)] text-[var(--ws-text-primary)]"
                      >
                        <span
                          onClick={() => loadDiff(file.path)}
                          className="truncate cursor-pointer hover:text-[var(--ws-accent)] text-xs ws-transition"
                        >
                          {file.path}
                        </span>
                        <button
                          onClick={() => unstageFile(file.path)}
                          className="p-1 hover:bg-[var(--ws-raised)] rounded text-[var(--ws-text-muted)] hover:text-[var(--ws-text-primary)] ws-transition"
                          title="Unstage"
                        >
                          <Minus className="w-3.5 h-3.5" strokeWidth={1.5} />
                        </button>
                      </div>
                    ))}
                </div>
              </div>

              {/* Unstaged Files */}
              <div className="mb-3">
                <div className="flex items-center justify-between text-xs font-sans font-medium text-[var(--ws-text-muted)] mb-1.5 tabular-nums">
                  <span>Changes ({gitStatus?.files.filter((f) => !f.staged).length || 0})</span>
                  {gitStatus?.files.some((f) => !f.staged) && (
                    <button
                      onClick={stageAllFiles}
                      className="text-xs text-[var(--ws-text-secondary)] hover:text-[var(--ws-text-primary)]"
                    >
                      Stage all
                    </button>
                  )}
                </div>
                <div className="space-y-1">
                  {gitStatus?.files
                    .filter((f) => !f.staged)
                    .map((file) => (
                      <div
                        key={file.path}
                        className="flex items-center justify-between h-8 px-2 rounded-lg bg-[var(--ws-surface)] border border-[var(--ws-border)] text-[var(--ws-text-primary)]"
                      >
                        <span
                          onClick={() => loadDiff(file.path)}
                          className="truncate cursor-pointer hover:text-[var(--ws-accent)] text-xs ws-transition"
                        >
                          {file.path}
                        </span>
                        <div className="flex items-center gap-0.5 shrink-0">
                          <button
                            onClick={async () => {
                              const ok = await confirmAction({
                                title: 'Discard changes',
                                message: `Discard local changes to "${file.path}"?`,
                                confirmLabel: 'Discard',
                                destructive: true,
                              });
                              if (ok) {
                                await discardFile(file.path);
                                notify(`Discarded changes to ${file.path}`, 'info');
                              }
                            }}
                            className="p-1 hover:bg-[var(--ws-raised)] rounded text-[var(--ws-text-muted)] hover:text-[var(--ws-negative)] ws-transition"
                            title="Discard changes"
                          >
                            <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.5} />
                          </button>
                          <button
                            onClick={() => stageFile(file.path)}
                            className="p-1 hover:bg-[var(--ws-raised)] rounded text-[var(--ws-text-muted)] hover:text-[var(--ws-text-primary)] ws-transition"
                            title="Stage"
                          >
                            <Plus className="w-3.5 h-3.5" strokeWidth={1.5} />
                          </button>
                        </div>
                      </div>
                    ))}
                </div>
              </div>

              {/* Commit & Sync Box */}
              <div className="mt-auto pt-3 border-t border-[var(--ws-border)] flex flex-col gap-2 font-sans">
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Commit message"
                    value={commitMessage}
                    onChange={(e) => setCommitMessage(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleCommitSubmit();
                    }}
                    className="flex-1 h-8 bg-[var(--ws-surface)] border border-[var(--ws-border)] focus:border-[var(--ws-accent)] rounded-lg px-3 text-xs text-[var(--ws-text-primary)] outline-none"
                  />
                  <button
                    onClick={handleCommitSubmit}
                    className="h-8 px-3 bg-[var(--ws-text-primary)] text-[var(--ws-bg-deep)] hover:opacity-90 rounded-lg font-medium flex items-center gap-1.5 ws-transition"
                  >
                    <Check className="w-4 h-4" strokeWidth={1.5} />
                    <span>Commit</span>
                  </button>
                </div>
                <button
                  onClick={async () => {
                    if (!connectedGitHubRepo) {
                      setIsGitHubModalOpen(true);
                      return;
                    }
                    try {
                      const res = await pushAllChangesToGitHub(commitMessage.trim() || undefined);
                      setCommitMessage('');
                      notify(res.output || 'Pushed to GitHub', 'success');
                    } catch (err: any) {
                      notify(err.message || 'Push failed', 'error');
                    }
                  }}
                  className="w-full h-8 rounded-lg bg-[var(--ws-accent)] hover:bg-[var(--ws-accent-hover)] text-white dark:text-[#0f0f10] font-medium text-xs ws-transition"
                >
                  {connectedGitHubRepo ? 'Commit and push to GitHub' : 'Connect GitHub to sync'}
                </button>
              </div>
            </div>

            {/* Visual Diff Viewer */}
            <div className="flex-1 min-h-0 p-3 overflow-hidden bg-[var(--ws-surface)]">
              {activeDiff ? (
                <DiffViewer
                  diff={activeDiff}
                  isStaged={gitStatus?.files.find((f) => f.path === activeDiff.file)?.staged}
                  onToggleStage={() => {
                    const item = gitStatus?.files.find((f) => f.path === activeDiff.file);
                    if (item?.staged) {
                      unstageFile(item.path);
                    } else if (item) {
                      stageFile(item.path);
                    }
                  }}
                />
              ) : (
                <div className="h-full flex items-center justify-center text-[var(--ws-text-muted)]">
                  Select a modified file to inspect line diff
                </div>
              )}
            </div>
          </div>
        )}

        {/* COMMIT HISTORY TAB */}
        {activeBottomTab === 'history' && (
          <CommitHistory
            commits={commitLog}
            remotes={gitStatus?.remotes || []}
            ahead={gitStatus?.ahead || 0}
            behind={gitStatus?.behind || 0}
            activeCommitDetail={activeCommitDetail}
            onFetch={fetchRemote}
            onPush={pushRemote}
            onPull={pullRemote}
            onInspectCommit={loadCommitDetails}
            onRollback={rollbackToCommit}
          />
        )}

        {/* PULL REQUESTS & RELEASES TAB */}
        {activeBottomTab === 'prs' && (
          <div className="h-full flex flex-col md:flex-row divide-y md:divide-y-0 md:divide-x divide-[var(--ws-border)] overflow-y-auto md:overflow-hidden text-xs">
            <div className="flex-1 p-4 md:overflow-y-auto space-y-3 bg-[var(--ws-bg)]">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-medium text-[var(--ws-text-primary)] tabular-nums">
                  <GitPullRequest className="w-4 h-4 text-[var(--ws-text-secondary)]" strokeWidth={1.5} />
                  <span>Pull requests ({pullRequests.length})</span>
                </div>
                <span className="font-mono text-xs text-[var(--ws-text-muted)]">
                  branch: {gitStatus?.currentBranch || 'main'}
                </span>
              </div>

              {prFeedback && (
                <div className="p-2.5 rounded-lg bg-[var(--ws-surface)] border border-[var(--ws-border)] text-[var(--ws-text-primary)] font-mono text-xs">
                  {prFeedback}
                </div>
              )}

              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!prTitle.trim() || !gitStatus) return;
                  setPrFeedback(null);
                  try {
                    const pr = await createPullRequest({
                      title: prTitle.trim(),
                      head: gitStatus.currentBranch,
                      base: prBase.trim() || 'main',
                      body: prBody.trim(),
                    });
                    setPrTitle('');
                    setPrBody('');
                    setPrFeedback(`Created PR #${pr.number}: ${pr.title}`);
                  } catch (err: any) {
                    setPrFeedback(`PR error: ${err.message}`);
                  }
                }}
                className="p-3 rounded-xl bg-[var(--ws-surface)] border border-[var(--ws-border)] space-y-2"
              >
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input
                    type="text"
                    value={prTitle}
                    onChange={(e) => setPrTitle(e.target.value)}
                    placeholder="Pull request title"
                    className="sm:col-span-2 h-8 bg-[var(--ws-bg)] border border-[var(--ws-border)] rounded-lg px-3 text-xs text-[var(--ws-text-primary)] outline-none focus:border-[var(--ws-accent)]"
                  />
                  <input
                    type="text"
                    value={prBase}
                    onChange={(e) => setPrBase(e.target.value)}
                    placeholder="Base branch"
                    className="h-8 bg-[var(--ws-bg)] border border-[var(--ws-border)] rounded-lg px-3 text-xs text-[var(--ws-text-primary)] font-mono outline-none focus:border-[var(--ws-accent)]"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={prBody}
                    onChange={(e) => setPrBody(e.target.value)}
                    placeholder="Description (optional)"
                    className="flex-1 h-8 bg-[var(--ws-bg)] border border-[var(--ws-border)] rounded-lg px-3 text-xs text-[var(--ws-text-primary)] outline-none focus:border-[var(--ws-accent)]"
                  />
                  <button
                    type="submit"
                    disabled={!prTitle.trim()}
                    className="h-8 px-3 rounded-lg bg-[var(--ws-text-primary)] text-[var(--ws-bg-deep)] hover:opacity-90 font-medium disabled:opacity-40 shrink-0 ws-transition"
                  >
                    Create PR
                  </button>
                </div>
              </form>

              <div className="space-y-2">
                {pullRequests.length > 0 ? (
                  pullRequests.map((pr) => (
                    <div
                      key={pr.number}
                      className="p-3 rounded-xl bg-[var(--ws-surface)] border border-[var(--ws-border)] flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 font-medium text-[var(--ws-text-primary)]">
                          <span className="font-mono text-[var(--ws-accent)] tabular-nums">#{pr.number}</span>
                          <span className="truncate">{pr.title}</span>
                          {pr.htmlUrl && (
                            <a
                              href={pr.htmlUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="text-[var(--ws-text-muted)] hover:text-[var(--ws-text-primary)]"
                            >
                              <ExternalLink className="w-3.5 h-3.5" strokeWidth={1.5} />
                            </a>
                          )}
                        </div>
                        <div className="text-[11px] font-mono text-[var(--ws-text-muted)] mt-1">
                          {pr.headBranch} → {pr.baseBranch} · {pr.author}
                        </div>
                      </div>

                      {pr.state === 'open' && (
                        <button
                          onClick={async () => {
                            try {
                              const msg = await mergePullRequest(pr.number, 'merge');
                              setPrFeedback(msg);
                            } catch (err: any) {
                              setPrFeedback(`Merge error: ${err.message}`);
                            }
                          }}
                          className="h-7 flex items-center gap-1.5 px-2.5 rounded-lg bg-[var(--ws-raised)] border border-[var(--ws-border)] hover:border-[var(--ws-border-strong)] text-[var(--ws-text-primary)] font-medium text-xs shrink-0 ws-transition"
                        >
                          <GitMerge className="w-3.5 h-3.5" strokeWidth={1.5} />
                          <span>Merge</span>
                        </button>
                      )}
                    </div>
                  ))
                ) : (
                  <div className="text-[var(--ws-text-muted)] py-4 text-center">
                    No open pull requests
                  </div>
                )}
              </div>
            </div>

            <div className="w-full md:w-80 shrink-0 p-4 md:overflow-y-auto space-y-3 bg-[var(--ws-surface)]">
              <div className="flex items-center gap-2 font-medium text-[var(--ws-text-primary)] tabular-nums">
                <Tag className="w-4 h-4 text-[var(--ws-text-secondary)]" strokeWidth={1.5} />
                <span>Tags & releases ({tags.length})</span>
              </div>

              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!tagInput.trim()) return;
                  setPrFeedback(null);
                  try {
                    const created = await createTagOrRelease({
                      tagName: tagInput.trim(),
                      name: releaseTitle.trim() || tagInput.trim(),
                      createRelease: true,
                    });
                    setTagInput('');
                    setReleaseTitle('');
                    setPrFeedback(`Published release ${created.name}`);
                  } catch (err: any) {
                    setPrFeedback(`Release error: ${err.message}`);
                  }
                }}
                className="p-3 rounded-xl bg-[var(--ws-bg)] border border-[var(--ws-border)] space-y-2"
              >
                <input
                  type="text"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  placeholder="Tag (v0.2.0)"
                  className="w-full h-8 bg-[var(--ws-surface)] border border-[var(--ws-border)] rounded-lg px-3 text-xs text-[var(--ws-text-primary)] font-mono outline-none focus:border-[var(--ws-accent)]"
                />
                <input
                  type="text"
                  value={releaseTitle}
                  onChange={(e) => setReleaseTitle(e.target.value)}
                  placeholder="Release title (optional)"
                  className="w-full h-8 bg-[var(--ws-surface)] border border-[var(--ws-border)] rounded-lg px-3 text-xs text-[var(--ws-text-primary)] outline-none focus:border-[var(--ws-accent)]"
                />
                <button
                  type="submit"
                  disabled={!tagInput.trim()}
                  className="w-full h-8 rounded-lg bg-[var(--ws-text-primary)] text-[var(--ws-bg-deep)] hover:opacity-90 font-medium disabled:opacity-40 ws-transition"
                >
                  Publish release
                </button>
              </form>

              <div className="space-y-1.5">
                {tags.map((t) => (
                  <div
                    key={t.name}
                    className="p-2.5 rounded-lg bg-[var(--ws-bg)] border border-[var(--ws-border)] flex items-center justify-between gap-2 font-mono text-xs"
                  >
                    <span className="font-medium text-[var(--ws-text-primary)] truncate">{t.name}</span>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-[var(--ws-text-muted)] tabular-nums">{t.sha.slice(0, 7)}</span>
                      {t.htmlUrl && (
                        <a
                          href={t.htmlUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[var(--ws-text-muted)] hover:text-[var(--ws-text-primary)]"
                        >
                          <ExternalLink className="w-3.5 h-3.5" strokeWidth={1.5} />
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* DIAGNOSTICS TAB */}
        {activeBottomTab === 'diagnostics' && (
          <div className="p-4 font-mono text-xs text-[var(--ws-text-secondary)] space-y-2.5 select-text bg-[var(--ws-bg)] h-full overflow-y-auto tabular-nums">
            <div className="flex items-center gap-2.5">
              <span className="w-2 h-2 rounded-full bg-[var(--ws-positive)] shrink-0" />
              <span>Filesystem adapter: Virtual Memory FS</span>
            </div>
            <div className="flex items-center gap-2.5">
              <span className="w-2 h-2 rounded-full bg-[var(--ws-positive)] shrink-0" />
              <span>Git engine: {gitStatus?.currentBranch}, {commitLog.length} commits</span>
            </div>
            <div className="flex items-center gap-2.5">
              <span className="w-2 h-2 rounded-full bg-[var(--ws-positive)] shrink-0" />
              <span>Terminal manager: {sessions.length} active session(s)</span>
            </div>
            <div className="flex items-center gap-2.5">
              <span className="w-2 h-2 rounded-full bg-[var(--ws-positive)] shrink-0" />
              <span>Search index: Okapi BM25 (.lne/index.json)</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
