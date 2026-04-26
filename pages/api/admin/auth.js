// pages/api/admin/auth.js
// ============================================================
// Simple password auth for the admin dashboard.
// Sets an httpOnly cookie on success.
// No JWT library needed — cookie value is HMAC-signed.
// ============================================================

import crypto from 'crypto';

const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;
const COOKIE_NAME = 'gct_admin_session';
const COOKIE_MAX_AGE = 60 * 60 * 8; // 8 hours in seconds

function signToken(payload) {
  const str = JSON.stringify(payload);
  const hmac = crypto.createHmac('sha256', ADMIN_PASSWORD);
  hmac.update(str);
  const sig = hmac.digest('hex');
  return Buffer.from(str).toString('base64') + '.' + sig;
}

export function verifyToken(token) {
  try {
    const [payloadB64, sig] = token.split('.');
    const str = Buffer.from(payloadB64, 'base64').toString();
    const hmac = crypto.createHmac('sha256', ADMIN_PASSWORD);
    hmac.update(str);
    const expected = hmac.digest('hex');
    if (sig !== expected) return null;
    const payload = JSON.parse(str);
    if (payload.expires < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

export function getAdminSession(req) {
  const cookieHeader = req.headers.cookie || '';
  const cookies = Object.fromEntries(
    cookieHeader.split(';').map(c => c.trim().split('=').map(decodeURIComponent))
  );
  const token = cookies[COOKIE_NAME];
  if (!token) return null;
  return verifyToken(token);
}

export default async function handler(req, res) {
  if (req.method === 'POST') {
    // Login
    const { password } = req.body;

    if (!ADMIN_PASSWORD) {
      return res.status(500).json({ error: 'ADMIN_PASSWORD not configured' });
    }

    if (password !== ADMIN_PASSWORD) {
      return res.status(401).json({ error: 'Invalid password' });
    }

    const token = signToken({
      admin: true,
      expires: Date.now() + COOKIE_MAX_AGE * 1000,
    });

    res.setHeader('Set-Cookie', [
      `${COOKIE_NAME}=${encodeURIComponent(token)}; HttpOnly; Path=/; Max-Age=${COOKIE_MAX_AGE}; SameSite=Strict${
        process.env.NODE_ENV === 'production' ? '; Secure' : ''
      }`,
    ]);

    return res.status(200).json({ success: true });
  }

  if (req.method === 'DELETE') {
    // Logout
    res.setHeader('Set-Cookie', [
      `${COOKIE_NAME}=; HttpOnly; Path=/; Max-Age=0; SameSite=Strict`,
    ]);
    return res.status(200).json({ success: true });
  }

  if (req.method === 'GET') {
    // Check session
    const session = getAdminSession(req);
    return res.status(200).json({ authenticated: !!session });
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
