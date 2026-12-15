export const collection = {
  "name": "Festival Accounts",
  "topic": "Event operations",
  "accent": "#ffacc1",
  "ink": "#4a293c",
  "description": "Run a fictional festival through ticketing, staffing and settlement.",
  "family": "marquee",
  "repo": "festival-accounts"
}
const calculate = [
  (a, b) => a*b,
  (a, b) => Math.ceil(a/b),
  (a, b) => 3600*a/b,
  (a, b) => a*b/100,
  (a, b) => a*b,
  (a, b) => 100*(a-b)/a,
  (a, b) => 100*a/(a+b),
  (a, b) => a*b/100+(1-a/100)*70,
  (a, b) => a/b,
  (a, b) => a*b+(a-1)*.75,
  (a, b) => Math.floor(a*b*.92),
  (a, b) => Math.ceil(a/b),
  (a, b) => a*48*60/b,
  (a, b) => a*b/100,
  (a, b) => a*b/100
]
export const studies = [
  {
    "title": "Gate Revenue",
    "slug": "gate-revenue",
    "prompt": "Compare ticket prices and paid attendance.",
    "inputs": [
      {
        "label": "Paid attendance",
        "min": 50.0,
        "max": 5000.0,
        "value": 1200.0,
        "step": 1
      },
      {
        "label": "Average ticket ($)",
        "min": 5.0,
        "max": 180.0,
        "value": 42.0,
        "step": 1
      }
    ],
    "result": "Gross ticket sales",
    "unit": "$",
    "note": "Excludes taxes, comps and fees.",
    "formula": "a*b"
  },
  {
    "title": "Break-even Tent",
    "slug": "break-even-tent",
    "prompt": "Find the attendance needed to cover fixed costs.",
    "inputs": [
      {
        "label": "Fixed costs ($)",
        "min": 500.0,
        "max": 80000.0,
        "value": 19000.0,
        "step": 1
      },
      {
        "label": "Contribution per guest ($)",
        "min": 2.0,
        "max": 90.0,
        "value": 28.0,
        "step": 1
      }
    ],
    "result": "Break-even attendance",
    "unit": "guests",
    "note": "Each paying guest contributes the selected amount after variable costs.",
    "formula": "Math.ceil(a/b)"
  },
  {
    "title": "Wristband Desk",
    "slug": "wristband-desk",
    "prompt": "Estimate check-in throughput.",
    "inputs": [
      {
        "label": "Open lanes",
        "min": 1.0,
        "max": 18.0,
        "value": 6.0,
        "step": 1
      },
      {
        "label": "Service time (s)",
        "min": 4.0,
        "max": 90.0,
        "value": 24.0,
        "step": 1
      }
    ],
    "result": "Guests per hour",
    "unit": "guests/h",
    "note": "All lanes run in parallel with equal service times.",
    "formula": "3600*a/b"
  },
  {
    "title": "Food Row",
    "slug": "food-row",
    "prompt": "Estimate the vendor share payable to the organizer.",
    "inputs": [
      {
        "label": "Vendor sales ($)",
        "min": 500.0,
        "max": 90000.0,
        "value": 26000.0,
        "step": 1
      },
      {
        "label": "Revenue share (%)",
        "min": 2.0,
        "max": 35.0,
        "value": 15.0,
        "step": 1
      }
    ],
    "result": "Organizer share",
    "unit": "$",
    "note": "Percentage of gross vendor sales under a simple concession agreement.",
    "formula": "a*b/100"
  },
  {
    "title": "Crew Roster",
    "slug": "crew-roster",
    "prompt": "Plan staff-hours across a shift.",
    "inputs": [
      {
        "label": "Crew members",
        "min": 2.0,
        "max": 180.0,
        "value": 42.0,
        "step": 1
      },
      {
        "label": "Shift length (h)",
        "min": 2.0,
        "max": 12.0,
        "value": 7.5,
        "step": 0.1
      }
    ],
    "result": "Labor hours",
    "unit": "h",
    "note": "All listed crew members work the same shift.",
    "formula": "a*b"
  },
  {
    "title": "Merch Table",
    "slug": "merch-table",
    "prompt": "Estimate gross margin on a shirt sale.",
    "inputs": [
      {
        "label": "Sale price ($)",
        "min": 10.0,
        "max": 75.0,
        "value": 34.0,
        "step": 1
      },
      {
        "label": "Unit cost ($)",
        "min": 2.0,
        "max": 30.0,
        "value": 12.0,
        "step": 1
      }
    ],
    "result": "Gross margin",
    "unit": "%",
    "note": "Expresses gross profit as a percentage of sales price.",
    "formula": "100*(a-b)/a"
  },
  {
    "title": "Sponsor Mix",
    "slug": "sponsor-mix",
    "prompt": "Estimate sponsorship concentration.",
    "inputs": [
      {
        "label": "Largest sponsor ($k)",
        "min": 1.0,
        "max": 100.0,
        "value": 30.0,
        "step": 1
      },
      {
        "label": "Other sponsors combined ($k)",
        "min": 1.0,
        "max": 220.0,
        "value": 52.0,
        "step": 1
      }
    ],
    "result": "Largest share",
    "unit": "%",
    "note": "Includes sponsorship cash only.",
    "formula": "100*a/(a+b)"
  },
  {
    "title": "Early Bird",
    "slug": "early-bird",
    "prompt": "Blend two ticket price tiers.",
    "inputs": [
      {
        "label": "Early-bird share (%)",
        "min": 0.0,
        "max": 100.0,
        "value": 40.0,
        "step": 1
      },
      {
        "label": "Advance ticket ($)",
        "min": 10.0,
        "max": 65.0,
        "value": 32.0,
        "step": 1
      }
    ],
    "result": "Average ticket",
    "unit": "$",
    "note": "Standard tickets sell at 70 dollars.",
    "formula": "a*b/100+(1-a/100)*70"
  },
  {
    "title": "Pass Scans",
    "slug": "pass-scans",
    "prompt": "Estimate unique attendees from pass scans.",
    "inputs": [
      {
        "label": "Total scans",
        "min": 100.0,
        "max": 30000.0,
        "value": 5400.0,
        "step": 1
      },
      {
        "label": "Mean scans per guest",
        "min": 1.0,
        "max": 5.0,
        "value": 1.8,
        "step": 0.1
      }
    ],
    "result": "Estimated guests",
    "unit": "guests",
    "note": "Includes re-entry scans at the selected average.",
    "formula": "a/b"
  },
  {
    "title": "Vendor Footprint",
    "slug": "vendor-footprint",
    "prompt": "Plan space for a row of vendor stalls.",
    "inputs": [
      {
        "label": "Stall count",
        "min": 2.0,
        "max": 80.0,
        "value": 24.0,
        "step": 1
      },
      {
        "label": "Stall width (m)",
        "min": 2.0,
        "max": 7.0,
        "value": 3.0,
        "step": 1
      }
    ],
    "result": "Row length",
    "unit": "m",
    "note": "Includes a 0.75 m gap between stalls.",
    "formula": "a*b+(a-1)*.75"
  },
  {
    "title": "Seating Plot",
    "slug": "seating-plot",
    "prompt": "Count available seats after production holds.",
    "inputs": [
      {
        "label": "Rows",
        "min": 3.0,
        "max": 95.0,
        "value": 40.0,
        "step": 1
      },
      {
        "label": "Seats per row",
        "min": 6.0,
        "max": 80.0,
        "value": 32.0,
        "step": 1
      }
    ],
    "result": "Saleable seats",
    "unit": "seats",
    "note": "Reserves 8% of nominal seating and rounds down.",
    "formula": "Math.floor(a*b*.92)"
  },
  {
    "title": "Ticket Velocity",
    "slug": "ticket-velocity",
    "prompt": "Estimate sales pace needed before opening.",
    "inputs": [
      {
        "label": "Remaining tickets",
        "min": 20.0,
        "max": 8000.0,
        "value": 1850.0,
        "step": 1
      },
      {
        "label": "Days remaining",
        "min": 1.0,
        "max": 100.0,
        "value": 22.0,
        "step": 1
      }
    ],
    "result": "Required daily pace",
    "unit": "tickets/day",
    "note": "Spreads the remaining inventory evenly across selling days.",
    "formula": "Math.ceil(a/b)"
  },
  {
    "title": "Shuttle Bank",
    "slug": "shuttle-bank",
    "prompt": "Compare shuttle capacity with arriving crowds.",
    "inputs": [
      {
        "label": "Buses",
        "min": 1.0,
        "max": 30.0,
        "value": 7.0,
        "step": 1
      },
      {
        "label": "Round-trip time (min)",
        "min": 10.0,
        "max": 90.0,
        "value": 32.0,
        "step": 1
      }
    ],
    "result": "Hourly capacity",
    "unit": "guests/h",
    "note": "Each bus delivers 48 guests per completed cycle.",
    "formula": "a*48*60/b"
  },
  {
    "title": "Rain Reserve",
    "slug": "rain-reserve",
    "prompt": "Estimate a probability-weighted weather expense.",
    "inputs": [
      {
        "label": "Extra expense ($)",
        "min": 500.0,
        "max": 50000.0,
        "value": 14000.0,
        "step": 1
      },
      {
        "label": "Event probability (%)",
        "min": 0.0,
        "max": 100.0,
        "value": 24.0,
        "step": 1
      }
    ],
    "result": "Expected expense",
    "unit": "$",
    "note": "A two-outcome illustration using zero additional cost in the other outcome.",
    "formula": "a*b/100"
  },
  {
    "title": "Final Settlement",
    "slug": "final-settlement",
    "prompt": "Split a positive surplus between partners.",
    "inputs": [
      {
        "label": "Event surplus ($)",
        "min": 0.0,
        "max": 120000.0,
        "value": 34500.0,
        "step": 1
      },
      {
        "label": "Partner share (%)",
        "min": 0.0,
        "max": 100.0,
        "value": 45.0,
        "step": 1
      }
    ],
    "result": "Partner payout",
    "unit": "$",
    "note": "Applies a flat percentage to the post-expense surplus.",
    "formula": "a*b/100"
  }
].map((study, index) => ({ ...study, calculate: calculate[index] }))
