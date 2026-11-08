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
      <div className="w-9 border-l border-slate-800 bg-[#090d16] flex flex-col items-center py-3 select-none">
        <button
          onClick={() => setIsCollapsed(false)}
          className="p-1 hover:bg-slate-800 text-slate-400 hover:text-white rounded"
          title="Expand Right Panel"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
      </div>
    );
  }

  return (
    <aside className="w-64 border-l border-slate-800 bg-[#090d16] flex flex-col shrink-0 select-none text-xs">
      {/* Top Header & Tabs */}
      <div className="flex items-center justify-between border-b border-slate-800 bg-slate-950/60 px-2 py-1.5 text-slate-400">
        <div className="flex items-center gap-1">
          <button
            onClick={() => setActiveTab('outline')}
            className={`flex items-center gap-1 px-2 py-1 rounded transition-colors ${
              activeTab === 'outline' ? 'bg-slate-800 text-white font-medium' : 'hover:text-slate-200'
            }`}
            title="Outline"
          >
            <List className="w-3.5 h-3.5" />
            <span>Outline</span>
          </button>

          <button
            onClick={() => setActiveTab('backlinks')}
            className={`flex items-center gap-1 px-2 py-1 rounded transition-colors ${
              activeTab === 'backlinks' ? 'bg-slate-800 text-white font-medium' : 'hover:text-slate-200'
            }`}
            title="Backlinks"
          >
            <Link2 className="w-3.5 h-3.5" />
            <span>Backlinks ({backlinks.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('properties')}
            className={`flex items-center gap-1 px-2 py-1 rounded transition-colors ${
              activeTab === 'properties' ? 'bg-slate-800 text-white font-medium' : 'hover:text-slate-200'
            }`}
            title="Properties"
          >
            <Sliders className="w-3.5 h-3.5" />
          </button>
        </div>

        <button
          onClick={() => setIsCollapsed(true)}
          className="p-1 hover:bg-slate-800 text-slate-500 hover:text-white rounded"
          title="Collapse Panel"
        >
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Panel Content */}
      <div className="flex-1 overflow-y-auto p-3">
        {/* OUTLINE TAB */}
        {activeTab === 'outline' && (
          <div>
            <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-2">
              Headings ({activeDoc?.headings.length || 0})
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
                    style={{ paddingLeft: `${(h.level - 1) * 12 + 4}px` }}
                    className="py-1 px-2 rounded hover:bg-slate-800/60 text-slate-300 hover:text-blue-400 cursor-pointer truncate transition-colors"
                  >
                    {h.text}
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-slate-500 italic py-2">No headings in document</div>
            )}
          </div>
        )}

        {/* BACKLINKS TAB */}
        {activeTab === 'backlinks' && (
          <div>
            <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-2">
              Incoming Links ({backlinks.length})
            </div>
            {backlinks.length > 0 ? (
              <div className="flex flex-col gap-2">
                {backlinks.map((b, i) => (
                  <div
                    key={`${b.sourcePath}-${i}`}
                    onClick={() => openFile(b.sourcePath)}
                    className="p-2 rounded bg-slate-900/70 border border-slate-800 hover:border-blue-500/50 cursor-pointer transition-colors"
                  >
                    <div className="flex items-center gap-1.5 text-blue-400 font-medium mb-1 truncate">
                      <FileText className="w-3 h-3" />
                      <span>{b.sourceTitle}</span>
                    </div>
                    <div className="text-[11px] font-mono text-slate-400 bg-slate-950/60 p-1 rounded line-clamp-2">
                      {b.contextSnippet}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-slate-500 italic py-2">No incoming backlinks found for this note</div>
            )}
          </div>
        )}

        {/* PROPERTIES TAB */}
        {activeTab === 'properties' && (
          <div className="flex flex-col gap-3">
            <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
              Document Metadata
            </div>

            {/* Title */}
            <div>
              <span className="text-slate-500 text-[10px] uppercase font-mono">Title</span>
              <div className="text-slate-200 font-medium mt-0.5">{activeDoc?.title}</div>
            </div>

            {/* Tags */}
            <div>
              <span className="text-slate-500 text-[10px] uppercase font-mono">Tags</span>
              <div className="flex flex-wrap gap-1 mt-1">
                {activeDoc?.tags && activeDoc.tags.length > 0 ? (
                  activeDoc.tags.map((t) => (
                    <span
                      key={t}
                      className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-blue-950/40 border border-blue-500/30 text-blue-300 font-mono text-[10px]"
                    >
                      <Hash className="w-2.5 h-2.5" />
                      {t}
                    </span>
                  ))
                ) : (
                  <span className="text-slate-500 italic">No tags defined</span>
                )}
              </div>
            </div>

            {/* Aliases */}
            {activeDoc?.frontmatter.aliases && (
              <div>
                <span className="text-slate-500 text-[10px] uppercase font-mono">Aliases</span>
                <div className="flex flex-wrap gap-1 mt-1">
                  {activeDoc.frontmatter.aliases.map((a) => (
                    <span key={a} className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 font-mono text-[10px]">
                      {a}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Path */}
            <div>
              <span className="text-slate-500 text-[10px] uppercase font-mono">Storage Path</span>
              <div className="font-mono text-[10px] text-slate-400 break-all mt-0.5">
                {activeDoc?.path}
              </div>
            </div>

            {/* Word count & Read time */}
            <div className="pt-2 border-t border-slate-800 flex items-center justify-between text-slate-400 text-[11px]">
              <span className="flex items-center gap-1">
                <Clock className="w-3 h-3 text-slate-500" />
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
