export const collection = {
  "name": "Silver Halide",
  "topic": "Photography",
  "accent": "#ffbd84",
  "ink": "#48291f",
  "description": "A darkroom of lens geometry, exposure and image arithmetic.",
  "family": "iris",
  "repo": "silver-halide"
}
const calculate = [
  (a, b) => 2*Math.atan(a/(2*b))*180/Math.PI,
  (a, b) => a/b,
  (a, b) => Math.log2(a*a*b),
  (a, b) => a*Math.pow(2,b)/1000,
  (a, b) => a/b,
  (a, b) => 1000*a/b,
  (a, b) => a*b/8,
  (a, b) => a/b,
  (a, b) => (a-1)*b/60,
  (a, b) => a*b,
  (a, b) => a/b,
  (a, b) => (280-(a-1)*b)/a,
  (a, b) => 2000/(a*b),
  (a, b) => Math.round(a/b),
  (a, b) => b/(10*a)
]
export const studies = [
  {
    "title": "Angle of View",
    "slug": "angle-of-view",
    "prompt": "See how sensor width and focal length shape the frame.",
    "inputs": [
      {
        "label": "Sensor width (mm)",
        "min": 5.0,
        "max": 54.0,
        "value": 36.0,
        "step": 1
      },
      {
        "label": "Focal length (mm)",
        "min": 12.0,
        "max": 250.0,
        "value": 50.0,
        "step": 1
      }
    ],
    "result": "Horizontal field",
    "unit": "°",
    "note": "Rectilinear lens model focused at infinity.",
    "formula": "2*Math.atan(a/(2*b))*180/Math.PI"
  },
  {
    "title": "Entrance Pupil",
    "slug": "entrance-pupil",
    "prompt": "Find the aperture diameter for a lens setting.",
    "inputs": [
      {
        "label": "Focal length (mm)",
        "min": 14.0,
        "max": 250.0,
        "value": 85.0,
        "step": 1
      },
      {
        "label": "F-number",
        "min": 1.0,
        "max": 22.0,
        "value": 4.0,
        "step": 0.1
      }
    ],
    "result": "Pupil diameter",
    "unit": "mm",
    "note": "F-number equals focal length divided by entrance pupil diameter.",
    "formula": "a/b"
  },
  {
    "title": "Exposure Value",
    "slug": "exposure-value",
    "prompt": "Compare aperture and shutter combinations at ISO 100.",
    "inputs": [
      {
        "label": "F-number",
        "min": 1.0,
        "max": 22.0,
        "value": 8.0,
        "step": 0.1
      },
      {
        "label": "Shutter denominator",
        "min": 1.0,
        "max": 2000.0,
        "value": 125.0,
        "step": 1
      }
    ],
    "result": "Exposure value",
    "unit": "EV",
    "note": "Shutter time is one divided by the denominator in seconds.",
    "formula": "Math.log2(a*a*b)"
  },
  {
    "title": "Neutral Density",
    "slug": "neutral-density",
    "prompt": "Choose a longer exposure with a neutral-density filter.",
    "inputs": [
      {
        "label": "Base exposure (ms)",
        "min": 1.0,
        "max": 1000.0,
        "value": 125.0,
        "step": 1
      },
      {
        "label": "Filter stops",
        "min": 0.0,
        "max": 12.0,
        "value": 6.0,
        "step": 1
      }
    ],
    "result": "Filtered time",
    "unit": "s",
    "note": "Every stop doubles the required exposure time.",
    "formula": "a*Math.pow(2,b)/1000"
  },
  {
    "title": "Print Wall",
    "slug": "print-wall",
    "prompt": "Estimate print width from file size and print density.",
    "inputs": [
      {
        "label": "Width (pixels)",
        "min": 800.0,
        "max": 16000.0,
        "value": 6000.0,
        "step": 1
      },
      {
        "label": "Print density (ppi)",
        "min": 72.0,
        "max": 600.0,
        "value": 300.0,
        "step": 1
      }
    ],
    "result": "Print width",
    "unit": "in",
    "note": "Print width is pixel width divided by pixels per inch.",
    "formula": "a/b"
  },
  {
    "title": "Pixel Pitch",
    "slug": "pixel-pitch",
    "prompt": "Compare pixel spacing across camera sensors.",
    "inputs": [
      {
        "label": "Sensor width (mm)",
        "min": 5.0,
        "max": 54.0,
        "value": 36.0,
        "step": 1
      },
      {
        "label": "Horizontal pixels",
        "min": 1000.0,
        "max": 15000.0,
        "value": 6000.0,
        "step": 1
      }
    ],
    "result": "Pixel pitch",
    "unit": "µm",
    "note": "Assumes equally spaced pixel centers across the active width.",
    "formula": "1000*a/b"
  },
  {
    "title": "Frame Buffer",
    "slug": "frame-buffer",
    "prompt": "Calculate the size of an uncompressed single-channel frame.",
    "inputs": [
      {
        "label": "Pixels (millions)",
        "min": 1.0,
        "max": 100.0,
        "value": 24.0,
        "step": 1
      },
      {
        "label": "Bits per sample",
        "min": 8.0,
        "max": 16.0,
        "value": 14.0,
        "step": 1
      }
    ],
    "result": "Packed frame",
    "unit": "MB",
    "note": "Uses decimal megabytes and packed samples. File headers add overhead.",
    "formula": "a*b/8"
  },
  {
    "title": "Time Lapse",
    "slug": "time-lapse",
    "prompt": "Convert an interval sequence to playback duration.",
    "inputs": [
      {
        "label": "Captured frames",
        "min": 48.0,
        "max": 4000.0,
        "value": 1200.0,
        "step": 1
      },
      {
        "label": "Playback rate (fps)",
        "min": 12.0,
        "max": 60.0,
        "value": 24.0,
        "step": 1
      }
    ],
    "result": "Clip length",
    "unit": "s",
    "note": "Each capture contributes one playback frame.",
    "formula": "a/b"
  },
  {
    "title": "Capture Window",
    "slug": "capture-window",
    "prompt": "Estimate time from the first exposure to the last.",
    "inputs": [
      {
        "label": "Frame count",
        "min": 2.0,
        "max": 1500.0,
        "value": 240.0,
        "step": 1
      },
      {
        "label": "Interval (s)",
        "min": 1.0,
        "max": 120.0,
        "value": 12.0,
        "step": 1
      }
    ],
    "result": "Capture span",
    "unit": "min",
    "note": "There is one fewer gap than captured frames.",
    "formula": "(a-1)*b/60"
  },
  {
    "title": "Crop Factor",
    "slug": "crop-factor",
    "prompt": "Match a lens field of view to a full-frame equivalent.",
    "inputs": [
      {
        "label": "Focal length (mm)",
        "min": 10.0,
        "max": 250.0,
        "value": 35.0,
        "step": 1
      },
      {
        "label": "Crop factor",
        "min": 1.0,
        "max": 4.0,
        "value": 1.5,
        "step": 0.1
      }
    ],
    "result": "Equivalent focal length",
    "unit": "mm",
    "note": "Assumes the same aspect ratio and equivalent angle of view.",
    "formula": "a*b"
  },
  {
    "title": "Macro Scale",
    "slug": "macro-scale",
    "prompt": "Estimate the object width that fits a sensor.",
    "inputs": [
      {
        "label": "Sensor width (mm)",
        "min": 5.0,
        "max": 54.0,
        "value": 36.0,
        "step": 1
      },
      {
        "label": "Magnification",
        "min": 0.1,
        "max": 5.0,
        "value": 1.0,
        "step": 0.1
      }
    ],
    "result": "Object width",
    "unit": "mm",
    "note": "At 1× magnification the object and its sensor image have the same width.",
    "formula": "a/b"
  },
  {
    "title": "Contact Sheet",
    "slug": "contact-sheet",
    "prompt": "Arrange thumbnails on a sheet with equal gutters.",
    "inputs": [
      {
        "label": "Columns",
        "min": 2.0,
        "max": 12.0,
        "value": 5.0,
        "step": 1
      },
      {
        "label": "Gutter (mm)",
        "min": 1.0,
        "max": 10.0,
        "value": 4.0,
        "step": 1
      }
    ],
    "result": "Thumbnail width",
    "unit": "mm",
    "note": "The printable sheet is 280 mm wide.",
    "formula": "(280-(a-1)*b)/a"
  },
  {
    "title": "Burst Reserve",
    "slug": "burst-reserve",
    "prompt": "Estimate the time before a camera buffer fills.",
    "inputs": [
      {
        "label": "Burst rate (fps)",
        "min": 4.0,
        "max": 30.0,
        "value": 12.0,
        "step": 1
      },
      {
        "label": "File size (MB)",
        "min": 5.0,
        "max": 100.0,
        "value": 32.0,
        "step": 1
      }
    ],
    "result": "Buffer duration",
    "unit": "s",
    "note": "Assumes 2,000 MB of empty buffer and no card writes during capture.",
    "formula": "2000/(a*b)"
  },
  {
    "title": "Aspect Crop",
    "slug": "aspect-crop",
    "prompt": "Find the retained height for a widescreen crop.",
    "inputs": [
      {
        "label": "Image width (px)",
        "min": 1000.0,
        "max": 12000.0,
        "value": 6000.0,
        "step": 1
      },
      {
        "label": "Target width-to-height ratio",
        "min": 1.0,
        "max": 3.0,
        "value": 1.8,
        "step": 0.1
      }
    ],
    "result": "Crop height",
    "unit": "px",
    "note": "The crop retains the full width of the original file.",
    "formula": "Math.round(a/b)"
  },
  {
    "title": "Copy Stand",
    "slug": "copy-stand",
    "prompt": "Set the reproduction scale for an artwork.",
    "inputs": [
      {
        "label": "Artwork width (cm)",
        "min": 5.0,
        "max": 120.0,
        "value": 42.0,
        "step": 1
      },
      {
        "label": "Sensor width (mm)",
        "min": 10.0,
        "max": 54.0,
        "value": 36.0,
        "step": 1
      }
    ],
    "result": "Reproduction ratio",
    "unit": "×",
    "note": "Fits the full artwork width onto the active sensor width.",
    "formula": "b/(10*a)"
  }
].map((study, index) => ({ ...study, calculate: calculate[index] }))
