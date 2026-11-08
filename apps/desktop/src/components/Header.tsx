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
    <header className="h-14 border-b border-lne-border bg-lne-surface/95 backdrop-blur-sm flex items-center justify-between px-3.5 text-sm select-none z-20 transition-colors duration-200">
      {/* Brand & Breadcrumbs */}
      <div className="flex items-center gap-2.5 sm:gap-3.5 min-w-0">
        {/* Mobile Sidebar Hamburger */}
        {onToggleMobileSidebar && (
          <button
            onClick={onToggleMobileSidebar}
            className="md:hidden p-2 rounded-lg hover:bg-lne-elevated text-lne-text-secondary hover:text-lne-text transition-colors"
            title="Toggle File Explorer"
          >
            <Menu className="w-4 h-4" />
          </button>
        )}

        {/* Typographic Wordmark with tactile pill container */}
        <div className="px-2.5 py-1 rounded-lg bg-brand-butter/40 dark:bg-lne-elevated/60 border border-lne-border/60 flex items-center">
          <Wordmark
            size="md"
            showAnnotation
            onClick={onSwitchToWebsite}
            className="shrink-0 cursor-pointer"
          />
        </div>

        <div className="hidden sm:block h-4 w-px bg-lne-border mx-0.5" />

        {/* Breadcrumbs with tactile pill */}
        <div className="hidden sm:flex items-center gap-1.5 text-xs font-mono text-lne-text-secondary truncate">
          <span className="px-2 py-0.5 rounded-full bg-lne-paper border border-lne-border text-[11px] text-lne-text-muted">
            workspace
          </span>
          {activeFilePath && (
            <>
              <ChevronRight className="w-3 h-3 text-lne-border-strong shrink-0" />
              <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-lne-paper border border-lne-border max-w-[160px] md:max-w-[240px]">
                <span className="text-lne-text truncate text-xs font-sans">
                  {activeDoc?.title || activeFilePath}
                </span>
                {isDirty && (
                  <span
                    className="w-2 h-2 rounded-full bg-lne-accent animate-pulse shrink-0"
                    title="Unsaved changes"
                  />
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Center View Controls: Tactile Segmented Pill Switcher */}
      <div className="flex items-center bg-lne-paper p-1 rounded-xl border border-lne-border shadow-inner text-xs">
        <button
          onClick={() => setViewMode('edit')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all duration-150 ${
            viewMode === 'edit'
              ? 'bg-lne-surface text-lne-accent font-semibold shadow-tactile-sm border border-lne-border/60'
              : 'text-lne-text-secondary hover:text-lne-text hover:bg-lne-elevated/40'
          }`}
          title="Editor Only"
        >
          <Edit3 className="w-3.5 h-3.5" />
          <span className="hidden md:inline text-xs">Editor</span>
        </button>

        <button
          onClick={() => setViewMode('split')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all duration-150 ${
            viewMode === 'split'
              ? 'bg-lne-surface text-lne-accent font-semibold shadow-tactile-sm border border-lne-border/60'
              : 'text-lne-text-secondary hover:text-lne-text hover:bg-lne-elevated/40'
          }`}
          title="Split View (Editor + Live Preview)"
        >
          <Columns className="w-3.5 h-3.5" />
          <span className="hidden md:inline text-xs">Split</span>
        </button>

        <button
          onClick={() => setViewMode('preview')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all duration-150 ${
            viewMode === 'preview'
              ? 'bg-lne-surface text-lne-accent font-semibold shadow-tactile-sm border border-lne-border/60'
              : 'text-lne-text-secondary hover:text-lne-text hover:bg-lne-elevated/40'
          }`}
          title="Live Preview Only"
        >
          <Eye className="w-3.5 h-3.5" />
          <span className="hidden md:inline text-xs">Preview</span>
        </button>

        <button
          onClick={() => setViewMode('graph')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all duration-150 ${
            viewMode === 'graph'
              ? 'bg-lne-surface text-lne-accent font-semibold shadow-tactile-sm border border-lne-border/60'
              : 'text-lne-text-secondary hover:text-lne-text hover:bg-lne-elevated/40'
          }`}
          title="Knowledge Graph View"
        >
          <Network className="w-3.5 h-3.5" />
          <span className="hidden md:inline text-xs">Graph</span>
        </button>
      </div>

      {/* Right Controls: Save, Export, Git, Terminal, Modals, Theme */}
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        {/* Save button: Tactile coral button */}
        <button
          onClick={handleSave}
          disabled={!isDirty && !savedBadge}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-150 border ${
            savedBadge
              ? 'bg-brand-sage-soft border-brand-sage text-emerald-800 dark:text-emerald-300'
              : isDirty
              ? 'bg-lne-accent border-lne-accent text-white hover:bg-lne-accent-hover shadow-tactile-sm active:scale-95'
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
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs bg-lne-paper border border-lne-border text-lne-text hover:bg-lne-elevated transition-colors shadow-tactile-sm"
            title="Export Document"
          >
            <Download className="w-3.5 h-3.5 text-lne-text-secondary" />
            <span className="hidden sm:inline">Export</span>
          </button>

          {exportMenuOpen && (
            <div className="absolute right-0 mt-2 w-48 bg-lne-surface border border-lne-border rounded-xl shadow-tactile-lg p-1.5 z-50 text-xs font-mono">
              <button
                onClick={() => {
                  exportDocument('html');
                  setExportMenuOpen(false);
                }}
                className="w-full text-left px-3 py-2 rounded-lg text-lne-text hover:bg-brand-powder-soft dark:hover:bg-lne-elevated hover:text-lne-accent transition-colors flex items-center justify-between"
              >
                <span>Export as HTML</span>
                <span className="text-[10px] text-lne-text-muted font-sans">Standalone</span>
              </button>
              <button
                onClick={() => {
                  exportDocument('md');
                  setExportMenuOpen(false);
                }}
                className="w-full text-left px-3 py-2 rounded-lg text-lne-text hover:bg-brand-powder-soft dark:hover:bg-lne-elevated hover:text-lne-accent transition-colors flex items-center justify-between"
              >
                <span>Export as Markdown</span>
                <span className="text-[10px] text-lne-text-muted font-sans">Raw .md</span>
              </button>
            </div>
          )}
        </div>

        <div className="hidden sm:block h-4 w-px bg-lne-border mx-0.5" />

        {/* Git toggle */}
        <button
          onClick={() => setIsGitOpen((prev) => !prev)}
          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs border transition-all ${
            isGitOpen
              ? 'bg-brand-coral-soft border-lne-accent text-lne-accent font-semibold shadow-tactile-sm'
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
          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs border transition-all ${
            isTerminalOpen
              ? 'bg-brand-coral-soft border-lne-accent text-lne-accent font-semibold shadow-tactile-sm'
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
          className="hidden lg:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs bg-lne-paper border border-lne-border text-lne-text-secondary hover:text-lne-text hover:bg-lne-elevated transition-colors"
          title="Workspace Backups & Snapshots"
        >
          <Archive className="w-3.5 h-3.5" />
          <span>Backups</span>
        </button>

        {/* Plugins */}
        <button
          onClick={() => setIsPluginsModalOpen(true)}
          className="hidden lg:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs bg-lne-paper border border-lne-border text-lne-text-secondary hover:text-lne-text hover:bg-lne-elevated transition-colors"
          title="Sandboxed Plugins & Extensions"
        >
          <Blocks className="w-3.5 h-3.5" />
          <span>Plugins</span>
        </button>

        {/* Theme toggle */}
        <button
          onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
          className="p-2 rounded-lg border border-lne-border bg-lne-paper hover:bg-lne-elevated text-lne-text-secondary hover:text-lne-text transition-colors shadow-tactile-sm"
          title={`Switch to ${theme === 'dark' ? 'Paper (Light)' : 'Ink (Dark)'} Theme`}
        >
          {theme === 'dark' ? <Sun className="w-3.5 h-3.5 text-brand-lemon" /> : <Moon className="w-3.5 h-3.5 text-lne-accent" />}
        </button>

        {/* Switch back to Website */}
        {onSwitchToWebsite && (
          <button
            onClick={onSwitchToWebsite}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs border border-lne-border bg-lne-paper hover:bg-lne-elevated text-lne-accent hover:border-lne-accent transition-colors shadow-tactile-sm"
            title="Return to ln(e) Website"
          >
            <Globe className="w-3.5 h-3.5" />
            <span className="hidden sm:inline font-mono">Website</span>
          </button>
        )}
      </div>
    </header>
  );
};
