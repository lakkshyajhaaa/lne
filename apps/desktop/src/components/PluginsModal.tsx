import React, { useState } from 'react';
import { Blocks, X, Check, Shield, Power } from 'lucide-react';
import { PluginHost, PluginManifest } from '../plugins/plugin-host.js';

interface PluginsModalProps {
  isOpen: boolean;
  onClose: () => void;
  pluginHost: PluginHost;
}

export const PluginsModal: React.FC<PluginsModalProps> = ({ isOpen, onClose, pluginHost }) => {
  const [, setRerender] = useState(0);

  if (!isOpen) return null;

  const plugins = pluginHost.getPlugins();

  const handleToggle = (id: string) => {
    pluginHost.togglePlugin(id);
    setRerender((v) => v + 1);
  };

  return (
    <div className="fixed inset-0 z-50 bg-brand-ink/60 dark:bg-black/75 backdrop-blur-md flex items-center justify-center p-4 sm:p-6 transition-colors duration-200">
      <div className="w-full max-w-xl bg-lne-surface border border-lne-border rounded-2xl shadow-tactile-lg flex flex-col overflow-hidden text-xs animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-lne-border bg-lne-paper/80">
          <div className="flex items-center gap-2.5 text-lne-text font-semibold text-sm">
            <Blocks className="w-4 h-4 text-brand-coral" />
            <span className="font-serif text-lg font-normal">Plugins & Extension Registry</span>
          </div>
          <button onClick={onClose} className="p-1.5 hover:bg-lne-elevated text-lne-text-muted hover:text-lne-text rounded-lg transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Description */}
        <div className="px-6 py-3 bg-brand-butter-soft dark:bg-lne-elevated/40 border-b border-lne-border text-lne-text-secondary text-xs leading-relaxed font-sans">
          ln(e) extensions execute inside sandboxed security boundaries with declared capability permissions.
        </div>

        {/* Plugin List */}
        <div className="p-6 flex flex-col gap-3.5 max-h-96 overflow-y-auto bg-lne-surface">
          {plugins.map((plugin: PluginManifest) => (
            <div
              key={plugin.id}
              className={`p-4 rounded-xl border transition-all ${
                plugin.enabled
                  ? 'bg-lne-paper border-lne-border shadow-tactile-sm'
                  : 'bg-lne-paper/40 border-lne-border/60 opacity-60'
              }`}
            >
              <div className="flex items-start justify-between gap-3 mb-2">
                <div>
                  <div className="flex items-center gap-2 font-semibold text-lne-text">
                    <span className="font-serif text-base font-normal">{plugin.name}</span>
                    <span className="font-mono text-[10px] text-lne-text-muted px-1.5 py-0.5 rounded bg-lne-surface border border-lne-border">
                      v{plugin.version}
                    </span>
                  </div>
                  <p className="text-lne-text-secondary text-xs mt-1 leading-relaxed font-sans">{plugin.description}</p>
                </div>

                <button
                  onClick={() => handleToggle(plugin.id)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all shrink-0 shadow-tactile-sm ${
                    plugin.enabled
                      ? 'bg-brand-sage-soft border border-brand-sage/60 text-emerald-800 dark:text-emerald-300'
                      : 'bg-lne-surface border border-lne-border text-lne-text-muted hover:text-lne-text'
                  }`}
                >
                  <Power className="w-3.5 h-3.5" />
                  <span>{plugin.enabled ? 'Enabled' : 'Disabled'}</span>
                </button>
              </div>

              {/* Permissions Tags */}
              <div className="flex items-center gap-2 mt-2.5 pt-2.5 border-t border-lne-border/60">
                <span className="flex items-center gap-1 text-[10px] text-lne-text-muted font-mono">
                  <Shield className="w-3 h-3 text-brand-coral" />
                  Permissions:
                </span>
                <div className="flex flex-wrap gap-1 font-mono text-[10px]">
                  {plugin.permissions.map((perm) => (
                    <span key={perm} className="px-2 py-0.5 rounded-full bg-brand-powder/40 dark:bg-lne-elevated border border-lne-border/60 text-lne-text-secondary">
                      {perm}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end px-6 py-3.5 border-t border-lne-border bg-lne-paper/80 font-sans">
          <button
            onClick={onClose}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-lne-accent hover:bg-lne-accent-hover text-white font-medium shadow-tactile-sm transition-all text-xs"
          >
            <Check className="w-3.5 h-3.5" />
            <span>Done</span>
          </button>
        </div>
      </div>
    </div>
  );
};
