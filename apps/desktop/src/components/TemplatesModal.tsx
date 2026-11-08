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
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-xl bg-slate-900 border border-slate-800 rounded-xl shadow-2xl flex flex-col overflow-hidden text-xs">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-800 bg-slate-950/80">
          <div className="flex items-center gap-2 text-slate-100 font-semibold text-sm">
            <Sparkles className="w-4 h-4 text-blue-400" />
            <span>Create Note from Template</span>
          </div>
          <button onClick={onClose} className="p-1 hover:bg-slate-800 text-slate-400 hover:text-white rounded">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Content */}
        <div className="p-5 flex flex-col gap-4">
          {/* Note Title Input */}
          <div>
            <label className="block text-slate-400 text-[11px] uppercase font-mono tracking-wider mb-1.5 font-semibold">
              Note Title
            </label>
            <input
              type="text"
              value={noteTitle}
              onChange={(e) => setNoteTitle(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 focus:border-blue-500 rounded-lg px-3 py-2 text-sm text-slate-100 outline-none"
              placeholder="e.g. Distributed Consensus Architecture"
            />
          </div>

          {/* Template Selection */}
          <div>
            <label className="block text-slate-400 text-[11px] uppercase font-mono tracking-wider mb-1.5 font-semibold">
              Select Template
            </label>
            <div className="grid grid-cols-1 gap-2">
              {BUILTIN_TEMPLATES.map((tpl) => {
                const isSelected = selectedTemplate.id === tpl.id;
                return (
                  <div
                    key={tpl.id}
                    onClick={() => handleSelect(tpl)}
                    className={`p-3 rounded-lg border cursor-pointer transition-all ${
                      isSelected
                        ? 'bg-blue-950/30 border-blue-500/60 shadow-sm'
                        : 'bg-slate-950/50 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center gap-2 font-semibold text-slate-200">
                        <FileCode className={`w-3.5 h-3.5 ${isSelected ? 'text-blue-400' : 'text-slate-500'}`} />
                        <span>{tpl.name}</span>
                      </div>
                      {isSelected && <span className="text-[10px] font-mono text-blue-400">Selected</span>}
                    </div>
                    <p className="text-slate-400 text-[11px] leading-relaxed">{tpl.description}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="flex items-center justify-end gap-2 px-5 py-3 border-t border-slate-800 bg-slate-950/50">
          <button
            onClick={onClose}
            className="px-3 py-1.5 rounded text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleCreate}
            className="flex items-center gap-1.5 px-4 py-1.5 rounded bg-blue-600 hover:bg-blue-500 text-white font-medium shadow transition-colors"
          >
            <span>Create Document</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
