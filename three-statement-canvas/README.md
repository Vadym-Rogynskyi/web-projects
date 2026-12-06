# Three-Statement Canvas

A self-contained, browser-only scenario model for exploring a linked one-year illustrative income statement, cash-flow statement, and closing balance sheet. It uses plain HTML, CSS, and JavaScript: there is no build step, package, API, external font, market-data feed, or server requirement.

## Open locally

Open `index.html` in a current web browser (double-click it or choose **Open File** in the browser). Edit an assumption to recalculate the statements, summary figures, SVG chart, and balance check immediately. Use **Reset example** to restore the supplied synthetic scenario. The page can also be served from any static-file server, but no server is needed.

## Example-data notice

Every initial value in the page is a fictional, synthetic assumption for demonstration—not actual, verified, or live company or market data. Dollar inputs and outputs are in millions; percentages are entered as percentage points (for example, enter `8` for 8%); working-capital days use a 365-day year.

## Formula map

Let `R₀` be prior-year revenue, `g` the growth assumption, `R₁` forecast revenue, and `dAR`, `dInv`, `dAP` the days assumptions.

- `R₁ = R₀ × (1 + g)`.
- `Operating profit = R₁ × operating-profit margin`. This is assumed to be EBIT / operating profit after depreciation; the separately modeled D&A amount is a memo item and is **not deducted from operating profit again**.
- `Target D&A = R₁ × D&A rate`; `Capex = R₁ × capex rate`. D&A used in cash flow is capped at opening net PP&E plus capex; closing net PP&E is floored at zero.
- For each year, `receivables = revenue × dAR ÷ 365`; `inventory = revenue × dInv ÷ 365`; `payables = revenue × dAP ÷ 365`. Opening working capital is inferred using prior-year revenue and the same entered days assumptions. `NWC = receivables + inventory − payables`.
- `Closing debt = opening debt + net borrowing`. A requested repayment is capped at opening debt so closing debt cannot be negative. `Interest = average(opening debt, closing debt) × interest rate`.
- `Pre-tax income = operating profit − interest`; `taxes = max(0, pre-tax income) × tax rate`; `net income = pre-tax income − taxes`.
- `Change in NWC = closing NWC − opening NWC`.
- `Cash from operations = net income + D&A − change in NWC`.
- `Net change in cash = net income + D&A − capex − change in NWC + net borrowing − owner distributions`. Owner distributions are an additional financing cash outflow and reduce equity. `Closing cash = opening cash + net change in cash`.
- Opening receivables, inventory, payables, cash, debt, and net PP&E form the simplified opening balance sheet. `Opening equity = opening assets − opening liabilities` is a balancing plug, not a reported or independently forecast fact.
- `Closing equity = opening equity + net income − owner distributions`.
- Closing assets comprise cash, receivables, inventory, and net PP&E. Closing liabilities comprise payables and debt. The displayed check is `closing assets − (closing liabilities + closing equity)`; figures are calculated before rounding for display.

## Key limitations

This is educational scenario analysis, not a full accounting model and not financial, investment, tax, legal, credit, or transaction advice. The simplified opening balance sheet derives working capital from revenue and days, assumes only the listed opening balances, and plugs opening equity. The forecast omits other current assets and liabilities, many working-capital categories, leases, FX, share issuance, other comprehensive income, noncash financing, and detailed debt mechanics. The operating-profit margin is a direct assumption rather than a cost build. Interest is a simplified average-debt charge; taxes are a simplified tax estimate only on positive pre-tax income, with no loss benefit, deferred tax, tax payable, or timing differences. D&A is modeled from revenue and capped at available net PP&E plus capex. Equity rolls only by net income and owner distributions. Requested debt repayments are capped at opening debt. Negative ending cash can occur and is displayed rather than hidden. The balance check tests arithmetic under these assumptions; a zero check is not validation of completeness, accuracy, or forecast certainty.

There is no broker or exchange integration and no buy/sell recommendation.
