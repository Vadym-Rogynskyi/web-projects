# Merchant Margin Lab

A self-contained static calculator for exploring illustrative transaction-level revenue, payment costs, refunds, and contribution margin. Open `index.html` directly in a modern browser; no build step, server, package installation, or network access is needed.

## Files

- `index.html` — accessible page structure, assumptions, outputs, methodology, and limitations.
- `styles.css` — responsive editorial styling.
- `app.js` — local calculations, validation, chart updates, and reset control.

## Example assumptions and result

**All numeric defaults are invented examples, not live data.** With GMV of **$48,000**, an average ticket of **$80**, refund rate **4.5%**, processor rate **2.9%**, fixed processor fee **$0.30 per transaction**, chargeback-loss rate **0.6%**, other variable costs **8%**, and fixed period costs of **$12,500**:

- Transactions = $48,000 ÷ $80 = **600**
- Refunds = $48,000 × 4.5% = **$2,160**
- Processing fees = ($48,000 × 2.9%) + (600 × $0.30) = **$1,572**
- Chargeback loss = $48,000 × 0.6% = **$288**
- Other variable costs = $48,000 × 8% = **$3,840**
- Net contribution before fixed costs = $48,000 − $2,160 − $1,572 − $288 − $3,840 = **$40,140**
- Operating contribution after fixed costs = $40,140 − $12,500 = **$27,640**
- Effective processor take rate = $1,572 ÷ $48,000 = **3.28%** (rounded)
- Contribution margin = $40,140 ÷ $48,000 = **83.63%** (rounded)
- Operating contribution / GMV = $27,640 ÷ $48,000 = **57.58%** (rounded)

These outputs illustrate the arithmetic only; they do not predict a merchant's results.

## Formulas

Rates entered as percentages are divided by 100 in the calculations.

```text
Transactions = GMV / average ticket
Refunds = GMV * refund rate
Processing variable fees = GMV * processor rate + transactions * fixed processor fee
Chargeback loss = GMV * chargeback-loss rate
Other variable costs = GMV * other variable-cost rate
Net contribution before fixed costs = GMV - refunds - processing variable fees
                                      - chargeback loss - other variable costs
Operating contribution after fixed costs = net contribution - fixed period costs
Effective processor take rate = processing variable fees / GMV
Contribution margin = net contribution / GMV
Operating contribution / GMV = operating contribution / GMV
```

The percentage ratios are displayed as percentages. The effective processor take rate includes both the percentage-based processor charge and the per-transaction fee.

## Validation and boundary behavior

- Monetary inputs and percentage inputs must be finite and non-negative. Blank and invalid inputs show field-level errors and make results unavailable rather than producing `NaN` or infinity.
- Refund rate is limited to **0%–100%**. Other rates are not capped at 100%, to allow users to examine high-cost assumptions.
- Average ticket must be greater than zero to estimate transactions. A zero or invalid average ticket makes dependent results unavailable.
- GMV may be zero. Transaction count then evaluates to zero when average ticket is valid; amounts remain calculable, while take rate and margin ratios display an em dash because their GMV denominator is zero.
- If finite inputs cause a calculated amount to overflow the numeric range, results are explicitly marked unavailable until assumptions are reduced.
- Negative contribution is allowed and displayed as-is. No outcome is guaranteed or recommended.

## Assumptions and limitations

This is a simplified one-period model. It treats the average ticket as representative of every transaction; applies the entered refund, processor, chargeback, and other variable-cost rates to GMV; and models a processor's fixed fee per estimated transaction. It does not model taxes, settlement timing, tiered processor pricing, dispute fees, reserve holds, refund-related processor-fee reversals, cost interactions, or intra-period timing. Actual definitions and accounting treatment can vary. Inputs and results are illustrative and are not financial, tax, legal, or payment-processing advice.

The page uses only vanilla HTML, CSS, and JavaScript. Calculations run in the browser; there are no dependencies, remote fonts, images, APIs, external calls, storage, analytics, credentials, or real payment data. All defaults are synthetic, invented examples—not live data.
