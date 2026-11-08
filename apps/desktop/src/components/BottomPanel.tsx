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
    <div className="h-72 border-t border-slate-800 bg-[#090d16] flex flex-col shrink-0 select-none text-xs">
      {/* Tab bar */}
      <div className="flex items-center justify-between border-b border-slate-800 bg-slate-950/80 px-3 py-1">
        <div className="flex items-center gap-1">
          <button
            onClick={() => {
              setActiveTab('terminal');
              setIsTerminalOpen(true);
            }}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded transition-colors ${
              activeTab === 'terminal' ? 'bg-slate-800 text-white font-medium' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <TerminalIcon className="w-3.5 h-3.5" />
            <span>Terminal</span>
          </button>

          <button
            onClick={() => {
              setActiveTab('git');
              setIsGitOpen(true);
            }}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded transition-colors ${
              activeTab === 'git' ? 'bg-slate-800 text-white font-medium' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <GitBranch className="w-3.5 h-3.5" />
            <span>Git Staging & Diff</span>
            {gitStatus?.files && gitStatus.files.length > 0 && (
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
            )}
          </button>

          <button
            onClick={() => {
              setActiveTab('history');
              setIsGitOpen(true);
            }}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded transition-colors ${
              activeTab === 'history' ? 'bg-slate-800 text-white font-medium' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            <span>Commit History</span>
          </button>

          <button
            onClick={() => setActiveTab('diagnostics')}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded transition-colors ${
              activeTab === 'diagnostics' ? 'bg-slate-800 text-white font-medium' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Activity className="w-3.5 h-3.5" />
            <span>Diagnostics</span>
          </button>
        </div>

        <button
          onClick={() => {
            setIsGitOpen(false);
            setIsTerminalOpen(false);
          }}
          className="p-1 text-slate-500 hover:text-white rounded"
          title="Close Bottom Panel"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Panel Body */}
      <div className="flex-1 overflow-hidden">
        {/* TERMINAL TAB */}
        {activeTab === 'terminal' && (
          <div className="h-full flex flex-col font-mono text-xs bg-slate-950 overflow-hidden select-text">
            {/* Terminal Session Tabs Strip */}
            <div className="flex items-center justify-between border-b border-slate-900 bg-slate-950/90 px-3 py-1 font-sans">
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
                      className={`flex items-center gap-1.5 px-2.5 py-0.5 rounded cursor-pointer transition-colors ${
                        isActive
                          ? 'bg-slate-800 text-blue-400 font-medium'
                          : 'text-slate-500 hover:text-slate-300'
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
                          className="hover:text-red-400 ml-1"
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
                  className="p-1 hover:bg-slate-800 text-slate-500 hover:text-white rounded"
                  title="New Terminal Session"
                >
                  <Plus className="w-3 h-3" />
                </button>
              </div>

              <span className="text-[10px] text-slate-600 font-mono">
                cwd: {activeSession.cwd}
              </span>
            </div>

            {/* Terminal Output */}
            <div className="flex-1 p-3 overflow-y-auto space-y-1 text-slate-300">
              {activeSession.output.map((line) => {
                if (line.type === 'input') {
                  return (
                    <div key={line.id} className="text-blue-400 font-semibold leading-relaxed">
                      {line.text}
                    </div>
                  );
                }
                if (line.type === 'error') {
                  return (
                    <div key={line.id} className="text-red-400 leading-relaxed">
                      {line.text}
                    </div>
                  );
                }
                if (line.type === 'success') {
                  return (
                    <div key={line.id} className="text-emerald-400 leading-relaxed">
                      {line.text}
                    </div>
                  );
                }
                if (line.type === 'info') {
                  return (
                    <div key={line.id} className="text-slate-500 italic leading-relaxed">
                      {line.text}
                    </div>
                  );
                }
                return (
                  <div key={line.id} className="text-slate-300 leading-relaxed whitespace-pre-wrap">
                    {line.text}
                  </div>
                );
              })}
            </div>

            {/* Input Line */}
            <form onSubmit={handleCommandSubmit} className="flex items-center gap-2 p-2.5 border-t border-slate-900 bg-slate-950">
              <span className="text-blue-400 font-bold">$</span>
              <input
                type="text"
                value={terminalInput}
                onChange={(e) => setTerminalInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="lne search, lne new, git status, ls..."
                className="flex-1 bg-transparent text-slate-100 outline-none"
                autoFocus
              />
              <button type="submit" className="text-slate-500 hover:text-white">
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        )}

        {/* GIT TAB (STAGING & VISUAL DIFF) */}
        {activeTab === 'git' && (
          <div className="h-full flex divide-x divide-slate-800">
            {/* Left: Changed Files list & Commit box */}
            <div className="w-80 p-3 flex flex-col overflow-y-auto bg-slate-950/60">
              {/* Branch Selector */}
              <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-800/80">
                <div className="flex items-center gap-1.5 font-semibold text-slate-300">
                  <FolderGit2 className="w-4 h-4 text-blue-400" />
                  <select
                    value={gitStatus?.currentBranch || 'main'}
                    onChange={(e) => checkoutBranch(e.target.value)}
                    className="bg-slate-900 border border-slate-700 rounded px-1.5 py-0.5 text-xs text-white outline-none cursor-pointer"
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
                      placeholder="branch name..."
                      value={newBranchInput}
                      onChange={(e) => setNewBranchInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleCreateBranch();
                        if (e.key === 'Escape') setIsCreatingBranch(false);
                      }}
                      autoFocus
                      className="w-24 bg-slate-900 border border-blue-500 rounded px-1.5 py-0.5 text-[11px] text-white outline-none"
                    />
                  </div>
                ) : (
                  <button
                    onClick={() => setIsCreatingBranch(true)}
                    className="p-1 hover:bg-slate-800 text-slate-400 hover:text-white rounded"
                    title="Create Branch"
                  >
                    <PlusCircle className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Staged files */}
              <div className="mb-3">
                <div className="text-[10px] font-semibold text-emerald-400 uppercase tracking-wider mb-1 flex items-center justify-between">
                  <span>Staged ({gitStatus?.files.filter((f) => f.staged).length || 0})</span>
                  <button onClick={unstageAllFiles} className="text-slate-500 hover:text-white text-[10px] normal-case">
                    Unstage All
                  </button>
                </div>
                <div className="space-y-1">
                  {gitStatus?.files
                    .filter((f) => f.staged)
                    .map((file) => (
                      <div
                        key={file.path}
                        className="flex items-center justify-between py-1 px-1.5 rounded bg-emerald-950/20 border border-emerald-500/20 text-slate-300"
                      >
                        <span
                          onClick={() => loadDiff(file.path)}
                          className="truncate cursor-pointer hover:text-emerald-400 text-[11px]"
                        >
                          {file.path}
                        </span>
                        <button
                          onClick={() => unstageFile(file.path)}
                          className="p-0.5 hover:bg-emerald-900/50 rounded text-emerald-400"
                          title="Unstage"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                </div>
              </div>

              {/* Unstaged files */}
              <div className="flex-1 mb-3">
                <div className="text-[10px] font-semibold text-amber-400 uppercase tracking-wider mb-1 flex items-center justify-between">
                  <span>Unstaged ({gitStatus?.files.filter((f) => !f.staged).length || 0})</span>
                  <button onClick={stageAllFiles} className="text-slate-500 hover:text-white text-[10px] normal-case">
                    Stage All
                  </button>
                </div>
                <div className="space-y-1">
                  {gitStatus?.files
                    .filter((f) => !f.staged)
                    .map((file) => (
                      <div
                        key={file.path}
                        className="flex items-center justify-between py-1 px-1.5 rounded bg-slate-900 border border-slate-800 text-slate-300"
                      >
                        <span
                          onClick={() => loadDiff(file.path)}
                          className="truncate cursor-pointer hover:text-blue-400 text-[11px]"
                        >
                          {file.path}
                        </span>
                        <button
                          onClick={() => stageFile(file.path)}
                          className="p-0.5 hover:bg-slate-800 rounded text-blue-400"
                          title="Stage"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                </div>
              </div>

              {/* Commit Input Box */}
              <div className="mt-auto pt-2 border-t border-slate-800 flex gap-2">
                <input
                  type="text"
                  placeholder="Commit message..."
                  value={commitMessage}
                  onChange={(e) => setCommitMessage(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleCommitSubmit();
                  }}
                  className="flex-1 bg-slate-900 border border-slate-700 rounded px-2 py-1 text-xs text-white outline-none"
                />
                <button
                  onClick={handleCommitSubmit}
                  className="px-2.5 py-1 bg-blue-600 hover:bg-blue-500 text-white rounded font-medium flex items-center gap-1"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Commit</span>
                </button>
              </div>
            </div>

            {/* Right: Visual Diff Viewer */}
            <div className="flex-1 p-3 overflow-hidden">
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
                <div className="h-full flex items-center justify-center text-slate-500 italic">
                  Select a modified file to view visual diff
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
          <div className="p-4 font-mono text-xs text-slate-400 space-y-2 select-text">
            <div className="flex items-center gap-2 text-emerald-400">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span>Core Filesystem Adapter: Active (Virtual Memory FS)</span>
            </div>
            <div className="flex items-center gap-2 text-emerald-400">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span>Git Integration Engine: Online ({gitStatus?.currentBranch}, {commitLog.length} commits)</span>
            </div>
            <div className="flex items-center gap-2 text-emerald-400">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span>Integrated Terminal Manager: Active ({sessions.length} sessions)</span>
            </div>
            <div className="flex items-center gap-2 text-emerald-400">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span>Visual Diff Engine: Unified diff parser ready</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
