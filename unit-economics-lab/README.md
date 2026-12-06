# Unit Economics Lab

A self-contained, static calculator for exploring customer acquisition payback, simplified gross-profit lifetime value, and LTV-to-CAC from four explicit assumptions. Open `index.html` in a modern browser; there is no build step or dependency.

## Worked example (invented)

The page opens with **all numeric defaults as invented examples, not live data**:

- Monthly revenue per customer (ARPA): **$120 USD**
- Gross margin: **80%**
- Monthly customer churn: **4%**
- Fully loaded acquisition cost per customer (CAC): **$480 USD**

Monthly gross profit is `$120 × 0.80 = $96`. CAC payback is `$480 ÷ $96 = 5 months`. Simplified steady-state LTV is `$96 ÷ 0.04 = $2,400`. LTV:CAC is `$2,400 ÷ $480 = 5.0×`.

## Formulas and boundaries

- **Monthly gross profit per customer** = ARPA × (gross margin percent ÷ 100)
- **CAC payback in months** = CAC ÷ monthly gross profit per customer
- **Simplified steady-state LTV** = monthly gross profit per customer ÷ (monthly customer churn percent ÷ 100)
- **LTV:CAC** = simplified LTV ÷ CAC

Percent inputs are entered as percentage points (for example, `4` means 4%); monthly churn is used directly as a monthly decimal rate and is **not annualized**. ARPA, margin, churn, and CAC must be finite, non-negative numbers; margin and churn are limited to 0–100%. Blank, invalid, negative, or out-of-range values prompt an inline error and suppress derived results until corrected.

If monthly gross profit is zero, payback has a zero denominator and is shown as unavailable. If monthly churn is zero, simplified LTV is unavailable. If CAC is zero, LTV:CAC has a zero denominator and is unavailable. These states are never represented as infinity or `NaN`; a zero numerator with a nonzero denominator produces zero. Values are displayed as USD for presentation, and input amounts should use a consistent currency.

## How to read it

The inline SVG chart plots cumulative gross profit over a 12-month display window against the CAC threshold. It updates with the inputs; when payback falls outside that window, the chart states this rather than implying the threshold was reached. The chart is illustrative and does not alter the formulas.

## Limits and privacy

This is an educational, steady-state simplification—not investment, business, or financial advice; not a forecast; and not a cohort-level predictive model. It does not account for discounting, cohort behavior, expansion or contraction, refunds, changing retention, time-varying costs, or other business-specific factors. No cohort-level predictive accuracy is implied, and no financial outcome is guaranteed. Consider the model's assumptions and limitations before using it in any context.

The page uses vanilla HTML, CSS, and JavaScript only. There are no external fonts, images, APIs, network calls, dependencies, storage, analytics, or credentials. Inputs remain in the local page session and are not saved or transmitted. Reset returns to the invented example values.
