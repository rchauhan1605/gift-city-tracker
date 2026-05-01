// pages/api/revalidate.js
// ============================================================
// On-demand revalidation API.
// Allows the admin panel to trigger a rebuild of specific pages.
// ============================================================

export default async function handler(req, res) {
  const { slug } = req.query;

  if (!slug) {
    return res.status(400).json({ error: 'Slug is required' });
  }

  try {
    // Revalidate the specific fund page
    await res.revalidate(`/fund/${slug}`);
    
    // Also revalidate the homepage since it shows fund summaries
    await res.revalidate('/');
    
    return res.json({ revalidated: true });
  } catch (err) {
    // If there was an error, Next.js will continue
    // to show the last successfully generated page
    return res.status(500).send('Error revalidating');
  }
}
