// pages/api/admin/funds.js
// ============================================================
// Full CRUD for funds. Requires admin session cookie.
// Also handles manual NAV entry for GIFT City funds not on AMFI.
// ============================================================

import { getAdminClient } from '../../../lib/supabase';
import { getAdminSession } from './auth';

function requireAdmin(req, res) {
  const session = getAdminSession(req);
  if (!session) {
    res.status(401).json({ error: 'Unauthorized — please log in at /admin' });
    return false;
  }
  return true;
}

export default async function handler(req, res) {
  if (!requireAdmin(req, res)) return;

  const supabase = getAdminClient();

  // ── GET: List all funds (including inactive) ──────────────
  if (req.method === 'GET') {
    const { data, error } = await supabase
      .from('funds')
      .select(`
        *,
        nav_history(nav_date, nav_value, source)
      `)
      .order('name');

    if (error) return res.status(500).json({ error: error.message });
    return res.status(200).json({ funds: data });
  }

  // ── POST: Add a new fund ───────────────────────────────────
  if (req.method === 'POST') {
    const {
      slug, name, amc, isin, status, type, currency,
      min_investment, current_nav, nav_date, nav_source,
      return_1y, return_3y, return_since_inception, inception_date,
      aum_usd, benchmark, fund_manager, description, highlights,
      risk_level, nfo_opens, nfo_closes,
    } = req.body;

    if (!slug || !name || !amc) {
      return res.status(400).json({ error: 'slug, name, and amc are required' });
    }

    // Validate slug format (URL-safe)
    if (!/^[a-z0-9-]+$/.test(slug)) {
      return res.status(400).json({ error: 'slug must be lowercase letters, numbers, and hyphens only' });
    }

    const { data, error } = await supabase
      .from('funds')
      .insert({
        slug, name, amc, isin, status, type, currency,
        min_investment: min_investment || 500000,
        current_nav: current_nav || null,
        nav_date: nav_date || null,
        nav_source: nav_source || 'manual',
        return_1y: return_1y || null,
        return_3y: return_3y || null,
        return_since_inception: return_since_inception || null,
        inception_date: inception_date || null,
        aum_usd: aum_usd || null,
        benchmark: benchmark || null,
        fund_manager: fund_manager || null,
        description: description || null,
        highlights: highlights || [],
        risk_level: risk_level || 'Moderate',
        nfo_opens: nfo_opens || null,
        nfo_closes: nfo_closes || null,
      })
      .select()
      .single();

    if (error) {
      if (error.code === '23505') {
        return res.status(409).json({ error: `A fund with slug "${slug}" or ISIN "${isin}" already exists` });
      }
      return res.status(500).json({ error: error.message });
    }

    // Audit log
    await supabase.from('fund_updates').insert({
      fund_id: data.id,
      update_type: 'fund_added',
      old_value: null,
      new_value: { name: data.name, slug: data.slug },
      updated_by: 'admin'
    });

    return res.status(201).json({ fund: data });
  }

  // ── PUT: Edit an existing fund ─────────────────────────────
  if (req.method === 'PUT') {
    const { id, ...updates } = req.body;

    if (!id) return res.status(400).json({ error: 'Fund id is required' });

    // Get current state for audit log
    const { data: current } = await supabase
      .from('funds')
      .select('*')
      .eq('id', id)
      .single();

    if (!current) return res.status(404).json({ error: 'Fund not found' });

    // Remove read-only fields from updates
    delete updates.id;
    delete updates.created_at;

    // Filter out fields that are NOT in the database schema to prevent errors
    const validColumns = [
      'slug', 'name', 'amc', 'isin', 'scheme_code', 'status', 'type', 'currency',
      'min_investment', 'current_nav', 'nav_date', 'nav_source', 'return_1y', 
      'return_3y', 'return_since_inception', 'inception_date', 'aum_usd', 
      'benchmark', 'fund_manager', 'description', 'highlights', 'risk_level', 
      'nfo_opens', 'nfo_closes', 'is_active', 'subtype'
    ];
    
    const filteredUpdates = {};
    for (const key of validColumns) {
      if (key in updates) {
        let val = updates[key];
        // Normalize empty numeric fields to null
        if (['current_nav', 'aum_usd', 'min_investment', 'return_1y', 'return_3y', 'return_since_inception'].includes(key)) {
          if (val === '' || val === undefined) val = null;
        }
        filteredUpdates[key] = val;
      }
    }

    const { data, error } = await supabase
      .from('funds')
      .update(filteredUpdates)
      .eq('id', id)
      .select()
      .single();

    if (error) return res.status(500).json({ error: error.message });

    // Audit log - detect changed fields
    const changedFields = [];
    for (const key in updates) {
      if (JSON.stringify(current[key]) !== JSON.stringify(data[key])) {
        changedFields.push(key);
        await supabase.from('fund_updates').insert({
          fund_id: id,
          update_type: 'fund_edited',
          old_value: { [key]: current[key] },
          new_value: { [key]: data[key] },
          notes: `Changed ${key}`,
          updated_by: 'admin'
        });
      }
    }

    if (changedFields.length === 0) {
      // Fallback if something was updated but not detected by simple comparison
      await supabase.from('fund_updates').insert({
        fund_id: id,
        update_type: 'fund_edited',
        old_value: { info: 'Multiple fields' },
        new_value: { info: 'Updated' },
        updated_by: 'admin'
      });
    }

    return res.status(200).json({ fund: data });
  }

  // ── PATCH: Manual NAV entry for a specific fund ────────────
  // Use this for GIFT City funds not found on AMFI/mfapi
  if (req.method === 'PATCH') {
    const { id, nav, nav_date, notes } = req.body;

    if (!id || !nav) return res.status(400).json({ error: 'id and nav are required' });

    // Get old value for audit
    const { data: current } = await supabase.from('funds').select('current_nav, name').eq('id', id).single();

    const today = nav_date || new Date().toISOString().split('T')[0];

    // Update current NAV on fund
    const { data, error } = await supabase
      .from('funds')
      .update({ current_nav: parseFloat(nav), nav_date: today, nav_source: 'manual' })
      .eq('id', id)
      .select()
      .single();

    if (error) return res.status(500).json({ error: error.message });

    // Save to nav_history
    await supabase.from('nav_history').upsert(
      { fund_id: id, nav_date: today, nav_value: parseFloat(nav), source: 'manual' },
      { onConflict: 'fund_id,nav_date' }
    );

    // Audit log
    await supabase.from('fund_updates').insert({
      fund_id: id,
      update_type: 'nav_manual',
      old_value: { nav: current?.current_nav || null },
      new_value: { nav: parseFloat(nav), date: today },
      updated_by: 'admin'
    });

    return res.status(200).json({ fund: data });
  }

  // ── DELETE: Soft delete (deactivate) a fund ────────────────
  if (req.method === 'DELETE') {
    const { id } = req.body;

    if (!id) return res.status(400).json({ error: 'Fund id is required' });

    const { error } = await supabase
      .from('funds')
      .update({ is_active: false })
      .eq('id', id);

    if (error) return res.status(500).json({ error: error.message });

    return res.status(200).json({ message: 'Fund deactivated successfully' });
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
