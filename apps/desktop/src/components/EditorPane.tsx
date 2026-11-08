import React, { useEffect, useRef } from 'react';
import { EditorState } from '@codemirror/state';
import { EditorView, keymap, lineNumbers, highlightActiveLineGutter, highlightActiveLine } from '@codemirror/view';
import { defaultKeymap, history, historyKeymap } from '@codemirror/commands';
import { markdown, markdownLanguage } from '@codemirror/lang-markdown';
import { oneDark } from '@codemirror/theme-one-dark';
import { useWorkspace } from '../context/WorkspaceContext.js';

export const EditorPane: React.FC = () => {
  const { activeContent, activeFilePath, updateContent, saveCurrentFile } = useWorkspace();
  const editorRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);

  // Initialize or re-create editor on active file change
  useEffect(() => {
    if (!editorRef.current) return;

    if (viewRef.current) {
      viewRef.current.destroy();
      viewRef.current = null;
    }

    const startState = EditorState.create({
      doc: activeContent,
      extensions: [
        lineNumbers(),
        highlightActiveLineGutter(),
        highlightActiveLine(),
        history(),
        markdown({ base: markdownLanguage }),
        oneDark,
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
      ],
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
  }, [activeFilePath]);

  return (
    <div className="flex-1 h-full flex flex-col bg-[#090d16] overflow-hidden border-r border-slate-800">
      <div className="flex items-center justify-between px-4 py-1.5 border-b border-slate-800 bg-slate-950/40 text-xs font-mono text-slate-500">
        <span>Markdown Source Buffer</span>
        <span>UTF-8</span>
      </div>
      <div ref={editorRef} className="flex-1 overflow-auto" />
    </div>
  );
};
