// pages/admin/index.js
// ============================================================
// Admin dashboard — protected by session cookie.
// Features:
//   - See all funds with current NAV + source (amfi/manual)
//   - Add new fund (full form)
//   - Edit existing fund (inline)
//   - Enter NAV manually (for GIFT City funds not on AMFI)
//   - Trigger NAV auto-refresh
//   - See audit log of recent updates
// ============================================================

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/router';
import Head from 'next/head';
import { mutate } from 'swr';

// ─── Design tokens (matching your site) ──────────────────────
const colors = {
  bg: '#060E1F',
  card: '#0F1E35',
  border: '#1A2D4A',
  text: '#F0EDE6',
  muted: '#8A9BBB',
  gold: '#C5A059',
  green: '#22C55E',
  red: '#EF4444',
  amber: '#F59E0B',
};

const S = {
  page: {
    minHeight: '100vh',
    backgroundColor: colors.bg,
    color: colors.text,
    fontFamily: 'DM Sans, sans-serif',
    padding: '24px',
    fontSize: '16px',
  },
  card: {
    backgroundColor: colors.card,
    border: `1px solid ${colors.border}`,
    borderRadius: '8px',
    padding: '24px',
    marginBottom: '24px',
  },
  h1: {
    fontFamily: 'Cormorant Garamond, serif',
    color: colors.gold,
    fontSize: '32px',
    fontWeight: '600',
    margin: '0 0 4px',
  },
  h2: {
    color: colors.text,
    fontSize: '18px',
    fontWeight: '600',
    margin: '0 0 16px',
  },
  label: {
    display: 'block',
    color: colors.muted,
    fontSize: '11px',
    letterSpacing: '0.08em',
    textTransform: 'uppercase',
    marginBottom: '6px',
  },
  input: {
    width: '100%',
    padding: '10px 12px',
    backgroundColor: colors.bg,
    border: `1px solid ${colors.border}`,
    borderRadius: '4px',
    color: colors.text,
    fontSize: '15px',
    outline: 'none',
    boxSizing: 'border-box',
    marginBottom: '12px',
  },
  select: {
    width: '100%',
    padding: '10px 12px',
    backgroundColor: colors.bg,
    border: `1px solid ${colors.border}`,
    borderRadius: '4px',
    color: colors.text,
    fontSize: '15px',
    outline: 'none',
    boxSizing: 'border-box',
    marginBottom: '12px',
  },
  btnGold: {
    padding: '12px 24px',
    backgroundColor: colors.gold,
    color: colors.bg,
    border: 'none',
    borderRadius: '2px',
    fontSize: '13px',
    fontWeight: '800',
    letterSpacing: '0.08em',
    textTransform: 'uppercase',
    cursor: 'pointer',
    minHeight: '44px',
  },
  btnOutline: {
    padding: '10px 20px',
    backgroundColor: 'transparent',
    color: colors.muted,
    border: `1px solid ${colors.border}`,
    borderRadius: '2px',
    fontSize: '13px',
    cursor: 'pointer',
    minHeight: '40px',
  },
  btnDanger: {
    padding: '8px 16px',
    backgroundColor: 'transparent',
    color: colors.red,
    border: `1px solid ${colors.red}`,
    borderRadius: '2px',
    fontSize: '12px',
    cursor: 'pointer',
  },
  badge: (status) => ({
    display: 'inline-block',
    padding: '2px 10px',
    borderRadius: '12px',
    fontSize: '11px',
    fontWeight: '600',
    backgroundColor:
      status === 'open' ? '#14532D' :
        status === 'nfo' ? '#78350F' :
          '#1E3A5F',
    color:
      status === 'open' ? colors.green :
        status === 'nfo' ? colors.amber :
          colors.muted,
  }),
  sourceBadge: (source) => ({
    display: 'inline-block',
    padding: '2px 8px',
    borderRadius: '4px',
    fontSize: '10px',
    backgroundColor:
      source === 'amfi' ? '#14532D' :
        source === 'mfapi' ? '#1E3A5F' :
          '#3B1F1F',
    color:
      source === 'amfi' ? colors.green :
        source === 'mfapi' ? '#60A5FA' :
          colors.red,
  }),
  table: {
    width: '100%',
    borderCollapse: 'collapse',
    fontSize: '13px',
  },
  th: {
    textAlign: 'left',
    padding: '12px 8px',
    borderBottom: `1px solid ${colors.border}`,
    color: colors.muted,
    fontSize: '11px',
    textTransform: 'uppercase',
    letterSpacing: '0.08em',
  },
  td: {
    padding: '12px 8px',
    borderBottom: `1px solid ${colors.border}`,
    color: colors.text,
  },
};

// ─── Sub-components ───────────────────────────────────────────

async function triggerRevalidate(slug) {
  try {
    await fetch(`/api/revalidate?slug=${slug}`);
  } catch (err) {
    console.error('Revalidation failed:', err);
  }
}

function NavRefreshButton({ onRefreshed }) {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  async function handleRefresh() {
    setLoading(true);
    setResult(null);
    try {
      const res = await fetch('/api/nav-fetch', {
        headers: { 'x-admin-secret': window.__adminSecret || '' },
      });
      const data = await res.json();
      setResult(data);
      if (onRefreshed) onRefreshed();
    } catch {
      setResult({ error: 'Refresh failed' });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <button onClick={handleRefresh} disabled={loading} style={S.btnGold}>
        {loading ? 'Refreshing NAVs...' : 'Refresh All NAVs Now'}
      </button>
      {result && (
        <div style={{ marginTop: '12px', padding: '12px', backgroundColor: colors.bg, borderRadius: '6px', fontSize: '13px' }}>
          {result.error ? (
            <span style={{ color: colors.red }}>{result.error}</span>
          ) : (
            <>
              <div style={{ color: colors.green, marginBottom: '4px' }}>
                ✓ Updated {result.updated} funds — {result.timestamp?.split('T')[0]}
              </div>
              {result.manualEntryNeeded?.length > 0 && (
                <div style={{ color: colors.amber }}>
                  ⚠ Manual entry needed: {result.manualEntryNeeded.join(', ')}
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}

function ManualNavForm({ fund, onSaved }) {
  const [nav, setNav] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  async function handleSave() {
    if (!nav) return;
    setSaving(true);
    try {
      const res = await fetch('/api/admin/funds', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: fund.id, nav: parseFloat(nav), nav_date: date, notes }),
      });
      if (res.ok) {
        onSaved();
        await triggerRevalidate(fund.slug);
        mutate('/api/funds'); // instantly refresh admin fund list
        setNav('');
        setNotes('');
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div style={{ backgroundColor: '#0A1628', padding: '12px', borderRadius: '6px', marginTop: '8px' }}>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px', alignItems: 'end' }}>
        <div>
          <label style={S.label}>NAV (USD)</label>
          <input
            type="number"
            step="0.0001"
            value={nav}
            onChange={e => setNav(e.target.value)}
            placeholder="e.g. 11.2400"
            style={{ ...S.input, marginBottom: 0 }}
          />
        </div>
        <div>
          <label style={S.label}>Date</label>
          <input
            type="date"
            value={date}
            onChange={e => setDate(e.target.value)}
            style={{ ...S.input, marginBottom: 0 }}
          />
        </div>
        <button onClick={handleSave} disabled={!nav || saving} style={{ ...S.btnGold, alignSelf: 'end' }}>
          {saving ? 'Saving...' : 'Save NAV'}
        </button>
      </div>
    </div>
  );
}

function AddFundForm({ onAdded }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    slug: '', name: '', amc: '', isin: '',
    status: 'open', type: 'equity', subtype: '', risk_level: 'Moderate',
    currency: 'USD', min_investment: 500000,
    current_nav: '', nav_date: new Date().toISOString().split('T')[0],
    description: '', benchmark: '', fund_manager: '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  function set(key, value) {
    setForm(f => ({ ...f, [key]: value }));
  }

  // Auto-generate slug from name
  function handleNameChange(val) {
    set('name', val);
    if (!form.slug) {
      set('slug', val.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''));
    }
  }

  async function handleSubmit() {
    setError('');
    setSaving(true);
    try {
      const res = await fetch('/api/admin/funds', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to add fund');
      } else {
        setOpen(false);
        await triggerRevalidate(form.slug);
        setForm({ slug: '', name: '', amc: '', isin: '', status: 'open', type: 'equity', subtype: '', risk_level: 'Moderate', currency: 'USD', min_investment: 500000, current_nav: '', nav_date: new Date().toISOString().split('T')[0], description: '', benchmark: '', fund_manager: '' });
        onAdded();
      }
    } catch {
      setError('Network error');
    } finally {
      setSaving(false);
    }
  }

  if (!open) {
    return (
      <button onClick={() => setOpen(true)} style={S.btnGold}>
        + Add New Fund
      </button>
    );
  }

  return (
    <div style={S.card}>
      <h2 style={S.h2}>Add New Fund</h2>
      {error && <p style={{ color: colors.red, marginBottom: '16px' }}>{error}</p>}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 16px' }}>
        <div>
          <label style={S.label}>Fund Name *</label>
          <input style={S.input} value={form.name} onChange={e => handleNameChange(e.target.value)} placeholder="e.g. DSP Global Equity Fund" />
        </div>
        <div>
          <label style={S.label}>URL Slug *</label>
          <input style={S.input} value={form.slug} onChange={e => set('slug', e.target.value)} placeholder="e.g. dsp-global-equity" />
        </div>
        <div>
          <label style={S.label}>AMC / Fund House *</label>
          <input style={S.input} value={form.amc} onChange={e => set('amc', e.target.value)} placeholder="e.g. DSP Mutual Fund" />
        </div>
        <div>
          <label style={S.label}>ISIN</label>
          <input style={S.input} value={form.isin} onChange={e => set('isin', e.target.value.toUpperCase())} placeholder="e.g. INF740KA1RO8" />
        </div>
        <div>
          <label style={S.label}>Status</label>
          <select style={S.select} value={form.status} onChange={e => set('status', e.target.value)}>
            <option value="open">Open</option>
            <option value="nfo">NFO</option>
            <option value="closed">Closed</option>
          </select>
        </div>
        <div>
          <label style={S.label}>Type</label>
          <select style={S.select} value={form.type} onChange={e => set('type', e.target.value)}>
            <option value="equity">Equity</option>
            <option value="debt">Debt</option>
            <option value="hybrid">Hybrid</option>
            <option value="reit">REIT</option>
            <option value="fund_of_funds">Fund of Funds</option>
          </select>
        </div>
        <div>
          <label style={S.label}>Subtype</label>
          <input style={S.input} value={form.subtype} onChange={e => set('subtype', e.target.value)} placeholder="e.g. US Small Cap" />
        </div>
        <div>
          <label style={S.label}>Currency</label>
          <select style={S.select} value={form.currency} onChange={e => set('currency', e.target.value)}>
            <option value="USD">USD</option>
            <option value="EUR">EUR</option>
            <option value="INR">INR</option>
          </select>
        </div>
        <div>
          <label style={S.label}>Initial NAV (USD)</label>
          <input style={S.input} type="number" step="0.0001" value={form.current_nav} onChange={e => set('current_nav', e.target.value)} placeholder="e.g. 10.00" />
        </div>
        <div>
          <label style={S.label}>NAV Date</label>
          <input style={S.input} type="date" value={form.nav_date} onChange={e => set('nav_date', e.target.value)} />
        </div>
        <div>
          <label style={S.label}>Risk Level</label>
          <select style={S.select} value={form.risk_level} onChange={e => set('risk_level', e.target.value)}>
            <option value="Low">Low</option>
            <option value="Moderate">Moderate</option>
            <option value="High">High</option>
            <option value="Very High">Very High</option>
          </select>
        </div>
        <div>
          <label style={S.label}>Minimum Investment (₹)</label>
          <input style={S.input} type="number" value={form.min_investment} onChange={e => set('min_investment', e.target.value)} />
        </div>
        <div>
          <label style={S.label}>Benchmark</label>
          <input style={S.input} value={form.benchmark} onChange={e => set('benchmark', e.target.value)} placeholder="e.g. MSCI World Index" />
        </div>
        <div>
          <label style={S.label}>Fund Manager</label>
          <input style={S.input} value={form.fund_manager} onChange={e => set('fund_manager', e.target.value)} placeholder="e.g. Aparna Karnik" />
        </div>
      </div>

      <label style={S.label}>Description</label>
      <textarea
        style={{ ...S.input, minHeight: '80px', resize: 'vertical' }}
        value={form.description}
        onChange={e => set('description', e.target.value)}
        placeholder="Brief description for the fund detail page..."
      />

      <div style={{ display: 'flex', gap: '12px', marginTop: '8px' }}>
        <button onClick={handleSubmit} disabled={saving || !form.slug || !form.name || !form.amc} style={S.btnGold}>
          {saving ? 'Adding...' : 'Add Fund'}
        </button>
        <button onClick={() => setOpen(false)} style={S.btnOutline}>Cancel</button>
      </div>
    </div>
  );
}

function EditFundForm({ fund, onSaved, onCancel }) {
  const [form, setForm] = useState({
    name: fund.name || '',
    amc: fund.amc || '',
    type: fund.type || 'equity',
    status: (fund.status || 'open').toLowerCase(),
    description: fund.description || '',
    highlights: (fund.highlights || []).join(', '),
    risk_level: fund.risk_level || 'Moderate',
    benchmark: fund.benchmark || '',
    aum_usd: fund.aum_usd || '',
    isin: fund.isin || '',
    nfo_opens: fund.nfo_opens || '',
    nfo_closes: fund.nfo_closes || '',
    min_investment: fund.min_investment || 500000,
    subtype: fund.subtype || '',
    currency: fund.currency || 'USD',
  });
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  function set(key, value) {
    setForm(f => ({ ...f, [key]: value }));
  }

  async function handleSave() {
    setSaving(true);
    setError('');
    try {
      const highlightsArray = form.highlights.split(',').map(s => s.trim()).filter(Boolean);
      const res = await fetch('/api/admin/funds', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, id: fund.id, highlights: highlightsArray }),
      });
      if (res.ok) {
        setSuccess(true);
        setTimeout(async () => {
          await triggerRevalidate(fund.slug);
          onSaved();
        }, 1500);
      } else {
        const data = await res.json();
        setError(data.error || 'Failed to update fund');
      }
    } catch {
      setError('Network error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div style={{ ...S.card, marginTop: '16px' }}>
      <h2 style={S.h2}>Edit Fund: {fund.name}</h2>
      {success && <p style={{ color: colors.green, marginBottom: '16px', fontWeight: 'bold' }}>✓ Changes saved successfully!</p>}
      {error && <p style={{ color: colors.red, marginBottom: '16px' }}>{error}</p>}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 16px' }}>
        <div>
          <label style={S.label}>Fund Name</label>
          <input style={S.input} value={form.name} onChange={e => set('name', e.target.value)} />
        </div>
        <div>
          <label style={S.label}>AMC Name</label>
          <input style={S.input} value={form.amc} onChange={e => set('amc', e.target.value)} />
        </div>
        <div>
          <label style={S.label}>Type</label>
          <select style={S.select} value={form.type} onChange={e => set('type', e.target.value)}>
            <option value="equity">Equity</option>
            <option value="debt">Debt</option>
            <option value="multi-asset">Multi-Asset</option>
            <option value="real estate">Real Estate</option>
          </select>
        </div>
        <div>
          <label style={S.label}>Status</label>
          <select style={S.select} value={form.status} onChange={e => set('status', e.target.value)}>
            <option value="open">Open</option>
            <option value="nfo">NFO</option>
            <option value="closed">Closed</option>
            <option value="upcoming">Upcoming</option>
          </select>
        </div>
        <div>
          <label style={S.label}>Risk Level</label>
          <select style={S.select} value={form.risk_level} onChange={e => set('risk_level', e.target.value)}>
            <option value="Low">Low</option>
            <option value="Moderate">Moderate</option>
            <option value="Moderate-High">Moderate-High</option>
            <option value="High">High</option>
            <option value="Very High">Very High</option>
          </select>
        </div>
        <div>
          <label style={S.label}>Benchmark</label>
          <input style={S.input} value={form.benchmark} onChange={e => set('benchmark', e.target.value)} />
        </div>
        <div>
          <label style={S.label}>AUM (USD Cr)</label>
          <input style={S.input} type="number" value={form.aum_usd} onChange={e => set('aum_usd', e.target.value)} />
        </div>
        <div>
          <label style={S.label}>ISIN</label>
          <input style={S.input} value={form.isin} onChange={e => set('isin', e.target.value)} />
        </div>
        <div>
          <label style={S.label}>Min Investment (₹)</label>
          <input style={S.input} type="number" value={form.min_investment} onChange={e => set('min_investment', e.target.value)} />
        </div>
        <div>
          <label style={S.label}>Subtype</label>
          <input style={S.input} value={form.subtype} onChange={e => set('subtype', e.target.value)} />
        </div>
        <div>
          <label style={S.label}>Currency</label>
          <select style={S.select} value={form.currency} onChange={e => set('currency', e.target.value)}>
            <option value="USD">USD</option>
            <option value="EUR">EUR</option>
            <option value="INR">INR</option>
          </select>
        </div>
      </div>

      {form.status === 'nfo' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 16px' }}>
          <div>
            <label style={S.label}>NFO Opens</label>
            <input style={S.input} type="date" value={form.nfo_opens} onChange={e => set('nfo_opens', e.target.value)} />
          </div>
          <div>
            <label style={S.label}>NFO Closes</label>
            <input style={S.input} type="date" value={form.nfo_closes} onChange={e => set('nfo_closes', e.target.value)} />
          </div>
        </div>
      )}


      <label style={S.label}>Description</label>
      <textarea style={{ ...S.input, minHeight: '100px' }} value={form.description} onChange={e => set('description', e.target.value)} />

      <label style={S.label}>Highlights (comma separated)</label>
      <input style={S.input} value={form.highlights} onChange={e => set('highlights', e.target.value)} />

      <div style={{ display: 'flex', gap: '12px' }}>
        <button onClick={handleSave} disabled={saving} style={S.btnGold}>{saving ? 'Saving...' : 'Save Changes'}</button>
        <button onClick={onCancel} style={S.btnOutline}>Cancel</button>
      </div>
    </div>
  );
}

function FundRow({ fund, onUpdate }) {
  const [showManualNav, setShowManualNav] = useState(false);
  const [showEdit, setShowEdit] = useState(false);

  const navColor = fund.nav_source === 'amfi' ? colors.green
    : fund.nav_source === 'mfapi' ? '#60A5FA'
      : fund.nav_source === 'manual' ? colors.amber
        : colors.red;

  return (
    <div style={{
      borderBottom: `1px solid ${colors.border}`,
      padding: '16px 0',
      display: 'grid',
      gridTemplateColumns: '2fr 1fr 1fr 1fr 1.5fr',
      gap: '12px',
      alignItems: 'center',
    }}>
      <div>
        <div style={{ fontWeight: '600', marginBottom: '2px' }}>{fund.name}</div>
        <div style={{ fontSize: '12px', color: colors.muted }}>{fund.amc}</div>
        {fund.isin && <div style={{ fontSize: '11px', color: colors.muted, fontFamily: 'monospace', marginTop: '2px' }}>{fund.isin}</div>}
      </div>

      <div>
        <span style={S.badge(fund.status)}>{fund.status}</span>
      </div>

      <div>
        {fund.current_nav ? (
          <>
            <div style={{ color: colors.text, fontWeight: '600' }}>${fund.current_nav}</div>
            <div style={{ fontSize: '11px', color: colors.muted }}>{fund.nav_date}</div>
          </>
        ) : (
          <span style={{ color: colors.red, fontSize: '13px' }}>No NAV</span>
        )}
      </div>

      <div>
        <span style={S.sourceBadge(fund.nav_source)}>
          {fund.nav_source || 'unknown'}
        </span>
        {!fund.current_nav && (
          <div style={{ fontSize: '11px', color: colors.amber, marginTop: '4px' }}>⚠ Manual entry needed</div>
        )}
      </div>

      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
        <button
          onClick={() => setShowManualNav(!showManualNav)}
          style={{
            ...S.btnOutline,
            fontSize: '11px',
            padding: '6px 12px',
            color: colors.amber,
            borderColor: colors.amber,
          }}
        >
          Enter NAV
        </button>
        <button
          onClick={() => setShowEdit(!showEdit)}
          style={{ ...S.btnOutline, fontSize: '11px', padding: '6px 12px', color: colors.gold, borderColor: colors.gold }}
        >
          Edit Details
        </button>
        <a
          href={`/fund/${fund.slug}`}
          target="_blank"
          rel="noopener noreferrer"
          style={{ ...S.btnOutline, fontSize: '11px', padding: '6px 12px', textDecoration: 'none', display: 'inline-flex', alignItems: 'center' }}
        >
          View →
        </a>
        <button
          onClick={async () => {
            if (confirm(`Are you sure you want to deactivate ${fund.name}?`)) {
              const res = await fetch('/api/admin/funds', {
                method: 'DELETE',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id: fund.id }),
              });
              if (res.ok) onUpdate();
            }
          }}
          style={{ ...S.btnDanger, fontSize: '11px', padding: '6px 12px' }}
        >
          Delete
        </button>
      </div>

      {showManualNav && (
        <div style={{ gridColumn: '1 / -1' }}>
          <ManualNavForm fund={fund} onSaved={() => { setShowManualNav(false); onUpdate(); }} />
        </div>
      )}

      {showEdit && (
        <div style={{ gridColumn: '1 / -1' }}>
          <EditFundForm fund={fund} onSaved={() => { setShowEdit(false); onUpdate(); }} onCancel={() => setShowEdit(false)} />
        </div>
      )}
    </div>
  );
}

function AuditLogSection() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(false);

  async function fetchLogs() {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/audit');
      const data = await res.json();
      setLogs(data.logs || []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchLogs();
    // Poll for changes every 30s
    const interval = setInterval(fetchLogs, 30000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div style={S.card}>
      <h2 style={S.h2}>Recent Activity</h2>
      {loading && logs.length === 0 ? <p style={{ color: colors.muted }}>Loading logs...</p> : (
        <div style={{ overflowX: 'auto' }}>
          <table style={S.table}>
            <thead>
              <tr>
                <th style={S.th}>Date & Time</th>
                <th style={S.th}>Fund Name</th>
                <th style={S.th}>Update Type</th>
                <th style={S.th}>Old Value</th>
                <th style={S.th}>New Value</th>
              </tr>
            </thead>
            <tbody>
              {logs.length === 0 ? (
                <tr>
                  <td colSpan="5" style={{ ...S.td, textAlign: 'center', color: colors.muted }}>No activity logged yet.</td>
                </tr>
              ) : (
                logs.map(log => (
                  <tr key={log.id}>
                    <td style={S.td}>{new Date(log.created_at).toLocaleString('en-IN')}</td>
                    <td style={S.td}>{log.fund_name}</td>
                    <td style={S.td}>{log.update_type}</td>
                    <td style={{ ...S.td, color: colors.muted, fontSize: '12px' }}>{log.old_value || '—'}</td>
                    <td style={{ ...S.td, color: colors.gold, fontSize: '12px' }}>{log.new_value || '—'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function LeadsSection() {
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(false);

  async function fetchLeads() {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/leads');
      const data = await res.json();
      setLeads(data.leads || []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchLeads();
  }, []);

  function exportCSV() {
    const verifiedLeads = leads.filter(l => l.verified);
    if (verifiedLeads.length === 0) {
      alert('No verified leads to export.');
      return;
    }

    const headers = ['Phone', 'Email', 'Name', 'Verified', 'Joined Date', 'Visit Count'];
    const rows = verifiedLeads.map(l => [
      l.phone,
      l.email || '',
      l.name || '',
      l.verified ? 'Yes' : 'No',
      new Date(l.created_at).toLocaleDateString('en-IN'),
      l.visit_count
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map(r => r.map(field => `"${field}"`).join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `leads_export_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  const verifiedCount = leads.filter(l => l.verified).length;

  return (
    <div style={S.card}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
        <div>
          <h2 style={{ ...S.h2, marginBottom: '4px' }}>Lead Capture Data</h2>
          <p style={{ color: colors.muted, fontSize: '14px' }}>
            Total Leads: {leads.length} | Verified: {verifiedCount}
          </p>
        </div>
        <button onClick={exportCSV} style={S.btnGold}>Export Verified (CSV)</button>
      </div>

      <div style={{ overflowX: 'auto' }}>
        <table style={S.table}>
          <thead>
            <tr>
              <th style={S.th}>Phone</th>
              <th style={S.th}>Verified</th>
              <th style={S.th}>Email</th>
              <th style={S.th}>Joined Date</th>
              <th style={S.th}>Visits</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan="5" style={{ ...S.td, textAlign: 'center' }}>Loading leads...</td></tr>
            ) : leads.length === 0 ? (
              <tr><td colSpan="5" style={{ ...S.td, textAlign: 'center' }}>No leads captured yet.</td></tr>
            ) : (
              leads.map(lead => (
                <tr key={lead.id}>
                  <td style={{ ...S.td, fontWeight: '600' }}>{lead.phone}</td>
                  <td style={S.td}>
                    <span style={{
                      ...S.badge(lead.verified ? 'OPEN' : 'CLOSED'),
                      backgroundColor: lead.verified ? '#14532D' : '#3B1F1F',
                      color: lead.verified ? colors.green : colors.red
                    }}>
                      {lead.verified ? 'Verified' : 'Pending'}
                    </span>
                  </td>
                  <td style={S.td}>{lead.email || '—'}</td>
                  <td style={S.td}>{new Date(lead.created_at).toLocaleDateString('en-IN')}</td>
                  <td style={S.td}>{lead.visit_count}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ─── Main dashboard page ───────────────────────────────────────

export default function AdminDashboard({ initialFunds }) {
  const [funds, setFunds] = useState(initialFunds || []);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('funds'); // 'funds' or 'leads'
  const router = useRouter();

  // Inject CRON_SECRET for manual triggers (server only — we handle via API)
  // The admin header trick: API checks x-admin-secret header

  const fetchFunds = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/funds');
      if (res.status === 401) {
        router.push('/admin/login');
        return;
      }
      const data = await res.json();
      setFunds(data.funds || []);
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    fetchFunds();
  }, [fetchFunds]);

  async function handleLogout() {
    await fetch('/api/admin/auth', { method: 'DELETE' });
    router.push('/admin/login');
  }

  const manualCount = funds.filter(f => !f.current_nav || f.nav_source === 'manual').length;
  const autoCount = funds.filter(f => f.nav_source === 'amfi' || f.nav_source === 'mfapi').length;

  return (
    <>
      <Head>
        <title>Admin — Gift City Tracker</title>
        <meta name="robots" content="noindex, nofollow" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@400;600&family=DM+Sans:wght@400;600;800&display=swap" rel="stylesheet" />
      </Head>

      <div style={S.page}>
        <div style={{ maxWidth: '1100px', margin: '0 auto' }}>

          {/* Header */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '32px' }}>
            <div>
              <h1 style={S.h1}>Gift City Tracker</h1>
              <p style={{ color: colors.muted, margin: '4px 0 0', fontSize: '14px' }}>
                Admin Dashboard — {activeTab === 'funds' ? 'Fund Management' : 'Lead Capture'}
              </p>
            </div>
            <div style={{ display: 'flex', gap: '12px' }}>
              <button
                onClick={() => setActiveTab('funds')}
                style={activeTab === 'funds' ? S.btnGold : S.btnOutline}
              >
                Funds
              </button>
              <button
                onClick={() => setActiveTab('leads')}
                style={activeTab === 'leads' ? S.btnGold : S.btnOutline}
              >
                Leads
              </button>
              <button onClick={handleLogout} style={{ ...S.btnOutline, marginLeft: '12px' }}>Log Out</button>
            </div>
          </div>

          {/* Stats bar */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px', marginBottom: '24px' }}>
            {[
              { label: 'Total Funds', value: funds.length, color: colors.text },
              { label: 'Auto NAV (AMFI)', value: autoCount, color: colors.green },
              { label: 'Manual Entry Needed', value: manualCount, color: manualCount > 0 ? colors.amber : colors.green },
              { label: 'Open Funds', value: funds.filter(f => f.status === 'OPEN').length, color: colors.text },
            ].map(stat => (
              <div key={stat.label} style={{ ...S.card, margin: 0, textAlign: 'center' }}>
                <div style={{ fontSize: '28px', fontWeight: '700', color: stat.color }}>{stat.value}</div>
                <div style={{ color: colors.muted, fontSize: '12px', marginTop: '4px' }}>{stat.label}</div>
              </div>
            ))}
          </div>

          {activeTab === 'funds' ? (
            <>
              {/* NAV refresh */}
              <div style={S.card}>
                <h2 style={S.h2}>NAV Auto-Refresh</h2>
                <p style={{ color: colors.muted, fontSize: '14px', margin: '0 0 16px' }}>
                  Fetches latest NAVs from AMFI (free, official). Runs automatically at 8 PM IST on weekdays.
                  GIFT City funds not on AMFI will be flagged for manual entry below.
                </p>
                <NavRefreshButton onRefreshed={fetchFunds} />
              </div>

              {/* Add new fund */}
              <div style={S.card}>
                <h2 style={S.h2}>Add New Fund</h2>
                <AddFundForm onAdded={fetchFunds} />
              </div>

              {/* Funds table */}
              <div style={S.card}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                  <h2 style={{ ...S.h2, margin: 0 }}>All Funds {loading ? '(loading...)' : `(${funds.length})`}</h2>
                </div>

                {manualCount > 0 && (
                  <div style={{ backgroundColor: '#3B2A0A', border: '1px solid #78350F', borderRadius: '6px', padding: '12px', marginBottom: '16px', fontSize: '13px', color: colors.amber }}>
                    ⚠ {manualCount} fund{manualCount > 1 ? 's' : ''} need manual NAV entry (not found on AMFI — these are GIFT City-specific ISINs).
                    Click "Enter NAV" on each fund below.
                  </div>
                )}

                {/* Table header */}
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: '2fr 1fr 1fr 1fr 1.5fr',
                  gap: '12px',
                  padding: '8px 0',
                  borderBottom: `1px solid ${colors.border}`,
                  color: colors.muted,
                  fontSize: '11px',
                  textTransform: 'uppercase',
                  letterSpacing: '0.08em',
                }}>
                  <div>Fund</div>
                  <div>Status</div>
                  <div>Current NAV</div>
                  <div>Source</div>
                  <div>Actions</div>
                </div>

                {funds.length === 0 && !loading && (
                  <div style={{ padding: '32px 0', textAlign: 'center', color: colors.muted }}>
                    No funds found. Add your first fund above.
                  </div>
                )}

                {funds.map(fund => (
                  <FundRow key={fund.id} fund={fund} onUpdate={fetchFunds} />
                ))}
              </div>

              {/* Audit Log */}
              <AuditLogSection />
            </>
          ) : (
            <LeadsSection />
          )}

          <p style={{ color: colors.muted, fontSize: '12px', textAlign: 'center' }}>
            Gift City Tracker Admin — Thefynprint.com
          </p>
        </div>
      </div>
    </>
  );
}

// Server-side auth check — redirect to login if not authenticated
export async function getServerSideProps({ req }) {
  const { getAdminSession } = await import('../api/admin/auth');
  const session = getAdminSession(req);

  if (!session) {
    return {
      redirect: { destination: '/admin/login', permanent: false },
    };
  }

  return { props: { initialFunds: [] } };
}
