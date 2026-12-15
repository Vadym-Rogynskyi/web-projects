export const collection = {
  "name": "Joinery Papers",
  "topic": "Woodworking geometry",
  "accent": "#f2bd80",
  "ink": "#463a2c",
  "description": "Lay out panels, frames and sheet stock at the workbench.",
  "family": "stack",
  "repo": "joinery-papers"
}
const calculate = [
  (a, b) => 1.5*a*b/12,
  (a, b) => Math.floor(a/(b+3)),
  (a, b) => a-2*b,
  (a, b) => Math.hypot(a,b),
  (a, b) => a*b/1000,
  (a, b) => a-2*b,
  (a, b) => a/(b-1),
  (a, b) => (a-18*b)/(b+1),
  (a, b) => a*b*.68,
  (a, b) => b/(2*Math.sin(Math.PI/a)),
  (a, b) => a*b,
  (a, b) => Math.PI*(a/2)**2*b/1e6,
  (a, b) => Math.ceil(a/b),
  (a, b) => a*b/(1.22*2.44),
  (a, b) => (a-b)/2
]
export const studies = [
  {
    "title": "Board Foot",
    "slug": "board-foot",
    "prompt": "Estimate lumber volume using the board-foot convention.",
    "inputs": [
      {
        "label": "Width (in)",
        "min": 2.0,
        "max": 18.0,
        "value": 8.0,
        "step": 1
      },
      {
        "label": "Length (ft)",
        "min": 2.0,
        "max": 18.0,
        "value": 9.0,
        "step": 1
      }
    ],
    "result": "Board feet",
    "unit": "bd ft",
    "note": "Assumes a board 1.5 inches thick.",
    "formula": "1.5*a*b/12"
  },
  {
    "title": "Cut Yield",
    "slug": "cut-yield",
    "prompt": "Find how many pieces fit on a stock board.",
    "inputs": [
      {
        "label": "Stock length (mm)",
        "min": 600.0,
        "max": 5000.0,
        "value": 2400.0,
        "step": 1
      },
      {
        "label": "Piece length (mm)",
        "min": 80.0,
        "max": 900.0,
        "value": 460.0,
        "step": 1
      }
    ],
    "result": "Complete pieces",
    "unit": "pieces",
    "note": "Allows 3 mm kerf for each piece cut.",
    "formula": "Math.floor(a/(b+3))"
  },
  {
    "title": "Frame Rail",
    "slug": "frame-rail",
    "prompt": "Size the rails between frame stiles.",
    "inputs": [
      {
        "label": "Outside width (mm)",
        "min": 250.0,
        "max": 1600.0,
        "value": 720.0,
        "step": 1
      },
      {
        "label": "Stile width (mm)",
        "min": 25.0,
        "max": 105.0,
        "value": 62.0,
        "step": 1
      }
    ],
    "result": "Shoulder span",
    "unit": "mm",
    "note": "Between the two inside faces of the stiles.",
    "formula": "a-2*b"
  },
  {
    "title": "Diagonal Check",
    "slug": "diagonal-check",
    "prompt": "Calculate a reference diagonal for a rectangle.",
    "inputs": [
      {
        "label": "Width (mm)",
        "min": 120.0,
        "max": 1800.0,
        "value": 680.0,
        "step": 1
      },
      {
        "label": "Height (mm)",
        "min": 120.0,
        "max": 1800.0,
        "value": 920.0,
        "step": 1
      }
    ],
    "result": "Diagonal",
    "unit": "mm",
    "note": "Square corners form a right triangle across the panel.",
    "formula": "Math.hypot(a,b)"
  },
  {
    "title": "Edge Band",
    "slug": "edge-band",
    "prompt": "Estimate banding for a run of shelf fronts.",
    "inputs": [
      {
        "label": "Shelf width (mm)",
        "min": 300.0,
        "max": 1600.0,
        "value": 780.0,
        "step": 1
      },
      {
        "label": "Shelf count",
        "min": 1.0,
        "max": 40.0,
        "value": 12.0,
        "step": 1
      }
    ],
    "result": "Banding length",
    "unit": "m",
    "note": "One front edge per shelf.",
    "formula": "a*b/1000"
  },
  {
    "title": "Drawer Fit",
    "slug": "drawer-fit",
    "prompt": "Set a drawer's outside width from its opening.",
    "inputs": [
      {
        "label": "Opening width (mm)",
        "min": 200.0,
        "max": 1100.0,
        "value": 560.0,
        "step": 1
      },
      {
        "label": "Side clearance (mm)",
        "min": 2.0,
        "max": 18.0,
        "value": 12.5,
        "step": 0.1
      }
    ],
    "result": "Drawer width",
    "unit": "mm",
    "note": "Clearance is allowed on both sides.",
    "formula": "a-2*b"
  },
  {
    "title": "Hole Spacing",
    "slug": "hole-spacing",
    "prompt": "Space equally sized holes between endpoints.",
    "inputs": [
      {
        "label": "Center span (mm)",
        "min": 60.0,
        "max": 1000.0,
        "value": 480.0,
        "step": 1
      },
      {
        "label": "Hole count",
        "min": 2.0,
        "max": 30.0,
        "value": 9.0,
        "step": 1
      }
    ],
    "result": "Center interval",
    "unit": "mm",
    "note": "First and last centers sit at the ends of the span.",
    "formula": "a/(b-1)"
  },
  {
    "title": "Shelf Pitch",
    "slug": "shelf-pitch",
    "prompt": "Divide a cabinet into equal clear openings.",
    "inputs": [
      {
        "label": "Interior height (mm)",
        "min": 600.0,
        "max": 2400.0,
        "value": 1500.0,
        "step": 1
      },
      {
        "label": "Shelf count",
        "min": 1.0,
        "max": 12.0,
        "value": 4.0,
        "step": 1
      }
    ],
    "result": "Clear opening",
    "unit": "mm",
    "note": "Each intermediate shelf is 18 mm thick.",
    "formula": "(a-18*b)/(b+1)"
  },
  {
    "title": "Panel Weight",
    "slug": "panel-weight",
    "prompt": "Estimate mass of a sheet panel.",
    "inputs": [
      {
        "label": "Area (m²)",
        "min": 0.1,
        "max": 5.0,
        "value": 1.44,
        "step": 0.01
      },
      {
        "label": "Thickness (mm)",
        "min": 3.0,
        "max": 40.0,
        "value": 18.0,
        "step": 1
      }
    ],
    "result": "Panel mass",
    "unit": "kg",
    "note": "Uses a uniform density of 680 kg per cubic meter.",
    "formula": "a*b*.68"
  },
  {
    "title": "Mitre Ring",
    "slug": "mitre-ring",
    "prompt": "Find the outer radius of a regular polygon from one side.",
    "inputs": [
      {
        "label": "Side count",
        "min": 3.0,
        "max": 24.0,
        "value": 8.0,
        "step": 1
      },
      {
        "label": "Side length (mm)",
        "min": 30.0,
        "max": 450.0,
        "value": 150.0,
        "step": 1
      }
    ],
    "result": "Outer radius",
    "unit": "mm",
    "note": "Radius from center to a vertex of the regular polygon.",
    "formula": "b/(2*Math.sin(Math.PI/a))"
  },
  {
    "title": "Glue Spread",
    "slug": "glue-spread",
    "prompt": "Estimate adhesive mass across a lamination.",
    "inputs": [
      {
        "label": "Bond area (m²)",
        "min": 0.1,
        "max": 8.0,
        "value": 1.8,
        "step": 0.1
      },
      {
        "label": "Spread (g/m²)",
        "min": 70.0,
        "max": 330.0,
        "value": 180.0,
        "step": 1
      }
    ],
    "result": "Adhesive mass",
    "unit": "g",
    "note": "The spread rate covers the full bond line.",
    "formula": "a*b"
  },
  {
    "title": "Round Stock",
    "slug": "round-stock",
    "prompt": "Estimate volume of a cylindrical blank.",
    "inputs": [
      {
        "label": "Diameter (mm)",
        "min": 15.0,
        "max": 220.0,
        "value": 78.0,
        "step": 1
      },
      {
        "label": "Length (mm)",
        "min": 80.0,
        "max": 1500.0,
        "value": 380.0,
        "step": 1
      }
    ],
    "result": "Blank volume",
    "unit": "L",
    "note": "Cylinder volume before shaping.",
    "formula": "Math.PI*(a/2)**2*b/1e6"
  },
  {
    "title": "Veneer Match",
    "slug": "veneer-match",
    "prompt": "Estimate sequential leaves needed for a panel.",
    "inputs": [
      {
        "label": "Panel width (mm)",
        "min": 200.0,
        "max": 1800.0,
        "value": 920.0,
        "step": 1
      },
      {
        "label": "Leaf width (mm)",
        "min": 40.0,
        "max": 300.0,
        "value": 145.0,
        "step": 1
      }
    ],
    "result": "Veneer leaves",
    "unit": "leaves",
    "note": "Assumes full usable leaf width with trimmed joints.",
    "formula": "Math.ceil(a/b)"
  },
  {
    "title": "Sheet Fraction",
    "slug": "sheet-fraction",
    "prompt": "Compare required panel area with a standard sheet.",
    "inputs": [
      {
        "label": "Panel area (m²)",
        "min": 0.1,
        "max": 2.8,
        "value": 0.64,
        "step": 0.01
      },
      {
        "label": "Panel count",
        "min": 1.0,
        "max": 40.0,
        "value": 8.0,
        "step": 1
      }
    ],
    "result": "Area equivalent",
    "unit": "sheets",
    "note": "Area-only estimate. Actual nesting can require more sheets.",
    "formula": "a*b/(1.22*2.44)"
  },
  {
    "title": "Reveal Gauge",
    "slug": "reveal-gauge",
    "prompt": "Set the reveal around an inset door.",
    "inputs": [
      {
        "label": "Opening height (mm)",
        "min": 300.0,
        "max": 1800.0,
        "value": 880.0,
        "step": 1
      },
      {
        "label": "Door height (mm)",
        "min": 280.0,
        "max": 1780.0,
        "value": 874.0,
        "step": 1
      }
    ],
    "result": "Reveal per end",
    "unit": "mm",
    "note": "A negative reveal indicates an oversized door.",
    "formula": "(a-b)/2"
  }
].map((study, index) => ({ ...study, calculate: calculate[index] }))
