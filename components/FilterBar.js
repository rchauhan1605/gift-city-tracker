export default function FilterBar({ filters, onChange, counts }) {
  const statusOptions = [
    { value: 'all', label: 'All Funds', count: counts.all },
    { value: 'open', label: '✓ Open', count: counts.open },
    { value: 'nfo', label: '✦ NFO', count: counts.nfo },
    { value: 'closed', label: '✕ Closed', count: counts.closed },
  ]

  const typeOptions = ['All Types', 'Equity', 'Multi-Asset', 'Real Estate', 'Debt']
  const riskOptions = ['All Risk Levels', 'Low', 'Moderate', 'Moderate-High', 'High', 'Very High']
  const amcOptions = ['All AMCs', 'DSP Mutual Fund', 'PPFAS Mutual Fund', 'Baroda BNP Paribas MF', 'Mirae Asset MF', 'Edelweiss MF', 'HDFC Mutual Fund', 'Kotak Mutual Fund']
  const sortOptions = [
    { value: 'default', label: 'Default Order' },
    { value: '1Y_high', label: '1Y Returns (High to Low)' },
    { value: '1Y_low', label: '1Y Returns (Low to High)' },
    { value: 'nav_high', label: 'NAV (High to Low)' },
    { value: 'aum_high', label: 'AUM (High to Low)' },
  ]

  return (
    <div className="rounded-xl p-6 mb-8 border" style={{ background: '#122040', borderColor: '#1E3358' }}>

      {/* Status filter — pill buttons */}
      <div className="mb-5">
        <label className="block mb-2 font-medium" style={{ color: '#8A9BBB', fontSize: '13px', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Status</label>
        <div className="flex gap-2 flex-wrap">
          {statusOptions.map(opt => (
            <button
              key={opt.value}
              onClick={() => onChange({ ...filters, status: opt.value })}
              className={`filter-btn ${filters.status === opt.value ? 'active' : ''}`}
            >
              {opt.label} <span style={{ opacity: 0.6 }}>({opt.count})</span>
            </button>
          ))}
        </div>
      </div>

      {/* Dropdowns row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Type filter */}
        <div>
          <label className="block mb-2 font-medium" style={{ color: '#8A9BBB', fontSize: '13px', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Fund Type</label>
          <select
            value={filters.type}
            onChange={e => onChange({ ...filters, type: e.target.value })}
            className="filter-select w-full"
          >
            {typeOptions.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>

        {/* Risk filter */}
        <div>
          <label className="block mb-2 font-medium" style={{ color: '#8A9BBB', fontSize: '13px', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Risk Level</label>
          <select
            value={filters.risk || 'All Risk Levels'}
            onChange={e => onChange({ ...filters, risk: e.target.value })}
            className="filter-select w-full"
          >
            {riskOptions.map(r => <option key={r} value={r}>{r}</option>)}
          </select>
        </div>

        {/* AMC filter */}
        <div>
          <label className="block mb-2 font-medium" style={{ color: '#8A9BBB', fontSize: '13px', textTransform: 'uppercase', letterSpacing: '0.06em' }}>AMC</label>
          <select
            value={filters.amc || 'All AMCs'}
            onChange={e => onChange({ ...filters, amc: e.target.value })}
            className="filter-select w-full"
          >
            {amcOptions.map(a => <option key={a} value={a}>{a}</option>)}
          </select>
        </div>

        {/* Sort */}
        <div>
          <label className="block mb-2 font-medium" style={{ color: '#8A9BBB', fontSize: '13px', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Sort By</label>
          <select
            value={filters.sort}
            onChange={e => onChange({ ...filters, sort: e.target.value })}
            className="filter-select w-full"
          >
            {sortOptions.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
        </div>
      </div>

      {/* Search */}
      <div className="mt-4">
        <label className="block mb-2 font-medium" style={{ color: '#8A9BBB', fontSize: '13px', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Search</label>
        <input
          type="text"
          placeholder="Search by fund name, AMC, or category..."
          value={filters.search}
          onChange={e => onChange({ ...filters, search: e.target.value })}
          className="filter-input"
        />
      </div>
    </div>
  )
}