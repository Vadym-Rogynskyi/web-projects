# Carry Waterfall Lab

A self-contained static calculator for an illustrative, simplified whole-fund (European-style) private-fund distribution waterfall. Open `index.html` directly in a modern browser; there is no build step, server, dependency, external request, or saved data.

## Model and formulas

All contributed capital is assumed to be invested at time zero. All fund distributions are treated as one terminal pool after the stated hold period. Let `C` be contributed capital, `D` total distributions, `h` the annual hurdle as a decimal, `t` years, and `k` GP carry as a decimal:

1. **Return of capital to LP:** `T1 = min(D, C)`.
2. **Accrued preferred return:** `P = C × ((1 + h)^t − 1)`. **Pref paid to LP:** `T2 = min(D − T1, P)`.
3. **GP catch-up target:** `U = P × k / (1 − k)`. **Catch-up paid to GP:** `T3 = min(D − T1 − T2, U)`.
4. **Residual pool:** `R = D − T1 − T2 − T3`. GP receives `k × R`; LP receives `(1 − k) × R`.

LP proceeds are `T1 + T2 + (1 − k) × R`; GP proceeds are `T3 + k × R`. LP net profit is LP proceeds less contributed capital. Gross fund multiple is `D / C`; LP effective multiple is LP proceeds divided by `C`; LP effective IRR is `(LP proceeds / C)^(1/t) − 1`, equivalent to the one-contribution/one-terminal-distribution case only.

### Boundary behavior

- Capital must be positive; distributions may be zero. Hurdle and carry are each constrained from 0% through 100%; hold period must be positive. Values are bounded to avoid overflow.
- If `D` is below capital, distributions stop in tier 1 and LP receives only what was distributed; LP profit can therefore be negative.
- If distributions are exhausted before or during pref, no catch-up or residual is paid. A 0% hurdle produces zero pref; a 0% carry produces no catch-up and assigns all residual to LP.
- At 100% carry, `P × k / (1 − k)` has a zero denominator and is undefined. The model explicitly marks catch-up unavailable and skips it; any proceeds after capital and pref go 100% to GP and 0% to LP in the residual tier. This is a modeling convention to handle the boundary, not a statement about any fund's legal terms.
- Effective multiples and IRR require positive capital and hold period. When LP terminal proceeds are zero, LP IRR is shown as −100%; other valid inputs produce a finite IRR under the capped model ranges.

## Worked example (invented)

Use the page's example inputs: `C = $100,000,000`, `D = $180,000,000`, `h = 8%`, `t = 5 years`, and `k = 20%`.

- Preferred return: `$100m × (1.08^5 − 1) = $46.933m`.
- Return of capital: `$100.000m`; distributions left `$80.000m`.
- Pref paid to LP: `$46.933m`; left `$33.067m`.
- Catch-up target: `$46.933m × 20% / 80% = $11.733m`; catch-up paid `$11.733m`; left `$21.333m`.
- Residual: LP receives 80% = `$17.067m`, GP receives 20% = `$4.267m`.
- Total LP proceeds: `$164.000m`; GP proceeds: `$16.000m`; LP net profit: `$64.000m`.
- Gross fund multiple: `1.80×`; LP effective multiple: `1.64×`; LP effective IRR: `1.64^(1/5) − 1 ≈ 10.4%`.

Displayed values are rounded for readability; calculations use the unrounded values.

## Assumptions and limits

This is a simplified educational illustration, not investment, legal, tax, or financial advice. **All numeric defaults are invented examples, not live data.** The model excludes fees and expenses, interim timing and distributions, multiple contributions, recycling, clawbacks, taxes, investor-specific terms, and all legal-document interpretation. Actual fund terms and outcomes may differ materially. The calculator is local browser-only and does not use or transmit data externally.

## Files

- `index.html` — semantic page structure and example input values.
- `styles.css` — responsive editorial design and accessible focus states.
- `app.js` — vanilla JavaScript validation, waterfall calculation, and live allocation chart.
