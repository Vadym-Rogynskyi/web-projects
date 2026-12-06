# Credit Loss Lab

Credit Loss Lab is a browser-only educational scenario calculator for exploring expected credit losses across portfolio segments. It uses plain HTML, CSS, and JavaScript; it has no build step, external package, CDN, API, market feed, or server-side data submission.

## Run locally

Open `index.html` in a modern browser. No installation or build command is needed. The calculation runs locally in the page. Inputs are not sent to a server.

## Formulas

- **Segment expected loss** = exposure at default (EAD) × probability of default (PD) × loss given default (LGD).
- **Input conversion:** PD and LGD are entered as percentage values from 0 to 100 and each is divided by 100 before multiplication. For example, 2.4 means 2.4%, or 0.024 as a rate.
- **Portfolio expected loss** = sum of segment expected losses.
- **Weighted loss rate** = portfolio expected loss ÷ total EAD. It is shown as a percentage and is undefined when total EAD is zero.

## Assumptions and limitations

- The initial portfolio inputs are explicitly illustrative, fictional, synthetic assumptions; they are not observations or verified market values.
- Users define the scenario name and horizon. Each segment's PD is assumed to correspond to that entered horizon; the tool does not annualize or transform probabilities.
- EAD values are amounts in the selected display currency. Changing the currency changes formatting only and does not convert amounts.
- LGD is an entered percentage assumption. The calculator does not model recoveries separately, discounting, cash-flow timing, default correlation, macroeconomic paths, commitments, or accounting rules.
- Results update directly from entered values. Invalid values make the portfolio totals unavailable rather than silently excluding a segment. Values shown are rounded for display; calculations use JavaScript floating-point numbers.
- This page is educational scenario analysis, not a regulatory allowance or credit rating, and it provides no forecast certainty. It is not financial, investment, tax, legal, credit, valuation, or transaction advice. No broker/exchange connection or buy/sell recommendation is provided.
