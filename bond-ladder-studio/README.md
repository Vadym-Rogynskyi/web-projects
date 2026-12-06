# Bond Ladder Studio

Bond Ladder Studio is a browser-only educational scenario planner for user-defined, hypothetical par-bond ladders. It displays annual coupon cash flows, maturity principal, aggregate scheduled cash flow and face-value-weighted average maturity. All sample inputs are fictional illustrative assumptions.

## Run locally

No installation, build step, server, network connection or dependency is required. Open `index.html` in a modern browser. Edit any rung to recalculate immediately, use **Add rung** to extend the scenario, or choose **Reset example** to restore the fictional sample ladder. The calculation runs locally in the page.

## Formulas and units

For each rung, face value is in nominal USD, annual coupon rate is entered as a percent, payment frequency is payments per year, and maturity is an integer number of years (1–30).

- **Periodic coupon (USD/payment)** = face value × (annual coupon rate ÷ 100) ÷ payments per year.
- **Annual coupon cash flow (USD/year)** = periodic coupon × payments per year = face value × (annual coupon rate ÷ 100). The planner places this annual amount into every year from year 1 through the maturity year, inclusive.
- **Maturity principal (USD)** = face value returned in the entered maturity year.
- **Total annual scheduled cash flow (USD/year)** = annual coupon cash flow for all active rungs + principal returned by rungs maturing in that year.
- **Weighted-average maturity (years)** = Σ(face value × years to maturity) ÷ Σ(face value). If total face value is zero, WAM is undefined and shown as N/A; with no rungs, the summary is unavailable.

Annual buckets aggregate the assumed regular coupon payments; the final coupon is included in the maturity year's bucket. The frequency affects the displayed periodic coupon, not the total annual coupon under these assumptions. Displayed dollar amounts are rounded to whole dollars in the schedule and summary; chart tooltips expose cents.

## Assumptions and limitations

The scenario assumes par purchase and does not calculate purchase price, yield, duration, credit quality, tax effects or reinvestment. It does not model specific coupon dates, day-count conventions, settlement, accrued interest, calls, defaults, inflation, fees or partial-year periods. No reinvestment assumption is included. Input ranges are face value $0–$1 trillion, annual coupon rate 0–100%, payment frequency annual/semiannual/quarterly/monthly, and maturity 1–30 years. Invalid inputs suspend derived outputs rather than presenting incomplete results.

This page is educational scenario analysis, not financial, investment, tax, legal, credit or transaction advice. It uses no live market data, has no broker/exchange integration and makes no buy/sell recommendations. The example values and the initial scenario are synthetic, illustrative assumptions, not verified market values, forecasts or quotes.
