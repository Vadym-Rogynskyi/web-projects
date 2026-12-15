export const collection = {
  "name": "Kiln Notebook",
  "topic": "Ceramics",
  "accent": "#ff946f",
  "ink": "#4c2a2b",
  "description": "Model clay forms, kiln loads and firing shrinkage.",
  "family": "vessel",
  "repo": "kiln-notebook"
}
const calculate = [
  (a, b) => a/(1-b/100),
  (a, b) => Math.PI*(a/2)**2*b,
  (a, b) => 100*b/a,
  (a, b) => a*(b/10)*1.8/1000,
  (a, b) => Math.PI*((a/2)**2-(a/2-b/10)**2)*15,
  (a, b) => Math.floor((a+.2)/(b+.2)),
  (a, b) => Math.floor((a+2)/(b+2)),
  (a, b) => Math.PI*a*b/100,
  (a, b) => a*b/100,
  (a, b) => a*b/100,
  (a, b) => a*b,
  (a, b) => a*b/100,
  (a, b) => a-2*b,
  (a, b) => Math.PI*b*(3*a*a+b*b)/6,
  (a, b) => a*b/100
]
export const studies = [
  {
    "title": "Shrink Rule",
    "slug": "shrink-rule",
    "prompt": "Size a wet form for a finished diameter.",
    "inputs": [
      {
        "label": "Finished diameter (cm)",
        "min": 5.0,
        "max": 50.0,
        "value": 22.0,
        "step": 1
      },
      {
        "label": "Linear shrinkage (%)",
        "min": 3.0,
        "max": 22.0,
        "value": 12.0,
        "step": 1
      }
    ],
    "result": "Wet diameter",
    "unit": "cm",
    "note": "Uses shrinkage relative to wet dimensions.",
    "formula": "a/(1-b/100)"
  },
  {
    "title": "Cup Capacity",
    "slug": "cup-capacity",
    "prompt": "Estimate cylindrical cup volume.",
    "inputs": [
      {
        "label": "Inside diameter (cm)",
        "min": 4.0,
        "max": 14.0,
        "value": 8.0,
        "step": 1
      },
      {
        "label": "Fill height (cm)",
        "min": 3.0,
        "max": 18.0,
        "value": 9.0,
        "step": 1
      }
    ],
    "result": "Capacity",
    "unit": "mL",
    "note": "Interior approximated by a straight cylinder.",
    "formula": "Math.PI*(a/2)**2*b"
  },
  {
    "title": "Foot Ring",
    "slug": "foot-ring",
    "prompt": "Compare a vessel foot with the body.",
    "inputs": [
      {
        "label": "Body diameter (cm)",
        "min": 8.0,
        "max": 44.0,
        "value": 24.0,
        "step": 1
      },
      {
        "label": "Foot diameter (cm)",
        "min": 3.0,
        "max": 22.0,
        "value": 12.0,
        "step": 1
      }
    ],
    "result": "Foot proportion",
    "unit": "%",
    "note": "Compares outside diameters.",
    "formula": "100*b/a"
  },
  {
    "title": "Slab Mass",
    "slug": "slab-mass",
    "prompt": "Estimate clay for a flat slab.",
    "inputs": [
      {
        "label": "Area (cm²)",
        "min": 100.0,
        "max": 2500.0,
        "value": 900.0,
        "step": 1
      },
      {
        "label": "Thickness (mm)",
        "min": 3.0,
        "max": 25.0,
        "value": 8.0,
        "step": 1
      }
    ],
    "result": "Wet clay",
    "unit": "kg",
    "note": "Assumes clay density of 1.8 g per cubic centimeter.",
    "formula": "a*(b/10)*1.8/1000"
  },
  {
    "title": "Thrown Wall",
    "slug": "thrown-wall",
    "prompt": "Estimate clay volume in a cylindrical wall.",
    "inputs": [
      {
        "label": "Outer diameter (cm)",
        "min": 8.0,
        "max": 35.0,
        "value": 16.0,
        "step": 1
      },
      {
        "label": "Wall thickness (mm)",
        "min": 2.0,
        "max": 15.0,
        "value": 6.0,
        "step": 1
      }
    ],
    "result": "Wall volume",
    "unit": "cm³",
    "note": "The vessel is 15 cm tall. The base is separate.",
    "formula": "Math.PI*((a/2)**2-(a/2-b/10)**2)*15"
  },
  {
    "title": "Test Tiles",
    "slug": "test-tiles",
    "prompt": "Plan test tiles from a slab strip.",
    "inputs": [
      {
        "label": "Strip length (cm)",
        "min": 20.0,
        "max": 200.0,
        "value": 80.0,
        "step": 1
      },
      {
        "label": "Tile width (cm)",
        "min": 2.0,
        "max": 10.0,
        "value": 5.0,
        "step": 1
      }
    ],
    "result": "Complete tiles",
    "unit": "tiles",
    "note": "Each adjacent pair needs 2 mm for the cut.",
    "formula": "Math.floor((a+.2)/(b+.2))"
  },
  {
    "title": "Shelf Circle",
    "slug": "shelf-circle",
    "prompt": "Fit plates across a kiln shelf in a single row.",
    "inputs": [
      {
        "label": "Shelf span (cm)",
        "min": 25.0,
        "max": 110.0,
        "value": 65.0,
        "step": 1
      },
      {
        "label": "Plate diameter (cm)",
        "min": 8.0,
        "max": 32.0,
        "value": 22.0,
        "step": 1
      }
    ],
    "result": "Plates in row",
    "unit": "plates",
    "note": "Allows a 2 cm gap between neighbors.",
    "formula": "Math.floor((a+2)/(b+2))"
  },
  {
    "title": "Coil Course",
    "slug": "coil-course",
    "prompt": "Estimate coil length for a circular pot.",
    "inputs": [
      {
        "label": "Centerline diameter (cm)",
        "min": 7.0,
        "max": 38.0,
        "value": 18.0,
        "step": 1
      },
      {
        "label": "Number of courses",
        "min": 2.0,
        "max": 28.0,
        "value": 12.0,
        "step": 1
      }
    ],
    "result": "Total coil length",
    "unit": "m",
    "note": "Every course uses the same centerline diameter.",
    "formula": "Math.PI*a*b/100"
  },
  {
    "title": "Slip Mix",
    "slug": "slip-mix",
    "prompt": "Set solids mass in a casting-slip batch.",
    "inputs": [
      {
        "label": "Total slip (kg)",
        "min": 1.0,
        "max": 60.0,
        "value": 18.0,
        "step": 1
      },
      {
        "label": "Solids fraction (%)",
        "min": 30.0,
        "max": 80.0,
        "value": 66.0,
        "step": 1
      }
    ],
    "result": "Dry solids",
    "unit": "kg",
    "note": "Solids percentage is taken by mass.",
    "formula": "a*b/100"
  },
  {
    "title": "Glaze Batch",
    "slug": "glaze-batch",
    "prompt": "Scale one material in a dry recipe.",
    "inputs": [
      {
        "label": "Dry batch (g)",
        "min": 100.0,
        "max": 8000.0,
        "value": 2000.0,
        "step": 1
      },
      {
        "label": "Material fraction (%)",
        "min": 1.0,
        "max": 90.0,
        "value": 24.0,
        "step": 1
      }
    ],
    "result": "Material mass",
    "unit": "g",
    "note": "The total dry recipe sums to 100%.",
    "formula": "a*b/100"
  },
  {
    "title": "Firing Budget",
    "slug": "firing-budget",
    "prompt": "Estimate electrical usage over a firing.",
    "inputs": [
      {
        "label": "Average draw (kW)",
        "min": 0.5,
        "max": 15.0,
        "value": 5.5,
        "step": 0.1
      },
      {
        "label": "Duration (h)",
        "min": 1.0,
        "max": 18.0,
        "value": 9.0,
        "step": 1
      }
    ],
    "result": "Energy",
    "unit": "kWh",
    "note": "Average draw accounts for element cycling.",
    "formula": "a*b"
  },
  {
    "title": "Studio Recovery",
    "slug": "studio-recovery",
    "prompt": "Compare reclaimed clay to total trimmings.",
    "inputs": [
      {
        "label": "Trimmings (kg)",
        "min": 1.0,
        "max": 80.0,
        "value": 24.0,
        "step": 1
      },
      {
        "label": "Recovery (%)",
        "min": 20.0,
        "max": 100.0,
        "value": 82.0,
        "step": 1
      }
    ],
    "result": "Recovered clay",
    "unit": "kg",
    "note": "Both weights are compared at the same moisture level.",
    "formula": "a*b/100"
  },
  {
    "title": "Lid Seat",
    "slug": "lid-seat",
    "prompt": "Design a finished lid with radial clearance.",
    "inputs": [
      {
        "label": "Opening diameter (mm)",
        "min": 55.0,
        "max": 260.0,
        "value": 140.0,
        "step": 1
      },
      {
        "label": "Radial gap (mm)",
        "min": 0.5,
        "max": 5.0,
        "value": 1.5,
        "step": 0.1
      }
    ],
    "result": "Lid insert diameter",
    "unit": "mm",
    "note": "Subtracts a clearance from each side.",
    "formula": "a-2*b"
  },
  {
    "title": "Bowl Dome",
    "slug": "bowl-dome",
    "prompt": "Model the volume of a spherical-cap bowl.",
    "inputs": [
      {
        "label": "Rim radius (cm)",
        "min": 4.0,
        "max": 24.0,
        "value": 10.0,
        "step": 1
      },
      {
        "label": "Depth (cm)",
        "min": 2.0,
        "max": 16.0,
        "value": 6.0,
        "step": 1
      }
    ],
    "result": "Bowl volume",
    "unit": "mL",
    "note": "Uses internal dimensions and a spherical-cap shape.",
    "formula": "Math.PI*b*(3*a*a+b*b)/6"
  },
  {
    "title": "Kiln Ledger",
    "slug": "kiln-ledger",
    "prompt": "Distribute a firing charge by shelf share.",
    "inputs": [
      {
        "label": "Firing charge ($)",
        "min": 10.0,
        "max": 180.0,
        "value": 65.0,
        "step": 1
      },
      {
        "label": "Shelf share (%)",
        "min": 1.0,
        "max": 100.0,
        "value": 35.0,
        "step": 1
      }
    ],
    "result": "Allocated cost",
    "unit": "$",
    "note": "Allocation follows occupied shelf share.",
    "formula": "a*b/100"
  }
].map((study, index) => ({ ...study, calculate: calculate[index] }))
