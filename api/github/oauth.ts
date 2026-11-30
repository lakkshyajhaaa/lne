/**
 * Stateless GitHub OAuth code-to-token exchange endpoint for serverless deployments
 * (Vercel / Netlify / Node HTTP). Requires GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET.
 */
export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'method_not_allowed' });
    return;
  }

  const clientId = process.env.GITHUB_CLIENT_ID || process.env.VITE_GITHUB_CLIENT_ID;
  const clientSecret = process.env.GITHUB_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    res.status(501).json({
      error: 'oauth_not_configured',
      error_description: 'Set GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET environment variables.',
    });
    return;
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
    if (!body.code) {
      res.status(400).json({ error: 'missing_code', error_description: 'Missing OAuth code.' });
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

    const data = await ghRes.json();
    res.status(ghRes.status).json(data);
  } catch (err) {
    res.status(500).json({
      error: 'oauth_exchange_failed',
      error_description: err instanceof Error ? err.message : 'Unknown error',
    });
  }
}
