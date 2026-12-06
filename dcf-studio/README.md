# DCF Studio

DCF Studio is a browser-only, five-year discounted cash-flow scenario calculator for a fictional operating company. It uses plain HTML, CSS and vanilla JavaScript. No build step, package installation, network request, live market data, or external service is required.

## Open locally

Open `index.html` in a modern browser. The entire calculator runs locally. No server is needed; for browsers that restrict local files, serve this folder with any local static-file server and open its `index.html` address.

## Included files

- `index.html` — semantic calculator interface, output tables and methodology disclosure.
- `styles.css` — responsive midnight-ink and ivory presentation using system fonts and CSS visuals.
- `app.js` — editable assumptions, validation, DCF calculations, bridge visualization, schedule, sensitivity grid and reset behavior.

## Formulas and conventions

All cash flows and balance-sheet bridge values are in USD millions. Share count is in millions, making equity value divided by diluted shares equal to USD per share. The model assumes year-end cash flows and annual discounting.

- Present value of explicit free cash flow in year *t*: `FCF_t / (1 + WACC)^t`.
- Perpetuity-growth terminal value at Year 5: `FCF_5 × (1 + g) / (WACC − g)`; its present value is discounted by `(1 + WACC)^5`.
- Exit-multiple terminal value alternative: `FCF_5 × exit multiple`; its present value is discounted by `(1 + WACC)^5`. This multiple is applied to Year 5 FCF, not EBITDA.
- Enterprise value: sum of the present values of explicit FCFs and terminal value.
- Implied equity value: enterprise value less net debt. Net debt is debt less cash and can be negative.
- Implied value per diluted share: implied equity value divided by diluted shares.

WACC must be greater than terminal growth; diluted shares must be positive. Negative FCF, net cash and negative implied values are not silently floored. The sensitivity table always shows the perpetuity-growth case and marks WACC/g combinations with WACC ≤ g unavailable. Empty, non-finite, invalid, or overflowing inputs do not produce numeric model outputs.

## Assumptions and limitations

The reset example is **illustrative, synthetic, and fictional**. No assumption is a verified market value or forecast. DCF results are sensitive to input choices and omit many real-world considerations, including interim capital structure changes, taxes, working-capital detail, stock compensation, dilution changes, and differences between reported and normalized cash flow. This educational scenario-analysis page is not financial, investment, tax, legal, credit, or transaction advice, a valuation opinion, a forecast, an offer, or a buy/sell recommendation. It has no broker/exchange integration and does not fetch data.
