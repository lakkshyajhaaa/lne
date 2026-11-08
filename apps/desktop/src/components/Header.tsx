import React, { useState } from 'react';
import {
  Columns,
  Eye,
  Edit3,
  Network,
  Save,
  Download,
  GitBranch,
  Terminal,
  Sun,
  Moon,
  ChevronRight,
  Check,
  Archive,
  Blocks
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext.js';

export const Header: React.FC = () => {
  const {
    activeDoc,
    activeFilePath,
    isDirty,
    viewMode,
    theme,
    gitStatus,
    isGitOpen,
    isTerminalOpen,
    setViewMode,
    setTheme,
    saveCurrentFile,
    exportDocument,
    setIsGitOpen,
    setIsTerminalOpen,
    setIsBackupModalOpen,
    setIsPluginsModalOpen,
  } = useWorkspace();

  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [savedBadge, setSavedBadge] = useState(false);

  const handleSave = async () => {
    await saveCurrentFile();
    setSavedBadge(true);
    setTimeout(() => setSavedBadge(false), 1500);
  };

  return (
    <header className="h-12 border-b border-slate-800 bg-[#090d16] flex items-center justify-between px-3 text-sm select-none z-20">
      {/* Brand & Breadcrumbs */}
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-1.5 px-2 py-1 rounded bg-blue-950/40 border border-blue-500/30 group cursor-default" title="ln(e) = 1">
          <span className="font-serif italic font-bold text-base text-blue-400 tracking-wider">ln(e)</span>
          <span className="text-[10px] font-mono text-blue-300/70 opacity-80 group-hover:opacity-100 transition-opacity">=1</span>
        </div>

        <div className="h-4 w-px bg-slate-800" />

        {/* Breadcrumbs */}
        <div className="flex items-center gap-1.5 text-xs text-slate-400 font-mono">
          <span className="text-slate-500">workspace</span>
          {activeFilePath && (
            <>
              <ChevronRight className="w-3 h-3 text-slate-600" />
              <span className="text-slate-200 truncate max-w-[200px]">{activeDoc?.title || activeFilePath}</span>
              {isDirty && (
                <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse ml-1" title="Unsaved changes" />
              )}
            </>
          )}
        </div>
      </div>

      {/* Center View Controls */}
      <div className="flex items-center bg-slate-900/80 p-0.5 rounded-lg border border-slate-800 text-xs">
        <button
          onClick={() => setViewMode('edit')}
          className={`flex items-center gap-1 px-2.5 py-1 rounded-md transition-all ${
            viewMode === 'edit'
              ? 'bg-blue-600 text-white font-medium shadow-sm'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
          }`}
          title="Editor Only"
        >
          <Edit3 className="w-3.5 h-3.5" />
          <span>Editor</span>
        </button>

        <button
          onClick={() => setViewMode('split')}
          className={`flex items-center gap-1 px-2.5 py-1 rounded-md transition-all ${
            viewMode === 'split'
              ? 'bg-blue-600 text-white font-medium shadow-sm'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
          }`}
          title="Split View (Editor + Live Preview)"
        >
          <Columns className="w-3.5 h-3.5" />
          <span>Split</span>
        </button>

        <button
          onClick={() => setViewMode('preview')}
          className={`flex items-center gap-1 px-2.5 py-1 rounded-md transition-all ${
            viewMode === 'preview'
              ? 'bg-blue-600 text-white font-medium shadow-sm'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
          }`}
          title="Live Preview Only"
        >
          <Eye className="w-3.5 h-3.5" />
          <span>Preview</span>
        </button>

        <button
          onClick={() => setViewMode('graph')}
          className={`flex items-center gap-1 px-2.5 py-1 rounded-md transition-all ${
            viewMode === 'graph'
              ? 'bg-blue-600 text-white font-medium shadow-sm'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
          }`}
          title="Knowledge Graph View"
        >
          <Network className="w-3.5 h-3.5" />
          <span>Graph</span>
        </button>
      </div>

      {/* Right Controls: Save, Export, Git, Terminal, Theme */}
      <div className="flex items-center gap-2">
        {/* Save button */}
        <button
          onClick={handleSave}
          disabled={!isDirty && !savedBadge}
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-xs transition-all border ${
            savedBadge
              ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-400'
              : isDirty
              ? 'bg-blue-600 border-blue-500 text-white hover:bg-blue-500'
              : 'bg-slate-900 border-slate-800 text-slate-500 cursor-not-allowed'
          }`}
          title="Save file (Ctrl+S)"
        >
          {savedBadge ? <Check className="w-3.5 h-3.5" /> : <Save className="w-3.5 h-3.5" />}
          <span>{savedBadge ? 'Saved' : 'Save'}</span>
        </button>

        {/* Export dropdown */}
        <div className="relative">
          <button
            onClick={() => setExportMenuOpen(!exportMenuOpen)}
            className="flex items-center gap-1 px-2.5 py-1 rounded text-xs bg-slate-900 border border-slate-800 text-slate-300 hover:bg-slate-800 hover:text-white transition-colors"
            title="Export Document"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export</span>
          </button>

          {exportMenuOpen && (
            <div className="absolute right-0 mt-1 w-36 bg-slate-900 border border-slate-800 rounded-md shadow-xl py-1 z-50 text-xs">
              <button
                onClick={() => {
                  exportDocument('html');
                  setExportMenuOpen(false);
                }}
                className="w-full text-left px-3 py-1.5 text-slate-300 hover:bg-blue-600 hover:text-white transition-colors"
              >
                Export as HTML
              </button>
              <button
                onClick={() => {
                  exportDocument('md');
                  setExportMenuOpen(false);
                }}
                className="w-full text-left px-3 py-1.5 text-slate-300 hover:bg-blue-600 hover:text-white transition-colors"
              >
                Export as Markdown
              </button>
            </div>
          )}
        </div>

        <div className="h-4 w-px bg-slate-800 mx-1" />

        {/* Git toggle */}
        <button
          onClick={() => setIsGitOpen((prev) => !prev)}
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-xs border transition-colors ${
            isGitOpen
              ? 'bg-blue-950/60 border-blue-500/40 text-blue-400'
              : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
          }`}
          title="Toggle Git Panel"
        >
          <GitBranch className="w-3.5 h-3.5" />
          <span className="font-mono text-[11px]">{gitStatus?.currentBranch || 'main'}</span>
          {gitStatus?.files && gitStatus.files.length > 0 && (
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
          )}
        </button>

        {/* Terminal toggle */}
        <button
          onClick={() => setIsTerminalOpen((prev) => !prev)}
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-xs border transition-colors ${
            isTerminalOpen
              ? 'bg-blue-950/60 border-blue-500/40 text-blue-400'
              : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
          }`}
          title="Toggle Terminal Panel"
        >
          <Terminal className="w-3.5 h-3.5" />
          <span>Terminal</span>
        </button>

        {/* Backups */}
        <button
          onClick={() => setIsBackupModalOpen(true)}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded text-xs bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-200 transition-colors"
          title="Workspace Backups & Snapshots"
        >
          <Archive className="w-3.5 h-3.5" />
          <span>Backups</span>
        </button>

        {/* Plugins */}
        <button
          onClick={() => setIsPluginsModalOpen(true)}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded text-xs bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-200 transition-colors"
          title="Sandboxed Plugins & Extensions"
        >
          <Blocks className="w-3.5 h-3.5" />
          <span>Plugins</span>
        </button>

        {/* Theme toggle */}
        <button
          onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
          className="p-1.5 rounded text-slate-400 hover:text-slate-200 hover:bg-slate-800/80 transition-colors"
          title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
        >
          {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
        </button>
      </div>
    </header>
  );
};
