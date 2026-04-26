import { useState } from 'react'

const TOOLTIPS = {
  NAV: "NAV (Net Asset Value) is the price of one unit of this fund. Think of it like the current share price. When NAV goes up, your investment value goes up.",
  AUM: "AUM (Assets Under Management) is the total money invested in this fund by all investors combined. Larger AUM generally means the fund is more popular and trusted.",
  'Expense Ratio': "Expense Ratio is the annual fee the fund charges you for managing your money. For example, 0.75% means you pay ₹750 per year for every ₹1,00,000 invested. Lower is better.",
  Benchmark: "A Benchmark is the index this fund tries to beat. For example, if a fund's benchmark is the S&P 500, the fund's goal is to give you returns equal to or better than the S&P 500.",
  ISIN: "ISIN (International Securities Identification Number) is a unique 12-character code that identifies this fund globally. You may need it when investing through your bank.",
  NFO: "NFO (New Fund Offer) is when a fund is launched for the first time. Like an IPO for stocks, you can invest at the initial offer price during this window.",
  '1M': "1-month returns show how much this fund gained or lost in the past 30 days. Positive means growth, negative means the fund value went down.",
  '3M': "3-month returns show the fund's performance over the last quarter (90 days).",
  '6M': "6-month returns show the fund's performance over the last half year.",
  '1Y': "1-year returns show the fund's performance over the past 12 months. This is one of the most commonly used measures.",
  SI: "Since Inception returns show the total growth since the fund was launched. It tells you how the fund has performed from day one till now.",
  'Returns': "Returns show how much your investment has grown (or shrunk) over a specific time period. Positive returns (green) mean profit. They are shown as percentages.",
  'Risk': "Risk level indicates how much the fund value can go up or down. Higher risk means bigger potential gains but also bigger potential losses.",
  'Min Investment': "The minimum amount you need to invest in this fund. Most GIFT City funds require at least ₹5 lakh (₹5,00,000).",
}

export default function Tooltip({ term, children }) {
  const [show, setShow] = useState(false)
  const explanation = TOOLTIPS[term]

  if (!explanation) {
    return children || <span>{term}</span>
  }

  return (
    <span
      className="tooltip-trigger"
      onMouseEnter={() => setShow(true)}
      onMouseLeave={() => setShow(false)}
      onFocus={() => setShow(true)}
      onBlur={() => setShow(false)}
      tabIndex={0}
      role="button"
      aria-label={`What does ${term} mean?`}
    >
      {children || <span>{term}</span>}
      <span className="tooltip-icon" aria-hidden="true">?</span>
      <span
        className="tooltip-content"
        role="tooltip"
        style={show ? { opacity: 1, visibility: 'visible' } : {}}
      >
        <span className="tooltip-label">What does this mean?</span>
        {explanation}
      </span>
    </span>
  )
}

export { TOOLTIPS }