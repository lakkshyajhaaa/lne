import { createHash } from 'node:crypto';
import http from 'node:http';
import { Duplex } from 'node:stream';

const WS_GUID = '258EAFA5-E914-47DF-95CA-C5AB0DC85B11';

export function encodeWsFrame(payloadText, opcode = 0x1) {
  const payload = Buffer.from(payloadText, 'utf8');
  const len = payload.length;
  let header;
  if (len < 126) {
    header = Buffer.alloc(2);
    header[0] = 0x80 | opcode;
    header[1] = len;
  } else if (len < 65536) {
    header = Buffer.alloc(4);
    header[0] = 0x80 | opcode;
    header[1] = 126;
    header.writeUInt16BE(len, 2);
  } else {
    header = Buffer.alloc(10);
    header[0] = 0x80 | opcode;
    header[1] = 127;
    header.writeBigUInt64BE(BigInt(len), 2);
  }
  return Buffer.concat([header, payload]);
}

export function decodeWsFrames(buffer) {
  const messages = [];
  let offset = 0;

  while (offset + 2 <= buffer.length) {
    const byte1 = buffer[offset];
    const byte2 = buffer[offset + 1];
    const opcode = byte1 & 0x0f;
    const masked = (byte2 & 0x80) !== 0;
    let payloadLen = byte2 & 0x7f;
    let cursor = offset + 2;

    if (payloadLen === 126) {
      if (cursor + 2 > buffer.length) break;
      payloadLen = buffer.readUInt16BE(cursor);
      cursor += 2;
    } else if (payloadLen === 127) {
      if (cursor + 8 > buffer.length) break;
      const bigLen = Number(buffer.readBigUInt64BE(cursor));
      payloadLen = bigLen;
      cursor += 8;
    }

    const maskLen = masked ? 4 : 0;
    if (cursor + maskLen + payloadLen > buffer.length) break;

    let maskKey = null;
    if (masked) {
      maskKey = buffer.subarray(cursor, cursor + 4);
      cursor += 4;
    }

    const data = Buffer.from(buffer.subarray(cursor, cursor + payloadLen));
    if (maskKey) {
      for (let i = 0; i < data.length; i++) {
        data[i] ^= maskKey[i % 4];
      }
    }

    messages.push({ opcode, data });
    offset = cursor + payloadLen;
  }

  return { messages, remaining: buffer.subarray(offset) };
}

/**
 * Lightweight, zero-dependency RFC 6455 WebSocket room relay for live collaborative editing.
 * Stores no documents on disk; simply fans messages out to peers in the same roomId.
 */
export function attachCollabWebSocket(httpServer, pathPrefix = '/ws/collab') {
  if (!httpServer) return;
  const rooms = new Map();

  const leaveRoom = (client) => {
    const set = rooms.get(client.roomId);
    if (!set) return;
    set.delete(client);
    if (set.size === 0) {
      rooms.delete(client.roomId);
    }
  };

  const broadcast = (roomId, sender, rawText) => {
    const peers = rooms.get(roomId);
    if (!peers) return;
    const frame = encodeWsFrame(rawText, 0x1);
    for (const peer of peers) {
      if (peer !== sender && !peer.socket.destroyed) {
        peer.socket.write(frame);
      }
    }
  };

  httpServer.on('upgrade', (req, socket, head) => {
    const reqUrl = new URL(req.url || '/', 'http://localhost');
    if (reqUrl.pathname !== pathPrefix) return;

    const key = req.headers['sec-websocket-key'];
    if (!key || typeof key !== 'string') {
      socket.destroy();
      return;
    }

    const accept = createHash('sha1').update(`${key}${WS_GUID}`).digest('base64');
    socket.write(
      [
        'HTTP/1.1 101 Switching Protocols',
        'Upgrade: websocket',
        'Connection: Upgrade',
        `Sec-WebSocket-Accept: ${accept}`,
        '',
        '',
      ].join('\r\n')
    );

    const roomId = (reqUrl.searchParams.get('room') || 'default').slice(0, 64);
    const client = { roomId, socket };
    if (!rooms.has(roomId)) {
      rooms.set(roomId, new Set());
    }
    rooms.get(roomId).add(client);

    let buffer = head && head.length > 0 ? Buffer.from(head) : Buffer.alloc(0);

    socket.on('data', (chunk) => {
      buffer = Buffer.concat([buffer, chunk]);
      const { messages, remaining } = decodeWsFrames(buffer);
      buffer = remaining;

      for (const msg of messages) {
        if (msg.opcode === 0x8) {
          socket.end(encodeWsFrame('', 0x8));
          leaveRoom(client);
          return;
        }
        if (msg.opcode === 0x9) {
          socket.write(encodeWsFrame(msg.data.toString('utf8'), 0xA));
          continue;
        }
        if (msg.opcode === 0x1) {
          broadcast(roomId, client, msg.data.toString('utf8'));
        }
      }
    });

    socket.on('close', () => leaveRoom(client));
    socket.on('error', () => leaveRoom(client));
  });
}

// Allow running standalone (`node server/collab-relay.mjs`) for production deployments
const isMain = process.argv[1] && process.argv[1].endsWith('collab-relay.mjs');
if (isMain) {
  const port = Number(process.env.PORT || 8787);
  const server = http.createServer((req, res) => {
    if (req.url === '/health') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: true, service: 'lne-collab-relay' }));
      return;
    }
    res.writeHead(404);
    res.end('Not found');
  });
  attachCollabWebSocket(server, '/ws/collab');
  server.listen(port, () => {
    console.log(`[ln(e)] Collab WebSocket relay listening on ws://localhost:${port}/ws/collab`);
  });
}
