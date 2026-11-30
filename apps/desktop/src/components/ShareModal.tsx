import React, { useState } from 'react';
import {
  Share2,
  X,
  Copy,
  Check,
  Users,
  Radio,
  Link2,
  LogOut,
  Activity,
  Sparkles,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext.js';

export const ShareModal: React.FC = () => {
  const {
    isShareModalOpen,
    setIsShareModalOpen,
    activeFilePath,
    collabRoomId,
    collabPeerName,
    collabPeerColor,
    collabPeers,
    collabActivity,
    collabWsStatus,
    startCollabRoom,
    leaveCollabRoom,
    setCollabPeerName,
    generateLiveRoomUrl,
    generateSnapshotShareUrl,
    notify,
  } = useWorkspace();

  const [nameInput, setNameInput] = useState(collabPeerName);
  const [joinRoomInput, setJoinRoomInput] = useState('');
  const [copiedLive, setCopiedLive] = useState(false);
  const [copiedSnap, setCopiedSnap] = useState(false);
  const [snapError, setSnapError] = useState<string | null>(null);

  if (!isShareModalOpen) return null;

  const docTitle = activeFilePath?.split('/').pop() || 'Untitled';

  const handleStartAndCopyLive = async () => {
    const room = collabRoomId || startCollabRoom();
    const url = generateLiveRoomUrl(room);
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLive(true);
      setTimeout(() => setCopiedLive(false), 2000);
      notify('Copied live collaboration link', 'success');
    } catch {
      notify('Live room active — copy the link shown below', 'info');
    }
  };

  const handleCopySnapshot = async () => {
    setSnapError(null);
    try {
      const url = await generateSnapshotShareUrl();
      await navigator.clipboard.writeText(url);
      setCopiedSnap(true);
      setTimeout(() => setCopiedSnap(false), 2000);
      notify('Copied read/fork snapshot link', 'success');
    } catch (err) {
      setSnapError(err instanceof Error ? err.message : 'Failed to create snapshot link');
    }
  };

  const handleJoinCustomRoom = (e: React.FormEvent) => {
    e.preventDefault();
    const raw = joinRoomInput.trim();
    if (!raw) return;
    let extractedRoom = raw;
    if (raw.includes('room=')) {
      const match = raw.match(/room=([^&#]+)/);
      if (match) extractedRoom = decodeURIComponent(match[1]);
    }
    startCollabRoom(extractedRoom);
    setJoinRoomInput('');
    notify(`Joined live room "${extractedRoom}"`, 'success');
  };

  const liveRoomUrl = collabRoomId ? generateLiveRoomUrl(collabRoomId) : '';

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
      onClick={() => setIsShareModalOpen(false)}
    >
      <div
        className="w-full max-w-xl bg-[var(--ws-surface)] border border-[var(--ws-border-strong)] rounded-2xl shadow-[0_16px_48px_rgba(0,0,0,0.18)] dark:shadow-[0_16px_48px_rgba(0,0,0,0.5)] flex flex-col overflow-hidden text-xs max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--ws-border)] bg-[var(--ws-bg-deep)]">
          <div className="flex items-center gap-2 text-[var(--ws-text-primary)] font-medium text-sm min-w-0">
            <Share2 className="w-4 h-4 text-[var(--ws-accent)] shrink-0" strokeWidth={1.5} />
            <span className="truncate">Share & collaborate — {docTitle}</span>
          </div>
          <button
            onClick={() => setIsShareModalOpen(false)}
            className="w-8 h-8 flex items-center justify-center hover:bg-[var(--ws-raised)] text-[var(--ws-text-muted)] hover:text-[var(--ws-text-primary)] rounded-lg ws-transition"
          >
            <X className="w-4 h-4" strokeWidth={1.5} />
          </button>
        </div>

        <div className="p-6 flex flex-col gap-5 overflow-y-auto">
          {/* Live Collaboration Session */}
          <div className="p-4 rounded-xl bg-[var(--ws-bg)] border border-[var(--ws-border)] flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Radio
                  className={`w-4 h-4 ${
                    collabRoomId ? 'text-[var(--ws-positive)]' : 'text-[var(--ws-text-secondary)]'
                  }`}
                  strokeWidth={1.75}
                />
                <span className="font-semibold text-[13px] text-[var(--ws-text-primary)]">
                  Live collaborative editing
                </span>
              </div>
              {collabRoomId && (
                <span className="px-2 py-0.5 rounded-full text-[11px] font-mono bg-emerald-500/10 text-[var(--ws-positive)] border border-emerald-500/20">
                  {collabWsStatus === 'connected' ? 'Relay + Local' : 'Tab Sync Ready'}
                </span>
              )}
            </div>

            <p className="text-[var(--ws-text-secondary)] leading-relaxed">
              Edit Markdown notes and <code className="font-mono text-[11px]">.lnecanvas</code> diagrams together in real time with live remote cursors and an activity stream.
            </p>

            {/* Local Display Name */}
            <div className="flex items-center gap-2">
              <span
                className="w-3 h-3 rounded-full shrink-0"
                style={{ backgroundColor: collabPeerColor }}
                title="Your cursor color"
              />
              <input
                type="text"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                onBlur={() => setCollabPeerName(nameInput)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') setCollabPeerName(nameInput);
                }}
                placeholder="Your display name"
                className="h-8 px-2.5 rounded-lg bg-[var(--ws-surface)] border border-[var(--ws-border)] text-xs text-[var(--ws-text-primary)] outline-none focus:border-[var(--ws-accent)] flex-1 min-w-0"
              />
              <button
                onClick={() => {
                  setCollabPeerName(nameInput);
                  notify(`Collaborating as "${nameInput.trim() || collabPeerName}"`, 'info');
                }}
                className="h-8 px-3 rounded-lg border border-[var(--ws-border)] bg-[var(--ws-surface)] hover:bg-[var(--ws-raised)] text-[var(--ws-text-primary)] font-medium ws-transition"
              >
                Save name
              </button>
            </div>

            {!collabRoomId ? (
              <div className="flex flex-col sm:flex-row gap-2 pt-1">
                <button
                  onClick={handleStartAndCopyLive}
                  className="h-9 px-3.5 rounded-lg bg-[#FF5B18] hover:bg-[#E04B0E] text-white font-medium flex items-center justify-center gap-1.5 ws-transition flex-1"
                >
                  <Sparkles className="w-4 h-4" strokeWidth={1.5} />
                  <span>Start live session & copy link</span>
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-2.5 pt-1">
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    readOnly
                    value={liveRoomUrl}
                    onClick={(e) => e.currentTarget.select()}
                    className="h-8 px-2.5 rounded-lg bg-[var(--ws-surface)] border border-[var(--ws-border)] font-mono text-[11px] text-[var(--ws-text-secondary)] flex-1 min-w-0 outline-none"
                  />
                  <button
                    onClick={handleStartAndCopyLive}
                    className="h-8 px-3 rounded-lg bg-[var(--ws-text-primary)] text-[var(--ws-bg-deep)] hover:opacity-90 font-medium flex items-center gap-1.5 shrink-0 ws-transition"
                  >
                    {copiedLive ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedLive ? 'Copied' : 'Copy'}</span>
                  </button>
                  <button
                    onClick={leaveCollabRoom}
                    className="h-8 px-2.5 rounded-lg border border-[var(--ws-border)] hover:border-[var(--ws-danger)] text-[var(--ws-text-secondary)] hover:text-[var(--ws-danger)] flex items-center gap-1 shrink-0 ws-transition"
                    title="Leave collaborative session"
                  >
                    <LogOut className="w-3.5 h-3.5" strokeWidth={1.5} />
                    <span>Leave</span>
                  </button>
                </div>

                {/* Connected Peers */}
                <div className="pt-2 border-t border-[var(--ws-border)]">
                  <div className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--ws-text-muted)] mb-2">
                    <Users className="w-3.5 h-3.5" strokeWidth={1.5} />
                    <span>Active in room ({collabPeers.length + 1})</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <div className="px-2.5 py-1 rounded-full bg-[var(--ws-surface)] border border-[var(--ws-border)] flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full" style={{ backgroundColor: collabPeerColor }} />
                      <span className="font-medium text-[var(--ws-text-primary)]">{collabPeerName} (you)</span>
                    </div>
                    {collabPeers.map((peer) => (
                      <div
                        key={peer.clientId}
                        className="px-2.5 py-1 rounded-full bg-[var(--ws-surface)] border border-[var(--ws-border)] flex items-center gap-1.5"
                      >
                        <span className="w-2 h-2 rounded-full" style={{ backgroundColor: peer.color }} />
                        <span className="font-medium text-[var(--ws-text-primary)]">{peer.name}</span>
                        <span className="text-[10px] font-mono text-[var(--ws-text-muted)]">
                          Ln {peer.line}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Live Changes Feed */}
                {collabActivity.length > 0 && (
                  <div className="pt-2 border-t border-[var(--ws-border)]">
                    <div className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--ws-text-muted)] mb-1.5">
                      <Activity className="w-3.5 h-3.5" strokeWidth={1.5} />
                      <span>Live changes</span>
                    </div>
                    <div className="max-h-28 overflow-y-auto flex flex-col gap-1 pr-1">
                      {collabActivity.slice(0, 8).map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center justify-between gap-2 text-[11px] text-[var(--ws-text-secondary)]"
                        >
                          <div className="flex items-center gap-1.5 min-w-0 truncate">
                            <span
                              className="w-1.5 h-1.5 rounded-full shrink-0"
                              style={{ backgroundColor: item.peerColor }}
                            />
                            <span className="font-medium text-[var(--ws-text-primary)] shrink-0">
                              {item.peerName}:
                            </span>
                            <span className="truncate">{item.summary}</span>
                          </div>
                          <span className="text-[10px] font-mono text-[var(--ws-text-muted)] shrink-0 tabular-nums">
                            {new Date(item.timestamp).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                              second: '2-digit',
                            })}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Join an existing room */}
            <form onSubmit={handleJoinCustomRoom} className="flex items-center gap-1.5 pt-2 border-t border-[var(--ws-border)]">
              <input
                type="text"
                value={joinRoomInput}
                onChange={(e) => setJoinRoomInput(e.target.value)}
                placeholder="Join room ID or paste invite URL..."
                className="h-8 px-2.5 rounded-lg bg-[var(--ws-surface)] border border-[var(--ws-border)] text-xs text-[var(--ws-text-primary)] outline-none focus:border-[var(--ws-accent)] flex-1 min-w-0"
              />
              <button
                type="submit"
                disabled={!joinRoomInput.trim()}
                className="h-8 px-3 rounded-lg border border-[var(--ws-border)] bg-[var(--ws-surface)] hover:bg-[var(--ws-raised)] disabled:opacity-40 text-[var(--ws-text-primary)] font-medium ws-transition shrink-0"
              >
                Join room
              </button>
            </form>
          </div>

          {/* Instant Self-Contained Snapshot Share Link */}
          <div className="p-4 rounded-xl bg-[var(--ws-bg)] border border-[var(--ws-border)] flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Link2 className="w-4 h-4 text-[var(--ws-text-secondary)]" strokeWidth={1.5} />
                <span className="font-semibold text-[13px] text-[var(--ws-text-primary)]">
                  Snapshot link (zero-server share)
                </span>
              </div>
            </div>
            <p className="text-[var(--ws-text-secondary)] leading-relaxed">
              Packs this note and its embedded <code className="font-mono text-[11px]">.lnecanvas</code> diagrams directly into the URL fragment so anyone can view and fork a copy offline.
            </p>
            <div className="flex items-center gap-2">
              <button
                onClick={handleCopySnapshot}
                className="h-8 px-3 rounded-lg bg-[var(--ws-surface)] border border-[var(--ws-border-strong)] hover:bg-[var(--ws-raised)] text-[var(--ws-text-primary)] font-medium flex items-center gap-1.5 ws-transition"
              >
                {copiedSnap ? <Check className="w-3.5 h-3.5 text-[var(--ws-positive)]" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedSnap ? 'Copied snapshot link' : 'Copy snapshot link'}</span>
              </button>
              {snapError && <span className="text-[var(--ws-danger)] text-[11px]">{snapError}</span>}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
