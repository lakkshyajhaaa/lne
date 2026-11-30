import { defineConfig, Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { attachCollabWebSocket } from '../../server/collab-relay.mjs';

function collabWebSocketPlugin(): Plugin {
  return {
    name: 'lne-collab-ws-relay',
    configureServer(server) {
      if (server.httpServer) {
        attachCollabWebSocket(server.httpServer, '/ws/collab');
      }
    },
    configurePreviewServer(server) {
      if (server.httpServer) {
        attachCollabWebSocket(server.httpServer, '/ws/collab');
      }
    },
  };
}

/**
 * Optional stateless GitHub OAuth code-to-token exchange middleware for local development.
 * Only activates when GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET are set in the environment.
 * Stores zero user data or files on the server.
 */
function githubOAuthDevProxy(): Plugin {
  return {
    name: 'lne-github-oauth-dev-proxy',
    configureServer(server) {
      server.middlewares.use('/api/github/oauth', async (req, res, next) => {
        if (req.method !== 'POST') {
          next();
          return;
        }

        const clientId = process.env.GITHUB_CLIENT_ID || process.env.VITE_GITHUB_CLIENT_ID;
        const clientSecret = process.env.GITHUB_CLIENT_SECRET;
        if (!clientId || !clientSecret) {
          res.statusCode = 501;
          res.setHeader('Content-Type', 'application/json');
          res.end(
            JSON.stringify({
              error: 'oauth_not_configured',
              error_description:
                'Set GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET environment variables to enable OAuth login, or use a Personal Access Token.',
            })
          );
          return;
        }

        try {
          const chunks: Uint8Array[] = [];
          for await (const chunk of req) {
            chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
          }
          const body = JSON.parse(Buffer.concat(chunks).toString('utf-8') || '{}') as {
            code?: string;
            redirect_uri?: string;
          };

          if (!body.code) {
            res.statusCode = 400;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ error: 'missing_code', error_description: 'Missing OAuth code.' }));
            return;
          }

          const ghRes = await fetch('https://github.com/login/oauth/access_token', {
            method: 'POST',
            headers: {
              Accept: 'application/json',
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              client_id: clientId,
              client_secret: clientSecret,
              code: body.code,
              redirect_uri: body.redirect_uri,
            }),
          });

          const data = await ghRes.text();
          res.statusCode = ghRes.status;
          res.setHeader('Content-Type', 'application/json');
          res.end(data);
        } catch (err) {
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json');
          res.end(
            JSON.stringify({
              error: 'oauth_exchange_failed',
              error_description: err instanceof Error ? err.message : 'Unknown error',
            })
          );
        }
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), githubOAuthDevProxy(), collabWebSocketPlugin()],
  server: {
    port: 5173,
    host: true,
  },
});
