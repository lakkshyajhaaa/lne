import React, { useState } from 'react';
import {
  List,
  Link2,
  Sliders,
  Hash,
  Clock,
  FileText,
  X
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

  return (
    <aside className="w-64 border-l border-[#171717]/10 dark:border-white/10 bg-[#F7F5F0]/70 dark:bg-[#1A1A18] flex flex-col shrink-0 select-none text-xs transition-colors duration-200">
      {/* 1. Header & Tab Switcher */}
      <div className="p-3 border-b border-[#171717]/10 dark:border-white/10 flex items-center justify-between gap-1.5">
        <div className="flex items-center bg-[#FFFFFF] dark:bg-[#252522] p-1 rounded-full border border-[#171717]/10 dark:border-white/10 flex-1 gap-1 shadow-xs font-sans">
          <button
            onClick={() => setActiveTab('outline')}
            className={`flex-1 flex items-center justify-center gap-1 py-1.5 rounded-full transition-all ${
              activeTab === 'outline'
                ? 'bg-[#171717] text-white dark:bg-[#FFCA08] dark:text-[#171717] font-bold shadow-sm'
                : 'text-[#171717]/60 dark:text-[#F7F5F0]/60 hover:text-[#171717] dark:hover:text-white font-medium'
            }`}
            title="Document Outline"
          >
            <List className="w-3.5 h-3.5" />
            <span className="text-[11px]">Outline</span>
          </button>

          <button
            onClick={() => setActiveTab('backlinks')}
            className={`flex-1 flex items-center justify-center gap-1 py-1.5 rounded-full transition-all ${
              activeTab === 'backlinks'
                ? 'bg-[#171717] text-white dark:bg-[#FFCA08] dark:text-[#171717] font-bold shadow-sm'
                : 'text-[#171717]/60 dark:text-[#F7F5F0]/60 hover:text-[#171717] dark:hover:text-white font-medium'
            }`}
            title="Incoming Backlinks"
          >
            <Link2 className="w-3.5 h-3.5" />
            <span className="text-[11px]">Links ({backlinks.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('properties')}
            className={`p-1.5 rounded-full transition-all ${
              activeTab === 'properties'
                ? 'bg-[#171717] text-white dark:bg-[#FFCA08] dark:text-[#171717] font-bold shadow-sm'
                : 'text-[#171717]/60 dark:text-[#F7F5F0]/60 hover:text-[#171717] dark:hover:text-white'
            }`}
            title="Document Properties"
          >
            <Sliders className="w-3.5 h-3.5" />
          </button>
        </div>

        <button
          onClick={handleClose}
          className="p-1.5 hover:bg-black/5 dark:hover:bg-white/5 text-[#171717]/50 dark:text-white/50 hover:text-[#171717] dark:hover:text-white rounded-full transition-colors ml-1"
          title="Close Outline & Backlinks"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* 2. Panel Content */}
      <div className="flex-1 overflow-y-auto p-3.5">
        {/* OUTLINE TAB */}
        {activeTab === 'outline' && (
          <div>
            <div className="text-[11px] font-bold text-[#171717]/50 dark:text-white/40 tracking-wider mb-2 flex items-center justify-between">
              <span>OUTLINE</span>
              <span className="text-[#FF5B18] font-mono">{activeDoc?.headings.length || 0}</span>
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
                      } else {
                        // In Editor mode: find corresponding line in CodeMirror and scroll to it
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
                    className="py-1.5 px-2 rounded-xl hover:bg-black/5 dark:hover:bg-white/5 text-[#171717] dark:text-[#F7F5F0] hover:text-[#FF5B18] cursor-pointer truncate transition-colors text-xs font-medium"
                  >
                    {h.text}
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-[#171717]/40 dark:text-white/40 italic py-4 text-xs text-center">
                No headings found in document
              </div>
            )}
          </div>
        )}

        {/* BACKLINKS TAB */}
        {activeTab === 'backlinks' && (
          <div>
            <div className="text-[11px] font-bold text-[#171717]/50 dark:text-white/40 tracking-wider mb-2 flex items-center justify-between">
              <span>INCOMING MENTIONS</span>
              <span className="text-[#FF5B18] font-mono">{backlinks.length}</span>
            </div>
            {backlinks.length > 0 ? (
              <div className="flex flex-col gap-2.5">
                {backlinks.map((b, i) => (
                  <div
                    key={`${b.sourcePath}-${i}`}
                    onClick={() => openFile(b.sourcePath)}
                    className="p-3 rounded-2xl bg-white dark:bg-[#20201D] border border-[#171717]/10 dark:border-white/10 hover:border-[#171717] dark:hover:border-white cursor-pointer transition-colors group shadow-xs"
                  >
                    <div className="flex items-center gap-1.5 text-[#FF5B18] font-bold mb-1 truncate text-xs group-hover:underline">
                      <FileText className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{b.sourceTitle}</span>
                    </div>
                    <div className="text-[11px] font-mono text-[#171717]/70 dark:text-white/70 bg-[#F7F5F0] dark:bg-[#171717] p-2 rounded-xl border border-[#171717]/5 dark:border-white/5 line-clamp-2 leading-relaxed">
                      {b.contextSnippet}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-[#171717]/40 dark:text-white/40 italic py-4 text-xs text-center">
                No incoming backlinks found for this note
              </div>
            )}
          </div>
        )}

        {/* PROPERTIES TAB */}
        {activeTab === 'properties' && (
          <div className="flex flex-col gap-3 font-sans">
            <div className="text-[11px] font-bold text-[#171717]/50 dark:text-white/40 tracking-wider">
              PROPERTIES
            </div>

            {/* Title */}
            <div className="p-3 rounded-2xl bg-white dark:bg-[#20201D] border border-[#171717]/10 dark:border-white/10 shadow-xs">
              <span className="text-[#171717]/40 dark:text-white/40 text-[10px] uppercase font-bold tracking-wider">Title</span>
              <div className="text-[#171717] dark:text-[#F7F5F0] font-sans font-bold text-sm mt-0.5">{activeDoc?.title}</div>
            </div>

            {/* Tags */}
            <div className="p-3 rounded-2xl bg-white dark:bg-[#20201D] border border-[#171717]/10 dark:border-white/10 shadow-xs">
              <span className="text-[#171717]/40 dark:text-white/40 text-[10px] uppercase font-bold tracking-wider">Tags</span>
              <div className="flex flex-wrap gap-1.5 mt-1.5">
                {activeDoc?.tags && activeDoc.tags.length > 0 ? (
                  activeDoc.tags.map((t) => (
                    <span
                      key={t}
                      className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#B6DD91]/30 border border-[#B6DD91] text-[#2E5516] dark:text-[#B6DD91] font-mono text-[10px] font-semibold"
                    >
                      <Hash className="w-2.5 h-2.5" />
                      {t}
                    </span>
                  ))
                ) : (
                  <span className="text-[#171717]/40 dark:text-white/40 italic text-[11px]">No tags assigned</span>
                )}
              </div>
            </div>

            {/* Aliases */}
            {activeDoc?.frontmatter.aliases && (
              <div className="p-3 rounded-2xl bg-white dark:bg-[#20201D] border border-[#171717]/10 dark:border-white/10 shadow-xs">
                <span className="text-[#171717]/40 dark:text-white/40 text-[10px] uppercase font-bold tracking-wider">Aliases</span>
                <div className="flex flex-wrap gap-1 mt-1.5">
                  {activeDoc.frontmatter.aliases.map((a) => (
                    <span key={a} className="px-2 py-0.5 rounded-full bg-[#B8DDE0]/30 border border-[#B8DDE0] text-[#194C52] dark:text-[#B8DDE0] font-mono text-[10px]">
                      {a}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Path */}
            <div className="p-3 rounded-2xl bg-white dark:bg-[#20201D] border border-[#171717]/10 dark:border-white/10 shadow-xs">
              <span className="text-[#171717]/40 dark:text-white/40 text-[10px] uppercase font-bold tracking-wider">Path</span>
              <div className="font-mono text-[10px] text-[#171717]/70 dark:text-white/70 break-all mt-1">
                {activeDoc?.path}
              </div>
            </div>

            {/* Reading stats */}
            <div className="pt-2 border-t border-[#171717]/10 dark:border-white/10 flex items-center justify-between text-[#171717]/50 dark:text-white/40 text-[11px]">
              <span className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" />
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
