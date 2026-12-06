import { oauthCallback } from '../lib/google.js';
export default async function handler(req, res) {
  try { await oauthCallback(req.query.code, req.query.state); res.redirect(303, '/admin.html?calendar=connected'); }
  catch { res.redirect(303, '/admin.html?calendar=failed'); }
}
