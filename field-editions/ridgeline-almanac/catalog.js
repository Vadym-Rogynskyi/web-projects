export const collection = {
  "name": "Ridgeline Almanac",
  "topic": "Trail planning",
  "accent": "#c8ff76",
  "ink": "#203d30",
  "description": "Contours, distances and daylight for a day on foot.",
  "family": "contour",
  "repo": "ridgeline-almanac"
}
const calculate = [
  (a, b) => a/(10*b),
  (a, b) => a/b,
  (a, b) => a*b/100,
  (a, b) => a/(10*b),
  (a, b) => Math.atan(a/(1000*b))*180/Math.PI,
  (a, b) => 100*a/b,
  (a, b) => 100000*a/b,
  (a, b) => a*(1+b/60),
  (a, b) => Math.hypot(a,b/1000),
  (a, b) => Math.ceil(a*1000/b),
  (a, b) => a-b,
  (a, b) => 3600/(60*a+b),
  (a, b) => 6/a+6/b,
  (a, b) => a/b,
  (a, b) => a*b
]
export const studies = [
  {
    "title": "Climb Grade",
    "slug": "climb-grade",
    "prompt": "Compare the rise of a trail with its horizontal run.",
    "inputs": [
      {
        "label": "Rise (m)",
        "min": 10.0,
        "max": 900.0,
        "value": 300.0,
        "step": 1
      },
      {
        "label": "Horizontal run (km)",
        "min": 0.5,
        "max": 12.0,
        "value": 4.0,
        "step": 0.1
      }
    ],
    "result": "Average grade",
    "unit": "%",
    "note": "Grade uses horizontal distance. A 100 m rise over 1 km gives 10%.",
    "formula": "a/(10*b)"
  },
  {
    "title": "Trail Clock",
    "slug": "trail-clock",
    "prompt": "Estimate walking time at a steady pace.",
    "inputs": [
      {
        "label": "Route length (km)",
        "min": 1.0,
        "max": 40.0,
        "value": 14.0,
        "step": 1
      },
      {
        "label": "Walking speed (km/h)",
        "min": 1.0,
        "max": 8.0,
        "value": 4.0,
        "step": 0.1
      }
    ],
    "result": "Moving time",
    "unit": "h",
    "note": "Divide trail length by moving speed. Stops are separate.",
    "formula": "a/b"
  },
  {
    "title": "Map Measure",
    "slug": "map-measure",
    "prompt": "Turn a paper-map measurement into ground distance.",
    "inputs": [
      {
        "label": "Map length (cm)",
        "min": 1.0,
        "max": 35.0,
        "value": 9.0,
        "step": 1
      },
      {
        "label": "Scale denominator (thousands)",
        "min": 5.0,
        "max": 100.0,
        "value": 25.0,
        "step": 1
      }
    ],
    "result": "Ground distance",
    "unit": "km",
    "note": "One centimeter at 1 to 25,000 represents 250 m.",
    "formula": "a*b/100"
  },
  {
    "title": "Switchback",
    "slug": "switchback",
    "prompt": "Find the horizontal run needed for a target trail grade.",
    "inputs": [
      {
        "label": "Elevation gain (m)",
        "min": 10.0,
        "max": 900.0,
        "value": 240.0,
        "step": 1
      },
      {
        "label": "Target grade (%)",
        "min": 2.0,
        "max": 25.0,
        "value": 8.0,
        "step": 1
      }
    ],
    "result": "Required run",
    "unit": "km",
    "note": "The total horizontal run is independent of the number of turns.",
    "formula": "a/(10*b)"
  },
  {
    "title": "Summit Angle",
    "slug": "summit-angle",
    "prompt": "Find the angle to a peak from a viewpoint.",
    "inputs": [
      {
        "label": "Height above you (m)",
        "min": 50.0,
        "max": 2500.0,
        "value": 740.0,
        "step": 1
      },
      {
        "label": "Horizontal distance (km)",
        "min": 0.5,
        "max": 20.0,
        "value": 5.0,
        "step": 0.1
      }
    ],
    "result": "Elevation angle",
    "unit": "°",
    "note": "Uses a right triangle and a level horizontal reference.",
    "formula": "Math.atan(a/(1000*b))*180/Math.PI"
  },
  {
    "title": "Pack Ratio",
    "slug": "pack-ratio",
    "prompt": "Compare a loaded backpack with body mass.",
    "inputs": [
      {
        "label": "Pack mass (kg)",
        "min": 1.0,
        "max": 28.0,
        "value": 9.0,
        "step": 1
      },
      {
        "label": "Body mass (kg)",
        "min": 40.0,
        "max": 120.0,
        "value": 75.0,
        "step": 1
      }
    ],
    "result": "Mass ratio",
    "unit": "%",
    "note": "A descriptive ratio for comparing pack loads.",
    "formula": "100*a/b"
  },
  {
    "title": "Trail Steps",
    "slug": "trail-steps",
    "prompt": "Convert walked distance to a step count.",
    "inputs": [
      {
        "label": "Distance (km)",
        "min": 1.0,
        "max": 35.0,
        "value": 12.0,
        "step": 1
      },
      {
        "label": "Average step (cm)",
        "min": 40.0,
        "max": 100.0,
        "value": 76.0,
        "step": 1
      }
    ],
    "result": "Estimated steps",
    "unit": "steps",
    "note": "A step runs from one footfall to the next.",
    "formula": "100000*a/b"
  },
  {
    "title": "Rest Budget",
    "slug": "rest-budget",
    "prompt": "Add scheduled breaks to an outing.",
    "inputs": [
      {
        "label": "Moving time (h)",
        "min": 1.0,
        "max": 12.0,
        "value": 5.0,
        "step": 1
      },
      {
        "label": "Rest per moving hour (min)",
        "min": 0.0,
        "max": 30.0,
        "value": 10.0,
        "step": 1
      }
    ],
    "result": "Elapsed time",
    "unit": "h",
    "note": "Breaks are spread evenly across moving hours.",
    "formula": "a*(1+b/60)"
  },
  {
    "title": "Ridge Profile",
    "slug": "ridge-profile",
    "prompt": "Calculate a straight sloping segment from its rise and run.",
    "inputs": [
      {
        "label": "Run (km)",
        "min": 0.5,
        "max": 15.0,
        "value": 3.0,
        "step": 0.1
      },
      {
        "label": "Rise (m)",
        "min": 20.0,
        "max": 1600.0,
        "value": 600.0,
        "step": 1
      }
    ],
    "result": "Sloping length",
    "unit": "km",
    "note": "Uses the Pythagorean theorem for a straight segment.",
    "formula": "Math.hypot(a,b/1000)"
  },
  {
    "title": "Blaze Count",
    "slug": "blaze-count",
    "prompt": "Plan markers on an evenly marked loop.",
    "inputs": [
      {
        "label": "Loop length (km)",
        "min": 1.0,
        "max": 30.0,
        "value": 8.0,
        "step": 1
      },
      {
        "label": "Maximum spacing (m)",
        "min": 20.0,
        "max": 300.0,
        "value": 100.0,
        "step": 1
      }
    ],
    "result": "Markers",
    "unit": "markers",
    "note": "The starting point and finish share one marker.",
    "formula": "Math.ceil(a*1000/b)"
  },
  {
    "title": "Daylight Margin",
    "slug": "daylight-margin",
    "prompt": "Compare available daylight with expected outing time.",
    "inputs": [
      {
        "label": "Daylight available (h)",
        "min": 1.0,
        "max": 16.0,
        "value": 9.0,
        "step": 1
      },
      {
        "label": "Planned duration (h)",
        "min": 1.0,
        "max": 16.0,
        "value": 6.0,
        "step": 1
      }
    ],
    "result": "Time margin",
    "unit": "h",
    "note": "A negative margin means the plan extends past the daylight allowance.",
    "formula": "a-b"
  },
  {
    "title": "Pace Card",
    "slug": "pace-card",
    "prompt": "Convert pace per kilometer to speed.",
    "inputs": [
      {
        "label": "Minutes per km",
        "min": 3.0,
        "max": 25.0,
        "value": 12.0,
        "step": 1
      },
      {
        "label": "Extra seconds per km",
        "min": 0.0,
        "max": 59.0,
        "value": 30.0,
        "step": 1
      }
    ],
    "result": "Walking speed",
    "unit": "km/h",
    "note": "Converts a pace entered as minutes and seconds.",
    "formula": "3600/(60*a+b)"
  },
  {
    "title": "Ridge Relay",
    "slug": "ridge-relay",
    "prompt": "Estimate the moving time for a two-stage hike.",
    "inputs": [
      {
        "label": "Outbound speed (km/h)",
        "min": 1.0,
        "max": 7.0,
        "value": 3.0,
        "step": 1
      },
      {
        "label": "Return speed (km/h)",
        "min": 1.0,
        "max": 9.0,
        "value": 5.0,
        "step": 1
      }
    ],
    "result": "Round trip time",
    "unit": "h",
    "note": "The example route covers 6 km each way.",
    "formula": "6/a+6/b"
  },
  {
    "title": "Elevation Density",
    "slug": "elevation-density",
    "prompt": "Compare the climbing demand of different routes.",
    "inputs": [
      {
        "label": "Total ascent (m)",
        "min": 20.0,
        "max": 2500.0,
        "value": 850.0,
        "step": 1
      },
      {
        "label": "Distance (km)",
        "min": 2.0,
        "max": 50.0,
        "value": 18.0,
        "step": 1
      }
    ],
    "result": "Ascent density",
    "unit": "m/km",
    "note": "Total ascent includes every uphill segment.",
    "formula": "a/b"
  },
  {
    "title": "Contour Ladder",
    "slug": "contour-ladder",
    "prompt": "Read vertical gain from crossed contour intervals.",
    "inputs": [
      {
        "label": "Intervals crossed",
        "min": 1.0,
        "max": 75.0,
        "value": 18.0,
        "step": 1
      },
      {
        "label": "Contour interval (m)",
        "min": 2.0,
        "max": 50.0,
        "value": 20.0,
        "step": 1
      }
    ],
    "result": "Height change",
    "unit": "m",
    "note": "Assumes each interval is crossed in the uphill direction.",
    "formula": "a*b"
  }
].map((study, index) => ({ ...study, calculate: calculate[index] }))
