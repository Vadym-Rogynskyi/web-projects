# Bank Balance Sheet Lab

A self-contained, static finance website that estimates first-order 12-month net-interest-income sensitivity to a parallel rate shock. Open `index.html` directly in a modern browser. There is no framework, build step, dependency, network request, storage, or external data source.

## Illustrative worked example

**All numeric defaults are invented examples, not live data.** The page opens with these illustrative inputs:

| Input | Example |
|---|---:|
| Average interest-earning assets | $1,000,000,000 |
| Baseline annual net interest income | $32,000,000 |
| Asset repricing share within 12 months | 55% |
| Asset beta | 75% |
| Average interest-bearing liabilities | $850,000,000 |
| Liability repricing share within 12 months | 62% |
| Liability beta | 40% |
| Parallel rate shock | +1.50 percentage points |

Using the model:

- Shock as a decimal: `+1.50 / 100 = 0.015`
- Change in interest income: `$1,000,000,000 × 0.55 × 0.75 × 0.015 = +$6,187,500`
- Change in interest expense: `$850,000,000 × 0.62 × 0.40 × 0.015 = +$3,162,000`
- Change in NII: `+$6,187,500 − $3,162,000 = +$3,025,500`
- Shocked annual NII: `$32,000,000 + $3,025,500 = $35,025,500`
- Shocked NIM: `$35,025,500 / $1,000,000,000 = 3.50255%` (displayed rounded to 3.50%)

## Formulas

Let `A` be average interest-earning assets, `L` average interest-bearing liabilities, `sA` and `sL` the respective shares repricing within 12 months, `bA` and `bL` the respective asset and liability betas, `r` the rate shock in decimal form, and `NII₀` baseline annual NII.

```text
Δ income     = A × sA × bA × r
Δ expense    = L × sL × bL × r
Δ NII        = Δ income − Δ expense
Shocked NII  = NII₀ + Δ NII
Shocked NIM  = Shocked NII ÷ A
```

Shock input is in **percentage points** and is divided by 100 before calculation; for example, −2 pp becomes −0.02. Repricing shares and betas are percentages and each is divided by 100. Expense change is subtracted from income change to obtain Δ NII. A negative shock is handled with the same signed formulas: with non-negative betas and repricing shares, it reduces modeled income and expense, so the liability-cost reduction offsets the income decline.

## Inputs, validation, and boundary behavior

- Average interest-earning assets and interest-bearing liabilities must be finite and from $0 to $1,000,000,000,000 inclusive. Baseline annual NII must be finite and from −$1 trillion to +$1 trillion inclusive; it may be negative.
- Repricing shares and both betas must be finite percentages from 0% through 100% inclusive.
- Parallel rate shock must be a finite value from −20 through +20 percentage points inclusive.
- Empty, non-finite, or out-of-range values show a field-level error and make all calculated outputs and the chart explicitly unavailable rather than displaying `NaN` or `Infinity`. The reset control restores the invented example.
- Zero earning assets are allowed as an input. Other model outputs remain calculable, but NIM is explicitly unavailable because its denominator is zero.
- At zero shock, both modeled changes are zero, shocked NII equals baseline NII, and the chart shows zero contribution bars. Negative and zero NII results are valid outcomes; displayed currency retains its sign.

## Scope and limitations

This is a static 12-month approximation. It treats average balances as static, applies one parallel rate move to balances that reprice within the horizon, uses linear beta pass-through, and does not model compounding or intra-year timing detail. It is **not a full ALM, EVE, deposit-behavior or regulatory stress model**. It omits balance-sheet growth, non-parallel curve shifts, floors and caps, prepayments, new business, taxes, fees, hedges, and second-order effects. Deposit beta behavior can vary by product, market, rate cycle, and time.

The values are illustrative only; results are not guaranteed outcomes, recommendations, or financial, investment, or regulatory advice. The calculator runs in the local browser and uses no live data, external calls, APIs, analytics, credentials, or persistent storage.

## Files

- `index.html` — semantic page, inputs, results, inline SVG chart, model notes, and limitations.
- `styles.css` — responsive editorial layout and accessible focus styling.
- `app.js` — vanilla JavaScript calculation, validation, reset, live announcements, and chart updates.
