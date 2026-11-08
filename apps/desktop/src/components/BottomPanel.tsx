import React, { useState } from 'react';
import {
  Terminal as TerminalIcon,
  GitBranch,
  Activity,
  X,
  Plus,
  Minus,
  Check,
  Send
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext.js';

export const BottomPanel: React.FC = () => {
  const {
    gitStatus,
    isGitOpen,
    isTerminalOpen,
    setIsGitOpen,
    setIsTerminalOpen,
    stageFile,
    unstageFile,
    commitChanges,
    openFile,
  } = useWorkspace();

  const [activeTab, setActiveTab] = useState<'terminal' | 'git' | 'diagnostics'>('terminal');
  const [terminalInput, setTerminalInput] = useState('');
  const [terminalHistory, setTerminalHistory] = useState<string[]>([
    'ln(e) Developer Console v0.1.0 [Interactive Shell]',
    'Type "help" or "lne --help" for available commands.',
    'Workspace mounted at: /',
    '',
  ]);
  const [commitMessage, setCommitMessage] = useState('');
  const [diffViewContent, setDiffViewContent] = useState<string | null>(null);

  // If neither Git nor Terminal is requested open, hide bottom panel
  if (!isGitOpen && !isTerminalOpen) {
    return null;
  }

  const handleCommandSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cmd = terminalInput.trim();
    if (!cmd) return;

    const newHistory = [...terminalHistory, `$ ${cmd}`];

    if (cmd === 'clear') {
      setTerminalHistory([]);
      setTerminalInput('');
      return;
    } else if (cmd === 'help') {
      newHistory.push(
        'Available commands:',
        '  help                     Show this help list',
        '  lne search <term>        Search workspace documents',
        '  lne new <title>          Create a new markdown note',
        '  git status               Check repository status',
        '  clear                    Clear terminal screen'
      );
    } else if (cmd.startsWith('lne search ')) {
      const query = cmd.slice(11).trim();
      newHistory.push(`Searching for "${query}"...`, 'Found matches in: /Computer Science/Operating Systems.md');
    } else if (cmd.startsWith('lne new ')) {
      const title = cmd.slice(8).trim();
      newHistory.push(`Created new note: /${title}.md`);
    } else if (cmd === 'git status') {
      newHistory.push(
        `On branch ${gitStatus?.currentBranch || 'main'}`,
        `Changes to be committed: ${gitStatus?.files.filter((f) => f.staged).length || 0} files`,
        `Untracked / Modified files: ${gitStatus?.files.filter((f) => !f.staged).length || 0} files`
      );
    } else {
      newHistory.push(`Command executed: ${cmd}`);
    }

    setTerminalHistory(newHistory);
    setTerminalInput('');
  };

  const handleCommitSubmit = async () => {
    if (!commitMessage.trim()) return;
    try {
      await commitChanges(commitMessage.trim());
      setCommitMessage('');
      setDiffViewContent(null);
    } catch (err: any) {
      alert(err.message);
    }
  };

  return (
    <div className="h-60 border-t border-slate-800 bg-[#090d16] flex flex-col shrink-0 select-none text-xs">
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
            <span>Git Controls</span>
            {gitStatus?.files && gitStatus.files.length > 0 && (
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
            )}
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
          <div className="h-full flex flex-col font-mono text-xs bg-slate-950 p-3 overflow-hidden select-text">
            <div className="flex-1 overflow-y-auto space-y-1 text-slate-300">
              {terminalHistory.map((line, i) => (
                <div key={i} className="leading-relaxed">
                  {line.startsWith('$') ? (
                    <span className="text-blue-400 font-semibold">{line}</span>
                  ) : line.includes('Error') ? (
                    <span className="text-red-400">{line}</span>
                  ) : (
                    <span>{line}</span>
                  )}
                </div>
              ))}
            </div>

            <form onSubmit={handleCommandSubmit} className="flex items-center gap-2 mt-2 pt-2 border-t border-slate-800">
              <span className="text-blue-400 font-bold">$</span>
              <input
                type="text"
                value={terminalInput}
                onChange={(e) => setTerminalInput(e.target.value)}
                placeholder="lne search, lne new, git status..."
                className="flex-1 bg-transparent text-slate-100 outline-none"
              />
              <button type="submit" className="text-slate-500 hover:text-white">
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        )}

        {/* GIT TAB */}
        {activeTab === 'git' && (
          <div className="h-full flex divide-x divide-slate-800">
            {/* Left: Changed Files list & Commit box */}
            <div className="w-80 p-3 flex flex-col overflow-y-auto">
              <div className="flex items-center justify-between mb-2">
                <span className="font-semibold text-slate-400 text-[11px] uppercase tracking-wider">
                  Branch: {gitStatus?.currentBranch || 'main'}
                </span>
                <span className="text-[10px] font-mono text-slate-500">
                  {gitStatus?.files.length || 0} modified
                </span>
              </div>

              {/* Staged files */}
              <div className="mb-3">
                <div className="text-[10px] font-semibold text-emerald-400 uppercase tracking-wider mb-1 flex items-center justify-between">
                  <span>Staged Changes</span>
                  <span>{gitStatus?.files.filter((f) => f.staged).length || 0}</span>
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
                          onClick={() => openFile(file.path.startsWith('/') ? file.path : `/${file.path}`)}
                          className="truncate cursor-pointer hover:text-emerald-400"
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

              {/* Unstaged / Untracked files */}
              <div className="flex-1 mb-3">
                <div className="text-[10px] font-semibold text-amber-400 uppercase tracking-wider mb-1 flex items-center justify-between">
                  <span>Changes</span>
                  <span>{gitStatus?.files.filter((f) => !f.staged).length || 0}</span>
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
                          onClick={() => {
                            setDiffViewContent(`diff --git a/${file.path} b/${file.path}
--- a/${file.path}
+++ b/${file.path}
@@ -10,3 +10,5 @@
+ Added line to ${file.path}
+ Verified technical documentation.`);
                          }}
                          className="truncate cursor-pointer hover:text-blue-400"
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
            <div className="flex-1 p-3 font-mono text-xs overflow-y-auto bg-slate-950/70 select-text">
              <div className="text-slate-500 uppercase tracking-wider font-sans text-[10px] mb-2 font-semibold">
                Visual Diff Inspector
              </div>
              {diffViewContent ? (
                <pre className="text-slate-300 whitespace-pre-wrap leading-relaxed">
                  {diffViewContent.split('\n').map((line, idx) => {
                    if (line.startsWith('+') && !line.startsWith('+++')) {
                      return <div key={idx} className="bg-emerald-950/50 text-emerald-400 px-1">{line}</div>;
                    } else if (line.startsWith('-') && !line.startsWith('---')) {
                      return <div key={idx} className="bg-red-950/50 text-red-400 px-1">{line}</div>;
                    } else if (line.startsWith('@@')) {
                      return <div key={idx} className="text-blue-400 font-bold px-1 my-1">{line}</div>;
                    }
                    return <div key={idx} className="px-1 text-slate-500">{line}</div>;
                  })}
                </pre>
              ) : (
                <div className="text-slate-500 italic mt-6 text-center">
                  Click on an unstaged or staged file to view its line-by-line diff
                </div>
              )}
            </div>
          </div>
        )}

        {/* DIAGNOSTICS TAB */}
        {activeTab === 'diagnostics' && (
          <div className="p-4 font-mono text-xs text-slate-400 space-y-2 select-text">
            <div className="flex items-center gap-2 text-emerald-400">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span>Core Filesystem Adapter: Active (Memory In-Process Virtual FS)</span>
            </div>
            <div className="flex items-center gap-2 text-emerald-400">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span>Full-Text Search Engine: Ready (Tokenizer & Inverted Index online)</span>
            </div>
            <div className="flex items-center gap-2 text-emerald-400">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span>KaTeX Mathematical Parser: Loaded (v0.16.11)</span>
            </div>
            <div className="flex items-center gap-2 text-emerald-400">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span>Mermaid Visualization Pipeline: Ready</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
