export const collection = {
  "name": "Crumb Ledger",
  "topic": "Bakery",
  "accent": "#ffce84",
  "ink": "#542e28",
  "description": "Scale dough, compare yields and plan a bakery shift.",
  "family": "grain",
  "repo": "crumb-ledger"
}
const calculate = [
  (a, b) => a*b/100,
  (a, b) => Math.floor(1000*a/b),
  (a, b) => a*(1-b/100),
  (a, b) => a*b*9/1000,
  (a, b) => a/(1+b/100),
  (a, b) => Math.floor((60+b)/(a+b))*Math.floor((40+b)/(a+b)),
  (a, b) => b/a,
  (a, b) => b*a/100+9*(1-a/100),
  (a, b) => a/b,
  (a, b) => Math.ceil(a*1000/b),
  (a, b) => Math.PI*(a/2)**2*b,
  (a, b) => 10*a*b,
  (a, b) => 28*Math.ceil(a/b),
  (a, b) => Math.floor((10*a-20)/b),
  (a, b) => Math.ceil(a*b/60)
]
export const studies = [
  {
    "title": "Hydration Bench",
    "slug": "hydration-bench",
    "prompt": "Mix flour and water by baker's percentage.",
    "inputs": [
      {
        "label": "Flour (g)",
        "min": 100.0,
        "max": 3000.0,
        "value": 800.0,
        "step": 1
      },
      {
        "label": "Hydration (%)",
        "min": 45.0,
        "max": 95.0,
        "value": 68.0,
        "step": 1
      }
    ],
    "result": "Water required",
    "unit": "g",
    "note": "Water is expressed as a percentage of flour mass.",
    "formula": "a*b/100"
  },
  {
    "title": "Loaf Division",
    "slug": "loaf-division",
    "prompt": "Divide a batch into equal pieces.",
    "inputs": [
      {
        "label": "Dough mass (kg)",
        "min": 1.0,
        "max": 40.0,
        "value": 12.0,
        "step": 1
      },
      {
        "label": "Piece mass (g)",
        "min": 100.0,
        "max": 1200.0,
        "value": 720.0,
        "step": 1
      }
    ],
    "result": "Whole loaves",
    "unit": "loaves",
    "note": "Round down to complete dough pieces.",
    "formula": "Math.floor(1000*a/b)"
  },
  {
    "title": "Bake Loss",
    "slug": "bake-loss",
    "prompt": "Compare dough weight with finished bread weight.",
    "inputs": [
      {
        "label": "Raw dough (g)",
        "min": 200.0,
        "max": 2000.0,
        "value": 900.0,
        "step": 1
      },
      {
        "label": "Mass loss (%)",
        "min": 5.0,
        "max": 28.0,
        "value": 14.0,
        "step": 1
      }
    ],
    "result": "Finished loaf",
    "unit": "g",
    "note": "Mass loss refers to the initial dough weight.",
    "formula": "a*(1-b/100)"
  },
  {
    "title": "Tin Volume",
    "slug": "tin-volume",
    "prompt": "Size a rectangular loaf tin.",
    "inputs": [
      {
        "label": "Inside length (cm)",
        "min": 12.0,
        "max": 42.0,
        "value": 24.0,
        "step": 1
      },
      {
        "label": "Inside width (cm)",
        "min": 6.0,
        "max": 16.0,
        "value": 10.0,
        "step": 1
      }
    ],
    "result": "Volume",
    "unit": "L",
    "note": "Assumes straight sides and a fixed internal depth of 9 cm.",
    "formula": "a*b*9/1000"
  },
  {
    "title": "Preferment",
    "slug": "preferment",
    "prompt": "Calculate flour held in a poolish.",
    "inputs": [
      {
        "label": "Poolish mass (g)",
        "min": 100.0,
        "max": 2000.0,
        "value": 650.0,
        "step": 1
      },
      {
        "label": "Hydration (%)",
        "min": 70.0,
        "max": 125.0,
        "value": 100.0,
        "step": 1
      }
    ],
    "result": "Prefermented flour",
    "unit": "g",
    "note": "Poolish contains flour and water in the selected proportion.",
    "formula": "a/(1+b/100)"
  },
  {
    "title": "Roll Tray",
    "slug": "roll-tray",
    "prompt": "Fit rows of rolls onto a sheet.",
    "inputs": [
      {
        "label": "Roll diameter (cm)",
        "min": 3.0,
        "max": 11.0,
        "value": 6.0,
        "step": 1
      },
      {
        "label": "Gap (cm)",
        "min": 0.5,
        "max": 3.0,
        "value": 1.0,
        "step": 0.1
      }
    ],
    "result": "Maximum rolls",
    "unit": "rolls",
    "note": "A rectangular grid on a 60 by 40 cm tray.",
    "formula": "Math.floor((60+b)/(a+b))*Math.floor((40+b)/(a+b))"
  },
  {
    "title": "Recipe Factor",
    "slug": "recipe-factor",
    "prompt": "Resize every ingredient by the same factor.",
    "inputs": [
      {
        "label": "Original yield",
        "min": 4.0,
        "max": 60.0,
        "value": 12.0,
        "step": 1
      },
      {
        "label": "Requested yield",
        "min": 4.0,
        "max": 150.0,
        "value": 30.0,
        "step": 1
      }
    ],
    "result": "Scale factor",
    "unit": "×",
    "note": "Multiply each ingredient quantity by this factor.",
    "formula": "b/a"
  },
  {
    "title": "Flour Blend",
    "slug": "flour-blend",
    "prompt": "Find protein concentration in a two-flour mix.",
    "inputs": [
      {
        "label": "Strong flour share (%)",
        "min": 0.0,
        "max": 100.0,
        "value": 55.0,
        "step": 1
      },
      {
        "label": "Strong flour protein (%)",
        "min": 11.0,
        "max": 16.0,
        "value": 13.0,
        "step": 1
      }
    ],
    "result": "Blend protein",
    "unit": "%",
    "note": "The second flour contains 9% protein.",
    "formula": "b*a/100+9*(1-a/100)"
  },
  {
    "title": "Batch Cost",
    "slug": "batch-cost",
    "prompt": "Estimate ingredient cost per pastry.",
    "inputs": [
      {
        "label": "Ingredient bill ($)",
        "min": 5.0,
        "max": 220.0,
        "value": 62.0,
        "step": 1
      },
      {
        "label": "Saleable pastries",
        "min": 5.0,
        "max": 150.0,
        "value": 48.0,
        "step": 1
      }
    ],
    "result": "Ingredient cost",
    "unit": "$/piece",
    "note": "Spreads the ingredient bill across saleable pieces.",
    "formula": "a/b"
  },
  {
    "title": "Bag Fill",
    "slug": "bag-fill",
    "prompt": "Choose a bag count for a wholesale order.",
    "inputs": [
      {
        "label": "Order weight (kg)",
        "min": 1.0,
        "max": 90.0,
        "value": 25.0,
        "step": 1
      },
      {
        "label": "Bag capacity (g)",
        "min": 100.0,
        "max": 2000.0,
        "value": 500.0,
        "step": 1
      }
    ],
    "result": "Bags required",
    "unit": "bags",
    "note": "The final bag may be partially filled.",
    "formula": "Math.ceil(a*1000/b)"
  },
  {
    "title": "Glaze Coat",
    "slug": "glaze-coat",
    "prompt": "Scale a coating for a batch of round cakes.",
    "inputs": [
      {
        "label": "Cake diameter (cm)",
        "min": 10.0,
        "max": 35.0,
        "value": 20.0,
        "step": 1
      },
      {
        "label": "Cake count",
        "min": 1.0,
        "max": 24.0,
        "value": 6.0,
        "step": 1
      }
    ],
    "result": "Top area",
    "unit": "cm²",
    "note": "Covers circular tops only.",
    "formula": "Math.PI*(a/2)**2*b"
  },
  {
    "title": "Salt Measure",
    "slug": "salt-measure",
    "prompt": "Calculate salt from total flour weight.",
    "inputs": [
      {
        "label": "Flour mass (kg)",
        "min": 0.5,
        "max": 40.0,
        "value": 7.0,
        "step": 0.1
      },
      {
        "label": "Salt (% of flour)",
        "min": 0.5,
        "max": 3.0,
        "value": 1.9,
        "step": 0.1
      }
    ],
    "result": "Salt mass",
    "unit": "g",
    "note": "Uses baker's percentage by mass.",
    "formula": "10*a*b"
  },
  {
    "title": "Oven Rotation",
    "slug": "oven-rotation",
    "prompt": "Plan consecutive oven loads.",
    "inputs": [
      {
        "label": "Trays",
        "min": 1.0,
        "max": 75.0,
        "value": 26.0,
        "step": 1
      },
      {
        "label": "Trays per load",
        "min": 1.0,
        "max": 12.0,
        "value": 4.0,
        "step": 1
      }
    ],
    "result": "Oven time",
    "unit": "min",
    "note": "Each load takes 28 minutes including turnover.",
    "formula": "28*Math.ceil(a/b)"
  },
  {
    "title": "Crumb Yield",
    "slug": "crumb-yield",
    "prompt": "Estimate usable slices per loaf.",
    "inputs": [
      {
        "label": "Loaf length (cm)",
        "min": 15.0,
        "max": 45.0,
        "value": 30.0,
        "step": 1
      },
      {
        "label": "Slice thickness (mm)",
        "min": 8.0,
        "max": 28.0,
        "value": 14.0,
        "step": 1
      }
    ],
    "result": "Whole slices",
    "unit": "slices",
    "note": "Allows 10 mm at each end for the heels.",
    "formula": "Math.floor((10*a-20)/b)"
  },
  {
    "title": "Cooling Rack",
    "slug": "cooling-rack",
    "prompt": "Size the rack space for production.",
    "inputs": [
      {
        "label": "Loaves per hour",
        "min": 4.0,
        "max": 160.0,
        "value": 54.0,
        "step": 1
      },
      {
        "label": "Cooling time (min)",
        "min": 10.0,
        "max": 120.0,
        "value": 50.0,
        "step": 1
      }
    ],
    "result": "Spaces needed",
    "unit": "spaces",
    "note": "Assumes steady throughput and one rack space per loaf.",
    "formula": "Math.ceil(a*b/60)"
  }
].map((study, index) => ({ ...study, calculate: calculate[index] }))
