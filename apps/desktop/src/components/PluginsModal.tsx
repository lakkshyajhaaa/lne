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
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6 transition-colors duration-200">
      <div className="w-full max-w-xl bg-lne-surface border border-lne-border rounded-xl shadow-2xl flex flex-col overflow-hidden text-xs">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-lne-border bg-lne-paper/80">
          <div className="flex items-center gap-2 text-lne-text font-semibold text-sm">
            <Blocks className="w-4 h-4 text-lne-accent" />
            <span className="font-serif text-base">Plugins & Extension Registry</span>
          </div>
          <button onClick={onClose} className="p-1 hover:bg-lne-elevated text-lne-text-muted hover:text-lne-text rounded">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Description */}
        <div className="px-5 py-2.5 bg-lne-elevated/40 border-b border-lne-border text-lne-text-secondary text-[11px] leading-relaxed">
          ln(e) extensions execute inside sandboxed security boundaries with declared capability permissions.
        </div>

        {/* Plugin List */}
        <div className="p-5 flex flex-col gap-3 max-h-96 overflow-y-auto bg-lne-surface">
          {plugins.map((plugin: PluginManifest) => (
            <div
              key={plugin.id}
              className={`p-3.5 rounded-lg border transition-all ${
                plugin.enabled
                  ? 'bg-lne-paper border-lne-border shadow-sm'
                  : 'bg-lne-paper/40 border-lne-border/60 opacity-60'
              }`}
            >
              <div className="flex items-start justify-between gap-3 mb-1.5">
                <div>
                  <div className="flex items-center gap-2 font-semibold text-lne-text">
                    <span className="font-serif text-sm">{plugin.name}</span>
                    <span className="font-mono text-[10px] text-lne-text-muted">v{plugin.version}</span>
                  </div>
                  <p className="text-lne-text-secondary text-[11px] mt-0.5 leading-relaxed">{plugin.description}</p>
                </div>

                <button
                  onClick={() => handleToggle(plugin.id)}
                  className={`flex items-center gap-1.5 px-3 py-1 rounded text-xs font-medium transition-colors shrink-0 ${
                    plugin.enabled
                      ? 'bg-emerald-500/15 border border-emerald-500/40 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/25'
                      : 'bg-lne-surface border border-lne-border text-lne-text-muted hover:text-lne-text'
                  }`}
                >
                  <Power className="w-3 h-3" />
                  <span>{plugin.enabled ? 'Enabled' : 'Disabled'}</span>
                </button>
              </div>

              {/* Permissions Tags */}
              <div className="flex items-center gap-2 mt-2 pt-2 border-t border-lne-border/60">
                <span className="flex items-center gap-1 text-[10px] text-lne-text-muted font-mono">
                  <Shield className="w-3 h-3 text-lne-text-muted" />
                  Permissions:
                </span>
                <div className="flex flex-wrap gap-1 font-mono text-[10px]">
                  {plugin.permissions.map((perm) => (
                    <span key={perm} className="px-1.5 py-0.2 rounded bg-lne-surface border border-lne-border text-lne-text-secondary">
                      {perm}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end px-5 py-3 border-t border-lne-border bg-lne-paper/80">
          <button
            onClick={onClose}
            className="flex items-center gap-1 px-4 py-1.5 rounded bg-lne-accent hover:bg-lne-accent-hover text-white font-medium shadow transition-colors font-mono"
          >
            <Check className="w-3.5 h-3.5" />
            <span>Done</span>
          </button>
        </div>
      </div>
    </div>
  );
};
