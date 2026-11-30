import React, { useEffect } from 'react';
import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext.js';

export const WorkspaceNotifications: React.FC = () => {
  const { toasts, dismissToast, confirmDialog, resolveConfirmDialog } = useWorkspace();

  useEffect(() => {
    if (!confirmDialog) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        resolveConfirmDialog(false);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        resolveConfirmDialog(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [confirmDialog, resolveConfirmDialog]);

  return (
    <>
      {/* Non-blocking Toasts */}
      {toasts.length > 0 && (
        <div
          className="fixed bottom-4 right-4 z-[60] flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)] sm:w-80 pointer-events-none"
          role="status"
          aria-live="polite"
        >
          {toasts.map((toast) => (
            <div
              key={toast.id}
              className="pointer-events-auto flex items-start gap-2.5 p-3 rounded-xl bg-[var(--ws-surface)] border border-[var(--ws-border-strong)] shadow-[0_8px_24px_rgba(0,0,0,0.14)] dark:shadow-[0_12px_32px_rgba(0,0,0,0.45)] text-xs"
            >
              {toast.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-[var(--ws-positive)] shrink-0 mt-0.5" strokeWidth={1.5} />
              ) : toast.type === 'error' ? (
                <AlertTriangle className="w-4 h-4 text-[var(--ws-negative)] shrink-0 mt-0.5" strokeWidth={1.5} />
              ) : (
                <Info className="w-4 h-4 text-[var(--ws-accent)] shrink-0 mt-0.5" strokeWidth={1.5} />
              )}
              <span className="flex-1 text-[var(--ws-text-primary)] leading-relaxed break-words">
                {toast.message}
              </span>
              <button
                onClick={() => dismissToast(toast.id)}
                className="p-0.5 text-[var(--ws-text-muted)] hover:text-[var(--ws-text-primary)] rounded ws-transition shrink-0"
                aria-label="Dismiss notification"
              >
                <X className="w-3.5 h-3.5" strokeWidth={1.5} />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Confirmation Dialog */}
      {confirmDialog && (
        <div
          className="fixed inset-0 z-[70] bg-black/50 flex items-center justify-center p-4"
          onClick={() => resolveConfirmDialog(false)}
        >
          <div
            className="w-full max-w-md bg-[var(--ws-surface)] border border-[var(--ws-border-strong)] rounded-2xl shadow-[0_16px_48px_rgba(0,0,0,0.2)] dark:shadow-[0_16px_48px_rgba(0,0,0,0.55)] overflow-hidden text-xs"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-dialog-title"
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--ws-border)] bg-[var(--ws-bg-deep)]">
              <div className="flex items-center gap-2 text-[var(--ws-text-primary)] font-medium text-sm" id="confirm-dialog-title">
                <AlertTriangle
                  className={`w-4 h-4 ${confirmDialog.destructive ? 'text-[var(--ws-negative)]' : 'text-[var(--ws-accent)]'}`}
                  strokeWidth={1.5}
                />
                <span>{confirmDialog.title}</span>
              </div>
              <button
                onClick={() => resolveConfirmDialog(false)}
                className="w-7 h-7 flex items-center justify-center hover:bg-[var(--ws-raised)] text-[var(--ws-text-muted)] hover:text-[var(--ws-text-primary)] rounded-lg ws-transition"
                aria-label="Close dialog"
              >
                <X className="w-4 h-4" strokeWidth={1.5} />
              </button>
            </div>

            <div className="px-5 py-4 text-[var(--ws-text-secondary)] leading-relaxed text-xs">
              {confirmDialog.message}
            </div>

            <div className="flex items-center justify-end gap-2 px-5 py-3.5 border-t border-[var(--ws-border)] bg-[var(--ws-bg-deep)]">
              <button
                type="button"
                onClick={() => resolveConfirmDialog(false)}
                className="h-8 px-3 rounded-lg border border-[var(--ws-border)] bg-[var(--ws-surface)] hover:bg-[var(--ws-raised)] text-[var(--ws-text-primary)] font-medium ws-transition"
              >
                {confirmDialog.cancelLabel || 'Cancel'}
              </button>
              <button
                type="button"
                onClick={() => resolveConfirmDialog(true)}
                autoFocus
                className={`h-8 px-3.5 rounded-lg font-medium ws-transition ${
                  confirmDialog.destructive
                    ? 'bg-[var(--ws-negative)] text-white hover:opacity-90'
                    : 'bg-[var(--ws-text-primary)] text-[var(--ws-bg-deep)] hover:opacity-90'
                }`}
              >
                {confirmDialog.confirmLabel || 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
