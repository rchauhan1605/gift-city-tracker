// pages/api/notifications/send.js
import { getAdminClient } from '../../../lib/supabase';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const { type, fund_id, fund_name, title, message } = req.body;
  if (!type || !title || !message) return res.status(400).json({ error: 'Missing required fields' });

  const supabase = getAdminClient();

  try {
    let targetLeads = [];

    if (fund_id) {
      // Find users with this fund in wishlist
      const { data: leads } = await supabase
        .from('wishlist')
        .select('lead_id, leads(email, name, display_name)')
        .eq('fund_id', fund_id);
      
      targetLeads = (leads || []).map(l => ({
        id: l.lead_id,
        email: l.leads.email,
        name: l.leads.display_name || l.leads.name
      }));
    } else {
      // Broadcast to all verified users
      const { data: leads } = await supabase
        .from('leads')
        .select('id, email, name, display_name')
        .eq('verified', true);
      
      targetLeads = (leads || []).map(l => ({
        id: l.id,
        email: l.email,
        name: l.display_name || l.name
      }));
    }

    if (targetLeads.length === 0) {
      return res.status(200).json({ success: true, sent_to: 0 });
    }

    // 1. Insert notifications in DB
    const notifications = targetLeads.map(lead => ({
      lead_id: lead.id,
      fund_id,
      fund_name,
      type,
      title,
      message,
      created_at: new Date().toISOString()
    }));

    const { error: notifyError } = await supabase
      .from('notifications')
      .insert(notifications);

    if (notifyError) throw notifyError;

    // 2. Send emails via Resend
    const apiKey = process.env.RESEND_API_KEY;
    if (apiKey) {
      const fromEmail = process.env.RESEND_FROM_EMAIL || 'onboarding@resend.dev';
      const fromName  = process.env.RESEND_FROM_NAME  || 'GIFT City Fund Tracker';

      // Send to each lead
      for (const lead of targetLeads) {
        await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: { 'Authorization': `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({
            from: `${fromName} <${fromEmail}>`,
            to: [lead.email],
            subject: title,
            html: buildNotificationEmail(lead.name || 'Investor', title, message, fund_name),
          }),
        });
      }
    }

    return res.status(200).json({ success: true, sent_to: targetLeads.length });
  } catch (err) {
    console.error('Notification Send Error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

function buildNotificationEmail(name, title, message, fund_name) {
  return `
    <div style="font-family: sans-serif; background: #060E1F; color: #F0EDE6; padding: 40px; border-radius: 12px;">
      <h1 style="color: #C5A059; margin: 0 0 10px;">${title}</h1>
      <p style="color: #8A9BBB; font-size: 16px; margin: 0 0 20px;">Hi ${name.split(' ')[0]},</p>
      <div style="background: #0F1E35; border: 1px solid #1A2D4A; padding: 30px; border-radius: 8px;">
        <p style="color: #F0EDE6; font-size: 18px; margin: 0 0 10px;">${fund_name ? `Update on ${fund_name}:` : ''}</p>
        <p style="color: #8A9BBB; font-size: 16px; margin: 0;">${message}</p>
      </div>
      <p style="color: #52617A; font-size: 12px; margin-top: 20px;">
        You are receiving this because you follow ${fund_name || 'GIFT City funds'}. 
        <a href="https://gift-city-tracker.vercel.app" style="color: #C5A059;">View Tracker</a>
      </p>
    </div>
  `;
}
