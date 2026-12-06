# FX Forward Desk

A browser-only covered-interest-parity forward-rate and receivable hedge-outcome calculator. It uses fictional, illustrative defaults and performs all calculations locally in the browser. There is no build step, dependency, package, network request, live market data, broker or exchange connection.

## Run locally

Open `index.html` in a modern browser. The calculator is implemented with plain HTML, CSS and vanilla JavaScript; the stylesheet and script are referenced locally. No server or installation is required.

## What it calculates

The currency convention is **spot and forward in quote-currency units per one base-currency unit**. The receivable is denominated in the base currency; the comparison amounts are shown in the quote currency.

Let `S` be spot, `r_base` and `r_quote` the annual money-market rates expressed as decimals, and `T` the term in years:

- Base accrual factor: `1 + r_base × T`
- Quote accrual factor: `1 + r_quote × T`
- Implied simple covered-interest-parity forward: `F = S × (1 + r_quote × T) / (1 + r_base × T)`
- Unhedged scenario amount: `A × S_future`, where `S_future` is a user-entered future-spot scenario (not a prediction)
- Fully hedged amount: `A × F`
- Chosen hedge-ratio amount: `A × [h × F + (1 − h) × S_future]`, where `h` is the hedged share from 0 to 1

Inputs show rate percentages; the script converts them to decimals for the formula. The term is entered directly in years; the forward snapshot also displays the equivalent number of months. The forward difference shown is `F − S`, with its percentage relative to spot.

## Assumptions and limitations

The simplified model assumes simple annual money-market accrual over the stated fractional-year term and no cross-currency basis or transaction costs. It does not model compounding, day-count conventions, bid/ask spreads, fees, collateral, counterparty credit, settlement mechanics, payment timing or operational details. A scenario conversion amount is not a forecast, expected return, verified market value or executable price. Values are fictional and illustrative.

The interface requires positive spot, future-spot scenario, receivable notional and term; a hedge ratio from 0% through 100%; different three-letter currency labels; and finite numeric inputs. The accrual factors must yield a finite positive implied exchange rate. Undefined denominator cases, non-positive accrual combinations and overflowed outcome amounts are reported as unavailable instead of being presented as results. Displayed amounts and rates are rounded for readability; calculations use the entered numeric values.

This page is educational scenario analysis only and is not financial, investment, tax, legal, credit or transaction advice. It has no live quotes, integrations or buy/sell recommendations.
