# ARR Bridge Studio

A self-contained, static calculator for reconciling annual recurring revenue (ARR) movements and examining net and gross revenue retention. Open `index.html` in a browser; no build step, server, dependency, network connection, or account is required.

## Worked illustrative example

**All numeric defaults are invented examples, not live data.** The initial values use one illustrative period and USD:

| Movement | Amount |
| --- | ---: |
| Opening ARR | $1,200,000 |
| New ARR | $240,000 |
| Expansion ARR | $120,000 |
| Contraction ARR | $45,000 |
| Churned ARR | $60,000 |

Closing ARR is `$1,200,000 + $240,000 + $120,000 − $45,000 − $60,000 = $1,455,000`.

NRR is `($1,200,000 + $120,000 − $45,000 − $60,000) / $1,200,000 = 101.25%` (shown rounded to 101.3%). GRR is `($1,200,000 − $45,000 − $60,000) / $1,200,000 = 91.25%` (shown rounded to 91.3%). The opening customer base grows by expansion net of its losses; new ARR is excluded from both retention calculations.

## Formulas

- **Closing ARR** = opening ARR + new ARR + expansion ARR − contraction ARR − churned ARR.
- **Net revenue retention (NRR)** = (opening ARR + expansion ARR − contraction ARR − churned ARR) ÷ opening ARR.
- **Gross revenue retention (GRR)** = (opening ARR − contraction ARR − churned ARR) ÷ opening ARR.

Contraction and churn are entered as non-negative magnitudes and subtracted in the formulas. All amounts must use the same currency and measurement period. Percentages are displayed to at most one decimal place; calculations use the entered values without rounding first.

## Validation and boundary behavior

- Each input accepts a non-negative amount with up to two decimal places, without grouping commas. Empty, negative, non-numeric, over-precision, and over-$1-trillion individual inputs are rejected with a field-level message.
- While any input is invalid, the result, retention metrics, reconciliation, and chart show explicit unavailable states instead of stale values, `NaN`, or `Infinity`.
- If opening ARR is zero, closing ARR is still calculated normally. NRR and GRR are undefined and display `N/A`; the page explains that division by zero was not performed.
- Closing ARR is displayed as calculated, even if negative. The model does not clamp a negative result to zero; it can indicate that the example inputs need review.
- Reset restores the invented example values.

## Scope and limits

This is an illustrative educational model, not a forecast, recommendation, or financial advice. ARR conventions differ; the calculator does not decide recognition rules, validate customer records or contracts, account for period timing, foreign exchange, credits, acquisitions, accounting policy, or data quality. Users are responsible for choosing consistently defined values and periods.

The page uses only vanilla HTML, CSS, JavaScript, and an inline SVG chart. It makes no external requests and does not use storage, analytics, remote fonts, images, APIs, or credentials. Values are held in the current page session only.
