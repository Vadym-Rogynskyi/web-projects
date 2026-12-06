# LBO Sandbox

A browser-only, simplified single-tranche leveraged-buyout scenario model. It uses plain HTML, CSS and vanilla JavaScript; there is no build step, package, CDN, API, broker/exchange integration, live market data or network request.

## Open locally

Open `index.html` in a modern browser. The model runs entirely in the page. Alternatively, from this directory run `python3 -m http.server 8000` and visit `http://localhost:8000`. No install or build command is required.

## Using the model

Edit the entry EBITDA, entry multiple, debt sources, FCF conversion, annual EBITDA growth, holding period and exit multiple. The case selector fills fictional illustrative assumptions; choosing “Custom assumptions” preserves the current values. “Reset example” returns to the base example. All monetary amounts are USD millions ($MM). The schedule, sources/uses, exit waterfall, MOIC and annualized IRR recalculate from the fields.

## Formulas

- Entry enterprise value (EV) = entry EBITDA × entry EV / EBITDA multiple.
- Uses = entry EV only. Sponsor equity = uses − debt sources. Total sources = debt sources + sponsor equity.
- Year *t* EBITDA = prior-year EBITDA × (1 + annual EBITDA growth rate).
- Modeled annual FCF sweep = year *t* EBITDA × FCF conversion percentage.
- Debt repayment = lesser of modeled FCF sweep and opening debt; ending debt = opening debt − repayment, floored at zero.
- Exit EV = exit-year EBITDA × exit EV / EBITDA multiple.
- Exit equity proceeds = exit EV − exit net debt. The model uses remaining debt as exit net debt.
- Gross MOIC = exit equity proceeds ÷ sponsor equity.
- Annualized IRR = MOIC^(1 / holding years) − 1.

## Assumptions and limitations

All preset values and cases are fictional, synthetic illustrative assumptions and are not live, verified or forecast values. This is educational scenario analysis, not financial, investment, tax, legal, credit or transaction advice. It makes no buy/sell recommendation.

The simplified model excludes fees, taxes, interest expense, scheduled amortization, minimum cash, working-capital changes, capex build, dividends, refinancing, dilution, management incentives and transaction costs. All modeled FCF is swept against debt until debt reaches zero; excess FCF is not retained as cash. The holding period is an integer from 1 through 10 years. Negative or zero sponsor equity and negative exit equity proceeds do not support a meaningful positive-investment MOIC/IRR; these outputs are marked unavailable rather than presented as valid returns. Entry/exit valuation formulas and cash flows are simplified and do not capture a full transaction or financing model.
