export default function ConsultCTA({ variant = 'inline', text = 'Book a Free Call' }) {
  const ctaUrl = "https://thefynprint.com/login?returnUrl=%2Fassistance-flow%2Fglobal-investment";

  if (variant === 'banner') {
    return (
      <div className="rounded-xl border p-8 md:p-12 mb-12" style={{ background: '#122040', borderColor: '#1E3358' }}>
        <div className="max-w-3xl">
          <h2 className="editorial-heading" style={{ fontSize: '32px', marginBottom: '16px' }}>
            Looking for the right GIFT City investment?
          </h2>
          <p className="mb-8" style={{ color: '#8A9BBB', fontSize: '18px' }}>
            Navigating GIFT City funds requires expertise in international regulations and tax implications.
            Our experts can help you shortlist the best funds for your portfolio.
          </p>
          <a href={ctaUrl} className="btn-primary">
            Get Personalised Advice →
          </a>
        </div>
      </div>
    );
  }

  if (variant === 'header') {
    return (
      <a href={ctaUrl} className="btn-primary" style={{ height: '40px', padding: '0 24px' }}>
        Get Expert Advice →
      </a>
    );
  }

  // Default Inline variant (used in detail pages and cards)
  return (
    <div className="mt-8 pt-8 border-t" style={{ borderColor: 'var(--border-color)' }}>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h3 className="font-semibold mb-1" style={{ color: '#F0EDE6', fontSize: '20px' }}>
            Talk to a GIFT City Expert — Free
          </h3>
          <p style={{ color: '#8A9BBB', fontSize: '16px' }}>
            Get a tailored investment strategy from our wealth managers.
          </p>
        </div>
        <a href={ctaUrl} className="btn-primary">
          {text}
        </a>
      </div>
    </div>
  );
}
