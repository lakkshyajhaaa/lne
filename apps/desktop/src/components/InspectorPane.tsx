import React, { useState } from 'react';
import {
  List,
  Link2,
  Sliders,
  Hash,
  Clock,
  FileText,
  X,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext.js';

interface InspectorPaneProps {
  onClose?: () => void;
}

export const InspectorPane: React.FC<InspectorPaneProps> = ({ onClose }) => {
  const { activeDoc, backlinks, openFile, setIsInspectorOpen } = useWorkspace();
  const [activeTab, setActiveTab] = useState<'outline' | 'backlinks' | 'properties'>('outline');

  const handleClose = () => {
    if (onClose) {
      onClose();
    } else {
      setIsInspectorOpen(false);
    }
  };

  const tabClass = (active: boolean) =>
    `h-7 rounded-[6px] text-xs font-medium flex items-center justify-center gap-1.5 whitespace-nowrap ws-transition ${
      active
        ? 'bg-[var(--ws-active-bg)] text-[var(--ws-active-text)]'
        : 'text-[var(--ws-text-secondary)] hover:text-[var(--ws-text-primary)] hover:bg-[var(--ws-raised)]/60'
    }`;

  const wordCount = activeDoc?.body.trim() ? activeDoc.body.trim().split(/\s+/).length : 0;
  const readMinutes = Math.max(1, Math.ceil(wordCount / 200));

  return (
    <aside className="w-[280px] h-full border-l border-[var(--ws-border)] bg-[var(--ws-bg-deep)] flex flex-col shrink-0 select-none text-xs ws-transition">
      {/* 1. Header & Tab Switcher */}
      <div className="p-3 border-b border-[var(--ws-border)] flex items-center justify-between gap-2">
        <div className="flex items-center bg-[var(--ws-surface)] dark:bg-[#20201D] p-1 rounded-[10px] border border-[var(--ws-border)] flex-1 gap-1 min-w-0">
          <button
            onClick={() => setActiveTab('outline')}
            className={`px-2 ${tabClass(activeTab === 'outline')}`}
            title="Document outline"
          >
            <List className="w-4 h-4 shrink-0" strokeWidth={1.5} />
            <span>Outline</span>
          </button>

          <button
            onClick={() => setActiveTab('backlinks')}
            className={`flex-1 px-1.5 ${tabClass(activeTab === 'backlinks')}`}
            title="Incoming links"
          >
            <Link2 className="w-4 h-4 shrink-0" strokeWidth={1.5} />
            <span className="tabular-nums">Links ({backlinks.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('properties')}
            className={`w-7 shrink-0 ${tabClass(activeTab === 'properties')}`}
            title="Document properties"
          >
            <Sliders className="w-4 h-4" strokeWidth={1.5} />
          </button>
        </div>

        <button
          onClick={handleClose}
          className="w-7 h-7 shrink-0 flex items-center justify-center hover:bg-[var(--ws-raised)] text-[var(--ws-text-muted)] hover:text-[var(--ws-text-primary)] rounded-lg ws-transition"
          title="Close inspector"
        >
          <X className="w-4 h-4" strokeWidth={1.5} />
        </button>
      </div>

      {/* 2. Panel Content */}
      <div className="flex-1 overflow-y-auto p-4">
        {/* OUTLINE TAB */}
        {activeTab === 'outline' && (
          <div>
            <div className="text-xs font-medium text-[var(--ws-text-muted)] mb-2 flex items-center justify-between">
              <span>Outline</span>
              <span className="font-mono text-[var(--ws-text-secondary)] tabular-nums">
                {activeDoc?.headings.length || 0}
              </span>
            </div>
            {activeDoc?.headings && activeDoc.headings.length > 0 ? (
              <div className="flex flex-col gap-0.5">
                {activeDoc.headings.map((h, i) => (
                  <div
                    key={`${h.id}-${i}`}
                    onClick={() => {
                      const el = document.getElementById(h.id);
                      if (el) {
                        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                      } else {
                        const cmLines = document.querySelectorAll('.cm-line');
                        for (const line of cmLines) {
                          if (line.textContent && line.textContent.includes(h.text)) {
                            line.scrollIntoView({ behavior: 'smooth', block: 'center' });
                            break;
                          }
                        }
                      }
                    }}
                    style={{ paddingLeft: `${(h.level - 1) * 12 + 8}px` }}
                    className="h-8 flex items-center pr-2 rounded-lg hover:bg-[var(--ws-raised)] text-[var(--ws-text-secondary)] hover:text-[var(--ws-text-primary)] cursor-pointer truncate ws-transition text-[13px]"
                  >
                    <span className="truncate">{h.text}</span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-[var(--ws-text-muted)] py-6 text-xs text-center">
                No headings in document
              </div>
            )}
          </div>
        )}

        {/* BACKLINKS TAB */}
        {activeTab === 'backlinks' && (
          <div>
            <div className="text-xs font-medium text-[var(--ws-text-muted)] mb-2 flex items-center justify-between">
              <span>Incoming links</span>
              <span className="font-mono text-[var(--ws-text-secondary)] tabular-nums">{backlinks.length}</span>
            </div>
            {backlinks.length > 0 ? (
              <div className="flex flex-col gap-2">
                {backlinks.map((b, i) => (
                  <div
                    key={`${b.sourcePath}-${i}`}
                    onClick={() => openFile(b.sourcePath)}
                    className="p-3 rounded-xl bg-[var(--ws-surface)] border border-[var(--ws-border)] hover:border-[var(--ws-border-strong)] cursor-pointer ws-transition group"
                  >
                    <div className="flex items-center gap-2 text-[var(--ws-text-primary)] font-medium mb-1.5 truncate text-xs group-hover:text-[var(--ws-accent)] ws-transition">
                      <FileText className="w-4 h-4 shrink-0 text-[var(--ws-text-muted)]" strokeWidth={1.5} />
                      <span className="truncate">{b.sourceTitle}</span>
                    </div>
                    <div className="text-xs font-mono text-[var(--ws-text-secondary)] bg-[var(--ws-bg)] p-2 rounded-md border border-[var(--ws-border)] line-clamp-2 leading-relaxed">
                      {b.contextSnippet}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-[var(--ws-text-muted)] py-6 text-xs text-center">
                No incoming links
              </div>
            )}
          </div>
        )}

        {/* PROPERTIES TAB */}
        {activeTab === 'properties' && (
          <div className="flex flex-col gap-3">
            <div className="text-xs font-medium text-[var(--ws-text-muted)]">
              Properties
            </div>

            <div className="p-3 rounded-xl bg-[var(--ws-surface)] border border-[var(--ws-border)]">
              <span className="text-[var(--ws-text-muted)] text-xs">Title</span>
              <div className="text-[var(--ws-text-primary)] font-medium text-[13px] mt-1">
                {activeDoc?.title}
              </div>
            </div>

            <div className="p-3 rounded-xl bg-[var(--ws-surface)] border border-[var(--ws-border)]">
              <span className="text-[var(--ws-text-muted)] text-xs">Tags</span>
              <div className="flex flex-wrap gap-1.5 mt-2">
                {activeDoc?.tags && activeDoc.tags.length > 0 ? (
                  activeDoc.tags.map((t) => (
                    <span
                      key={t}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[var(--ws-raised)] border border-[var(--ws-border)] text-[var(--ws-text-secondary)] font-mono text-[11px]"
                    >
                      <Hash className="w-3 h-3 text-[var(--ws-text-muted)]" strokeWidth={1.5} />
                      {t}
                    </span>
                  ))
                ) : (
                  <span className="text-[var(--ws-text-muted)] text-xs">None</span>
                )}
              </div>
            </div>

            {activeDoc?.frontmatter.aliases && (
              <div className="p-3 rounded-xl bg-[var(--ws-surface)] border border-[var(--ws-border)]">
                <span className="text-[var(--ws-text-muted)] text-xs">Aliases</span>
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {activeDoc.frontmatter.aliases.map((a) => (
                    <span
                      key={a}
                      className="px-2 py-0.5 rounded-md bg-[var(--ws-raised)] border border-[var(--ws-border)] text-[var(--ws-text-secondary)] font-mono text-[11px]"
                    >
                      {a}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="p-3 rounded-xl bg-[var(--ws-surface)] border border-[var(--ws-border)]">
              <span className="text-[var(--ws-text-muted)] text-xs">Path</span>
              <div className="font-mono text-[11px] text-[var(--ws-text-secondary)] break-all mt-1">
                {activeDoc?.path}
              </div>
            </div>

            <div className="pt-3 border-t border-[var(--ws-border)] flex items-center justify-between text-[var(--ws-text-muted)] text-xs font-mono tabular-nums">
              <span className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" strokeWidth={1.5} />
                {readMinutes} min read
              </span>
              <span>{wordCount} words</span>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};
