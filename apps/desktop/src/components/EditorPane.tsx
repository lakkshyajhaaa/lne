import React, { useEffect, useRef } from 'react';
import { EditorState } from '@codemirror/state';
import { EditorView, keymap, lineNumbers, highlightActiveLineGutter, highlightActiveLine } from '@codemirror/view';
import { defaultKeymap, history, historyKeymap } from '@codemirror/commands';
import { markdown, markdownLanguage } from '@codemirror/lang-markdown';
import { Eye, List, Maximize2, Minimize2 } from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext.js';
import { createLneEditorTheme } from './editor/editor-theme.js';

export const EditorPane: React.FC = () => {
  const {
    activeContent,
    activeFilePath,
    theme,
    viewMode,
    setViewMode,
    isInspectorOpen,
    setIsInspectorOpen,
    editorWidth,
    setEditorWidth,
    updateContent,
    saveCurrentFile,
  } = useWorkspace();
  const editorRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);

  // Initialize or re-create editor on active file, theme, or width mode change
  useEffect(() => {
    if (!editorRef.current) return;

    if (viewRef.current) {
      viewRef.current.destroy();
      viewRef.current = null;
    }

    const extensions = [
      lineNumbers(),
      highlightActiveLineGutter(),
      highlightActiveLine(),
      history(),
      markdown({ base: markdownLanguage }),
      ...createLneEditorTheme(theme === 'dark', viewMode === 'split' ? 'full' : editorWidth),
      keymap.of([
        ...defaultKeymap,
        ...historyKeymap,
        {
          key: 'Mod-s',
          run: () => {
            saveCurrentFile();
            return true;
          },
        },
        {
          key: 'Mod-e',
          run: () => {
            setViewMode('preview');
            return true;
          },
        },
        {
          key: 'Alt-w',
          run: () => {
            setEditorWidth(editorWidth === 'comfortable' ? 'full' : 'comfortable');
            return true;
          },
        },
      ]),
      EditorView.updateListener.of((update) => {
        if (update.docChanged) {
          const newDoc = update.state.doc.toString();
          updateContent(newDoc);
        }
      }),
    ];

    const startState = EditorState.create({
      doc: activeContent,
      extensions,
    });

    const view = new EditorView({
      state: startState,
      parent: editorRef.current,
    });

    viewRef.current = view;

    return () => {
      view.destroy();
      viewRef.current = null;
    };
  }, [activeFilePath, theme, editorWidth, viewMode]);

  const isComfortable = viewMode !== 'split' && editorWidth === 'comfortable';

  return (
    <div className="flex-1 h-full flex flex-col bg-[#F7F5F0] dark:bg-[#1A1A18] overflow-hidden relative select-text transition-colors duration-200">
      {/* Contextual Editor Actions (in Editor mode) */}
      {viewMode === 'edit' && (
        <div className="absolute top-4 right-6 z-20 flex items-center gap-2 pointer-events-auto">
          {/* Canvas Width Mode Toggle */}
          <button
            onClick={() => setEditorWidth(editorWidth === 'comfortable' ? 'full' : 'comfortable')}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FFFFFF]/90 dark:bg-[#252522]/90 backdrop-blur-md border border-[#171717]/10 dark:border-white/10 hover:border-[#171717]/30 dark:hover:border-white/30 text-xs text-[#171717]/70 dark:text-white/70 hover:text-[#171717] dark:hover:text-white shadow-xs transition-all"
            title={
              editorWidth === 'comfortable'
                ? 'Expand to Full Width (⌥W)'
                : 'Center in Comfortable Column 920px (⌥W)'
            }
          >
            {editorWidth === 'comfortable' ? (
              <>
                <Maximize2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Full width</span>
              </>
            ) : (
              <>
                <Minimize2 className="w-3.5 h-3.5 text-[#FF5B18]" />
                <span className="hidden sm:inline">Comfortable</span>
              </>
            )}
          </button>

          {!isInspectorOpen && (
            <button
              onClick={() => setIsInspectorOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FFFFFF]/90 dark:bg-[#252522]/90 backdrop-blur-md border border-[#171717]/10 dark:border-white/10 hover:border-[#171717]/30 dark:hover:border-white/30 text-xs text-[#171717]/70 dark:text-white/70 hover:text-[#171717] dark:hover:text-white shadow-xs transition-all"
              title="Show Document Outline & Backlinks (⌥O)"
            >
              <List className="w-3.5 h-3.5 text-[#FF5B18]" />
              <span className="hidden sm:inline">Outline</span>
            </button>
          )}

          <button
            onClick={() => setViewMode('preview')}
            className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#FFFFFF]/90 dark:bg-[#252522]/90 backdrop-blur-md border border-[#171717]/15 dark:border-white/15 hover:border-[#171717] dark:hover:border-white text-xs font-bold text-[#171717] dark:text-[#F7F5F0] hover:text-[#FF5B18] shadow-sm hover:scale-102 active:scale-98 transition-all"
            title="Switch to Preview Mode (Ctrl+E)"
          >
            <Eye className="w-3.5 h-3.5 text-[#FF5B18]" />
            <span>Preview</span>
            <span className="text-[10px] opacity-40 font-mono hidden sm:inline">⌘E</span>
          </button>
        </div>
      )}

      {/* CodeMirror 6 Editor Canvas: Centered comfortable column with aligned line numbers */}
      <div className="flex-1 overflow-auto flex justify-center bg-transparent">
        <div
          ref={editorRef}
          className={`h-full transition-all duration-150 ${
            isComfortable
              ? 'w-full max-w-[920px] bg-white dark:bg-[#20201D] shadow-[0_1px_3px_rgba(0,0,0,0.03)] border-x border-[#171717]/5 dark:border-white/5'
              : 'w-full max-w-none bg-white dark:bg-[#20201D]'
          }`}
        />
      </div>
    </div>
  );
};
