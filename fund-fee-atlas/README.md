# Fund Fee Atlas

Fund Fee Atlas is a browser-only educational scenario calculator for comparing the hypothetical annual expense and trading-cost drag of three user-editable fund profiles. It uses plain HTML, CSS, and vanilla JavaScript. It has no build step, packages, external fonts, CDN, API, live market data, broker connection, or fund database.

## Run locally

Open `index.html` directly in a modern browser. The calculator runs entirely on the page; no local server or network connection is needed. To inspect or change the source, edit `index.html`, `styles.css`, and `app.js` in this folder.

## How to use

Edit the starting portfolio value, assumed annual gross return, cost per traded dollar, and whole-year horizon. Then edit each scenario’s label, annual expense ratio, and annual gross turnover. The waterfall, annual cost estimates, ending values, multi-horizon chart, and checkpoint table recalculate immediately. Use **Reset example** to restore the fictional starting assumptions.

All values initially shown are synthetic illustrative inputs. Scenario labels are invented descriptions, not fund names. No expense ratio or turnover shown is asserted to describe a real product.

## Formulas and model conventions

- **Annual expense cost:** `average assets × expense ratio`. The expense ratio is entered as a percent and converted to a decimal.
- **Estimated annual trading drag:** `average assets × gross turnover × cost per traded dollar`. The trading-cost assumption is entered in basis points per traded dollar (`1 basis point = 0.0001`). Gross turnover means purchases plus sales divided by average assets; the model applies the entered rate to gross traded dollars directly, without halving it.
- **First-year waterfall and card estimates:** starting assets serve as the average-assets proxy. The chart shows expense cost, estimated trading drag, and their sum in illustrative dollars per year.
- **Compounded ending value:** each year the gross baseline grows by the assumed gross return. For a cost-adjusted scenario, first grow that scenario’s beginning value by the gross return, approximate average assets as the midpoint of beginning and gross-grown values, and subtract expense and trading charges estimated against that scenario-specific midpoint. Repeat for each whole year. The gross comparator compounds the same return with zero modeled costs.
- **Cost gap at a checkpoint:** gross-before-cost ending value minus the cost-adjusted ending value. It is a hypothetical difference, not a forecast, realized loss, or direct ranking between two cost-adjusted scenarios.

## Assumptions and limitations

The sample global assumptions are $100,000 starting assets, 6% annual gross return, 5 basis points per gross traded dollar, and 20 years. The three example profiles use fictional expense ratios of 0.20%, 0.08%, and 0.65% and gross turnovers of 35%, 15%, and 80%. These are not real fund metrics or market observations.

The model assumes a constant return, expense ratio, turnover, and trading cost; estimates costs with a yearly gross-growth midpoint proxy rather than actual daily average balances; assumes costs are paid out of assets; and ignores contributions, withdrawals, taxes, cash, tracking difference, varying spreads, commissions, market impact, changing holdings, and intra-year timing. The yearly cost estimate on the profile cards uses starting assets for year one, whereas the ending-value recurrence uses the relevant scenario’s current beginning and gross-grown values. If estimated costs would exhaust assets in a year, that scenario’s ending value is marked unavailable from that point; the page does not continue with negative wealth. Inputs are bounded to keep calculations finite and understandable. Currency values are illustrative USD, rounded for display.

This page is educational scenario analysis only—not financial, investment, tax, legal, credit, or transaction advice. It does not make recommendations, predict future results, provide verified market values, or claim regulatory compliance. Assumptions and outcomes are not guarantees.
