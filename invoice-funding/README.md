# Invoice Funding Desk

A self-contained, static browser calculator for comparing an illustrative invoice-factoring fee with estimated credit-line interest over the same period. Built with vanilla HTML, CSS, and JavaScript; no dependencies or build step.

## Run it

Open `index.html` in a modern browser. All computation happens locally in the page. The calculator makes no network requests and uses no external data, APIs, remote fonts, images, storage, analytics, or credentials. It does not save entered values; refreshing returns to the example defaults.

## Model and formulas

Inputs are invoice face value, advance rate, discount fee rate as a percentage of face value, additional fixed fee, days outstanding, and alternative line APR.

- **Advance** = invoice face value × advance rate
- **Factoring fee** = invoice face value × discount rate + fixed fee
- **Net funded cash** = advance − factoring fee
- **Withheld reserve** = invoice face value − advance; the model assumes the full reserve is remitted at collection with no additional deductions
- **Factoring total economic fee** = factoring fee
- **Simple annualized factor cost** = factoring fee ÷ net funded cash × 365 ÷ days outstanding
- **Credit-line interest over the same period** = advance × APR × days outstanding ÷ 365
- **Cost difference** = factoring fee − estimated credit-line interest; the display describes which estimate is larger, or reports equal costs

The line estimate applies APR to the **gross advance** (not net funded cash). APR is converted from percent to decimal for the calculation. The 365-day denominator assumes simple, non-compounding interest. The factor ratio is a simple annualization—not an APR, effective yield, or quoted financing rate. The two displayed dollar estimates include only modeled fees/interest and do not imply equivalent products or terms.

## Worked example (invented values)

The opening values are all synthetic: face value **$50,000**, advance rate **85%**, discount rate **3% of face**, fixed fee **$250**, duration **45 days**, and assumed line APR **12%**.

1. Advance = $50,000 × 0.85 = **$42,500**.
2. Factoring fee = $50,000 × 0.03 + $250 = **$1,750**.
3. Net funded cash = $42,500 − $1,750 = **$40,750**; withheld reserve = $50,000 − $42,500 = **$7,500**.
4. Simple annualized factor cost = ($1,750 ÷ $40,750) × (365 ÷ 45) × 100 = **34.83%** (rounded).
5. Credit-line interest = $42,500 × 0.12 × 45 ÷ 365 = **$628.77** (rounded).
6. Difference = $1,750 − $628.77 = **$1,121.23**, with the modeled factoring fee higher in this example.

The rounding in displayed results is to two decimal places. Calculations use the full JavaScript floating-point values before formatting.

## Validation and boundary behavior

- Invoice face value must be finite and greater than zero (maximum $1 trillion); fixed fee must be finite and nonnegative (maximum $1 trillion).
- Advance and discount rates must each be finite and between 0% and 100%, inclusive. APR must be finite and between 0% and 1,000%, inclusive.
- Days outstanding must be a whole number from 1 through 3,650, inclusive. The positive lower bound prevents division by zero in annualization.
- Empty, non-finite, out-of-range, or fractional-day input displays an inline field error and suppresses dependent estimates with an explicit unavailable status; it never displays `NaN` or `Infinity`.
- If net funded cash is zero or negative (including a fee equal to or greater than the advance), the factoring fee and reserve can still be shown, but net funded cash, simple annualized factor cost, and the overall cost difference are unavailable. The credit-line interest estimate remains available if all inputs are valid.
- A zero APR produces zero line interest. If both modeled costs are zero, both chart bars are zero. Bars otherwise scale against the larger available modeled dollar cost.

## Assumptions and limits

This is an educational arithmetic illustration, not a financing offer, recommendation, underwriting result, or prediction. It does not model eligibility, provider-specific terms, taxes, payment timing, compounding, late charges, servicing fees, collection risk, customer behavior, legal obligations, or the value and availability of capital. A factoring reserve may be subject to deductions in an actual agreement; this model assumes the stated reserve is returned in full. APR and fee inputs are hypothetical and do not represent a market quote.

**All numeric defaults are invented examples, not live data.** All numbers are editable. Results are estimates only and are not financial, legal, or tax advice.
