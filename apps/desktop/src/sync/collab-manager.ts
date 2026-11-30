export interface TextPatch {
  from: number;
  to: number;
  insert: string;
}

export interface CollabPeerState {
  clientId: string;
  name: string;
  color: string;
  filePath: string | null;
  cursorOffset: number | null;
  selectionEnd: number | null;
  line: number;
  column: number;
  lastSeen: number;
}

export interface CollabActivityItem {
  id: string;
  peerId: string;
  peerName: string;
  peerColor: string;
  summary: string;
  filePath: string;
  line?: number;
  timestamp: number;
}

export interface SharedSnapshotPayload {
  v: 1;
  path: string;
  content: string;
  embeds?: Record<string, string>;
}

const PEER_COLORS = ['#FF5B18', '#FFCA08', '#16A34A', '#3B82F6', '#A855F7', '#EC4899'];
const PEER_NAME_KEY = 'lne_collab_peer_name';
const PEER_ID_KEY = 'lne_collab_peer_id';

function randomId(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 8)}${Date.now().toString(36).slice(-4)}`;
}

export function getOrCreateLocalPeerIdentity(): { clientId: string; name: string; color: string } {
  if (typeof window === 'undefined') {
    return { clientId: 'peer_local', name: 'Collaborator', color: PEER_COLORS[0] };
  }
  let clientId = sessionStorage.getItem(PEER_ID_KEY);
  if (!clientId) {
    clientId = randomId('peer');
    sessionStorage.setItem(PEER_ID_KEY, clientId);
  }
  const savedName = localStorage.getItem(PEER_NAME_KEY)?.trim();
  const suffix = clientId.slice(-3).toUpperCase();
  const name = savedName || `Guest ${suffix}`;
  let hash = 0;
  for (let i = 0; i < clientId.length; i++) {
    hash = (hash * 31 + clientId.charCodeAt(i)) >>> 0;
  }
  return {
    clientId,
    name,
    color: PEER_COLORS[hash % PEER_COLORS.length],
  };
}

export function saveLocalPeerName(name: string): void {
  if (typeof window === 'undefined') return;
  const trimmed = name.trim();
  if (trimmed) {
    localStorage.setItem(PEER_NAME_KEY, trimmed);
  }
}

/**
 * Computes the minimal prefix/suffix text replacement between `prev` and `next`.
 */
export function computeMinimalTextDiff(prev: string, next: string): TextPatch {
  if (prev === next) {
    return { from: 0, to: 0, insert: '' };
  }
  let start = 0;
  const minLen = Math.min(prev.length, next.length);
  while (start < minLen && prev.charCodeAt(start) === next.charCodeAt(start)) {
    start++;
  }
  let prevEnd = prev.length;
  let nextEnd = next.length;
  while (prevEnd > start && nextEnd > start && prev.charCodeAt(prevEnd - 1) === next.charCodeAt(nextEnd - 1)) {
    prevEnd--;
    nextEnd--;
  }
  return {
    from: start,
    to: prevEnd,
    insert: next.slice(start, nextEnd),
  };
}

export function applyTextPatch(base: string, patch: TextPatch): string {
  const safeFrom = Math.max(0, Math.min(base.length, patch.from));
  const safeTo = Math.max(safeFrom, Math.min(base.length, patch.to));
  return base.slice(0, safeFrom) + patch.insert + base.slice(safeTo);
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function fromBase64Url(encoded: string): Uint8Array {
  const padded = encoded.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((encoded.length + 3) % 4);
  const raw = atob(padded);
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) {
    out[i] = raw.charCodeAt(i);
  }
  return out;
}

export async function encodeSnapshotLinkPayload(payload: SharedSnapshotPayload): Promise<string> {
  const json = JSON.stringify(payload);
  const bytes = new TextEncoder().encode(json);
  if (typeof CompressionStream !== 'undefined') {
    const cs = new CompressionStream('gzip');
    const writer = cs.writable.getWriter();
    writer.write(bytes as BufferSource);
    writer.close();
    const compressed = new Uint8Array(await new Response(cs.readable).arrayBuffer());
    return `gz.${toBase64Url(compressed)}`;
  }
  return `raw.${toBase64Url(bytes)}`;
}

export async function decodeSnapshotLinkPayload(token: string): Promise<SharedSnapshotPayload | null> {
  try {
    const clean = token.trim();
    let jsonBytes: Uint8Array;
    if (clean.startsWith('gz.') && typeof DecompressionStream !== 'undefined') {
      const compressed = fromBase64Url(clean.slice(3));
      const ds = new DecompressionStream('gzip');
      const writer = ds.writable.getWriter();
      writer.write(compressed as BufferSource);
      writer.close();
      jsonBytes = new Uint8Array(await new Response(ds.readable).arrayBuffer());
    } else if (clean.startsWith('raw.')) {
      jsonBytes = fromBase64Url(clean.slice(4));
    } else {
      jsonBytes = fromBase64Url(clean);
    }
    const parsed = JSON.parse(new TextDecoder().decode(jsonBytes)) as SharedSnapshotPayload;
    if (!parsed || typeof parsed.path !== 'string' || typeof parsed.content !== 'string') {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

type CollabWireMessage =
  | {
      type: 'presence';
      msgId: string;
      roomId: string;
      peer: CollabPeerState;
    }
  | {
      type: 'doc-sync';
      msgId: string;
      roomId: string;
      senderId: string;
      senderName: string;
      senderColor: string;
      filePath: string;
      content: string;
      summary: string;
      line?: number;
      ts: number;
    }
  | {
      type: 'request-snapshot';
      msgId: string;
      roomId: string;
      senderId: string;
      senderName: string;
      filePath?: string;
    }
  | {
      type: 'peer-leave';
      msgId: string;
      roomId: string;
      clientId: string;
    };

export interface CollabCallbacks {
  onRemoteDocUpdate: (msg: {
    filePath: string;
    content: string;
    senderId: string;
    senderName: string;
    senderColor: string;
    summary: string;
    line?: number;
  }) => void;
  onSnapshotRequest: (filePath?: string) => void;
  onStateChange: () => void;
}

export class CollabSessionManager {
  public roomId: string | null = null;
  public localPeer: { clientId: string; name: string; color: string };
  public peers = new Map<string, CollabPeerState>();
  public activity: CollabActivityItem[] = [];
  public wsStatus: 'disconnected' | 'connecting' | 'connected' = 'disconnected';

  private bc: BroadcastChannel | null = null;
  private ws: WebSocket | null = null;
  private callbacks: CollabCallbacks;
  private seenMsgIds: string[] = [];
  private heartbeatTimer: number | null = null;
  private lastLocalState: {
    filePath: string | null;
    cursorOffset: number | null;
    selectionEnd: number | null;
    line: number;
    column: number;
  } = {
    filePath: null,
    cursorOffset: null,
    selectionEnd: null,
    line: 1,
    column: 1,
  };

  constructor(callbacks: CollabCallbacks) {
    this.callbacks = callbacks;
    this.localPeer = getOrCreateLocalPeerIdentity();
  }

  public setLocalName(name: string): void {
    const trimmed = name.trim();
    if (!trimmed) return;
    saveLocalPeerName(trimmed);
    this.localPeer = { ...this.localPeer, name: trimmed };
    this.broadcastPresence();
    this.callbacks.onStateChange();
  }

  public joinRoom(roomId: string, activeFilePath: string | null): void {
    const cleanRoom = roomId.trim().slice(0, 64);
    if (!cleanRoom) return;
    if (this.roomId === cleanRoom) return;

    this.leaveRoom(false);
    this.roomId = cleanRoom;
    this.lastLocalState.filePath = activeFilePath;

    if (typeof BroadcastChannel !== 'undefined') {
      this.bc = new BroadcastChannel(`lne-collab-${cleanRoom}`);
      this.bc.onmessage = (evt) => {
        this.handleIncomingRaw(evt.data);
      };
    }

    this.connectWebSocket(cleanRoom);

    if (typeof window !== 'undefined') {
      this.heartbeatTimer = window.setInterval(() => {
        this.pruneStalePeers();
        this.broadcastPresence();
      }, 4000);
    }

    this.broadcastPresence();
    this.sendMessage({
      type: 'request-snapshot',
      msgId: randomId('msg'),
      roomId: cleanRoom,
      senderId: this.localPeer.clientId,
      senderName: this.localPeer.name,
      filePath: activeFilePath || undefined,
    });
    this.pushActivity(this.localPeer.clientId, 'You', this.localPeer.color, `Joined live room ${cleanRoom}`, activeFilePath || '/');
    this.callbacks.onStateChange();
  }

  public leaveRoom(notify: boolean = true): void {
    if (this.roomId) {
      this.sendMessage({
        type: 'peer-leave',
        msgId: randomId('msg'),
        roomId: this.roomId,
        clientId: this.localPeer.clientId,
      });
    }
    if (this.heartbeatTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
    if (this.bc) {
      this.bc.close();
      this.bc = null;
    }
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this.wsStatus = 'disconnected';
    this.roomId = null;
    this.peers.clear();
    if (notify) {
      this.callbacks.onStateChange();
    }
  }

  private connectWebSocket(roomId: string): void {
    if (typeof window === 'undefined' || typeof WebSocket === 'undefined') return;
    const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env || {};
    const customWs = env.VITE_COLLAB_WS_URL?.trim();
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = customWs
      ? `${customWs}${customWs.includes('?') ? '&' : '?'}room=${encodeURIComponent(roomId)}`
      : `${protocol}//${window.location.host}/ws/collab?room=${encodeURIComponent(roomId)}`;

    try {
      this.wsStatus = 'connecting';
      const socket = new WebSocket(wsUrl);
      this.ws = socket;

      socket.onopen = () => {
        this.wsStatus = 'connected';
        this.broadcastPresence();
        this.sendMessage({
          type: 'request-snapshot',
          msgId: randomId('msg'),
          roomId,
          senderId: this.localPeer.clientId,
          senderName: this.localPeer.name,
          filePath: this.lastLocalState.filePath || undefined,
        });
        this.callbacks.onStateChange();
      };

      socket.onmessage = (evt) => {
        if (typeof evt.data === 'string') {
          try {
            this.handleIncomingRaw(JSON.parse(evt.data));
          } catch {
            // ignore malformed frame
          }
        }
      };

      socket.onerror = () => {
        this.wsStatus = 'disconnected';
        this.callbacks.onStateChange();
      };

      socket.onclose = () => {
        if (this.ws === socket) {
          this.wsStatus = 'disconnected';
          this.callbacks.onStateChange();
        }
      };
    } catch {
      this.wsStatus = 'disconnected';
    }
  }

  private recordSeen(msgId: string): boolean {
    if (this.seenMsgIds.includes(msgId)) return false;
    this.seenMsgIds.push(msgId);
    if (this.seenMsgIds.length > 250) {
      this.seenMsgIds.shift();
    }
    return true;
  }

  private sendMessage(msg: CollabWireMessage): void {
    this.recordSeen(msg.msgId);
    if (this.bc) {
      try {
        this.bc.postMessage(msg);
      } catch {
        // ignore closed channel
      }
    }
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      try {
        this.ws.send(JSON.stringify(msg));
      } catch {
        // ignore transient send error
      }
    }
  }

  private handleIncomingRaw(raw: unknown): void {
    if (!raw || typeof raw !== 'object') return;
    const msg = raw as CollabWireMessage;
    if (!this.roomId || msg.roomId !== this.roomId) return;
    if (!msg.msgId || !this.recordSeen(msg.msgId)) return;

    if (msg.type === 'presence') {
      if (msg.peer.clientId === this.localPeer.clientId) return;
      const isNew = !this.peers.has(msg.peer.clientId);
      this.peers.set(msg.peer.clientId, { ...msg.peer, lastSeen: Date.now() });
      if (isNew) {
        this.pushActivity(
          msg.peer.clientId,
          msg.peer.name,
          msg.peer.color,
          'Joined session',
          msg.peer.filePath || '/'
        );
        // Share active document state with newly joined peer
        this.callbacks.onSnapshotRequest(msg.peer.filePath || undefined);
      }
      this.callbacks.onStateChange();
      return;
    }

    if (msg.type === 'peer-leave') {
      const peer = this.peers.get(msg.clientId);
      if (peer) {
        this.peers.delete(msg.clientId);
        this.pushActivity(peer.clientId, peer.name, peer.color, 'Left session', peer.filePath || '/');
        this.callbacks.onStateChange();
      }
      return;
    }

    if (msg.type === 'request-snapshot') {
      if (msg.senderId === this.localPeer.clientId) return;
      this.callbacks.onSnapshotRequest(msg.filePath);
      return;
    }

    if (msg.type === 'doc-sync') {
      if (msg.senderId === this.localPeer.clientId) return;
      this.pushActivity(
        msg.senderId,
        msg.senderName,
        msg.senderColor,
        msg.summary,
        msg.filePath,
        msg.line
      );
      this.callbacks.onRemoteDocUpdate({
        filePath: msg.filePath,
        content: msg.content,
        senderId: msg.senderId,
        senderName: msg.senderName,
        senderColor: msg.senderColor,
        summary: msg.summary,
        line: msg.line,
      });
      this.callbacks.onStateChange();
    }
  }

  public updateLocalCursor(
    filePath: string | null,
    cursorOffset: number | null,
    selectionEnd: number | null,
    line: number = 1,
    column: number = 1
  ): void {
    this.lastLocalState = { filePath, cursorOffset, selectionEnd, line, column };
    if (this.roomId) {
      this.broadcastPresence();
    }
  }

  public broadcastPresence(): void {
    if (!this.roomId) return;
    this.sendMessage({
      type: 'presence',
      msgId: randomId('msg'),
      roomId: this.roomId,
      peer: {
        clientId: this.localPeer.clientId,
        name: this.localPeer.name,
        color: this.localPeer.color,
        filePath: this.lastLocalState.filePath,
        cursorOffset: this.lastLocalState.cursorOffset,
        selectionEnd: this.lastLocalState.selectionEnd,
        line: this.lastLocalState.line,
        column: this.lastLocalState.column,
        lastSeen: Date.now(),
      },
    });
  }

  public broadcastDocChange(
    filePath: string,
    prevContent: string,
    nextContent: string
  ): void {
    if (!this.roomId) return;
    const isCanvas = filePath.endsWith('.lnecanvas');
    let summary = isCanvas ? 'Updated canvas diagram' : 'Edited document';
    let lineNum: number | undefined;

    if (!isCanvas) {
      const diff = computeMinimalTextDiff(prevContent, nextContent);
      lineNum = nextContent.slice(0, diff.from).split('\n').length;
      const deltaChars = nextContent.length - prevContent.length;
      const deltaLabel = deltaChars > 0 ? `+${deltaChars}` : `${deltaChars}`;
      summary = `Edited line ${lineNum} (${deltaLabel} chars)`;
    }

    this.sendMessage({
      type: 'doc-sync',
      msgId: randomId('msg'),
      roomId: this.roomId,
      senderId: this.localPeer.clientId,
      senderName: this.localPeer.name,
      senderColor: this.localPeer.color,
      filePath,
      content: nextContent,
      summary,
      line: lineNum,
      ts: Date.now(),
    });
  }

  public broadcastFullSnapshot(filePath: string, content: string): void {
    if (!this.roomId) return;
    this.sendMessage({
      type: 'doc-sync',
      msgId: randomId('msg'),
      roomId: this.roomId,
      senderId: this.localPeer.clientId,
      senderName: this.localPeer.name,
      senderColor: this.localPeer.color,
      filePath,
      content,
      summary: 'Shared workspace state',
      ts: Date.now(),
    });
  }

  private pushActivity(
    peerId: string,
    peerName: string,
    peerColor: string,
    summary: string,
    filePath: string,
    line?: number
  ): void {
    this.activity = [
      {
        id: randomId('act'),
        peerId,
        peerName,
        peerColor,
        summary,
        filePath,
        line,
        timestamp: Date.now(),
      },
      ...this.activity,
    ].slice(0, 20);
  }

  private pruneStalePeers(): void {
    const cutoff = Date.now() - 18000;
    let changed = false;
    for (const [id, peer] of this.peers.entries()) {
      if (peer.lastSeen < cutoff) {
        this.peers.delete(id);
        changed = true;
      }
    }
    if (changed) {
      this.callbacks.onStateChange();
    }
  }
}
