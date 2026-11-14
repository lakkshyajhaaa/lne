import React, { useState, useRef, useEffect } from 'react';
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
  MoreHorizontal,
  FileText,
  List,
  PanelLeft,
  Image as ImageIcon,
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
    isInspectorOpen,
    isSidebarOpen,
    setViewMode,
    setTheme,
    saveCurrentFile,
    exportDocument,
    setIsGitOpen,
    setIsTerminalOpen,
    setIsInspectorOpen,
    setIsSidebarOpen,
    setIsBackupModalOpen,
    setIsPluginsModalOpen,
  } = useWorkspace();

  const [savedBadge, setSavedBadge] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const isCanvasFile = Boolean(activeFilePath?.endsWith('.lnecanvas'));
  const moreMenuRef = useRef<HTMLDivElement>(null);

  // Close more menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (moreMenuRef.current && !moreMenuRef.current.contains(e.target as Node)) {
        setMoreMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSave = async () => {
    await saveCurrentFile();
    setSavedBadge(true);
    setTimeout(() => setSavedBadge(false), 1500);
  };

  const currentDocTitle = activeDoc?.title || (activeFilePath ? activeFilePath.split('/').pop()?.replace(/\.md$/, '') : 'No document selected');

  return (
    <header className="h-14 border-b border-[#171717]/10 dark:border-white/10 bg-[#FFFFFF] dark:bg-[#1A1A18] flex items-center justify-between px-4 sm:px-6 select-none z-30 transition-colors duration-200">
      {/* 1. Primary Group: Wordmark & Document Breadcrumb */}
      <div className="flex items-center gap-3 min-w-0">
        {/* Sidebar Toggle (Mobile Drawer & Desktop Collapse) */}
        <button
          onClick={() => {
            if (typeof window !== 'undefined' && window.innerWidth < 768 && onToggleMobileSidebar) {
              onToggleMobileSidebar();
            } else {
              setIsSidebarOpen((prev) => !prev);
            }
          }}
          className={`p-1.5 rounded-lg transition-colors ${
            isSidebarOpen
              ? 'text-[#171717] dark:text-[#FFCA08] hover:bg-[#F5ECCC] dark:hover:bg-white/10'
              : 'text-[#171717]/50 dark:text-white/40 hover:text-[#171717] dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/5'
          }`}
          title={isSidebarOpen ? 'Collapse File Explorer (⌥B)' : 'Expand File Explorer (⌥B)'}
        >
          <PanelLeft className="w-4 h-4" />
        </button>

        <Wordmark
          size="md"
          onClick={onSwitchToWebsite}
          className="shrink-0 cursor-pointer"
        />

        <div className="hidden sm:block h-3.5 w-px bg-[#171717]/15 dark:bg-white/15 mx-1" />

        {/* Current Document Breadcrumb */}
        <div className="hidden sm:flex items-center gap-1.5 text-xs text-[#171717]/60 dark:text-[#F7F5F0]/60 truncate font-sans">
          <span className="text-[11px] font-medium opacity-75">workspace</span>
          {activeFilePath && (
            <>
              <ChevronRight className="w-3 h-3 opacity-40 shrink-0" />
              <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-[#F7F5F0] dark:bg-[#252522] border border-[#171717]/10 dark:border-white/10 max-w-[180px] md:max-w-[260px]">
                <span className="text-[#171717] dark:text-[#F7F5F0] truncate font-semibold text-xs">
                  {currentDocTitle}
                </span>
                {isDirty && (
                  <span
                    className="w-1.5 h-1.5 rounded-full bg-[#FF5B18] shrink-0"
                    title="Unsaved changes"
                  />
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {/* 2. Central Group: Calm Segmented Mode Switcher */}
      <div className="flex items-center bg-[#F7F5F0] dark:bg-[#252522] p-1 rounded-full border border-[#171717]/10 dark:border-white/10 text-xs font-sans">
        {/* Primary Reading Experience: Preview */}
        <button
          onClick={() => setViewMode('preview')}
          className={`flex items-center gap-1.5 px-3 py-1 rounded-full transition-all ${
            viewMode === 'preview'
              ? 'bg-[#171717] text-white dark:bg-[#FFCA08] dark:text-[#171717] font-bold shadow-sm'
              : 'text-[#171717]/70 dark:text-white/70 hover:text-[#171717] dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/5'
          }`}
          title="Preview Mode (Rendered Reading View) — Ctrl+E / ⌥1"
        >
          <Eye className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Preview</span>
        </button>

        {/* Focused Writing Canvas: Editor */}
        <button
          onClick={() => setViewMode('edit')}
          className={`flex items-center gap-1.5 px-3 py-1 rounded-full transition-all ${
            viewMode === 'edit'
              ? 'bg-[#171717] text-white dark:bg-[#FFCA08] dark:text-[#171717] font-bold shadow-sm'
              : 'text-[#171717]/70 dark:text-white/70 hover:text-[#171717] dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/5'
          }`}
          title="Editor Mode (Markdown Source) — ⌥2"
        >
          <Edit3 className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Editor</span>
        </button>

        {/* Side-by-Side: Split (hidden on narrow screens where space makes it impractical) */}
        <button
          onClick={() => setViewMode('split')}
          className={`hidden md:flex items-center gap-1.5 px-3 py-1 rounded-full transition-all ${
            viewMode === 'split'
              ? 'bg-[#171717] text-white dark:bg-[#FFCA08] dark:text-[#171717] font-bold shadow-sm'
              : 'text-[#171717]/70 dark:text-white/70 hover:text-[#171717] dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/5'
          }`}
          title="Split View (Side by Side) — ⌥3"
        >
          <Columns className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Split</span>
        </button>

        {/* Knowledge Topology: Graph */}
        <button
          onClick={() => setViewMode('graph')}
          className={`flex items-center gap-1.5 px-3 py-1 rounded-full transition-all ${
            viewMode === 'graph'
              ? 'bg-[#171717] text-white dark:bg-[#FFCA08] dark:text-[#171717] font-bold shadow-sm'
              : 'text-[#171717]/70 dark:text-white/70 hover:text-[#171717] dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/5'
          }`}
          title="Interactive Knowledge Graph — ⌥4"
        >
          <Network className="w-3.5 h-3.5" />
          <span className="hidden lg:inline">Graph</span>
        </button>
      </div>

      {/* 3. Secondary Group: Intelligent Tool Hierarchy */}
      <div className="flex items-center gap-2.5 shrink-0">
        {/* Tier 1 Primary Action: Save Button (prominent when dirty) */}
        <button
          onClick={handleSave}
          disabled={!isDirty && !savedBadge}
          className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold transition-all duration-150 border ${
            savedBadge
              ? 'bg-[#B6DD91]/30 border-[#B6DD91] text-[#2E5516] dark:text-[#B6DD91]'
              : isDirty
              ? 'bg-[#FF5B18] border-[#FF5B18] text-white hover:bg-[#E04B0E] shadow-sm hover:scale-102 active:scale-98'
              : 'bg-[#F7F5F0] dark:bg-[#252522] border-[#171717]/10 dark:border-white/10 text-[#171717]/40 dark:text-white/30 cursor-not-allowed'
          }`}
          title="Save Document (Ctrl+S)"
        >
          {savedBadge ? <Check className="w-3.5 h-3.5 stroke-[2.5]" /> : <Save className="w-3.5 h-3.5" />}
          <span className="hidden sm:inline">{savedBadge ? 'Saved' : 'Save'}</span>
        </button>

        {/* Tier 2 Contextual Tools Cluster (Outline • Git • Terminal) */}
        <div className="flex items-center bg-[#F7F5F0] dark:bg-[#252522] p-1 rounded-full border border-[#171717]/10 dark:border-white/10 text-xs font-sans">
          {viewMode !== 'graph' && (
            <button
              onClick={() => setIsInspectorOpen((prev) => !prev)}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full transition-all ${
                isInspectorOpen
                  ? 'bg-[#171717] text-white dark:bg-[#FFCA08] dark:text-[#171717] font-bold shadow-xs'
                  : 'text-[#171717]/70 dark:text-white/70 hover:text-[#171717] dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/5'
              }`}
              title="Toggle Outline & Backlinks (⌥O)"
            >
              <List className="w-3.5 h-3.5" />
              <span className="hidden xl:inline">Outline</span>
            </button>
          )}

          <button
            onClick={() => setIsGitOpen((prev) => !prev)}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full transition-all ${
              isGitOpen
                ? 'bg-[#171717] text-white dark:bg-[#FFCA08] dark:text-[#171717] font-bold shadow-xs'
                : 'text-[#171717]/70 dark:text-white/70 hover:text-[#171717] dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/5'
            }`}
            title="Toggle Git Panel"
          >
            <GitBranch className="w-3.5 h-3.5" />
            <span className="hidden lg:inline text-[11px] font-mono">{gitStatus?.currentBranch || 'main'}</span>
            {gitStatus?.files && gitStatus.files.length > 0 && (
              <span className="w-1.5 h-1.5 rounded-full bg-[#FF5B18]" />
            )}
          </button>

          <button
            onClick={() => setIsTerminalOpen((prev) => !prev)}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full transition-all ${
              isTerminalOpen
                ? 'bg-[#171717] text-white dark:bg-[#FFCA08] dark:text-[#171717] font-bold shadow-xs'
                : 'text-[#171717]/70 dark:text-white/70 hover:text-[#171717] dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/5'
            }`}
            title="Toggle Terminal Panel (Ctrl+`)"
          >
            <Terminal className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">Terminal</span>
          </button>
        </div>

        {/* Overflow Menu: Export, Backups, Plugins, Website */}
        <div className="relative" ref={moreMenuRef}>
          <button
            onClick={() => setMoreMenuOpen(!moreMenuOpen)}
            className="w-8 h-8 rounded-full border border-[#171717]/10 dark:border-white/10 bg-[#F7F5F0] dark:bg-[#252522] text-[#171717]/70 dark:text-white/70 hover:text-[#171717] dark:hover:text-white flex items-center justify-center transition-colors"
            title="More workspace tools"
          >
            <MoreHorizontal className="w-4 h-4" />
          </button>

          {moreMenuOpen && (
            <div className="absolute right-0 mt-2 w-56 rounded-2xl bg-[#FFFFFF] dark:bg-[#20201D] border-2 border-[#171717]/10 dark:border-white/10 shadow-2xl p-2 z-50 text-xs font-sans">
              <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#171717]/40 dark:text-white/40">
                {isCanvasFile ? 'Export Canvas' : 'Export'}
              </div>

              {/* Save as Image */}
              <button
                onClick={() => {
                  exportDocument('png');
                  setMoreMenuOpen(false);
                }}
                className="w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-[#171717] dark:text-white hover:bg-[#F5ECCC] dark:hover:bg-white/10 transition-colors"
                title="Save as PNG image"
              >
                <div className="flex items-center gap-2">
                  <ImageIcon className="w-3.5 h-3.5 text-[#FFCA08]" />
                  <span>Save as Image</span>
                </div>
                <span className="text-[10px] text-[#FFCA08] font-mono">{isCanvasFile ? 'PNG 2x' : 'PNG'}</span>
              </button>

              {/* Save as PDF */}
              <button
                onClick={() => {
                  exportDocument('pdf');
                  setMoreMenuOpen(false);
                }}
                className="w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-[#171717] dark:text-white hover:bg-[#F5ECCC] dark:hover:bg-white/10 transition-colors"
                title="Export document to PDF"
              >
                <div className="flex items-center gap-2">
                  <FileText className="w-3.5 h-3.5 text-[#E53935]" />
                  <span>Save as PDF</span>
                </div>
                <span className="text-[10px] text-[#E53935] font-mono">PDF</span>
              </button>

              {isCanvasFile ? (
                <>
                  <button
                    onClick={() => {
                      exportDocument('svg');
                      setMoreMenuOpen(false);
                    }}
                    className="w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-[#171717] dark:text-white hover:bg-[#F5ECCC] dark:hover:bg-white/10 transition-colors"
                    title="Save as SVG vector"
                  >
                    <div className="flex items-center gap-2">
                      <Download className="w-3.5 h-3.5 text-[#FF5B18]" />
                      <span>Save as SVG</span>
                    </div>
                    <span className="text-[10px] text-[#FF5B18] font-mono">Vector</span>
                  </button>
                  <button
                    onClick={() => {
                      exportDocument('jpg');
                      setMoreMenuOpen(false);
                    }}
                    className="w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-[#171717] dark:text-white hover:bg-[#F5ECCC] dark:hover:bg-white/10 transition-colors"
                    title="Save as JPEG image"
                  >
                    <div className="flex items-center gap-2">
                      <Download className="w-3.5 h-3.5 text-[#2E7D32]" />
                      <span>Save as JPG</span>
                    </div>
                    <span className="text-[10px] text-[#2E7D32] font-mono">Compact</span>
                  </button>
                  <button
                    onClick={() => {
                      exportDocument('webp');
                      setMoreMenuOpen(false);
                    }}
                    className="w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-[#171717] dark:text-white hover:bg-[#F5ECCC] dark:hover:bg-white/10 transition-colors"
                    title="Save as WebP modern image"
                  >
                    <div className="flex items-center gap-2">
                      <Download className="w-3.5 h-3.5 text-[#1976D2]" />
                      <span>Save as WebP</span>
                    </div>
                    <span className="text-[10px] text-[#1976D2] font-mono">Modern</span>
                  </button>
                </>
              ) : (
                <>
                  <button
                    onClick={() => {
                      exportDocument('html');
                      setMoreMenuOpen(false);
                    }}
                    className="w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-[#171717] dark:text-white hover:bg-[#F5ECCC] dark:hover:bg-white/10 transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <Download className="w-3.5 h-3.5 text-[#FF5B18]" />
                      <span>Export HTML</span>
                    </div>
                    <span className="text-[10px] text-[#171717]/40 dark:text-white/40">Standalone</span>
                  </button>
                  <button
                    onClick={() => {
                      exportDocument('md');
                      setMoreMenuOpen(false);
                    }}
                    className="w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-[#171717] dark:text-white hover:bg-[#F5ECCC] dark:hover:bg-white/10 transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <FileText className="w-3.5 h-3.5 text-[#FF5B18]" />
                      <span>Export Markdown</span>
                    </div>
                    <span className="text-[10px] text-[#171717]/40 dark:text-white/40">Raw .md</span>
                  </button>
                </>
              )}

              <div className="my-1.5 h-px bg-[#171717]/10 dark:border-white/10" />

              <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#171717]/40 dark:text-white/40">
                Workspace
              </div>
              <button
                onClick={() => {
                  setIsBackupModalOpen(true);
                  setMoreMenuOpen(false);
                }}
                className="w-full flex items-center gap-2 px-2.5 py-2 rounded-xl text-[#171717] dark:text-white hover:bg-[#F5ECCC] dark:hover:bg-white/10 transition-colors"
              >
                <Archive className="w-3.5 h-3.5 text-[#B6DD91]" />
                <span>Backups & Snapshots</span>
              </button>
              <button
                onClick={() => {
                  setIsPluginsModalOpen(true);
                  setMoreMenuOpen(false);
                }}
                className="w-full flex items-center gap-2 px-2.5 py-2 rounded-xl text-[#171717] dark:text-white hover:bg-[#F5ECCC] dark:hover:bg-white/10 transition-colors"
              >
                <Blocks className="w-3.5 h-3.5 text-[#B8DDE0]" />
                <span>Sandboxed Plugins</span>
              </button>

              {onSwitchToWebsite && (
                <>
                  <div className="my-1.5 h-px bg-[#171717]/10 dark:border-white/10" />
                  <button
                    onClick={() => {
                      onSwitchToWebsite();
                      setMoreMenuOpen(false);
                    }}
                    className="w-full flex items-center gap-2 px-2.5 py-2 rounded-xl text-[#FF5B18] font-semibold hover:bg-[#F5ECCC] dark:hover:bg-white/10 transition-colors"
                  >
                    <Globe className="w-3.5 h-3.5" />
                    <span>Return to Website</span>
                  </button>
                </>
              )}
            </div>
          )}
        </div>

        {/* Theme Toggle Button */}
        <button
          onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
          className="w-8 h-8 rounded-full border border-[#171717]/10 dark:border-white/10 bg-[#F7F5F0] dark:bg-[#252522] text-[#171717] dark:text-white flex items-center justify-center transition-transform hover:scale-105 active:scale-95"
          title={`Switch to ${theme === 'dark' ? 'Paper (Light)' : 'Ink (Dark)'} Theme`}
        >
          {theme === 'dark' ? <Sun className="w-3.5 h-3.5 text-[#FFCA08]" /> : <Moon className="w-3.5 h-3.5 text-[#171717]" />}
        </button>
      </div>
    </header>
  );
};
