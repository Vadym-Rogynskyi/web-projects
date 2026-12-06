# Cap Table Studio

A browser-only, single-page startup financing-round dilution and employee option-pool sizing simulator. It uses plain HTML, CSS, and vanilla JavaScript; it has no build step, dependencies, network calls, external fonts, API access, or live market data.

## Run locally

Open `index.html` in a current desktop or mobile browser. Alternatively, from this folder run a simple local static server such as `python3 -m http.server 8000`, then open `http://localhost:8000`. All four project files remain together; no installation or compilation is needed.

## Illustrative example

The preloaded values are fictional synthetic assumptions, not market observations: 7,000,000 founder shares, 1,000,000 shares held by other existing holders, 500,000 existing option-pool shares, a $12,000,000 pre-money valuation, a $3,000,000 investment, and a 12% target option pool. Use **Reset example** to restore these values.

## Calculation basis and formulas

The starting fully diluted share count is the sum of founder shares, other existing-holder shares, and the existing option-pool shares. The pool target is a percentage of the pre-financing fully diluted capitalization **after** any top-up and **before** the new investment. To solve for the pool top-up, let `C` be current fully diluted shares, `E` existing option-pool shares, and `t` the target as a decimal:

- Pool top-up shares = `max(0, (t × C − E) ÷ (1 − t))`
- Pre-money fully diluted shares = `C + pool top-up shares`
- Price per share = `pre-money valuation ÷ pre-money fully diluted shares`
- New investor shares = `investment ÷ price per share`
- Post-round fully diluted shares = `pre-money fully diluted shares + new investor shares`
- Post-round ownership for each modeled holder group = `that group’s post-round shares ÷ post-round fully diluted shares`

The existing pool plus any top-up are counted in the pre-money share total used to calculate price per share. Founder, other existing-holder, and option-pool shares are unchanged by the financing; ownership percentages dilute as the denominator increases. The new investor is added after the pool is sized. The ownership ribbon compares current capitalization, pre-money capitalization after the pool top-up, and post-round capitalization. The ledger’s change column is the post-round ownership minus that group’s current ownership, in percentage points.

Currency is USD; share inputs and outputs are fully diluted share counts and calculations retain fractional shares. Displayed figures are rounded for readability; very small nonzero amounts that would otherwise round to zero are shown with a less-than indicator. A target of 0% is allowed. The target must be below 100%; if the existing pool already meets or exceeds the target, the simulator makes no negative pool adjustment and reports the actual pre-money pool percentage. Blank, negative share-count, nonpositive valuation/investment, non-finite, zero-denominator, and out-of-range numeric scenarios are rejected with outputs marked unavailable.

## Limitations and notice

This is educational scenario analysis only, not financial, investment, tax, legal, credit, or transaction advice. It does not model SAFEs, convertible notes or other convertibles, liquidation preferences, multiple share classes, warrants, vesting or option exercise behavior, transaction costs, taxes, or other legal/accounting effects. It does not provide forecasts, verify assumptions, connect to brokers or exchanges, or recommend buying or selling any security. It is not a substitute for professional review of actual financing documents and a complete capitalization table.
