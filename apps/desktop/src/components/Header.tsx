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
  Blocks,
  Globe,
  Menu
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext.js';
import { Wordmark } from './brand/Wordmark.js';

interface HeaderProps {
  onSwitchToWebsite?: () => void;
  onToggleMobileSidebar?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  onSwitchToWebsite,
  onToggleMobileSidebar,
}) => {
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
    <header className="h-12 border-b border-lne-border bg-lne-surface flex items-center justify-between px-3 text-sm select-none z-20 transition-colors duration-200">
      {/* Brand & Breadcrumbs */}
      <div className="flex items-center gap-2 sm:gap-3 min-w-0">
        {/* Mobile Sidebar Hamburger */}
        {onToggleMobileSidebar && (
          <button
            onClick={onToggleMobileSidebar}
            className="md:hidden p-1.5 rounded hover:bg-lne-elevated text-lne-text-secondary hover:text-lne-text"
            title="Toggle File Explorer"
          >
            <Menu className="w-4 h-4" />
          </button>
        )}

        {/* Typographic Wordmark */}
        <Wordmark
          size="md"
          showAnnotation
          onClick={onSwitchToWebsite}
          className="shrink-0"
        />

        <div className="hidden sm:block h-4 w-px bg-lne-border mx-1" />

        {/* Breadcrumbs */}
        <div className="hidden sm:flex items-center gap-1.5 text-xs text-lne-text-secondary font-mono truncate">
          <span className="text-lne-text-muted">workspace</span>
          {activeFilePath && (
            <>
              <ChevronRight className="w-3 h-3 text-lne-border-strong shrink-0" />
              <span className="text-lne-text truncate max-w-[140px] md:max-w-[220px]">
                {activeDoc?.title || activeFilePath}
              </span>
              {isDirty && (
                <span
                  className="w-2 h-2 rounded-full bg-lne-accent animate-pulse ml-1 shrink-0"
                  title="Unsaved changes"
                />
              )}
            </>
          )}
        </div>
      </div>

      {/* Center View Controls (Segmented Switcher) */}
      <div className="flex items-center bg-lne-paper p-0.5 rounded-lg border border-lne-border text-xs">
        <button
          onClick={() => setViewMode('edit')}
          className={`flex items-center gap-1 px-2 sm:px-2.5 py-1 rounded-md transition-all ${
            viewMode === 'edit'
              ? 'bg-lne-accent text-white font-medium shadow-sm'
              : 'text-lne-text-secondary hover:text-lne-text hover:bg-lne-elevated'
          }`}
          title="Editor Only"
        >
          <Edit3 className="w-3.5 h-3.5" />
          <span className="hidden md:inline">Editor</span>
        </button>

        <button
          onClick={() => setViewMode('split')}
          className={`flex items-center gap-1 px-2 sm:px-2.5 py-1 rounded-md transition-all ${
            viewMode === 'split'
              ? 'bg-lne-accent text-white font-medium shadow-sm'
              : 'text-lne-text-secondary hover:text-lne-text hover:bg-lne-elevated'
          }`}
          title="Split View (Editor + Live Preview)"
        >
          <Columns className="w-3.5 h-3.5" />
          <span className="hidden md:inline">Split</span>
        </button>

        <button
          onClick={() => setViewMode('preview')}
          className={`flex items-center gap-1 px-2 sm:px-2.5 py-1 rounded-md transition-all ${
            viewMode === 'preview'
              ? 'bg-lne-accent text-white font-medium shadow-sm'
              : 'text-lne-text-secondary hover:text-lne-text hover:bg-lne-elevated'
          }`}
          title="Live Preview Only"
        >
          <Eye className="w-3.5 h-3.5" />
          <span className="hidden md:inline">Preview</span>
        </button>

        <button
          onClick={() => setViewMode('graph')}
          className={`flex items-center gap-1 px-2 sm:px-2.5 py-1 rounded-md transition-all ${
            viewMode === 'graph'
              ? 'bg-lne-accent text-white font-medium shadow-sm'
              : 'text-lne-text-secondary hover:text-lne-text hover:bg-lne-elevated'
          }`}
          title="Knowledge Graph View"
        >
          <Network className="w-3.5 h-3.5" />
          <span className="hidden md:inline">Graph</span>
        </button>
      </div>

      {/* Right Controls: Save, Export, Git, Terminal, Theme, Back to Website */}
      <div className="flex items-center gap-1 sm:gap-2 shrink-0">
        {/* Save button */}
        <button
          onClick={handleSave}
          disabled={!isDirty && !savedBadge}
          className={`flex items-center gap-1 px-2 sm:px-2.5 py-1 rounded text-xs transition-all border ${
            savedBadge
              ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-400'
              : isDirty
              ? 'bg-lne-accent border-lne-accent text-white hover:bg-lne-accent-hover shadow-sm'
              : 'bg-lne-paper border-lne-border text-lne-text-muted cursor-not-allowed opacity-60'
          }`}
          title="Save file (Ctrl+S)"
        >
          {savedBadge ? <Check className="w-3.5 h-3.5" /> : <Save className="w-3.5 h-3.5" />}
          <span className="hidden sm:inline">{savedBadge ? 'Saved' : 'Save'}</span>
        </button>

        {/* Export dropdown */}
        <div className="relative">
          <button
            onClick={() => setExportMenuOpen(!exportMenuOpen)}
            className="flex items-center gap-1 px-2 sm:px-2.5 py-1 rounded text-xs bg-lne-paper border border-lne-border text-lne-text hover:bg-lne-elevated transition-colors"
            title="Export Document"
          >
            <Download className="w-3.5 h-3.5 text-lne-text-secondary" />
            <span className="hidden sm:inline">Export</span>
          </button>

          {exportMenuOpen && (
            <div className="absolute right-0 mt-1 w-40 bg-lne-surface border border-lne-border rounded-md shadow-xl py-1 z-50 text-xs font-mono">
              <button
                onClick={() => {
                  exportDocument('html');
                  setExportMenuOpen(false);
                }}
                className="w-full text-left px-3 py-1.5 text-lne-text hover:bg-lne-accent hover:text-white transition-colors"
              >
                Export as HTML
              </button>
              <button
                onClick={() => {
                  exportDocument('md');
                  setExportMenuOpen(false);
                }}
                className="w-full text-left px-3 py-1.5 text-lne-text hover:bg-lne-accent hover:text-white transition-colors"
              >
                Export as Markdown
              </button>
            </div>
          )}
        </div>

        <div className="hidden sm:block h-4 w-px bg-lne-border mx-0.5" />

        {/* Git toggle */}
        <button
          onClick={() => setIsGitOpen((prev) => !prev)}
          className={`flex items-center gap-1.5 px-2 sm:px-2.5 py-1 rounded text-xs border transition-colors ${
            isGitOpen
              ? 'bg-lne-accent/15 border-lne-accent text-lne-accent'
              : 'bg-lne-paper border-lne-border text-lne-text-secondary hover:text-lne-text hover:bg-lne-elevated'
          }`}
          title="Toggle Git Panel"
        >
          <GitBranch className="w-3.5 h-3.5" />
          <span className="hidden md:inline font-mono text-[11px]">{gitStatus?.currentBranch || 'main'}</span>
          {gitStatus?.files && gitStatus.files.length > 0 && (
            <span className="w-1.5 h-1.5 rounded-full bg-lne-accent" />
          )}
        </button>

        {/* Terminal toggle */}
        <button
          onClick={() => setIsTerminalOpen((prev) => !prev)}
          className={`flex items-center gap-1.5 px-2 sm:px-2.5 py-1 rounded text-xs border transition-colors ${
            isTerminalOpen
              ? 'bg-lne-accent/15 border-lne-accent text-lne-accent'
              : 'bg-lne-paper border-lne-border text-lne-text-secondary hover:text-lne-text hover:bg-lne-elevated'
          }`}
          title="Toggle Terminal Panel"
        >
          <Terminal className="w-3.5 h-3.5" />
          <span className="hidden md:inline">Terminal</span>
        </button>

        {/* Backups */}
        <button
          onClick={() => setIsBackupModalOpen(true)}
          className="hidden lg:flex items-center gap-1 px-2.5 py-1 rounded text-xs bg-lne-paper border border-lne-border text-lne-text-secondary hover:text-lne-text hover:bg-lne-elevated transition-colors"
          title="Workspace Backups & Snapshots"
        >
          <Archive className="w-3.5 h-3.5" />
          <span>Backups</span>
        </button>

        {/* Plugins */}
        <button
          onClick={() => setIsPluginsModalOpen(true)}
          className="hidden lg:flex items-center gap-1 px-2.5 py-1 rounded text-xs bg-lne-paper border border-lne-border text-lne-text-secondary hover:text-lne-text hover:bg-lne-elevated transition-colors"
          title="Sandboxed Plugins & Extensions"
        >
          <Blocks className="w-3.5 h-3.5" />
          <span>Plugins</span>
        </button>

        {/* Theme toggle */}
        <button
          onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
          className="p-1.5 rounded border border-lne-border bg-lne-paper hover:bg-lne-elevated text-lne-text-secondary hover:text-lne-text transition-colors"
          title={`Switch to ${theme === 'dark' ? 'Paper (Light)' : 'Obsidian (Dark)'} Theme`}
        >
          {theme === 'dark' ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5 text-lne-accent" />}
        </button>

        {/* Switch back to Website / Showcase */}
        {onSwitchToWebsite && (
          <button
            onClick={onSwitchToWebsite}
            className="flex items-center gap-1 px-2 sm:px-2.5 py-1 rounded text-xs border border-lne-border bg-lne-paper hover:bg-lne-elevated text-lne-accent hover:border-lne-accent transition-colors"
            title="Return to ln(e) Website & Digital Experience"
          >
            <Globe className="w-3.5 h-3.5" />
            <span className="hidden sm:inline font-mono">Website</span>
          </button>
        )}
      </div>
    </header>
  );
};
