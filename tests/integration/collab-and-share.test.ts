import { describe, it, expect } from 'vitest';
import { EventEmitter } from 'node:events';
import { PassThrough } from 'node:stream';
import { createHash } from 'node:crypto';
import type http from 'node:http';
import {
  computeMinimalTextDiff,
  applyTextPatch,
  encodeSnapshotLinkPayload,
  decodeSnapshotLinkPayload,
} from '../../apps/desktop/src/sync/collab-manager.js';
import { attachCollabWebSocket, decodeWsFrames } from '../../server/collab-relay.mjs';

function encodeClientMaskedFrame(payloadText: string, opcode = 0x1): Buffer {
  const payload = Buffer.from(payloadText, 'utf8');
  const mask = Buffer.from([0x11, 0x22, 0x33, 0x44]);
  const header = payload.length < 126 ? Buffer.alloc(2 + 4) : Buffer.alloc(4 + 4);
  header[0] = 0x80 | opcode;
  if (payload.length < 126) {
    header[1] = 0x80 | payload.length;
    mask.copy(header, 2);
  } else {
    header[1] = 0x80 | 126;
    header.writeUInt16BE(payload.length, 2);
    mask.copy(header, 4);
  }
  const masked = Buffer.alloc(payload.length);
  for (let i = 0; i < payload.length; i++) {
    masked[i] = payload[i] ^ mask[i % 4];
  }
  return Buffer.concat([header, masked]);
}

function createMockUpgradeSocket(): {
  socket: PassThrough & { destroy: () => void };
  outboundChunks: Buffer[];
} {
  const socket = new PassThrough() as PassThrough & { destroy: () => void };
  const outboundChunks: Buffer[] = [];
  const origWrite = socket.write.bind(socket);
  socket.write = ((chunk: Buffer | string, ...args: unknown[]) => {
    outboundChunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk), 'utf8'));
    if (typeof args[args.length - 1] === 'function') {
      (args[args.length - 1] as () => void)();
    }
    return true;
  }) as typeof socket.write;
  socket.destroy = () => {
    socket.emit('close');
    origWrite;
  };
  return { socket, outboundChunks };
}

describe('Collaboration & Snapshot Sharing', () => {
  it('computes and applies minimal text patches without corrupting surrounding text', () => {
    const base = 'Hello world!\nLine two.\nLine three.';
    const next = 'Hello collaborative world!\nLine two.\nLine three.';
    const patch = computeMinimalTextDiff(base, next);

    expect(patch.from).toBe(6);
    expect(patch.to).toBe(6);
    expect(patch.insert).toBe('collaborative ');
    expect(applyTextPatch(base, patch)).toBe(next);
  });

  it('encodes and decodes self-contained shared note + embedded canvas snapshots', async () => {
    const token = await encodeSnapshotLinkPayload({
      v: 1,
      path: '/Shared Design.md',
      content: '# Design\n\n![[Diagram.lnecanvas]]',
      embeds: {
        '/Diagram.lnecanvas': '{"version":1,"metadata":{"title":"Diagram","created":1,"modified":1},"elements":[]}',
      },
    });

    const decoded = await decodeSnapshotLinkPayload(token);
    expect(decoded).not.toBeNull();
    expect(decoded?.path).toBe('/Shared Design.md');
    expect(decoded?.content).toContain('![[Diagram.lnecanvas]]');
    expect(decoded?.embeds?.['/Diagram.lnecanvas']).toContain('"Diagram"');
  });

  it('relays live JSON messages between peers in the same WebSocket room and isolates other rooms', () => {
    const server = new EventEmitter() as unknown as http.Server;
    attachCollabWebSocket(server, '/ws/collab');

    const peerA = createMockUpgradeSocket();
    const peerB = createMockUpgradeSocket();
    const peerC = createMockUpgradeSocket();

    const keyA = 'dGhlIHNhbXBsZSBub25jZQ==';
    const expectedAcceptA = createHash('sha1')
      .update(keyA + '258EAFA5-E914-47DF-95CA-C5AB0DC85B11')
      .digest('base64');

    server.emit('upgrade', { url: '/ws/collab?room=room-alpha', headers: { 'sec-websocket-key': keyA } }, peerA.socket, Buffer.alloc(0));
    server.emit('upgrade', { url: '/ws/collab?room=room-alpha', headers: { 'sec-websocket-key': 'cGVlckJrZXkxMjM0NTY3OA==' } }, peerB.socket, Buffer.alloc(0));
    server.emit('upgrade', { url: '/ws/collab?room=room-beta', headers: { 'sec-websocket-key': 'cGVlckNrZXkxMjM0NTY3OA==' } }, peerC.socket, Buffer.alloc(0));

    const handshakeA = Buffer.concat(peerA.outboundChunks).toString('utf8');
    expect(handshakeA).toContain('HTTP/1.1 101 Switching Protocols');
    expect(handshakeA).toContain(`Sec-WebSocket-Accept: ${expectedAcceptA}\r\n\r\n`);

    // Clear initial handshake bytes before checking broadcast frames
    peerA.outboundChunks.length = 0;
    peerB.outboundChunks.length = 0;
    peerC.outboundChunks.length = 0;

    const payload = JSON.stringify({
      type: 'doc-sync',
      msgId: 'm1',
      roomId: 'room-alpha',
      senderId: 'peerA',
      content: '# Live Synced Content',
    });

    peerA.socket.emit('data', encodeClientMaskedFrame(payload));

    const framesB = decodeWsFrames(Buffer.concat(peerB.outboundChunks));
    expect(framesB.messages).toHaveLength(1);
    expect(framesB.messages[0].opcode).toBe(0x1);
    expect(framesB.messages[0].data.toString('utf8')).toBe(payload);

    // Sender and other room receive nothing
    expect(peerA.outboundChunks).toHaveLength(0);
    expect(peerC.outboundChunks).toHaveLength(0);

    peerA.socket.destroy();
    peerB.socket.destroy();
    peerC.socket.destroy();
  });
});
