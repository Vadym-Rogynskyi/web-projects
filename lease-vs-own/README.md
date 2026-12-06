# Lease vs Own

A self-contained, static present-value comparison for illustrative leasing and ownership cash flows. Open `index.html` directly in a modern browser; there is no build step, package manager, server requirement, or dependency.

## What it does

Enter a purchase price, residual resale value, annual ownership maintenance, annual lease payment, annual lease maintenance, upfront lease fee, annual discount rate, and term (1–15 whole years). The comparison updates as inputs change and shows both present-value costs, their difference, and a zero-centered SVG cost chart. **Every numeric default is an invented example, not live data, a quote, or market information.** Reset example restores those synthetic starting values.

The calculation runs in the local browser only. This page makes no external data, API, font, image, analytics, or network calls, and does not save entered values. It is illustrative, not financial, tax, or legal advice; a lower modeled cost is not a recommendation.

## Formulas

Let `n` be the term in whole years, `r` the annual discount rate expressed as a decimal, and `t` an end-of-year period from 1 through `n`:

- `PV factor(t) = 1 / (1 + r)^t`
- `Lease PV cost = upfront lease fee + Σ[t=1…n] ((annual lease payment + annual lease maintenance) × PV factor(t))`
- `Own PV cost = purchase price + Σ[t=1…n] (annual ownership maintenance × PV factor(t)) − (residual resale value × PV factor(n))`

The purchase price and lease fee are time-zero cash flows and are not discounted. Annual payments and maintenance occur at each year-end. The residual value is treated as proceeds at the end of the final year. The displayed difference is the absolute difference between the two costs; the comparison identifies which modeled cost is lower, or reports a tie when the difference rounds to the same cent.

### Worked example (synthetic defaults)

For a five-year term, 5% annual discount rate, $48,000 purchase price, $18,000 end-of-term residual, $2,000 annual ownership maintenance, $13,200 annual lease payment, $500 annual lease maintenance, and $2,000 upfront lease fee:

- Lease cost: `$2,000 + Σ[(13,200 + 500) / 1.05^t]` for `t = 1…5` = **$61,313.83**.
- Own cost: `$48,000 + Σ[2,000 / 1.05^t] − 18,000 / 1.05^5` for `t = 1…5` = **$42,555.48**.
- Own is lower in this simplified model by **$18,758.35** (displayed to the nearest cent).

## Boundary behavior and validation

- A 0% discount rate uses a factor of 1 for every year, avoiding division or zero-rate edge cases.
- Monetary inputs and the discount rate accept zero and positive finite numbers; negative, blank, or non-finite values are rejected with a field-level message. Term must be a whole number from 1 through 15.
- Residual value is allowed to exceed purchase price. This can produce a negative modeled ownership cost; the chart uses a zero-centered scale so that the sign remains visible rather than silently clamping the result.
- If valid finite inputs nevertheless produce a non-finite calculated cost, the result is marked unavailable instead of showing `NaN` or `Infinity`.
- Currency is presented in USD and rounded for display; calculations use the entered numeric values without rounding intermediate cash flows.

## Limits and exclusions

The model excludes taxes, financing, depreciation, downtime, insurance, transaction costs, and end-of-term conditions. It also assumes level annual cash flows and does not model uncertainty or changing maintenance, payment timing within a year, or resale-value variability. The model does not determine which option is appropriate for a particular person or business.

## Files

- `index.html` — semantic page structure, input form, result panel, inline SVG chart, and methodology.
- `styles.css` — responsive editorial layout and focus-visible styling.
- `app.js` — validation, calculation, result updates, reset, and chart scaling.
- `README.md` — formulas, assumptions, limits, and this worked example.
