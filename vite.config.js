import { randomUUID } from 'node:crypto';
import { WebSocketServer } from 'ws';
import { defineConfig } from 'vite';
import { containsProfanity } from './src/chat-filter.js';

function multiplayerPlugin() {
  return {
    name: 'asterra-multiplayer',
    configureServer(server) {
      const players = new Map();
      const sockets = new Map();
      let nextPlayerNumber = 1;
      const websocketServer = new WebSocketServer({ noServer: true, maxPayload: 512 });

      const send = (socket, message) => {
        if (socket.readyState === 1) socket.send(JSON.stringify(message));
      };
      const broadcast = (message, except) => {
        for (const socket of sockets.values()) {
          if (socket !== except) send(socket, message);
        }
      };

      server.httpServer.on('upgrade', (request, socket, head) => {
        const pathname = new URL(request.url, 'http://localhost').pathname;
        if (pathname !== '/multiplayer') return;
        websocketServer.handleUpgrade(request, socket, head, (websocket) => {
          websocketServer.emit('connection', websocket);
        });
      });

      websocketServer.on('connection', (socket) => {
        if (players.size >= 24) {
          send(socket, { type: 'error', message: 'This world is full' });
          socket.close(1008, 'This world is full');
          return;
        }

        const id = randomUUID();
        let lastChatAt = 0;
        const player = {
          id,
          name: `Wayfarer ${nextPlayerNumber++}`,
          x: 0,
          y: 0,
          z: 20,
          yaw: Math.PI,
        };
        send(socket, {
          type: 'welcome',
          selfId: id,
          players: [...players.values()],
        });
        players.set(id, player);
        sockets.set(id, socket);
        broadcast({ type: 'player-joined', player }, socket);

        socket.on('message', (data) => {
          let message;
          try {
            message = JSON.parse(data.toString());
          } catch (error) {
            console.warn('Rejected invalid multiplayer message.', error);
            socket.close(1007, 'Invalid message');
            return;
          }
          if (message?.type === 'chat') {
            const text = typeof message.text === 'string' ? message.text.trim() : '';
            if (!text || text.length > 160) {
              send(socket, { type: 'chat-error', message: 'Keep chat messages between 1 and 160 characters.' });
              return;
            }
            if (containsProfanity(text)) {
              send(socket, { type: 'chat-error', message: 'That message was not sent. Please keep chat friendly.' });
              return;
            }
            if (Date.now() - lastChatAt < 700) {
              send(socket, { type: 'chat-error', message: 'Please wait a moment before sending another message.' });
              return;
            }
            lastChatAt = Date.now();
            broadcast({
              type: 'chat',
              player: { id, name: player.name },
              text,
            });
            return;
          }
          if (message?.type !== 'position'
            || ![message.x, message.y, message.z, message.yaw].every(Number.isFinite)
            || Math.abs(message.x) > 500
            || Math.abs(message.z) > 206
            || message.y < 0
            || message.y > 30) {
            socket.close(1008, 'Invalid player position');
            return;
          }

          const updatedPlayer = {
            ...player,
            x: message.x,
            y: message.y,
            z: message.z,
            yaw: message.yaw,
          };
          players.set(id, updatedPlayer);
          broadcast({ type: 'player-moved', player: updatedPlayer }, socket);
        });

        socket.on('close', () => {
          players.delete(id);
          sockets.delete(id);
          broadcast({ type: 'player-left', id });
        });
        socket.on('error', (error) => {
          console.error('Multiplayer socket error.', error);
        });
      });

      server.httpServer.once('close', () => websocketServer.close());
    },
  };
}

export default defineConfig({
  plugins: [multiplayerPlugin()],
});
