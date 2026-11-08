import React, { useState } from 'react';
import { FileCode, X, ArrowRight, Sparkles } from 'lucide-react';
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
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 transition-colors duration-200">
      <div className="w-full max-w-xl bg-lne-surface border border-lne-border rounded-xl shadow-2xl flex flex-col overflow-hidden text-xs">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-lne-border bg-lne-paper/80">
          <div className="flex items-center gap-2 text-lne-text font-semibold text-sm">
            <Sparkles className="w-4 h-4 text-lne-accent" />
            <span className="font-serif text-base">New Document from Template</span>
          </div>
          <button onClick={onClose} className="p-1 hover:bg-lne-elevated text-lne-text-muted hover:text-lne-text rounded">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Content */}
        <div className="p-5 flex flex-col gap-4 bg-lne-surface">
          {/* Note Title Input */}
          <div>
            <label className="block text-lne-text-muted text-[11px] uppercase font-mono tracking-wider mb-1.5 font-semibold">
              Document Title
            </label>
            <input
              type="text"
              value={noteTitle}
              onChange={(e) => setNoteTitle(e.target.value)}
              className="w-full bg-lne-paper border border-lne-border focus:border-lne-accent rounded-lg px-3 py-2 text-sm text-lne-text outline-none font-sans"
              placeholder="e.g. Distributed Consensus Architecture"
            />
          </div>

          {/* Template Choice Grid */}
          <div>
            <label className="block text-lne-text-muted text-[11px] uppercase font-mono tracking-wider mb-2 font-semibold">
              Select Architecture Template
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {BUILTIN_TEMPLATES.map((tpl) => (
                <div
                  key={tpl.id}
                  onClick={() => handleSelect(tpl)}
                  className={`p-3 rounded-lg border cursor-pointer transition-all ${
                    selectedTemplate.id === tpl.id
                      ? 'bg-lne-paper border-lne-accent shadow-sm'
                      : 'bg-lne-paper/40 border-lne-border hover:border-lne-border-strong'
                  }`}
                >
                  <div className="flex items-center gap-2 mb-1">
                    <FileCode className={`w-3.5 h-3.5 ${selectedTemplate.id === tpl.id ? 'text-lne-accent' : 'text-lne-text-muted'}`} />
                    <span className="font-serif text-sm font-medium text-lne-text">{tpl.name}</span>
                  </div>
                  <p className="text-lne-text-secondary text-[11px] leading-relaxed line-clamp-2">
                    {tpl.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="flex items-center justify-between px-5 py-3 border-t border-lne-border bg-lne-paper/80">
          <button
            onClick={onClose}
            className="px-3 py-1.5 text-lne-text-secondary hover:text-lne-text font-mono"
          >
            Cancel
          </button>
          <button
            onClick={handleCreate}
            className="flex items-center gap-1.5 px-4 py-1.5 bg-lne-accent hover:bg-lne-accent-hover text-white rounded font-medium shadow-sm transition-colors font-mono"
          >
            <span>Create Document</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
