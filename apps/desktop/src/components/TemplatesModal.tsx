import React, { useState } from 'react';
import { FileCode, X, ArrowRight, LayoutTemplate } from 'lucide-react';
import { BUILTIN_TEMPLATES, NoteTemplate } from '../templates.js';
import { useWorkspace } from '../context/WorkspaceContext.js';

interface TemplatesModalProps {
  isOpen: boolean;
  onClose: () => void;
  targetDir?: string;
}

export const TemplatesModal: React.FC<TemplatesModalProps> = ({ isOpen, onClose, targetDir = '/' }) => {
  const { createFile } = useWorkspace();
  const [selectedTemplate, setSelectedTemplate] = useState<NoteTemplate>(BUILTIN_TEMPLATES[0]);
  const [noteTitle, setNoteTitle] = useState(BUILTIN_TEMPLATES[0].defaultTitle);

  if (!isOpen) return null;

  const handleSelect = (tpl: NoteTemplate) => {
    setSelectedTemplate(tpl);
    setNoteTitle(tpl.defaultTitle);
  };

  const handleCreate = async () => {
    if (!noteTitle.trim()) return;
    const filename = `${noteTitle.trim().replace(/[<>:"/\\|?*]/g, '')}.md`;
    const initialContent = selectedTemplate.content(noteTitle.trim());

    await createFile(targetDir, filename, initialContent);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-brand-ink/60 dark:bg-black/75 backdrop-blur-md flex items-center justify-center p-4 transition-colors duration-200">
      <div className="w-full max-w-xl bg-lne-surface border border-lne-border rounded-2xl shadow-tactile-lg flex flex-col overflow-hidden text-xs animate-in fade-in zoom-in-95 duration-150">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-lne-border bg-lne-paper/80">
          <div className="flex items-center gap-2.5 text-lne-text font-semibold text-sm">
            <LayoutTemplate className="w-4 h-4 text-[#FF5B18]" />
            <span className="font-sans text-base font-bold">New Document from Template</span>
          </div>
          <button onClick={onClose} className="p-1.5 hover:bg-lne-elevated text-lne-text-muted hover:text-lne-text rounded-lg transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Content */}
        <div className="p-6 flex flex-col gap-4 bg-lne-surface">
          {/* Note Title Input */}
          <div>
            <label className="block text-lne-text-muted text-[11px] uppercase font-mono tracking-wider mb-2 font-semibold">
              Document Title
            </label>
            <input
              type="text"
              value={noteTitle}
              onChange={(e) => setNoteTitle(e.target.value)}
              className="w-full bg-lne-paper border border-lne-border focus:border-lne-accent rounded-xl px-3.5 py-2.5 text-sm text-lne-text outline-none font-sans shadow-tactile-sm transition-colors"
              placeholder="e.g. Distributed Consensus Architecture"
            />
          </div>

          {/* Template Choice Grid */}
          <div>
            <label className="block text-lne-text-muted text-[11px] uppercase font-mono tracking-wider mb-2 font-semibold">
              Select Architectural Template
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {BUILTIN_TEMPLATES.map((tpl) => (
                <div
                  key={tpl.id}
                  onClick={() => handleSelect(tpl)}
                  className={`p-3.5 rounded-xl border cursor-pointer transition-all ${
                    selectedTemplate.id === tpl.id
                      ? 'bg-brand-coral-soft/40 dark:bg-brand-coral-soft/20 border-lne-accent shadow-tactile-sm'
                      : 'bg-lne-paper/60 border-lne-border hover:border-lne-border-strong hover:bg-lne-paper'
                  }`}
                >
                  <div className="flex items-center gap-2 mb-1.5">
                    <FileCode className={`w-4 h-4 ${selectedTemplate.id === tpl.id ? 'text-[#FF5B18]' : 'text-lne-text-muted'}`} />
                    <span className="font-sans text-sm font-bold text-lne-text">{tpl.name}</span>
                  </div>
                  <p className="text-lne-text-secondary text-xs leading-relaxed line-clamp-2">
                    {tpl.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="flex items-center justify-between px-6 py-3.5 border-t border-lne-border bg-lne-paper/80 font-sans">
          <button
            onClick={onClose}
            className="px-4 py-2 text-lne-text-secondary hover:text-lne-text rounded-full transition-colors text-xs font-semibold"
          >
            Cancel
          </button>
          <button
            onClick={handleCreate}
            className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#171717] dark:bg-[#FFCA08] text-white dark:text-[#171717] text-xs font-bold shadow-sm hover:scale-105 active:scale-95 transition-all"
          >
            <span>Create Document</span>
            <ArrowRight className="w-3.5 h-3.5 stroke-[2.5]" />
          </button>
        </div>
      </div>
    </div>
  );
};
