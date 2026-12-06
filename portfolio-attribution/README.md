# Portfolio Attribution Lab

Portfolio Attribution Lab is a browser-only, single-period Brinson–Fachler sector-return explainer. It uses plain HTML, CSS, and vanilla JavaScript; it has no build step, packages, external services, or live data.

## Run locally

Open `index.html` in a current web browser. The calculation and charts run entirely in the page. No server, installation, sign-in, or network connection is required.

## Use

Edit portfolio and benchmark sector weights and sector arithmetic returns in the assumptions table. Enter weights as percentages of capital and returns as percentages. The result is calculated as the values change. Each weight column must sum to 100% (within 0.00000001 percentage point); if it does not, or any value is blank or invalid, portfolio returns and effects are explicitly withheld. Use **Reset example** to restore the fictional starting scenario.

## Formulas and units

For sector *i*, let *wₚᵢ* and *wᵦᵢ* denote portfolio and benchmark weights, *rₚᵢ* and *rᵦᵢ* denote portfolio and benchmark sector returns, and *Rᵦ* denote the benchmark total return. Inputs are shown in percent; internally, weights are divided by 100 before multiplication. Sector effects and total returns are expressed in percentage points / percent, respectively.

- Portfolio return: `Rₚ = Σᵢ (wₚᵢ / 100) × rₚᵢ`
- Benchmark return: `Rᵦ = Σᵢ (wᵦᵢ / 100) × rᵦᵢ`
- Active return: `Rₚ − Rᵦ`
- Allocation effect: `Σᵢ ((wₚᵢ − wᵦᵢ) / 100) × (rᵦᵢ − Rᵦ)`
- Selection effect: `Σᵢ (wᵦᵢ / 100) × (rₚᵢ − rᵦᵢ)`
- Interaction effect: `Σᵢ ((wₚᵢ − wᵦᵢ) / 100) × (rₚᵢ − rᵦᵢ)`

With both sets of sector weights summing to 100%, total allocation + selection + interaction reconciles to active return before display rounding. The page tests the unrounded calculation and displays the reconciliation status.

## Assumptions and limitations

All initial sector labels and numerical values are fictional, synthetic assumptions, supplied only as an illustrative scenario; they are not observed, verified, or live market data. This is a single-period arithmetic-return decomposition, not a multi-period or geometrically linked analysis. No currency translation, fees, taxes, trading costs, or benchmark construction assumptions are modeled. Attribution is an accounting decomposition and does not establish causation or predict future performance. The page is educational scenario analysis, not financial, investment, tax, legal, credit, or transaction advice, and it provides no buy/sell recommendations. It does not connect to a broker, exchange, API, or external data service.
