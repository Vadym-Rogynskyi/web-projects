export const collection = {
  "name": "Harbor Sheets",
  "topic": "Maritime logistics",
  "accent": "#91cdff",
  "ink": "#1c3453",
  "description": "Experiment with fictional voyages, cargo and port operations.",
  "family": "sail",
  "repo": "harbor-sheets"
}
const calculate = [
  (a, b) => a/b,
  (a, b) => 12.42*Math.acos(b/a)/Math.PI,
  (a, b) => 100*a*b/24,
  (a, b) => 3600*a/b,
  (a, b) => Math.ceil(a/b),
  (a, b) => Math.atan(b/a)*180/Math.PI,
  (a, b) => b/a,
  (a, b) => a*b/60,
  (a, b) => a+2*b,
  (a, b) => a*b,
  (a, b) => a*b,
  (a, b) => a*b/1000,
  (a, b) => Math.atan(a/b)*180/Math.PI,
  (a, b) => a/b,
  (a, b) => a-b
]
export const studies = [
  {
    "title": "Passage Time",
    "slug": "passage-time",
    "prompt": "Estimate cruising time for a fixed passage.",
    "inputs": [
      {
        "label": "Passage (nmi)",
        "min": 5.0,
        "max": 650.0,
        "value": 110.0,
        "step": 1
      },
      {
        "label": "Speed (kn)",
        "min": 2.0,
        "max": 32.0,
        "value": 12.0,
        "step": 1
      }
    ],
    "result": "Sailing time",
    "unit": "h",
    "note": "One knot equals one nautical mile per hour.",
    "formula": "a/b"
  },
  {
    "title": "Tide Window",
    "slug": "tide-window",
    "prompt": "Estimate opening duration for a simplified tidal threshold.",
    "inputs": [
      {
        "label": "Tide amplitude (m)",
        "min": 1.0,
        "max": 5.0,
        "value": 2.5,
        "step": 0.1
      },
      {
        "label": "Threshold above mean (m)",
        "min": 0.0,
        "max": 0.9,
        "value": 0.5,
        "step": 0.1
      }
    ],
    "result": "Window per cycle",
    "unit": "h",
    "note": "An ideal sinusoid with a 12.42-hour period.",
    "formula": "12.42*Math.acos(b/a)/Math.PI"
  },
  {
    "title": "Berth Turn",
    "slug": "berth-turn",
    "prompt": "Calculate berth occupancy across a day.",
    "inputs": [
      {
        "label": "Calls per day",
        "min": 1.0,
        "max": 14.0,
        "value": 4.0,
        "step": 1
      },
      {
        "label": "Hours per call",
        "min": 0.5,
        "max": 8.0,
        "value": 3.0,
        "step": 0.1
      }
    ],
    "result": "Berth load",
    "unit": "%",
    "note": "Values above 100% indicate excess planned demand for one berth.",
    "formula": "100*a*b/24"
  },
  {
    "title": "Crane Cycle",
    "slug": "crane-cycle",
    "prompt": "Estimate throughput from cranes and lift cycles.",
    "inputs": [
      {
        "label": "Crane count",
        "min": 1.0,
        "max": 8.0,
        "value": 3.0,
        "step": 1
      },
      {
        "label": "Cycle time (s)",
        "min": 45.0,
        "max": 300.0,
        "value": 100.0,
        "step": 1
      }
    ],
    "result": "Lift rate",
    "unit": "lifts/h",
    "note": "Cranes work in parallel at a steady cycle time.",
    "formula": "3600*a/b"
  },
  {
    "title": "Ferry Queue",
    "slug": "ferry-queue",
    "prompt": "Determine departures needed for a waiting queue.",
    "inputs": [
      {
        "label": "Waiting vehicles",
        "min": 10.0,
        "max": 450.0,
        "value": 126.0,
        "step": 1
      },
      {
        "label": "Deck capacity",
        "min": 8.0,
        "max": 150.0,
        "value": 55.0,
        "step": 1
      }
    ],
    "result": "Departures",
    "unit": "trips",
    "note": "All vehicles use one equivalent deck space.",
    "formula": "Math.ceil(a/b)"
  },
  {
    "title": "Current Vector",
    "slug": "current-vector",
    "prompt": "Compare a cross-current with a straight heading.",
    "inputs": [
      {
        "label": "Forward speed (kn)",
        "min": 2.0,
        "max": 25.0,
        "value": 9.0,
        "step": 1
      },
      {
        "label": "Cross-current (kn)",
        "min": 0.0,
        "max": 5.0,
        "value": 1.8,
        "step": 0.1
      }
    ],
    "result": "Drift angle",
    "unit": "°",
    "note": "The current is perpendicular to the vessel's heading.",
    "formula": "Math.atan(b/a)*180/Math.PI"
  },
  {
    "title": "Cargo Density",
    "slug": "cargo-density",
    "prompt": "Compare a shipment's volume with its mass.",
    "inputs": [
      {
        "label": "Mass (t)",
        "min": 1.0,
        "max": 60.0,
        "value": 18.0,
        "step": 1
      },
      {
        "label": "Volume (m³)",
        "min": 2.0,
        "max": 120.0,
        "value": 42.0,
        "step": 1
      }
    ],
    "result": "Stowage factor",
    "unit": "m³/t",
    "note": "Volume occupied per metric tonne.",
    "formula": "b/a"
  },
  {
    "title": "Wake Spacing",
    "slug": "wake-spacing",
    "prompt": "Estimate passage spacing on a steady ferry line.",
    "inputs": [
      {
        "label": "Speed (kn)",
        "min": 3.0,
        "max": 25.0,
        "value": 11.0,
        "step": 1
      },
      {
        "label": "Headway (min)",
        "min": 3.0,
        "max": 60.0,
        "value": 18.0,
        "step": 1
      }
    ],
    "result": "Vessel spacing",
    "unit": "nmi",
    "note": "Assumes all ferries have the same speed.",
    "formula": "a*b/60"
  },
  {
    "title": "Box Yard",
    "slug": "box-yard",
    "prompt": "Convert container counts to nominal TEU.",
    "inputs": [
      {
        "label": "20-foot boxes",
        "min": 0.0,
        "max": 500.0,
        "value": 150.0,
        "step": 1
      },
      {
        "label": "40-foot boxes",
        "min": 0.0,
        "max": 500.0,
        "value": 190.0,
        "step": 1
      }
    ],
    "result": "Capacity used",
    "unit": "TEU",
    "note": "One 40-foot box counts as two nominal TEU.",
    "formula": "a+2*b"
  },
  {
    "title": "Port Tariff",
    "slug": "port-tariff",
    "prompt": "Estimate a charge from mass and handling rate.",
    "inputs": [
      {
        "label": "Cargo (t)",
        "min": 5.0,
        "max": 500.0,
        "value": 140.0,
        "step": 1
      },
      {
        "label": "Handling rate ($/t)",
        "min": 1.0,
        "max": 75.0,
        "value": 18.0,
        "step": 1
      }
    ],
    "result": "Handling charge",
    "unit": "$",
    "note": "Flat handling rate before surcharges.",
    "formula": "a*b"
  },
  {
    "title": "Fuel Ledger",
    "slug": "fuel-ledger",
    "prompt": "Compare consumption across a voyage.",
    "inputs": [
      {
        "label": "Voyage time (h)",
        "min": 1.0,
        "max": 96.0,
        "value": 22.0,
        "step": 1
      },
      {
        "label": "Burn rate (L/h)",
        "min": 2.0,
        "max": 200.0,
        "value": 38.0,
        "step": 1
      }
    ],
    "result": "Fuel consumed",
    "unit": "L",
    "note": "Uses the average consumption rate.",
    "formula": "a*b"
  },
  {
    "title": "Channel Sweep",
    "slug": "channel-sweep",
    "prompt": "Calculate surveyed area along a route.",
    "inputs": [
      {
        "label": "Track length (km)",
        "min": 1.0,
        "max": 70.0,
        "value": 18.0,
        "step": 1
      },
      {
        "label": "Swath width (m)",
        "min": 5.0,
        "max": 260.0,
        "value": 80.0,
        "step": 1
      }
    ],
    "result": "Surveyed area",
    "unit": "km²",
    "note": "Assumes one straight track and no overlap.",
    "formula": "a*b/1000"
  },
  {
    "title": "Dock Ramp",
    "slug": "dock-ramp",
    "prompt": "Model the inclination of a loading ramp.",
    "inputs": [
      {
        "label": "Height difference (m)",
        "min": 0.2,
        "max": 5.0,
        "value": 1.6,
        "step": 0.1
      },
      {
        "label": "Horizontal reach (m)",
        "min": 2.0,
        "max": 20.0,
        "value": 8.0,
        "step": 1
      }
    ],
    "result": "Ramp angle",
    "unit": "°",
    "note": "Geometric model with a level horizontal reference.",
    "formula": "Math.atan(a/b)*180/Math.PI"
  },
  {
    "title": "Ballast Exchange",
    "slug": "ballast-exchange",
    "prompt": "Estimate a single-tank pump cycle.",
    "inputs": [
      {
        "label": "Tank volume (m³)",
        "min": 10.0,
        "max": 1800.0,
        "value": 440.0,
        "step": 1
      },
      {
        "label": "Pumping rate (m³/h)",
        "min": 5.0,
        "max": 450.0,
        "value": 95.0,
        "step": 1
      }
    ],
    "result": "Pump time",
    "unit": "h",
    "note": "Assumes constant flow through the entire cycle.",
    "formula": "a/b"
  },
  {
    "title": "Towline Curve",
    "slug": "towline-curve",
    "prompt": "Calculate slack above a straight-line distance.",
    "inputs": [
      {
        "label": "Line length (m)",
        "min": 20.0,
        "max": 250.0,
        "value": 110.0,
        "step": 1
      },
      {
        "label": "End separation (m)",
        "min": 10.0,
        "max": 200.0,
        "value": 85.0,
        "step": 1
      }
    ],
    "result": "Excess length",
    "unit": "m",
    "note": "A negative result means the line cannot span the selected separation.",
    "formula": "a-b"
  }
].map((study, index) => ({ ...study, calculate: calculate[index] }))
