import React, { useEffect, useRef } from 'react';
import { Annotation, EditorState, RangeSetBuilder, StateEffect, StateField } from '@codemirror/state';
import {
  Decoration,
  DecorationSet,
  EditorView,
  WidgetType,
  keymap,
  lineNumbers,
  highlightActiveLineGutter,
  highlightActiveLine,
} from '@codemirror/view';
import { defaultKeymap, history, historyKeymap } from '@codemirror/commands';
import { markdown, markdownLanguage } from '@codemirror/lang-markdown';
import { Eye, Maximize2, Minimize2 } from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext.js';
import { createLneEditorTheme } from './editor/editor-theme.js';
import { CollabPeerState, computeMinimalTextDiff } from '../sync/collab-manager.js';

const remoteSyncAnnotation = Annotation.define<boolean>();
const setRemotePeersEffect = StateEffect.define<CollabPeerState[]>();

class RemoteCursorWidget extends WidgetType {
  constructor(private name: string, private color: string) {
    super();
  }

  eq(other: RemoteCursorWidget): boolean {
    return other.name === this.name && other.color === this.color;
  }

  toDOM(): HTMLElement {
    const wrap = document.createElement('span');
    wrap.style.position = 'relative';
    wrap.style.display = 'inline-block';
    wrap.style.width = '0px';
    wrap.style.height = '1.2em';
    wrap.style.verticalAlign = 'text-bottom';
    wrap.style.pointerEvents = 'none';

    const caret = document.createElement('span');
    caret.style.position = 'absolute';
    caret.style.left = '-1px';
    caret.style.top = '0';
    caret.style.bottom = '0';
    caret.style.width = '2px';
    caret.style.backgroundColor = this.color;
    caret.style.borderRadius = '1px';

    const label = document.createElement('span');
    label.textContent = this.name;
    label.style.position = 'absolute';
    label.style.left = '-1px';
    label.style.bottom = '100%';
    label.style.padding = '1px 5px';
    label.style.borderRadius = '4px 4px 4px 0';
    label.style.backgroundColor = this.color;
    label.style.color = '#171717';
    label.style.fontSize = '10px';
    label.style.fontWeight = '700';
    label.style.fontFamily = 'Manrope, system-ui, sans-serif';
    label.style.whiteSpace = 'nowrap';
    label.style.lineHeight = '1.3';
    label.style.zIndex = '20';

    wrap.appendChild(caret);
    wrap.appendChild(label);
    return wrap;
  }

  ignoreEvent(): boolean {
    return true;
  }
}

const remotePeersField = StateField.define<DecorationSet>({
  create() {
    return Decoration.none;
  },
  update(decorations, tr) {
    for (const effect of tr.effects) {
      if (effect.is(setRemotePeersEffect)) {
        const docLen = tr.state.doc.length;
        const items: { from: number; to: number; deco: Decoration }[] = [];

        for (const peer of effect.value) {
          if (peer.cursorOffset === null) continue;
          const head = Math.max(0, Math.min(docLen, peer.cursorOffset));
          const anchor = peer.selectionEnd !== null ? Math.max(0, Math.min(docLen, peer.selectionEnd)) : head;
          const selFrom = Math.min(head, anchor);
          const selTo = Math.max(head, anchor);

          if (selTo > selFrom) {
            items.push({
              from: selFrom,
              to: selTo,
              deco: Decoration.mark({
                attributes: { style: `background-color: ${peer.color}2e;` },
              }),
            });
          }

          items.push({
            from: head,
            to: head,
            deco: Decoration.widget({
              widget: new RemoteCursorWidget(peer.name, peer.color),
              side: 1,
            }),
          });
        }

        items.sort((a, b) => a.from - b.from || a.to - b.to);
        const builder = new RangeSetBuilder<Decoration>();
        for (const it of items) {
          builder.add(it.from, it.to, it.deco);
        }
        return builder.finish();
      }
    }
    return decorations.map(tr.changes);
  },
  provide: (f) => EditorView.decorations.from(f),
});

export const EditorPane: React.FC = () => {
  const {
    activeContent,
    activeFilePath,
    theme,
    viewMode,
    setViewMode,
    editorWidth,
    setEditorWidth,
    updateContent,
    saveCurrentFile,
    collabPeers,
    collabRoomId,
    updateLocalCursor,
    pasteImageAsset,
  } = useWorkspace();

  const editorRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);
  const activeContentRef = useRef<string>(activeContent);
  activeContentRef.current = activeContent;
  const updateLocalCursorRef = useRef(updateLocalCursor);
  updateLocalCursorRef.current = updateLocalCursor;
  const pasteImageAssetRef = useRef(pasteImageAsset);
  pasteImageAssetRef.current = pasteImageAsset;

  useEffect(() => {
    if (!editorRef.current) return;

    if (viewRef.current) {
      viewRef.current.destroy();
      viewRef.current = null;
    }

    const insertImageFiles = async (view: EditorView, files: File[]) => {
      for (const file of files) {
        if (!file.type.startsWith('image/')) continue;
        const assetPath = await pasteImageAssetRef.current(file);
        const snippet = `\n![[${assetPath.slice(1)}]]\n`;
        const pos = view.state.selection.main.head;
        view.dispatch({
          changes: { from: pos, to: pos, insert: snippet },
          selection: { anchor: pos + snippet.length },
        });
      }
    };

    const extensions = [
      lineNumbers(),
      highlightActiveLineGutter(),
      highlightActiveLine(),
      history(),
      remotePeersField,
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
      EditorView.domEventHandlers({
        paste(event, view) {
          const items = event.clipboardData?.files;
          if (items && items.length > 0 && Array.from(items).some((f) => f.type.startsWith('image/'))) {
            event.preventDefault();
            insertImageFiles(view, Array.from(items));
            return true;
          }
          return false;
        },
        drop(event, view) {
          const files = event.dataTransfer?.files;
          if (files && files.length > 0 && Array.from(files).some((f) => f.type.startsWith('image/'))) {
            event.preventDefault();
            insertImageFiles(view, Array.from(files));
            return true;
          }
          return false;
        },
      }),
      EditorView.updateListener.of((update) => {
        if (update.docChanged && !update.transactions.some((tr) => tr.annotation(remoteSyncAnnotation))) {
          const newDoc = update.state.doc.toString();
          activeContentRef.current = newDoc;
          updateContent(newDoc);
        }
        if (update.selectionSet || update.docChanged) {
          const sel = update.state.selection.main;
          const lineObj = update.state.doc.lineAt(sel.head);
          updateLocalCursorRef.current(
            sel.head,
            sel.anchor,
            lineObj.number,
            sel.head - lineObj.from + 1
          );
        }
      }),
    ];

    const startState = EditorState.create({
      doc: activeContentRef.current,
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

  // Apply external/remote content edits cleanly without resetting local cursor
  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    const currentText = view.state.doc.toString();
    if (activeContent === currentText) return;
    const diff = computeMinimalTextDiff(currentText, activeContent);
    view.dispatch({
      changes: { from: diff.from, to: diff.to, insert: diff.insert },
      annotations: remoteSyncAnnotation.of(true),
    });
  }, [activeContent]);

  // Render remote collaborator cursors for the active file
  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    const activePeers = collabRoomId
      ? collabPeers.filter((p) => p.filePath === activeFilePath)
      : [];
    view.dispatch({
      effects: setRemotePeersEffect.of(activePeers),
    });
  }, [collabPeers, collabRoomId, activeFilePath]);

  const isComfortable = viewMode !== 'split' && editorWidth === 'comfortable';
  const isCanvasFile = Boolean(activeFilePath?.endsWith('.lnecanvas'));
  const peersOnFile = collabRoomId ? collabPeers.filter((p) => p.filePath === activeFilePath) : [];

  return (
    <div className="flex-1 h-full flex flex-col bg-[var(--ws-bg)] overflow-hidden relative select-text ws-transition">
      {/* Remote Collaborators Active Pill */}
      {peersOnFile.length > 0 && (
        <div className="absolute top-3 left-4 z-20 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[var(--ws-surface)] border border-[var(--ws-border)] text-[11px] shadow-sm pointer-events-none">
          <span className="w-1.5 h-1.5 rounded-full bg-[var(--ws-positive)]" />
          <span className="text-[var(--ws-text-secondary)] font-medium">
            {peersOnFile.map((p) => `${p.name} (Ln ${p.line})`).join(', ')}
          </span>
        </div>
      )}

      {/* Contextual Editor Actions */}
      {viewMode === 'edit' && (
        <div className="absolute top-4 right-6 z-20 flex items-center gap-2 pointer-events-auto">
          <button
            onClick={() => setEditorWidth(editorWidth === 'comfortable' ? 'full' : 'comfortable')}
            className="h-8 flex items-center gap-1.5 px-3 rounded-lg bg-[var(--ws-surface)] border border-[var(--ws-border)] hover:border-[var(--ws-border-strong)] text-xs font-medium text-[var(--ws-text-secondary)] hover:text-[var(--ws-text-primary)] ws-transition"
            title={
              editorWidth === 'comfortable'
                ? 'Expand to full width (⌥W)'
                : 'Center in comfortable column (⌥W)'
            }
          >
            {editorWidth === 'comfortable' ? (
              <>
                <Maximize2 className="w-4 h-4" strokeWidth={1.5} />
                <span className="hidden sm:inline">Full width</span>
              </>
            ) : (
              <>
                <Minimize2 className="w-4 h-4" strokeWidth={1.5} />
                <span className="hidden sm:inline">Comfortable</span>
              </>
            )}
          </button>

          <button
            onClick={() => setViewMode('preview')}
            className="h-8 flex items-center gap-2 px-3 rounded-lg bg-[var(--ws-surface)] border border-[var(--ws-border)] hover:border-[var(--ws-border-strong)] text-xs font-medium text-[var(--ws-text-primary)] ws-transition active:scale-[0.98]"
            title={isCanvasFile ? 'Switch to canvas view (⌘E)' : 'Switch to preview mode (⌘E)'}
          >
            <Eye className="w-4 h-4 text-[var(--ws-text-secondary)]" strokeWidth={1.5} />
            <span>{isCanvasFile ? 'Canvas' : 'Preview'}</span>
            <kbd className="px-1.5 py-0.5 rounded bg-[var(--ws-bg)] border border-[var(--ws-border)] text-[10px] font-mono text-[var(--ws-text-muted)] hidden sm:inline">
              ⌘E
            </kbd>
          </button>
        </div>
      )}

      {/* CodeMirror 6 Editor Canvas */}
      <div className="flex-1 overflow-auto flex justify-center bg-transparent">
        <div
          ref={editorRef}
          className={`h-full ws-transition ${
            isComfortable
              ? 'w-full max-w-[920px] bg-[var(--ws-surface)] border-x border-[var(--ws-border)]'
              : 'w-full max-w-none bg-[var(--ws-surface)]'
          }`}
        />
      </div>
    </div>
  );
};
