import React, { useState } from 'react';
import {
  List,
  Link2,
  Sliders,
  ChevronRight,
  ChevronLeft,
  Hash,
  Clock,
  FileText
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext.js';

export const InspectorPane: React.FC = () => {
  const { activeDoc, backlinks, openFile } = useWorkspace();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [activeTab, setActiveTab] = useState<'outline' | 'backlinks' | 'properties'>('outline');

  if (isCollapsed) {
    return (
      <div className="w-10 border-l border-lne-border bg-lne-surface/80 flex flex-col items-center py-3 select-none transition-colors duration-200">
        <button
          onClick={() => setIsCollapsed(false)}
          className="p-2 hover:bg-lne-elevated text-lne-text-muted hover:text-lne-text rounded-lg transition-colors"
          title="Expand Context Panel"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
      </div>
    );
  }

  return (
    <aside className="w-64 border-l border-lne-border bg-lne-surface/80 backdrop-blur-sm flex flex-col shrink-0 select-none text-xs transition-colors duration-200">
      {/* Top Header & Tabs: Tactile Pill Switcher */}
      <div className="p-2 border-b border-lne-border bg-lne-paper/50 flex items-center justify-between gap-1">
        <div className="flex items-center bg-lne-paper p-1 rounded-xl border border-lne-border/80 shadow-inner flex-1 gap-1">
          <button
            onClick={() => setActiveTab('outline')}
            className={`flex-1 flex items-center justify-center gap-1 py-1.5 rounded-lg transition-all ${
              activeTab === 'outline'
                ? 'bg-lne-surface text-lne-accent font-medium shadow-tactile-sm border border-lne-border/60'
                : 'text-lne-text-secondary hover:text-lne-text hover:bg-lne-elevated/40'
            }`}
            title="Document Outline"
          >
            <List className="w-3.5 h-3.5" />
            <span className="font-sans text-[11px]">Outline</span>
          </button>

          <button
            onClick={() => setActiveTab('backlinks')}
            className={`flex-1 flex items-center justify-center gap-1 py-1.5 rounded-lg transition-all ${
              activeTab === 'backlinks'
                ? 'bg-lne-surface text-lne-accent font-medium shadow-tactile-sm border border-lne-border/60'
                : 'text-lne-text-secondary hover:text-lne-text hover:bg-lne-elevated/40'
            }`}
            title="Incoming Backlinks"
          >
            <Link2 className="w-3.5 h-3.5" />
            <span className="font-sans text-[11px]">Links ({backlinks.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('properties')}
            className={`p-1.5 rounded-lg transition-all ${
              activeTab === 'properties'
                ? 'bg-lne-surface text-lne-accent font-medium shadow-tactile-sm border border-lne-border/60'
                : 'text-lne-text-secondary hover:text-lne-text hover:bg-lne-elevated/40'
            }`}
            title="Document Properties"
          >
            <Sliders className="w-3.5 h-3.5" />
          </button>
        </div>

        <button
          onClick={() => setIsCollapsed(true)}
          className="p-1.5 hover:bg-lne-elevated text-lne-text-muted hover:text-lne-text rounded-lg transition-colors ml-1"
          title="Collapse Panel"
        >
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Panel Content */}
      <div className="flex-1 overflow-y-auto p-3.5">
        {/* OUTLINE TAB */}
        {activeTab === 'outline' && (
          <div>
            <div className="text-[11px] font-semibold text-lne-text-muted uppercase tracking-wider mb-2 font-mono flex items-center justify-between">
              <span>HEADINGS</span>
              <span className="text-lne-accent">{activeDoc?.headings.length || 0}</span>
            </div>
            {activeDoc?.headings && activeDoc.headings.length > 0 ? (
              <div className="flex flex-col gap-1">
                {activeDoc.headings.map((h, i) => (
                  <div
                    key={`${h.id}-${i}`}
                    onClick={() => {
                      const el = document.getElementById(h.id);
                      if (el) {
                        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                      }
                    }}
                    style={{ paddingLeft: `${(h.level - 1) * 12 + 8}px` }}
                    className="py-1.5 px-2 rounded-lg hover:bg-lne-elevated text-lne-text hover:text-lne-accent cursor-pointer truncate transition-all text-xs"
                  >
                    {h.text}
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-lne-text-muted italic py-3 text-xs">No headings found in document</div>
            )}
          </div>
        )}

        {/* BACKLINKS TAB */}
        {activeTab === 'backlinks' && (
          <div>
            <div className="text-[11px] font-semibold text-lne-text-muted uppercase tracking-wider mb-2 font-mono flex items-center justify-between">
              <span>INCOMING MENTIONS</span>
              <span className="text-lne-accent">{backlinks.length}</span>
            </div>
            {backlinks.length > 0 ? (
              <div className="flex flex-col gap-2.5">
                {backlinks.map((b, i) => (
                  <div
                    key={`${b.sourcePath}-${i}`}
                    onClick={() => openFile(b.sourcePath)}
                    className="p-2.5 rounded-xl bg-lne-paper border border-lne-border hover:border-lne-accent cursor-pointer transition-all shadow-tactile-sm group"
                  >
                    <div className="flex items-center gap-1.5 text-lne-accent font-medium mb-1 truncate text-xs group-hover:underline">
                      <FileText className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{b.sourceTitle}</span>
                    </div>
                    <div className="text-[11px] font-mono text-lne-text-secondary bg-lne-surface p-2 rounded-lg border border-lne-border/60 line-clamp-2 leading-relaxed">
                      {b.contextSnippet}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-lne-text-muted italic py-3 text-xs">No incoming backlinks found for this note</div>
            )}
          </div>
        )}

        {/* PROPERTIES TAB */}
        {activeTab === 'properties' && (
          <div className="flex flex-col gap-3.5">
            <div className="text-[11px] font-semibold text-lne-text-muted uppercase tracking-wider font-mono">
              METADATA PROPERTIES
            </div>

            {/* Title */}
            <div className="p-2.5 rounded-xl bg-lne-paper border border-lne-border shadow-tactile-sm">
              <span className="text-lne-text-muted text-[10px] uppercase font-mono tracking-wider">Document Title</span>
              <div className="text-lne-text font-serif text-base mt-0.5">{activeDoc?.title}</div>
            </div>

            {/* Tags */}
            <div className="p-2.5 rounded-xl bg-lne-paper border border-lne-border shadow-tactile-sm">
              <span className="text-lne-text-muted text-[10px] uppercase font-mono tracking-wider">Taxonomy Tags</span>
              <div className="flex flex-wrap gap-1.5 mt-1.5">
                {activeDoc?.tags && activeDoc.tags.length > 0 ? (
                  activeDoc.tags.map((t) => (
                    <span
                      key={t}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-brand-sage-soft dark:bg-lne-elevated border border-brand-sage/40 text-emerald-800 dark:text-emerald-300 font-mono text-[10px]"
                    >
                      <Hash className="w-2.5 h-2.5" />
                      {t}
                    </span>
                  ))
                ) : (
                  <span className="text-lne-text-muted italic text-[11px]">No tags assigned</span>
                )}
              </div>
            </div>

            {/* Aliases */}
            {activeDoc?.frontmatter.aliases && (
              <div className="p-2.5 rounded-xl bg-lne-paper border border-lne-border shadow-tactile-sm">
                <span className="text-lne-text-muted text-[10px] uppercase font-mono tracking-wider">Aliases</span>
                <div className="flex flex-wrap gap-1 mt-1.5">
                  {activeDoc.frontmatter.aliases.map((a) => (
                    <span key={a} className="px-2 py-0.5 rounded-md bg-lne-surface border border-lne-border text-lne-text-secondary font-mono text-[10px]">
                      {a}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Storage Path */}
            <div className="p-2.5 rounded-xl bg-lne-paper border border-lne-border shadow-tactile-sm">
              <span className="text-lne-text-muted text-[10px] uppercase font-mono tracking-wider">Storage Path</span>
              <div className="font-mono text-[10px] text-lne-text-secondary break-all mt-1">
                {activeDoc?.path}
              </div>
            </div>

            {/* Word count & Read time */}
            <div className="pt-2 border-t border-lne-border flex items-center justify-between text-lne-text-muted text-[11px]">
              <span className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-lne-text-muted" />
                ~{Math.ceil((activeDoc?.body.split(/\s+/).length || 0) / 200)} min read
              </span>
              <span>{activeDoc?.body.split(/\s+/).length || 0} words</span>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};
