// pages/admin/login.js
// Simple login page for the admin dashboard

import { useState } from 'react';
import { useRouter } from 'next/router';
import Head from 'next/head';

export default function AdminLogin() {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function handleLogin(e) {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/admin/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });

      if (res.ok) {
        router.push('/admin');
      } else {
        const data = await res.json();
        setError(data.error || 'Invalid password');
      }
    } catch {
      setError('Login failed — check your connection');
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <Head>
        <title>Admin Login — Gift City Tracker</title>
        <meta name="robots" content="noindex, nofollow" />
      </Head>

      <div style={{
        minHeight: '100vh',
        backgroundColor: '#060E1F',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px',
        fontFamily: 'DM Sans, sans-serif',
      }}>
        <div style={{
          backgroundColor: '#0F1E35',
          border: '1px solid #1A2D4A',
          borderRadius: '8px',
          padding: '48px',
          width: '100%',
          maxWidth: '400px',
        }}>
          <h1 style={{
            color: '#C5A059',
            fontFamily: 'Cormorant Garamond, serif',
            fontSize: '28px',
            fontWeight: '600',
            margin: '0 0 8px',
          }}>
            Gift City Tracker
          </h1>
          <p style={{ color: '#8A9BBB', margin: '0 0 32px', fontSize: '14px' }}>
            Admin dashboard
          </p>

          <form onSubmit={handleLogin}>
            <label style={{ display: 'block', color: '#8A9BBB', fontSize: '12px', letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: '8px' }}>
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="Enter admin password"
              required
              style={{
                width: '100%',
                padding: '14px 16px',
                backgroundColor: '#060E1F',
                border: `1px solid ${error ? '#EF4444' : '#1A2D4A'}`,
                borderRadius: '4px',
                color: '#F0EDE6',
                fontSize: '16px',
                outline: 'none',
                boxSizing: 'border-box',
                marginBottom: '16px',
              }}
            />

            {error && (
              <p style={{ color: '#EF4444', fontSize: '14px', margin: '0 0 16px' }}>
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              style={{
                width: '100%',
                padding: '16px',
                backgroundColor: loading ? '#8A7040' : '#C5A059',
                color: '#060E1F',
                border: 'none',
                borderRadius: '2px',
                fontSize: '14px',
                fontWeight: '800',
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                cursor: loading ? 'not-allowed' : 'pointer',
                minHeight: '56px',
              }}
            >
              {loading ? 'Logging in...' : 'Log In'}
            </button>
          </form>
        </div>
      </div>
    </>
  );
}
