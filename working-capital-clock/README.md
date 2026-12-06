# Working Capital Clock

A browser-only cash-conversion-cycle and operational working-capital scenario simulator. It uses plain HTML, CSS, and vanilla JavaScript; there is no build step, dependency, server requirement, API, or live data connection.

## Run locally

Open `index.html` in a modern web browser. Alternatively, from this folder run `python3 -m http.server 8000` and visit `http://localhost:8000`. The local server is optional and only serves the static files.

## Formulas

- **DSO (days sales outstanding)** = accounts receivable ÷ annual revenue × days per year.
- **DIO (days inventory outstanding)** = inventory ÷ annual cost of goods sold (COGS) × days per year.
- **DPO (days payable outstanding)** = accounts payable ÷ annual COGS × days per year.
- **CCC (cash conversion cycle)** = DSO + DIO − DPO.
- **Net operating working capital (NOWC)** = accounts receivable + inventory − accounts payable.
- **Implied target receivables** = target DSO × annual revenue ÷ days per year.
- **Implied target inventory** = target DIO × annual COGS ÷ days per year.
- **Implied target payables** = target DPO × annual COGS ÷ days per year.
- **Target NOWC** = implied target receivables + implied target inventory − implied target payables.
- **Estimated cash released / (used)** = current NOWC − target NOWC. A positive result is a potential reduction in cash tied up; a negative result implies additional cash tied up.

## Units and assumptions

Enter annual revenue and COGS, and balances, in the same currency. The interface displays amounts in USD currency notation; treat all fields as one consistent currency basis. The year-day basis is user-set (the example uses 365). The reset example values—$12,000,000 revenue, $7,200,000 COGS, $1,800,000 receivables, $1,250,000 inventory, $900,000 payables, and target DSO/DIO/DPO of 45/50/55 days—are fictional, illustrative synthetic assumptions only.

Target balances are simple run-rate estimates derived from user-selected target days; they are not forecasts. The model assumes a steady daily sales and COGS rate and comparable snapshot/annual periods. It omits seasonality, taxes, other current assets and liabilities, bad-debt write-offs, purchase-vs-COGS timing differences, and execution costs. Cash-release results are approximate and depend entirely on inputs. Negative or non-finite values are rejected; days per year must be positive. If annual revenue or COGS is zero, any ratio that divides by that flow, its related target balance, and outputs requiring it are shown as unavailable rather than assigned false precision. NOWC itself remains computable from valid balances.

This page is educational scenario analysis only, not financial, investment, tax, legal, credit, or transaction advice. It has no broker or exchange integration and makes no buy/sell recommendations.
