# Margin Mechanics

A self-contained, static contribution-margin calculator. Open `index.html` in a modern browser; there is no build step, server, dependency, or network connection required. All calculations run locally in the page.

## Worked example

All numeric defaults are invented examples, not live data. With a selling price of **$48 per unit**, variable cost of **$19 per unit**, fixed costs of **$14,500 per period**, planned volume of **620 units**, and a target operating profit of **$12,000 per period**:

- Contribution per unit: $48 − $19 = **$29.00**.
- Contribution margin: $29 ÷ $48 = **60.4%** (rounded to one decimal place).
- Break-even volume: $14,500 ÷ $29 = **500 units**; rounding up does not change this exact result.
- Operating profit at 620 units: (620 × $29) − $14,500 = **$3,480.00**.
- Price for the target profit: $19 + (($14,500 + $12,000) ÷ 620) = **$61.74 per unit** (rounded to cents).
- At break-even, revenue and total cost are each **$24,000**. At 620 units, revenue is **$29,760** and total cost is **$26,280**.

## Formulas

Let `P` be selling price per unit, `V` variable cost per unit, `F` fixed costs per period, `Q` planned units in that period, and `T` target operating profit per period.

- Contribution per unit: `P − V`
- Contribution margin: `(P − V) ÷ P × 100%`
- Break-even units: `ceil(F ÷ (P − V))`, when contribution is positive and fixed costs are non-negative
- Operating profit: `Q × (P − V) − F`
- Price for target profit: `V + (F + T) ÷ Q`
- Chart lines: revenue is `units × P`; total cost is `F + units × V`

## Boundary behavior and validation

Blank, non-numeric, or non-finite inputs are not silently treated as zero. Each result is independently marked **Unavailable** if its required inputs are invalid. Price must be greater than zero to calculate contribution margin percentage. Break-even volume is unavailable when contribution per unit is zero or negative; a zero contribution never covers positive fixed cost, and negative contribution moves farther from break-even as volume grows. Fixed costs and variable cost per unit must be non-negative for the model's cost outputs. Operating profit can be negative and is still shown as a loss when valid, including at zero volume. Planned volume must be positive to solve for target price; zero or negative planned volume makes that price unavailable. Target profit can be positive, zero, or negative. The chart needs a positive selling price and non-negative fixed costs; it suppresses a break-even marker if contribution is not positive. Extreme values beyond the supported finite numeric/display range are shown as unavailable rather than rendering `NaN` or infinity.

## Assumptions and limits

This is a simplified, single-product model for one consistent operating period. It assumes price and variable cost per unit stay constant, fixed costs do not vary with volume, and volume represents units sold. It does not model taxes, discounts, product mix, capacity limits, inventory changes, financing, uncertainty, or timing differences. The page uses USD only as a display convention; it does not convert currencies or retrieve market data. This illustrative tool is not financial, tax, or business advice, and it does not make recommendations or promise outcomes.

The site has no external fonts, images, APIs, analytics, storage, credentials, or external calls. It uses only `index.html`, `styles.css`, and vanilla `app.js`; reset restores the invented example values in the current page only.
