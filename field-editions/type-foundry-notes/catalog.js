export const collection = {
  "name": "Type Foundry Notes",
  "topic": "Editorial design",
  "accent": "#f5b1f3",
  "ink": "#382642",
  "description": "Plan type scales, page grids and print runs.",
  "family": "glyph",
  "repo": "type-foundry-notes"
}
const calculate = [
  (a, b) => a*b**4,
  (a, b) => (a-24-(b-1)*4)/b,
  (a, b) => a*b,
  (a, b) => a*b/2000,
  (a, b) => Math.floor(a/b),
  (a, b) => (a+2*b)*(210+2*b)/100,
  (a, b) => a/b,
  (a, b) => Math.floor(a/(0.5*b)),
  (a, b) => a*.210*.297*b/100,
  (a, b) => Math.ceil(a/b),
  (a, b) => (a-1)*b*32,
  (a, b) => 180-a-b,
  (a, b) => Math.ceil(a/b),
  (a, b) => a*32+(a-1)*b,
  (a, b) => a*b/100
]
export const studies = [
  {
    "title": "Modular Ladder",
    "slug": "modular-ladder",
    "prompt": "Explore a typographic scale.",
    "inputs": [
      {
        "label": "Base size (px)",
        "min": 10.0,
        "max": 24.0,
        "value": 16.0,
        "step": 1
      },
      {
        "label": "Scale ratio",
        "min": 1.05,
        "max": 1.7,
        "value": 1.25,
        "step": 0.01
      }
    ],
    "result": "Fourth step",
    "unit": "px",
    "note": "Four successive multiplications above the base size.",
    "formula": "a*b**4"
  },
  {
    "title": "Column Office",
    "slug": "column-office",
    "prompt": "Divide a text area into equal columns.",
    "inputs": [
      {
        "label": "Page width (mm)",
        "min": 100.0,
        "max": 360.0,
        "value": 210.0,
        "step": 1
      },
      {
        "label": "Columns",
        "min": 2.0,
        "max": 12.0,
        "value": 4.0,
        "step": 1
      }
    ],
    "result": "Column width",
    "unit": "mm",
    "note": "Allows 12 mm side margins and 4 mm gutters.",
    "formula": "(a-24-(b-1)*4)/b"
  },
  {
    "title": "Line Rhythm",
    "slug": "line-rhythm",
    "prompt": "Set line height relative to type size.",
    "inputs": [
      {
        "label": "Type size (pt)",
        "min": 8.0,
        "max": 40.0,
        "value": 13.0,
        "step": 1
      },
      {
        "label": "Leading multiplier",
        "min": 1.0,
        "max": 2.2,
        "value": 1.45,
        "step": 0.01
      }
    ],
    "result": "Line height",
    "unit": "pt",
    "note": "Baseline-to-baseline distance in points.",
    "formula": "a*b"
  },
  {
    "title": "Spine Study",
    "slug": "spine-study",
    "prompt": "Estimate the thickness of a book block.",
    "inputs": [
      {
        "label": "Page count",
        "min": 40.0,
        "max": 800.0,
        "value": 240.0,
        "step": 1
      },
      {
        "label": "Paper caliper (µm)",
        "min": 45.0,
        "max": 200.0,
        "value": 98.0,
        "step": 1
      }
    ],
    "result": "Block thickness",
    "unit": "mm",
    "note": "Two printed pages per leaf. Binding and covers add thickness.",
    "formula": "a*b/2000"
  },
  {
    "title": "Baseline Grid",
    "slug": "baseline-grid",
    "prompt": "Fit full lines into a text frame.",
    "inputs": [
      {
        "label": "Frame height (pt)",
        "min": 120.0,
        "max": 850.0,
        "value": 520.0,
        "step": 1
      },
      {
        "label": "Line height (pt)",
        "min": 9.0,
        "max": 32.0,
        "value": 16.0,
        "step": 1
      }
    ],
    "result": "Full line boxes",
    "unit": "lines",
    "note": "Fits complete line-height boxes with no paragraph spacing.",
    "formula": "Math.floor(a/b)"
  },
  {
    "title": "Bleed Room",
    "slug": "bleed-room",
    "prompt": "Find overall sheet area including bleed.",
    "inputs": [
      {
        "label": "Trim width (mm)",
        "min": 85.0,
        "max": 320.0,
        "value": 148.0,
        "step": 1
      },
      {
        "label": "Bleed (mm)",
        "min": 0.0,
        "max": 8.0,
        "value": 3.0,
        "step": 1
      }
    ],
    "result": "Bleed area included",
    "unit": "cm²",
    "note": "The trim height stays at 210 mm.",
    "formula": "(a+2*b)*(210+2*b)/100"
  },
  {
    "title": "Reading Copy",
    "slug": "reading-copy",
    "prompt": "Estimate reading time for an article.",
    "inputs": [
      {
        "label": "Word count",
        "min": 200.0,
        "max": 20000.0,
        "value": 1800.0,
        "step": 1
      },
      {
        "label": "Reading rate (wpm)",
        "min": 80.0,
        "max": 400.0,
        "value": 220.0,
        "step": 1
      }
    ],
    "result": "Reading time",
    "unit": "min",
    "note": "Assumes continuous reading at the chosen rate.",
    "formula": "a/b"
  },
  {
    "title": "Character Measure",
    "slug": "character-measure",
    "prompt": "Estimate average characters per line.",
    "inputs": [
      {
        "label": "Measure (px)",
        "min": 200.0,
        "max": 1000.0,
        "value": 620.0,
        "step": 1
      },
      {
        "label": "Type size (px)",
        "min": 12.0,
        "max": 32.0,
        "value": 18.0,
        "step": 1
      }
    ],
    "result": "Line length",
    "unit": "chars",
    "note": "Uses half an em as average character advance.",
    "formula": "Math.floor(a/(0.5*b))"
  },
  {
    "title": "Ink Coverage",
    "slug": "ink-coverage",
    "prompt": "Estimate printed inked area.",
    "inputs": [
      {
        "label": "Sheet count",
        "min": 100.0,
        "max": 5000.0,
        "value": 1000.0,
        "step": 1
      },
      {
        "label": "Area coverage (%)",
        "min": 1.0,
        "max": 100.0,
        "value": 24.0,
        "step": 1
      }
    ],
    "result": "Inked area",
    "unit": "m²",
    "note": "One side of each A4 sheet receives the selected coverage.",
    "formula": "a*.210*.297*b/100"
  },
  {
    "title": "Imposition",
    "slug": "imposition",
    "prompt": "Calculate signatures required for a book.",
    "inputs": [
      {
        "label": "Page count",
        "min": 16.0,
        "max": 700.0,
        "value": 196.0,
        "step": 1
      },
      {
        "label": "Pages per signature",
        "min": 4.0,
        "max": 32.0,
        "value": 16.0,
        "step": 1
      }
    ],
    "result": "Signatures",
    "unit": "sets",
    "note": "Rounds up to a whole signature, allowing blank pages.",
    "formula": "Math.ceil(a/b)"
  },
  {
    "title": "Tracking Room",
    "slug": "tracking-room",
    "prompt": "Estimate added length from letter spacing.",
    "inputs": [
      {
        "label": "Character count",
        "min": 2.0,
        "max": 100.0,
        "value": 18.0,
        "step": 1
      },
      {
        "label": "Tracking (em)",
        "min": 0.0,
        "max": 0.22,
        "value": 0.045,
        "step": 0.001
      }
    ],
    "result": "Extra advance",
    "unit": "px",
    "note": "A 32 px font and one additional gap between letters.",
    "formula": "(a-1)*b*32"
  },
  {
    "title": "Spread Balance",
    "slug": "spread-balance",
    "prompt": "Compare inner and outer margins.",
    "inputs": [
      {
        "label": "Inner margin (mm)",
        "min": 8.0,
        "max": 40.0,
        "value": 15.0,
        "step": 1
      },
      {
        "label": "Outer margin (mm)",
        "min": 8.0,
        "max": 60.0,
        "value": 25.0,
        "step": 1
      }
    ],
    "result": "Text width",
    "unit": "mm",
    "note": "A single 180 mm page with independent margins.",
    "formula": "180-a-b"
  },
  {
    "title": "Copy Fit",
    "slug": "copy-fit",
    "prompt": "Estimate page count for a manuscript.",
    "inputs": [
      {
        "label": "Manuscript words",
        "min": 1000.0,
        "max": 100000.0,
        "value": 36000.0,
        "step": 1
      },
      {
        "label": "Words per page",
        "min": 100.0,
        "max": 600.0,
        "value": 300.0,
        "step": 1
      }
    ],
    "result": "Pages required",
    "unit": "pages",
    "note": "Treats all pages as full text pages.",
    "formula": "Math.ceil(a/b)"
  },
  {
    "title": "Caption Stack",
    "slug": "caption-stack",
    "prompt": "Calculate height for a series of captions.",
    "inputs": [
      {
        "label": "Caption count",
        "min": 2.0,
        "max": 25.0,
        "value": 8.0,
        "step": 1
      },
      {
        "label": "Gap between captions (px)",
        "min": 2.0,
        "max": 28.0,
        "value": 10.0,
        "step": 1
      }
    ],
    "result": "Stack height",
    "unit": "px",
    "note": "Every caption occupies two 16 px line boxes.",
    "formula": "a*32+(a-1)*b"
  },
  {
    "title": "Poster Ratio",
    "slug": "poster-ratio",
    "prompt": "Size a type headline against its canvas.",
    "inputs": [
      {
        "label": "Canvas width (px)",
        "min": 320.0,
        "max": 2560.0,
        "value": 1080.0,
        "step": 1
      },
      {
        "label": "Headline width (%)",
        "min": 20.0,
        "max": 100.0,
        "value": 84.0,
        "step": 1
      }
    ],
    "result": "Target width",
    "unit": "px",
    "note": "Sets the available headline span before fitting the text.",
    "formula": "a*b/100"
  }
].map((study, index) => ({ ...study, calculate: calculate[index] }))
