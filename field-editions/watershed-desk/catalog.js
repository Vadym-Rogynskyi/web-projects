export const collection = {
  "name": "Watershed Desk",
  "topic": "Water systems",
  "accent": "#82e7ec",
  "ink": "#123941",
  "description": "Explore storage, runoff and flow in simplified water systems.",
  "family": "ripple",
  "repo": "watershed-desk"
}
const calculate = [
  (a, b) => a*b*.85,
  (a, b) => a/b,
  (a, b) => a*b,
  (a, b) => a*b,
  (a, b) => a*b,
  (a, b) => Math.max(0,b-a),
  (a, b) => a/b,
  (a, b) => a*b,
  (a, b) => a*b*9.81/1000,
  (a, b) => a*b/60,
  (a, b) => 60*a/b,
  (a, b) => a/b,
  (a, b) => a/b/60,
  (a, b) => b*a/100+.2*(1-a/100),
  (a, b) => 1000*a/b
]
export const studies = [
  {
    "title": "Rain Barrel",
    "slug": "rain-barrel",
    "prompt": "Estimate roof runoff captured in one shower.",
    "inputs": [
      {
        "label": "Roof area (m²)",
        "min": 10.0,
        "max": 400.0,
        "value": 85.0,
        "step": 1
      },
      {
        "label": "Rain depth (mm)",
        "min": 1.0,
        "max": 75.0,
        "value": 18.0,
        "step": 1
      }
    ],
    "result": "Captured water",
    "unit": "L",
    "note": "One millimeter on one square meter equals one liter. Capture efficiency is 85%.",
    "formula": "a*b*.85"
  },
  {
    "title": "Tank Clock",
    "slug": "tank-clock",
    "prompt": "Calculate how long a steady inflow takes to fill storage.",
    "inputs": [
      {
        "label": "Volume (L)",
        "min": 100.0,
        "max": 10000.0,
        "value": 2500.0,
        "step": 1
      },
      {
        "label": "Flow (L/min)",
        "min": 2.0,
        "max": 150.0,
        "value": 35.0,
        "step": 1
      }
    ],
    "result": "Fill time",
    "unit": "min",
    "note": "Starts empty with no outflow.",
    "formula": "a/b"
  },
  {
    "title": "Channel Gate",
    "slug": "channel-gate",
    "prompt": "Calculate discharge through a rectangular channel.",
    "inputs": [
      {
        "label": "Section area (m²)",
        "min": 0.1,
        "max": 12.0,
        "value": 2.0,
        "step": 0.1
      },
      {
        "label": "Mean velocity (m/s)",
        "min": 0.1,
        "max": 3.0,
        "value": 0.8,
        "step": 0.1
      }
    ],
    "result": "Discharge",
    "unit": "m³/s",
    "note": "Uses average velocity across the section.",
    "formula": "a*b"
  },
  {
    "title": "Pond Surface",
    "slug": "pond-surface",
    "prompt": "Estimate volume from mean water depth.",
    "inputs": [
      {
        "label": "Pond area (m²)",
        "min": 5.0,
        "max": 650.0,
        "value": 120.0,
        "step": 1
      },
      {
        "label": "Mean depth (m)",
        "min": 0.2,
        "max": 4.0,
        "value": 1.3,
        "step": 0.1
      }
    ],
    "result": "Stored volume",
    "unit": "m³",
    "note": "Mean depth represents the entire surface area.",
    "formula": "a*b"
  },
  {
    "title": "Drip Line",
    "slug": "drip-line",
    "prompt": "Compare distribution rates across a row of emitters.",
    "inputs": [
      {
        "label": "Emitter count",
        "min": 4.0,
        "max": 300.0,
        "value": 80.0,
        "step": 1
      },
      {
        "label": "Emitter flow (L/h)",
        "min": 0.5,
        "max": 8.0,
        "value": 2.0,
        "step": 0.1
      }
    ],
    "result": "Line flow",
    "unit": "L/h",
    "note": "Assumes equal delivery from every emitter.",
    "formula": "a*b"
  },
  {
    "title": "Overflow",
    "slug": "overflow",
    "prompt": "Estimate spill when a tank receives a sudden inflow.",
    "inputs": [
      {
        "label": "Free capacity (L)",
        "min": 100.0,
        "max": 4000.0,
        "value": 800.0,
        "step": 1
      },
      {
        "label": "Incoming water (L)",
        "min": 100.0,
        "max": 5000.0,
        "value": 1300.0,
        "step": 1
      }
    ],
    "result": "Overflow",
    "unit": "L",
    "note": "Any excess over available capacity spills.",
    "formula": "Math.max(0,b-a)"
  },
  {
    "title": "Wetland Stay",
    "slug": "wetland-stay",
    "prompt": "Estimate nominal residence time.",
    "inputs": [
      {
        "label": "Wetland volume (m³)",
        "min": 50.0,
        "max": 8000.0,
        "value": 1000.0,
        "step": 1
      },
      {
        "label": "Daily throughput (m³)",
        "min": 5.0,
        "max": 1000.0,
        "value": 125.0,
        "step": 1
      }
    ],
    "result": "Residence time",
    "unit": "days",
    "note": "A steady-flow volume-to-throughput estimate.",
    "formula": "a/b"
  },
  {
    "title": "Runoff Split",
    "slug": "runoff-split",
    "prompt": "Estimate the portion of rainfall that runs off.",
    "inputs": [
      {
        "label": "Rainfall (mm)",
        "min": 2.0,
        "max": 100.0,
        "value": 35.0,
        "step": 1
      },
      {
        "label": "Runoff coefficient",
        "min": 0.05,
        "max": 1.0,
        "value": 0.6,
        "step": 0.01
      }
    ],
    "result": "Runoff depth",
    "unit": "mm",
    "note": "Coefficient is dimensionless and held constant during the storm.",
    "formula": "a*b"
  },
  {
    "title": "Water Column",
    "slug": "water-column",
    "prompt": "Estimate pressure from a freshwater column.",
    "inputs": [
      {
        "label": "Water height (m)",
        "min": 0.2,
        "max": 40.0,
        "value": 8.0,
        "step": 0.1
      },
      {
        "label": "Density (kg/m³)",
        "min": 990.0,
        "max": 1030.0,
        "value": 1000.0,
        "step": 1
      }
    ],
    "result": "Gauge pressure",
    "unit": "kPa",
    "note": "Hydrostatic pressure relative to the water surface.",
    "formula": "a*b*9.81/1000"
  },
  {
    "title": "Downspout",
    "slug": "downspout",
    "prompt": "Size the hourly flow from a roof section.",
    "inputs": [
      {
        "label": "Rain intensity (mm/h)",
        "min": 2.0,
        "max": 100.0,
        "value": 22.0,
        "step": 1
      },
      {
        "label": "Contributing area (m²)",
        "min": 10.0,
        "max": 300.0,
        "value": 70.0,
        "step": 1
      }
    ],
    "result": "Water arrival",
    "unit": "L/min",
    "note": "Assumes all rainfall on the section reaches one outlet.",
    "formula": "a*b/60"
  },
  {
    "title": "Irrigation Window",
    "slug": "irrigation-window",
    "prompt": "Estimate time to apply a target depth.",
    "inputs": [
      {
        "label": "Target depth (mm)",
        "min": 1.0,
        "max": 35.0,
        "value": 12.0,
        "step": 1
      },
      {
        "label": "Application rate (mm/h)",
        "min": 1.0,
        "max": 40.0,
        "value": 8.0,
        "step": 1
      }
    ],
    "result": "Run time",
    "unit": "min",
    "note": "Assumes uniform application at a constant rate.",
    "formula": "60*a/b"
  },
  {
    "title": "Pond Drawdown",
    "slug": "pond-drawdown",
    "prompt": "Estimate the level drop after withdrawal.",
    "inputs": [
      {
        "label": "Withdrawal (L)",
        "min": 100.0,
        "max": 20000.0,
        "value": 5000.0,
        "step": 1
      },
      {
        "label": "Surface area (m²)",
        "min": 10.0,
        "max": 600.0,
        "value": 100.0,
        "step": 1
      }
    ],
    "result": "Level drop",
    "unit": "mm",
    "note": "Vertical sides keep surface area constant.",
    "formula": "a/b"
  },
  {
    "title": "Pipe Travel",
    "slug": "pipe-travel",
    "prompt": "Estimate travel time at steady velocity.",
    "inputs": [
      {
        "label": "Pipe length (m)",
        "min": 10.0,
        "max": 1200.0,
        "value": 350.0,
        "step": 1
      },
      {
        "label": "Mean speed (m/s)",
        "min": 0.2,
        "max": 4.0,
        "value": 1.4,
        "step": 0.1
      }
    ],
    "result": "Travel time",
    "unit": "min",
    "note": "Length divided by velocity.",
    "formula": "a/b/60"
  },
  {
    "title": "Catchment Mosaic",
    "slug": "catchment-mosaic",
    "prompt": "Blend runoff coefficients for mixed land cover.",
    "inputs": [
      {
        "label": "Paved share (%)",
        "min": 0.0,
        "max": 100.0,
        "value": 38.0,
        "step": 1
      },
      {
        "label": "Pavement coefficient",
        "min": 0.5,
        "max": 1.0,
        "value": 0.85,
        "step": 0.01
      }
    ],
    "result": "Composite coefficient",
    "unit": "",
    "note": "The vegetated remainder uses a coefficient of 0.20.",
    "formula": "b*a/100+.2*(1-a/100)"
  },
  {
    "title": "Reserve Days",
    "slug": "reserve-days",
    "prompt": "Find how long stored water meets a fixed demand.",
    "inputs": [
      {
        "label": "Usable reserve (m³)",
        "min": 2.0,
        "max": 150.0,
        "value": 35.0,
        "step": 1
      },
      {
        "label": "Daily demand (L)",
        "min": 100.0,
        "max": 2500.0,
        "value": 750.0,
        "step": 1
      }
    ],
    "result": "Supply duration",
    "unit": "days",
    "note": "Demand is constant and there is no replenishment.",
    "formula": "1000*a/b"
  }
].map((study, index) => ({ ...study, calculate: calculate[index] }))
