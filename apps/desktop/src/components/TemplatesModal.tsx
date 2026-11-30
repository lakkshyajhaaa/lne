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
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
      <div className="w-full max-w-xl bg-[var(--ws-surface)] border border-[var(--ws-border-strong)] rounded-2xl shadow-[0_16px_48px_rgba(0,0,0,0.18)] dark:shadow-[0_16px_48px_rgba(0,0,0,0.5)] flex flex-col overflow-hidden text-xs">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--ws-border)] bg-[var(--ws-bg-deep)]">
          <div className="flex items-center gap-2 text-[var(--ws-text-primary)] font-medium text-sm">
            <LayoutTemplate className="w-4 h-4 text-[var(--ws-text-secondary)]" strokeWidth={1.5} />
            <span>New document from template</span>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center hover:bg-[var(--ws-raised)] text-[var(--ws-text-muted)] hover:text-[var(--ws-text-primary)] rounded-lg ws-transition"
          >
            <X className="w-4 h-4" strokeWidth={1.5} />
          </button>
        </div>

        {/* Modal Content */}
        <div className="p-6 flex flex-col gap-5 bg-[var(--ws-surface)]">
          <div>
            <label className="block text-[var(--ws-text-secondary)] text-xs font-medium mb-2">
              Document title
            </label>
            <input
              type="text"
              value={noteTitle}
              onChange={(e) => setNoteTitle(e.target.value)}
              className="w-full h-9 bg-[var(--ws-bg)] border border-[var(--ws-border)] focus:border-[var(--ws-accent)] rounded-lg px-3 text-sm text-[var(--ws-text-primary)] outline-none ws-transition"
              placeholder="Distributed Consensus Architecture"
            />
          </div>

          <div>
            <label className="block text-[var(--ws-text-secondary)] text-xs font-medium mb-2">
              Template
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {BUILTIN_TEMPLATES.map((tpl) => {
                const isSelected = selectedTemplate.id === tpl.id;
                return (
                  <div
                    key={tpl.id}
                    onClick={() => handleSelect(tpl)}
                    className={`p-3.5 rounded-xl border cursor-pointer ws-transition ${
                      isSelected
                        ? 'bg-[var(--ws-raised)] border-[var(--ws-accent)]'
                        : 'bg-[var(--ws-bg)] border-[var(--ws-border)] hover:border-[var(--ws-border-strong)]'
                    }`}
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <FileCode
                        className={`w-4 h-4 ${isSelected ? 'text-[var(--ws-accent)]' : 'text-[var(--ws-text-muted)]'}`}
                        strokeWidth={1.5}
                      />
                      <span className="text-[13px] font-medium text-[var(--ws-text-primary)]">{tpl.name}</span>
                    </div>
                    <p className="text-[var(--ws-text-secondary)] text-xs leading-relaxed line-clamp-2">
                      {tpl.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-[var(--ws-border)] bg-[var(--ws-bg-deep)]">
          <button
            onClick={onClose}
            className="h-8 px-3 text-[var(--ws-text-secondary)] hover:text-[var(--ws-text-primary)] rounded-lg ws-transition text-xs font-medium"
          >
            Cancel
          </button>
          <button
            onClick={handleCreate}
            className="h-8 flex items-center gap-2 px-4 rounded-lg bg-[var(--ws-text-primary)] text-[var(--ws-bg-deep)] hover:opacity-90 text-xs font-medium ws-transition active:scale-[0.98]"
          >
            <span>Create document</span>
            <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
          </button>
        </div>
      </div>
    </div>
  );
};
