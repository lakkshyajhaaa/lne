import React, { useState } from 'react';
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
  FolderGit2
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext.js';
import { DiffViewer } from './DiffViewer.js';
import { CommitHistory } from './CommitHistory.js';

export const BottomPanel: React.FC = () => {
  const {
    gitStatus,
    commitLog,
    activeDiff,
    isGitOpen,
    isTerminalOpen,
    terminalManager,
    setIsGitOpen,
    setIsTerminalOpen,
    stageFile,
    unstageFile,
    stageAllFiles,
    unstageAllFiles,
    commitChanges,
    loadDiff,
    createBranch,
    checkoutBranch,
    pushRemote,
    pullRemote,
  } = useWorkspace();

  const [activeTab, setActiveTab] = useState<'terminal' | 'git' | 'history' | 'diagnostics'>('terminal');
  const [terminalInput, setTerminalInput] = useState('');
  const [commitMessage, setCommitMessage] = useState('');
  const [newBranchInput, setNewBranchInput] = useState('');
  const [isCreatingBranch, setIsCreatingBranch] = useState(false);
  const [, setRerender] = useState(0);

  const activeSession = terminalManager.getActiveSession();
  const sessions = terminalManager.getSessions();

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
    if (!commitMessage.trim()) return;
    try {
      await commitChanges(commitMessage.trim());
      setCommitMessage('');
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleCreateBranch = async () => {
    if (!newBranchInput.trim()) return;
    await createBranch(newBranchInput.trim());
    setNewBranchInput('');
    setIsCreatingBranch(false);
  };

  return (
    <div className="h-72 border-t border-lne-border bg-lne-surface/95 backdrop-blur-sm flex flex-col shrink-0 select-none text-xs transition-colors duration-200">
      {/* Top Tab Bar: Tactile Pill Switcher */}
      <div className="flex items-center justify-between border-b border-lne-border bg-lne-paper/60 px-3 py-1.5">
        <div className="flex items-center bg-lne-paper p-1 rounded-full border border-lne-border gap-1 font-mono">
          <button
            onClick={() => {
              setActiveTab('terminal');
              setIsTerminalOpen(true);
            }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full transition-all ${
              activeTab === 'terminal'
                ? 'bg-[#171717] text-white dark:bg-[#FFCA08] dark:text-[#171717] font-bold shadow-sm'
                : 'text-lne-text-secondary hover:text-lne-text hover:bg-lne-elevated/60'
            }`}
          >
            <TerminalIcon className="w-3.5 h-3.5" />
            <span className="font-sans">Terminal</span>
          </button>

          <button
            onClick={() => {
              setActiveTab('git');
              setIsGitOpen(true);
            }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full transition-all ${
              activeTab === 'git'
                ? 'bg-[#171717] text-white dark:bg-[#FFCA08] dark:text-[#171717] font-bold shadow-sm'
                : 'text-lne-text-secondary hover:text-lne-text hover:bg-lne-elevated/60'
            }`}
          >
            <GitBranch className="w-3.5 h-3.5" />
            <span className="font-sans">Git Staging & Diff</span>
            {gitStatus?.files && gitStatus.files.length > 0 && (
              <span className="w-1.5 h-1.5 rounded-full bg-[#FF5B18]" />
            )}
          </button>

          <button
            onClick={() => {
              setActiveTab('history');
              setIsGitOpen(true);
            }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full transition-all ${
              activeTab === 'history'
                ? 'bg-[#171717] text-white dark:bg-[#FFCA08] dark:text-[#171717] font-bold shadow-sm'
                : 'text-lne-text-secondary hover:text-lne-text hover:bg-lne-elevated/60'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            <span className="font-sans">Commits</span>
          </button>

          <button
            onClick={() => setActiveTab('diagnostics')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full transition-all ${
              activeTab === 'diagnostics'
                ? 'bg-[#171717] text-white dark:bg-[#FFCA08] dark:text-[#171717] font-bold shadow-sm'
                : 'text-lne-text-secondary hover:text-lne-text hover:bg-lne-elevated/60'
            }`}
          >
            <Activity className="w-3.5 h-3.5" />
            <span className="font-sans">Diagnostics</span>
          </button>
        </div>

        <button
          onClick={() => {
            setIsGitOpen(false);
            setIsTerminalOpen(false);
          }}
          className="p-1.5 text-lne-text-muted hover:text-lne-text hover:bg-lne-elevated rounded-lg transition-colors"
          title="Close Panel"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Panel Body */}
      <div className="flex-1 overflow-hidden">
        {/* TERMINAL TAB */}
        {activeTab === 'terminal' && (
          <div className="h-full flex flex-col font-mono text-xs bg-lne-paper/90 dark:bg-brand-ink overflow-hidden select-text">
            {/* Terminal Session Tabs Strip */}
            <div className="flex items-center justify-between border-b border-lne-border bg-lne-surface/80 px-3 py-1 font-sans">
              <div className="flex items-center gap-1.5 overflow-x-auto">
                {sessions.map((s) => {
                  const isActive = s.id === activeSession.id;
                  return (
                    <div
                      key={s.id}
                      onClick={() => {
                        terminalManager.setActiveSession(s.id);
                        setRerender((v) => v + 1);
                      }}
                      className={`flex items-center gap-2 px-3 py-1 rounded-lg cursor-pointer transition-all font-mono text-xs ${
                        isActive
                          ? 'bg-lne-paper text-lne-accent font-medium border border-lne-border shadow-tactile-sm'
                          : 'text-lne-text-muted hover:text-lne-text hover:bg-lne-elevated'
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
                          className="hover:text-rose-500 ml-1 rounded"
                        >
                          <X className="w-2.5 h-2.5" />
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
                  className="p-1 hover:bg-lne-elevated text-lne-text-muted hover:text-lne-text rounded-md transition-colors"
                  title="New Terminal Session"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>

              <span className="text-[11px] text-lne-text-muted font-mono">
                cwd: {activeSession.cwd}
              </span>
            </div>

            {/* Terminal Output */}
            <div className="flex-1 p-3.5 overflow-y-auto space-y-1.5 text-lne-text font-mono text-xs leading-relaxed">
              {activeSession.output.map((line) => {
                if (line.type === 'input') {
                  return (
                    <div key={line.id} className="text-brand-coral font-semibold">
                      {line.text}
                    </div>
                  );
                }
                if (line.type === 'error') {
                  return (
                    <div key={line.id} className="text-rose-600 dark:text-rose-400">
                      {line.text}
                    </div>
                  );
                }
                if (line.type === 'success') {
                  return (
                    <div key={line.id} className="text-emerald-600 dark:text-emerald-400 font-medium">
                      {line.text}
                    </div>
                  );
                }
                if (line.type === 'info') {
                  return (
                    <div key={line.id} className="text-lne-text-muted italic">
                      {line.text}
                    </div>
                  );
                }
                return (
                  <div key={line.id} className="text-lne-text-secondary whitespace-pre-wrap">
                    {line.text}
                  </div>
                );
              })}
            </div>

            {/* Input Line */}
            <form onSubmit={handleCommandSubmit} className="flex items-center gap-2 p-2.5 border-t border-lne-border bg-lne-surface/90">
              <span className="text-brand-coral font-bold pl-1">$</span>
              <input
                type="text"
                value={terminalInput}
                onChange={(e) => setTerminalInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="lne search, lne new, git status, ls..."
                className="flex-1 bg-transparent text-lne-text outline-none font-mono text-xs"
                autoFocus
              />
              <button type="submit" className="p-1 text-lne-text-muted hover:text-brand-coral transition-colors">
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        )}

        {/* GIT TAB (STAGING & VISUAL DIFF) */}
        {activeTab === 'git' && (
          <div className="h-full flex divide-x divide-lne-border">
            {/* Left: Changed Files list & Commit box */}
            <div className="w-80 p-3.5 flex flex-col overflow-y-auto bg-lne-paper/40 font-mono text-xs">
              {/* Branch Selector */}
              <div className="flex items-center justify-between mb-3 pb-2.5 border-b border-lne-border">
                <div className="flex items-center gap-2 font-medium text-lne-text">
                  <FolderGit2 className="w-4 h-4 text-[#FF5B18]" />
                  <select
                    value={gitStatus?.currentBranch}
                    onChange={(e) => checkoutBranch(e.target.value)}
                    className="bg-white dark:bg-[#20201D] border border-lne-border rounded-full px-2.5 py-1 text-xs text-lne-text outline-none shadow-xs"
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
                      placeholder="Branch name..."
                      value={newBranchInput}
                      onChange={(e) => setNewBranchInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleCreateBranch();
                        if (e.key === 'Escape') setIsCreatingBranch(false);
                      }}
                      autoFocus
                      className="w-28 bg-white dark:bg-[#20201D] border border-[#FF5B18] rounded-full px-2.5 py-0.5 text-xs text-lne-text outline-none"
                    />
                    <button
                      onClick={handleCreateBranch}
                      className="p-1 text-[#FF5B18] hover:text-[#E04B0E]"
                    >
                      <Check className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => setIsCreatingBranch(true)}
                    className="flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] text-lne-text-secondary hover:text-[#FF5B18] hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
                    title="Create Branch"
                  >
                    <PlusCircle className="w-3.5 h-3.5" />
                    <span>Branch</span>
                  </button>
                )}
              </div>

              {/* Staged Files Section */}
              <div className="mb-3">
                <div className="flex items-center justify-between text-[11px] font-semibold text-lne-text-muted uppercase mb-1.5 font-mono">
                  <span>Staged ({gitStatus?.files.filter((f) => f.staged).length || 0})</span>
                  {gitStatus?.files.some((f) => f.staged) && (
                    <button
                      onClick={unstageAllFiles}
                      className="text-[10px] text-lne-text-muted hover:text-brand-coral lowercase"
                    >
                      Unstage All
                    </button>
                  )}
                </div>
                <div className="space-y-1">
                  {gitStatus?.files
                    .filter((f) => f.staged)
                    .map((file) => (
                      <div
                        key={file.path}
                        className="flex items-center justify-between py-1.5 px-2 rounded-lg bg-lne-surface border border-lne-border shadow-tactile-sm text-lne-text"
                      >
                        <span
                          onClick={() => loadDiff(file.path)}
                          className="truncate cursor-pointer hover:text-brand-coral text-xs"
                        >
                          {file.path}
                        </span>
                        <button
                          onClick={() => unstageFile(file.path)}
                          className="p-1 hover:bg-lne-elevated rounded-md text-lne-text-muted hover:text-brand-coral transition-colors"
                          title="Unstage"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                </div>
              </div>

              {/* Unstaged Files Section */}
              <div className="mb-3">
                <div className="flex items-center justify-between text-[11px] font-semibold text-lne-text-muted uppercase mb-1.5 font-mono">
                  <span>Changes ({gitStatus?.files.filter((f) => !f.staged).length || 0})</span>
                  {gitStatus?.files.some((f) => !f.staged) && (
                    <button
                      onClick={stageAllFiles}
                      className="text-[10px] text-lne-text-muted hover:text-brand-coral lowercase"
                    >
                      Stage All
                    </button>
                  )}
                </div>
                <div className="space-y-1">
                  {gitStatus?.files
                    .filter((f) => !f.staged)
                    .map((file) => (
                      <div
                        key={file.path}
                        className="flex items-center justify-between py-1.5 px-2 rounded-lg bg-lne-surface border border-lne-border shadow-tactile-sm text-lne-text"
                      >
                        <span
                          onClick={() => loadDiff(file.path)}
                          className="truncate cursor-pointer hover:text-brand-coral text-xs"
                        >
                          {file.path}
                        </span>
                        <button
                          onClick={() => stageFile(file.path)}
                          className="p-1 hover:bg-lne-elevated rounded-md text-brand-coral transition-colors"
                          title="Stage"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                </div>
              </div>

              {/* Commit Input Box */}
              <div className="mt-auto pt-2.5 border-t border-lne-border flex gap-2">
                <input
                  type="text"
                  placeholder="Commit message..."
                  value={commitMessage}
                  onChange={(e) => setCommitMessage(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleCommitSubmit();
                  }}
                  className="flex-1 bg-white dark:bg-[#20201D] border border-lne-border rounded-full px-3.5 py-1.5 text-xs text-lne-text outline-none shadow-xs"
                />
                <button
                  onClick={handleCommitSubmit}
                  className="px-4 py-1.5 bg-[#171717] dark:bg-[#FFCA08] hover:bg-[#FF5B18] text-white dark:text-[#171717] rounded-full font-bold flex items-center gap-1.5 shadow-sm transition-all"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Commit</span>
                </button>
              </div>
            </div>

            {/* Right: Visual Diff Viewer */}
            <div className="flex-1 p-3 overflow-hidden bg-lne-surface">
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
                <div className="h-full flex items-center justify-center text-lne-text-muted italic">
                  Select a modified note to view unified line diff
                </div>
              )}
            </div>
          </div>
        )}

        {/* COMMIT HISTORY TAB */}
        {activeTab === 'history' && (
          <CommitHistory
            commits={commitLog}
            remotes={gitStatus?.remotes || []}
            ahead={gitStatus?.ahead || 0}
            behind={gitStatus?.behind || 0}
            onPush={pushRemote}
            onPull={pullRemote}
          />
        )}

        {/* DIAGNOSTICS TAB */}
        {activeTab === 'diagnostics' && (
          <div className="p-5 font-mono text-xs text-lne-text-secondary space-y-3 select-text bg-lne-paper h-full overflow-y-auto">
            <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400">
              <span className="w-2.5 h-2.5 rounded-full bg-brand-sage" />
              <span>Core Filesystem Adapter: Active (Virtual Memory FS)</span>
            </div>
            <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400">
              <span className="w-2.5 h-2.5 rounded-full bg-brand-sage" />
              <span>Git Integration Engine: Online ({gitStatus?.currentBranch}, {commitLog.length} commits)</span>
            </div>
            <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400">
              <span className="w-2.5 h-2.5 rounded-full bg-brand-sage" />
              <span>Integrated Terminal Manager: Active ({sessions.length} sessions)</span>
            </div>
            <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400">
              <span className="w-2.5 h-2.5 rounded-full bg-brand-sage" />
              <span>Full-Text Search Engine: Okapi BM25 Ranking Engine (.lne/index.json)</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
