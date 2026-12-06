# Project Finance DSCR Lab

A standalone, browser-only educational scenario calculator for illustrative project-finance debt sizing and annual debt-service coverage. The fictional North Estuary Wind Link example is a synthetic case; its values are not market data or a forecast. The interface uses only local HTML, CSS and vanilla JavaScript. There is no build step, package manager, external library, API, or network data dependency.

## Open locally

Open `index.html` directly in a modern browser. The calculator runs client-side; no server or installation is needed. Keep `styles.css` and `app.js` in the same directory as `index.html`. If your browser restricts local file scripts, serve this folder with any basic static file server, then open its local `index.html` URL. No build step is required.

## Included files

- `index.html` — semantic calculator UI, methodology, disclosures, and results containers.
- `styles.css` — responsive slate control-room interface and visualizations.
- `app.js` — input validation, debt-sizing and amortization calculations, chart, schedule, and reset behavior.

## Formulas and conventions

Let `CFADS₁` be entered Year 1 cash flow available for debt service in USD millions per year, `g` the annual CFADS growth assumption, `DSCR*` the target coverage ratio, `r` the annual periodic interest rate as a decimal, and `n` the annual amortization periods.

1. Annual level-payment debt-service capacity: `A = CFADS₁ / DSCR*`.
2. Annuity factor: `F = [1 − (1 + r)^(-n)] / r` for `r > 0`; when `r = 0`, `F = n`.
3. Illustrative debt size: `D = A × F`.
4. Annual scheduled debt service is the level payment `A`. Each year's interest is opening balance times `r`; scheduled principal is payment less interest (the final period pays the remaining balance, subject to numerical precision).
5. Annual CFADS is grown from the prior year: `CFADSₜ = CFADSₜ₋₁ × (1 + g)`.
6. Per-period coverage: `DSCRₜ = CFADSₜ / (scheduled principalₜ + interestₜ)`. Minimum DSCR is the minimum defined annual ratio over the modeled tenor. When debt service is zero, DSCR is undefined and shown as `n/a`, not zero.

The worked-in-page starting assumptions are CFADS 48.00 USD M/year, growth 1.00%/year, target DSCR 1.35×, annual interest 6.25%, tenor 18 annual periods, and construction 2 years. These are illustrative synthetic inputs only. The construction-phase value affects the timeline display only; the debt sizing and amortization schedule begin at commercial operation and do not model construction-period drawdown, interest, or fees. Input ranges are constrained for transparent, stable browser calculations. The DSCR gauge visually saturates at 2.00×; the numeric DSCR output and schedule are not capped.

## Important limitations

CFADS is a modeled cash-flow measure, not accounting profit or net income. Taxes, reserves, fees, and other cash items are excluded unless reflected in the user-entered CFADS assumption. The simplified model assumes annual end-of-period, level debt-service payments, a constant periodic rate, and no sculpting, balloon payment, drawdown schedule, reserve funding, fees, taxes, refinancing, or intra-year cash flows. It does not establish financeability, covenant compliance, a credit view, a forecast, or an appropriate financing structure. No live or verified market values are used. This educational scenario analysis is not financial, investment, tax, legal, credit, or transaction advice, and is not a substitute for diligence or professional advice. No broker/exchange connection or buy/sell recommendation is provided.
