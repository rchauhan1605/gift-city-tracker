export default function ConsultCTA({ variant = 'inline', text = 'Book a Free Call' }) {
  const ctaUrl = "https://thefynprint.com/login?returnUrl=%2Fassistance-flow%2Fglobal-investment";

  if (variant === 'banner') {
    return (
      <div className="rounded-xl border p-8 md:p-12 mb-12" style={{ background: '#122040', borderColor: '#1E3358' }}>
        <div className="max-w-3xl">
          <h2 className="editorial-heading" style={{ fontSize: '32px', marginBottom: '16px' }}>
            Optimize Your Global Outbound Allocation
          </h2>
          <p className="mb-8" style={{ color: '#8A9BBB', fontSize: '18px', lineHeight: 1.65 }}>
            Navigating IFSCA-regulated funds requires a sophisticated understanding of cross-border taxation, LRS cap boundaries, and geographic diversification. Request a consultation with our private wealth specialists to design a tax-optimized structure tailored to your investment objectives.
          </p>
          <a href={ctaUrl} className="btn-primary">
            Schedule Private Consultation →
          </a>
        </div>
      </div>
    );
  }

  if (variant === 'header') {
    return (
      <a href={ctaUrl} className="btn-primary" style={{ height: '40px', padding: '0 24px' }}>
        Request Consultation →
      </a>
    );
  }

  // Default Inline variant (used in detail pages and cards)
  return (
    <div className="mt-8 pt-8 border-t" style={{ borderColor: 'var(--border-color)' }}>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h3 className="font-semibold mb-1" style={{ color: '#F0EDE6', fontSize: '20px' }}>
            Consult a Outbound Investment Specialist
          </h3>
          <p style={{ color: '#8A9BBB', fontSize: '16px' }}>
            Access professional guidance on tax compliance, currency hedge structuring, and asset allocation under the $250k LRS framework.
          </p>
        </div>
        <a href={ctaUrl} className="btn-primary">
          {text === 'Book a Free Call' ? 'Request Consultation' : text}
        </a>
      </div>
    </div>
  );
}
