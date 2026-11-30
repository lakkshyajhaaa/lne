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
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
      <div className="w-full max-w-xl bg-[var(--ws-surface)] border border-[var(--ws-border-strong)] rounded-2xl shadow-[0_16px_48px_rgba(0,0,0,0.18)] dark:shadow-[0_16px_48px_rgba(0,0,0,0.5)] flex flex-col overflow-hidden text-xs">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--ws-border)] bg-[var(--ws-bg-deep)]">
          <div className="flex items-center gap-2 text-[var(--ws-text-primary)] font-medium text-sm">
            <Blocks className="w-4 h-4 text-[var(--ws-text-secondary)]" strokeWidth={1.5} />
            <span>Plugins & extension registry</span>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center hover:bg-[var(--ws-raised)] text-[var(--ws-text-muted)] hover:text-[var(--ws-text-primary)] rounded-lg ws-transition"
          >
            <X className="w-4 h-4" strokeWidth={1.5} />
          </button>
        </div>

        <div className="px-6 py-3 bg-[var(--ws-bg)] border-b border-[var(--ws-border)] text-[var(--ws-text-secondary)] text-xs leading-relaxed">
          Extensions execute inside sandboxed boundaries with declared capability permissions
        </div>

        <div className="p-6 flex flex-col gap-3 max-h-96 overflow-y-auto bg-[var(--ws-surface)]">
          {plugins.map((plugin: PluginManifest) => (
            <div
              key={plugin.id}
              className={`p-4 rounded-xl border ws-transition ${
                plugin.enabled
                  ? 'bg-[var(--ws-bg)] border-[var(--ws-border)]'
                  : 'bg-[var(--ws-bg)] border-[var(--ws-border)] opacity-60'
              }`}
            >
              <div className="flex items-start justify-between gap-3 mb-2">
                <div>
                  <div className="flex items-center gap-2 text-[var(--ws-text-primary)]">
                    <span className="text-[13px] font-medium">{plugin.name}</span>
                    <span className="font-mono text-[11px] text-[var(--ws-text-muted)] px-1.5 py-0.5 rounded bg-[var(--ws-surface)] border border-[var(--ws-border)] tabular-nums">
                      v{plugin.version}
                    </span>
                  </div>
                  <p className="text-[var(--ws-text-secondary)] text-xs mt-1 leading-relaxed">{plugin.description}</p>
                </div>

                <button
                  onClick={() => handleToggle(plugin.id)}
                  className={`h-7 flex items-center gap-1.5 px-2.5 rounded-lg text-xs font-medium ws-transition shrink-0 border ${
                    plugin.enabled
                      ? 'bg-[var(--ws-surface)] border-[var(--ws-border-strong)] text-[var(--ws-positive)]'
                      : 'bg-[var(--ws-surface)] border-[var(--ws-border)] text-[var(--ws-text-muted)] hover:text-[var(--ws-text-primary)]'
                  }`}
                >
                  <Power className="w-3.5 h-3.5" strokeWidth={1.5} />
                  <span>{plugin.enabled ? 'Enabled' : 'Disabled'}</span>
                </button>
              </div>

              <div className="flex items-center gap-2 mt-3 pt-2.5 border-t border-[var(--ws-border)]">
                <span className="flex items-center gap-1.5 text-[11px] text-[var(--ws-text-muted)] font-mono">
                  <Shield className="w-3.5 h-3.5" strokeWidth={1.5} />
                  Permissions:
                </span>
                <div className="flex flex-wrap gap-1 font-mono text-[11px]">
                  {plugin.permissions.map((perm) => (
                    <span
                      key={perm}
                      className="px-2 py-0.5 rounded bg-[var(--ws-surface)] border border-[var(--ws-border)] text-[var(--ws-text-secondary)]"
                    >
                      {perm}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="flex items-center justify-end px-6 py-4 border-t border-[var(--ws-border)] bg-[var(--ws-bg-deep)]">
          <button
            onClick={onClose}
            className="h-8 flex items-center gap-1.5 px-4 rounded-lg bg-[var(--ws-text-primary)] text-[var(--ws-bg-deep)] hover:opacity-90 font-medium ws-transition text-xs"
          >
            <Check className="w-4 h-4" strokeWidth={1.5} />
            <span>Done</span>
          </button>
        </div>
      </div>
    </div>
  );
};
