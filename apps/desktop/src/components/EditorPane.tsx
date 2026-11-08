import React, { useEffect, useRef } from 'react';
import { EditorState } from '@codemirror/state';
import { EditorView, keymap, lineNumbers, highlightActiveLineGutter, highlightActiveLine } from '@codemirror/view';
import { defaultKeymap, history, historyKeymap } from '@codemirror/commands';
import { markdown, markdownLanguage } from '@codemirror/lang-markdown';
import { oneDark } from '@codemirror/theme-one-dark';
import { useWorkspace } from '../context/WorkspaceContext.js';

export const EditorPane: React.FC = () => {
  const { activeContent, activeFilePath, theme, updateContent, saveCurrentFile } = useWorkspace();
  const editorRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);

  // Initialize or re-create editor on active file or theme change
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
      ...(theme === 'dark' ? [oneDark] : []),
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
  }, [activeFilePath, theme]);

  const wordCount = activeContent.trim() ? activeContent.trim().split(/\s+/).length : 0;
  const lineCount = activeContent.split('\n').length;

  return (
    <div className="flex-1 h-full flex flex-col bg-lne-surface overflow-hidden border-r border-lne-border transition-colors duration-200">
      {/* Top Editor Sub-header */}
      <div className="flex items-center justify-between px-4 py-2 border-b border-lne-border bg-lne-paper/60 backdrop-blur-sm text-xs font-mono text-lne-text-muted">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-brand-coral" />
          <span className="font-sans font-medium text-lne-text text-xs">CommonMark Source</span>
        </div>
        <div className="flex items-center gap-3 text-[11px]">
          <span>{lineCount} lines</span>
          <span>•</span>
          <span>{wordCount} words</span>
          <span>•</span>
          <span className="px-1.5 py-0.5 rounded bg-brand-powder/40 dark:bg-lne-elevated text-lne-text-secondary">UTF-8</span>
        </div>
      </div>

      {/* Editor Body */}
      <div ref={editorRef} className="flex-1 overflow-auto bg-lne-paper/30 dark:bg-transparent" />
    </div>
  );
};
