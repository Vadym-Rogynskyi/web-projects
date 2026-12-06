# Convertible Note Compass

A self-contained static calculator that illustrates one convertible note’s accrued balance, competing conversion prices, share counts, and post-round ownership. Open `index.html` in a browser; there is no build step or dependency installation.

> **Illustrative only.** All numeric defaults are invented examples, not live data. The calculator operates locally in the browser, has no external data or network calls, and is not legal, tax, or investment advice. Actual note terms and signed legal documents control.

## Worked example

Using the invented defaults in the page:

- Principal: **$250,000**; simple annual interest: **5%**; time outstanding: **18 months**.
- Valuation cap: **$5,000,000**; discount: **20%**.
- Priced-round pre-money valuation: **$8,000,000**; fully diluted pre-round shares: **4,000,000**; new money: **$2,000,000**.

Arithmetic:

1. Accrued balance = $250,000 × (1 + 0.05 × 18 ÷ 12) = **$268,750**.
2. Round price = $8,000,000 ÷ 4,000,000 = **$2.00/share**. Cap price = $5,000,000 ÷ 4,000,000 = **$1.25/share**. Discount price = $2.00 × (1 − 0.20) = **$1.60/share**.
3. Conversion price = min($1.25, $1.60, $2.00) = **$1.25/share** (the cap sets the lowest price).
4. Note conversion shares = $268,750 ÷ $1.25 = **215,000**. New-money shares = $2,000,000 ÷ $2.00 = **1,000,000**. Post-round shares = 4,000,000 + 215,000 + 1,000,000 = **5,215,000**.
5. Post-round ownership: note holders **4.1%**, pre-round holders **76.7%**, and new-money investors **19.2%** (rounded to one decimal place).

## Model and formulas

- Accrued balance = principal × (1 + simple annual rate × months ÷ 12).
- Round price = pre-money valuation ÷ fully diluted pre-round shares.
- Cap price = valuation cap ÷ fully diluted pre-round shares.
- Discount price = round price × (1 − discount rate).
- Conversion price = min(cap price, discount price, round price).
- Note conversion shares = accrued balance ÷ conversion price.
- New-money shares = new-money investment ÷ round price.
- Post-round shares = pre-round shares + note conversion shares + new-money shares.
- Each ownership share = that group’s shares ÷ post-round shares.

The chart compares the cap, discount, and round prices against their maximum; the marker shows the lowest (selected) price. The ownership bar and its adjacent text show the three modeled ownership percentages.

## Input boundaries and unavailable states

All inputs must be finite numbers. Principal, valuation cap, pre-money valuation, and pre-round shares must be greater than zero. Annual interest and discount must be from 0% through 100%, inclusive. Months outstanding must be from 0 through 1,200, inclusive. New-money investment may be zero but not negative. A blank, non-finite, out-of-range input, zero/undefined price, or non-finite derived result causes the affected outputs and charts to display **Unavailable** rather than `NaN` or `Infinity`; correct the highlighted input to resume calculation. At a 100% discount the discount price is zero, so conversion shares are undefined and results are unavailable. Tied lowest prices are resolved in the displayed order: cap, then discount, then round.

## Assumptions and limits

This is a simplified arithmetic illustration, not a complete financing model. It assumes simple, non-compounding interest and a single note converting at the lowest of the three displayed prices. It uses the specified pre-round share count as the denominator for both cap and round price and assumes no other share-count changes. It does not model a changing option pool, multiple notes or securities, warrants, fractional-share handling, accrued-interest day-count conventions, side letters, negotiated capitalization definitions, or other contractual mechanics. Ownership percentages describe the simplified post-round share count, not value, returns, or an outcome guarantee. Actual note terms, capitalization definitions, option-pool changes, accrued interest conventions, and legal documents control.

## Implementation

Vanilla HTML, CSS, and JavaScript only. No frameworks, build step, remote fonts, images, APIs, external calls, storage, analytics, or credentials. All calculations run in the current browser session.
