# Comps Board

Comps Board is a browser-only trading-comparables workpaper. It uses plain HTML, CSS, and vanilla JavaScript; it has no build step, dependencies, external packages, APIs, or live market data.

## Run locally

Open `index.html` in a modern browser. The analysis runs locally in that browser; there is no server or installation step. Keep `styles.css` and `app.js` beside `index.html`.

## Using the workpaper

- Edit the target company's name, revenue, EBITDA, net income, cash, and debt to update the three selected-peer implied equity-value ranges.
- Edit peer names, fictional tickers, and financial assumptions directly in the grid. Select peers for valuation ranges with the checkbox. Peer medians use all valid peers, whether selected or not.
- Sort the peer board from its column headings; add or remove peers; use **Reset to example** to restore the original synthetic assumptions.
- The EV / EBITDA dot plot displays only peers with positive enterprise value and positive EBITDA. Cobalt indicates selected peers; the coral rule indicates the valid-peer median.

## Formulas and calculation policy

All financial inputs and equity-value outputs are USD millions; multiples are ratios.

- **Enterprise value:** `EV = market capitalization + debt − cash`.
- **EV / Revenue:** `EV ÷ revenue`.
- **EV / EBITDA:** `EV ÷ EBITDA`.
- **P / E:** `market capitalization ÷ net income`.
- **Peer median:** the median of valid, finite peer multiples; for an even number of observations, the arithmetic mean of the two middle multiples.
- **EV-multiple implied equity value:** selected-peer multiple × target revenue or EBITDA = implied EV; implied equity value = implied EV − target debt + target cash.
- **P/E implied equity value:** selected-peer P/E × target net income. P/E is already an equity-value multiple, so no additional cash/debt adjustment is made.
- **Selected-peer range:** minimum to maximum eligible selected-peer multiple times the applicable target denominator. The minimum and maximum are calculated separately for each multiple.

A valid multiple requires complete, finite, nonnegative base peer inputs; EV must be positive for EV multiples, and the matched revenue or EBITDA denominator must be positive. P/E requires positive market capitalization and positive net income. Zero and negative revenue, EBITDA, or earnings are never used as denominators: the table shows **NM** and a reason (for example, `EBITDA < 0` or `Earnings = 0`). Invalid or blank inputs and nonpositive EV are also disclosed. Blank/invalid target inputs or nonpositive target denominators suppress the affected implied range rather than producing a misleading number. A range may be negative after net debt adjustment; that is shown as a mathematical scenario, not silently floored to zero.

## Sample-data and advice notice

Every sample company, ticker, and figure is fictional and is an illustrative synthetic assumption. Nothing on this page is live or verified market data. Peer selection, accounting definitions, capital structures, timing, growth, leases, minority interests, dilution, and nonrecurring items can make comparisons misleading or materially change results. The outputs are simple scenarios, not forecasts or certainty claims. This educational scenario-analysis tool is not financial, investment, tax, legal, credit, or transaction advice. It does not integrate with a broker or exchange and does not make buy/sell recommendations.
