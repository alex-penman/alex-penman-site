import { createPublicKey, verify } from 'node:crypto';

const messages = {
  'email-verification': ['Confirm your email', 'Confirm your email to finish setting up your account.', 'Verify my email'],
  'sign-in': ['Sign in to Teacher Alex Online', 'Use this link to sign in to your account.', 'Sign in'],
  'forget-password': ['Reset your password', 'Use this link to choose a new password.', 'Reset my password'],
};

const escapeHtml = value => value.replace(/[&"<>]/g, char => ({
  '&': '&amp;', '"': '&quot;', '<': '&lt;', '>': '&gt;',
})[char]);

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();
  const authUrl = process.env.NEON_AUTH_BASE_URL;
  const apiKey = process.env.RESEND_API_KEY;
  // Return 503 until both preview settings are available, before accepting auth email events.
  if (!authUrl || !apiKey) return res.status(503).end();

  const timestamp = req.headers['neon-better-auth-timestamp'];
  const signature = req.headers['neon-better-auth-signature'];
  const kid = req.headers['neon-better-auth-signature-kid'];
  if (typeof signature !== 'string' || typeof kid !== 'string' ||
      typeof timestamp !== 'string' || !/^\d{13}$/.test(timestamp) ||
      Math.abs(Date.now() - Number(timestamp)) > 300000) return res.status(401).end();

  const parts = signature.split('.');
  if (parts.length !== 3 || !parts[0] || parts[1] || !parts[2]) return res.status(401).end();

  try {
    const chunks = [];
    let size = 0;
    for await (const chunk of req) {
      size += Buffer.byteLength(chunk);
      if (size > 32768) return res.status(413).end();
      chunks.push(Buffer.from(chunk));
    }
    const body = Buffer.concat(chunks);
    const keysResponse = await fetch(authUrl.replace(/\/$/, '') + '/.well-known/jwks.json');
    if (!keysResponse.ok) return res.status(503).end();
    const { keys } = await keysResponse.json();
    const jwk = keys.find(key => key.kid === kid && key.kty === 'OKP' && key.crv === 'Ed25519');
    const signed = Buffer.from(timestamp + '.' + body.toString('base64url')).toString('base64url');
    if (!jwk || !verify(null, Buffer.from(parts[0] + '.' + signed),
      createPublicKey({ key: jwk, format: 'jwk' }), Buffer.from(parts[2], 'base64url'))) {
      return res.status(401).end();
    }

    const { event_type, event_id, event_data, user } = JSON.parse(body.toString('utf8'));
    if (event_type !== 'send.magic_link') return res.status(204).end();
    const type = event_data?.link_type;
    if (!Object.hasOwn(messages, type) || typeof user?.email !== 'string' ||
        typeof event_id !== 'string' || !/^[\w-]{1,128}$/.test(event_id)) return res.status(400).end();
    const url = new URL(event_data.link_url);
    if (url.protocol !== 'https:' || url.origin !== new URL(authUrl).origin) return res.status(400).end();

    const [heading, instructions, button] = messages[type];
    const ignore = 'If you didn’t request this email, you can ignore it.';
    const html = `<!doctype html><html lang="en"><body style="margin:0;background:#f7f6f1;color:#19241e;font:16px/1.6 Arial,sans-serif"><table role="presentation" width="100%"><tr><td align="center" style="padding:28px 12px"><table role="presentation" width="100%" style="max-width:520px;background:white;border:1px solid #e3e5dc;border-radius:14px;text-align:left"><tr><td style="padding:32px"><p style="margin:0;color:#355a46;font-size:14px;font-weight:bold">Teacher Alex Online</p><h1 style="margin:14px 0 6px;font:32px/1.15 Georgia,serif">${heading}</h1><p style="margin:0 0 24px">${instructions}</p><a href="${escapeHtml(url.href)}" style="display:inline-block;padding:12px 20px;background:#214836;color:white;border-radius:7px;text-decoration:none;font-weight:bold">${button}</a><p style="margin:24px 0 0;color:#536259;font-size:13px">${ignore}</p></td></tr></table></td></tr></table></body></html>`;
    const delivered = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: 'Bearer ' + apiKey,
        'Content-Type': 'application/json',
        'Idempotency-Key': 'teacher-alex-auth/' + event_id,
      },
      body: JSON.stringify({
        from: 'Teacher Alex Online <no-reply@mail.teacheralex.online>',
        to: [user.email],
        subject: heading,
        html,
        text: `Teacher Alex Online\n\n${heading}\n${instructions}\n\n${url.href}\n\n${ignore}`,
      }),
    });
    return res.status(delivered.ok ? 204 : 502).end();
  } catch {
    return res.status(500).end();
  }
}
