# Covenant Compass

A self-contained static finance calculator for an illustrative estimate of incremental debt capacity under user-defined maximum net leverage and minimum EBITDA-to-interest coverage tests.

## Run it

Open `index.html` directly in a modern browser. No framework, build step, server, package installation, external data, remote font, API, or network connection is required. All calculations run locally in the page; inputs are not stored or transmitted.

## Inputs and model

All monetary inputs are denominated in USD millions. The page takes EBITDA, total debt, unrestricted cash, annual cash interest expense, maximum net leverage, minimum interest coverage, and the incremental annual cash interest rate. A positive EBITDA is required. Debt, unrestricted cash, and interest must be nonnegative; cash cannot exceed total debt. The two covenant multiples and incremental rate must be greater than zero. The rate input is a percentage (for example, `8` means 8%, or `0.08` in the calculation).

The model applies these formulas:

- **Net debt** = `max(total debt − unrestricted cash, 0)`
- **Current net leverage** = `net debt ÷ EBITDA`
- **Current interest coverage** = `EBITDA ÷ annual cash interest expense`; when interest is zero, coverage is shown as **undefined** rather than infinity. The interest-cap headroom calculation remains available at zero current interest.
- **Leverage headroom** = `max(0, maximum net leverage × EBITDA − net debt)`
- **Interest-cap headroom** = `max(0, (EBITDA ÷ minimum interest coverage − current annual cash interest) ÷ incremental rate as a decimal)`
- **Illustrative incremental debt capacity** = `min(leverage headroom, interest-cap headroom)`

### Worked example (invented figures)

With EBITDA of **$20.0m**, debt of **$80.0m**, unrestricted cash of **$10.0m**, annual cash interest of **$5.0m**, maximum net leverage of **4.5×**, minimum interest coverage of **3.0×**, and an incremental rate of **8%**:

1. Net debt = `max(80 − 10, 0)` = **$70.0m**; current net leverage = `70 ÷ 20` = **3.50×**.
2. Leverage headroom = `max(0, 4.5 × 20 − 70)` = **$20.0m**.
3. Current interest coverage = `20 ÷ 5` = **4.00×**. Interest-cap headroom = `max(0, (20 ÷ 3 − 5) ÷ 0.08)` = **about $20.8m**.
4. Illustrative incremental debt capacity = `min(20.0, 20.8)` = **$20.0m**, limited by net leverage headroom.

All numeric defaults in the interface and this worked example are invented examples, not live data.

## Boundary behavior and unavailable states

The `max(…, 0)` in net debt prevents negative net debt; the user-entered cash must still be no greater than debt. Both headroom formulas floor negative remaining capacity at zero, including when the current position is already beyond the corresponding entered limit. Zero debt and zero cash are allowed. Zero interest is allowed and makes current coverage undefined. EBITDA, each covenant multiple, and the incremental rate must be strictly positive; zero or negative values, non-finite or missing numbers, and cash greater than debt trigger an explicit unavailable result with validation feedback instead of a numeric output. Results outside JavaScript’s finite numeric range are also marked unavailable. The rate must be positive because the interest-cap formula divides by it.

## Scope and limitations

This is a simplified illustration, not a borrowing-availability determination, covenant certificate, or recommendation. It excludes cash sweeps, EBITDA add-backs, baskets, pro forma synergies, fees, and document-specific definitions. Actual covenant terms and governing documents control. Inputs are not saved to browser storage and the site makes no external calls. This is not financial, legal, or investment advice and does not guarantee any outcome.

## Files

- `index.html` — semantic interface and inline accessible SVG chart
- `styles.css` — responsive editorial styling
- `app.js` — validation and calculations in vanilla JavaScript
