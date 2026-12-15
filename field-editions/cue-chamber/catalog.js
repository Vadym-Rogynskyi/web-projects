export const collection = {
  "name": "Cue Chamber",
  "topic": "Stage and sound",
  "accent": "#c7a4ff",
  "ink": "#34234e",
  "description": "Explore the timing and geometry behind a stage production.",
  "family": "wave",
  "repo": "cue-chamber"
}
const calculate = [
  (a, b) => 1000*a/b,
  (a, b) => 60000/a/b,
  (a, b) => a*b+(a-1)*12,
  (a, b) => 2*a*Math.tan(b*Math.PI/360),
  (a, b) => a*b/60,
  (a, b) => a*2**(b/12),
  (a, b) => a*60*b*1000*3*2/1e6,
  (a, b) => 343*b/(2*a),
  (a, b) => a+(100-a)*b/100,
  (a, b) => 343*a/(343-b),
  (a, b) => Math.round(48000*60*b/a),
  (a, b) => a*b*192*192/1e6,
  (a, b) => 0.161*a/b,
  (a, b) => 10*a*Math.sin(b*Math.PI/180)/343,
  (a, b) => (60*a-b)/9
]
export const studies = [
  {
    "title": "Delay Tower",
    "slug": "delay-tower",
    "prompt": "Align a fill speaker with a more distant source.",
    "inputs": [
      {
        "label": "Extra path (m)",
        "min": 1.0,
        "max": 140.0,
        "value": 34.0,
        "step": 1
      },
      {
        "label": "Sound speed (m/s)",
        "min": 320.0,
        "max": 360.0,
        "value": 343.0,
        "step": 1
      }
    ],
    "result": "Delay",
    "unit": "ms",
    "note": "Delay equals the path-length difference divided by sound speed.",
    "formula": "1000*a/b"
  },
  {
    "title": "Beat Division",
    "slug": "beat-division",
    "prompt": "Translate tempo into note duration.",
    "inputs": [
      {
        "label": "Tempo (BPM)",
        "min": 45.0,
        "max": 220.0,
        "value": 120.0,
        "step": 1
      },
      {
        "label": "Subdivisions per beat",
        "min": 1.0,
        "max": 8.0,
        "value": 4.0,
        "step": 1
      }
    ],
    "result": "Note duration",
    "unit": "ms",
    "note": "A subdivision divides one musical beat into equal parts.",
    "formula": "60000/a/b"
  },
  {
    "title": "Set Builder",
    "slug": "set-builder",
    "prompt": "Balance a show's music and changeovers.",
    "inputs": [
      {
        "label": "Acts",
        "min": 2.0,
        "max": 14.0,
        "value": 6.0,
        "step": 1
      },
      {
        "label": "Set length (min)",
        "min": 8.0,
        "max": 80.0,
        "value": 32.0,
        "step": 1
      }
    ],
    "result": "Show length",
    "unit": "min",
    "note": "Allows 12 minutes between adjacent acts.",
    "formula": "a*b+(a-1)*12"
  },
  {
    "title": "Beam Pool",
    "slug": "beam-pool",
    "prompt": "Estimate a circular light pool at normal incidence.",
    "inputs": [
      {
        "label": "Throw distance (m)",
        "min": 1.0,
        "max": 30.0,
        "value": 8.0,
        "step": 1
      },
      {
        "label": "Beam angle (°)",
        "min": 5.0,
        "max": 90.0,
        "value": 36.0,
        "step": 1
      }
    ],
    "result": "Beam diameter",
    "unit": "m",
    "note": "Uses the full cone angle and a perpendicular target plane.",
    "formula": "2*a*Math.tan(b*Math.PI/360)"
  },
  {
    "title": "Reel Time",
    "slug": "reel-time",
    "prompt": "Calculate playback time for a cue sequence.",
    "inputs": [
      {
        "label": "Cue count",
        "min": 2.0,
        "max": 80.0,
        "value": 15.0,
        "step": 1
      },
      {
        "label": "Cue length (s)",
        "min": 2.0,
        "max": 90.0,
        "value": 16.0,
        "step": 1
      }
    ],
    "result": "Total time",
    "unit": "min",
    "note": "Cues run sequentially with no overlaps.",
    "formula": "a*b/60"
  },
  {
    "title": "Pitch Shift",
    "slug": "pitch-shift",
    "prompt": "Transpose a tone in equal temperament.",
    "inputs": [
      {
        "label": "Base pitch (Hz)",
        "min": 80.0,
        "max": 900.0,
        "value": 440.0,
        "step": 1
      },
      {
        "label": "Semitones",
        "min": -12.0,
        "max": 12.0,
        "value": 7.0,
        "step": 1
      }
    ],
    "result": "New pitch",
    "unit": "Hz",
    "note": "Twelve equal semitones span one octave.",
    "formula": "a*2**(b/12)"
  },
  {
    "title": "Stereo Store",
    "slug": "stereo-store",
    "prompt": "Size an uncompressed stereo recording.",
    "inputs": [
      {
        "label": "Duration (min)",
        "min": 1.0,
        "max": 180.0,
        "value": 45.0,
        "step": 1
      },
      {
        "label": "Sample rate (kHz)",
        "min": 32.0,
        "max": 192.0,
        "value": 48.0,
        "step": 1
      }
    ],
    "result": "Storage",
    "unit": "MB",
    "note": "Two channels at 24 bits per sample, excluding metadata.",
    "formula": "a*60*b*1000*3*2/1e6"
  },
  {
    "title": "Standing Wave",
    "slug": "standing-wave",
    "prompt": "Explore an axial room mode.",
    "inputs": [
      {
        "label": "Room length (m)",
        "min": 2.0,
        "max": 30.0,
        "value": 8.0,
        "step": 1
      },
      {
        "label": "Mode number",
        "min": 1.0,
        "max": 10.0,
        "value": 2.0,
        "step": 1
      }
    ],
    "result": "Mode frequency",
    "unit": "Hz",
    "note": "Ideal parallel rigid walls and sound speed of 343 m/s.",
    "formula": "343*b/(2*a)"
  },
  {
    "title": "Fade Desk",
    "slug": "fade-desk",
    "prompt": "Preview a linear crossfade between two light cues.",
    "inputs": [
      {
        "label": "Starting level (%)",
        "min": 0.0,
        "max": 100.0,
        "value": 20.0,
        "step": 1
      },
      {
        "label": "Fade progress (%)",
        "min": 0.0,
        "max": 100.0,
        "value": 50.0,
        "step": 1
      }
    ],
    "result": "Current level",
    "unit": "%",
    "note": "The destination cue is at full intensity.",
    "formula": "a+(100-a)*b/100"
  },
  {
    "title": "Doppler Stage",
    "slug": "doppler-stage",
    "prompt": "Estimate the tone from a moving stage prop.",
    "inputs": [
      {
        "label": "Source pitch (Hz)",
        "min": 100.0,
        "max": 1000.0,
        "value": 440.0,
        "step": 1
      },
      {
        "label": "Approach speed (m/s)",
        "min": 0.0,
        "max": 30.0,
        "value": 8.0,
        "step": 1
      }
    ],
    "result": "Heard frequency",
    "unit": "Hz",
    "note": "The listener is stationary and the source moves directly toward them.",
    "formula": "343*a/(343-b)"
  },
  {
    "title": "Loop Seam",
    "slug": "loop-seam",
    "prompt": "Count samples needed for a seamless musical loop.",
    "inputs": [
      {
        "label": "Tempo (BPM)",
        "min": 60.0,
        "max": 180.0,
        "value": 100.0,
        "step": 1
      },
      {
        "label": "Loop beats",
        "min": 1.0,
        "max": 32.0,
        "value": 8.0,
        "step": 1
      }
    ],
    "result": "Loop length",
    "unit": "samples",
    "note": "At 48 kHz, round to the nearest sample.",
    "formula": "Math.round(48000*60*b/a)"
  },
  {
    "title": "Video Wall",
    "slug": "video-wall",
    "prompt": "Plan a modular LED backdrop.",
    "inputs": [
      {
        "label": "Panels across",
        "min": 2.0,
        "max": 24.0,
        "value": 10.0,
        "step": 1
      },
      {
        "label": "Panels high",
        "min": 1.0,
        "max": 12.0,
        "value": 5.0,
        "step": 1
      }
    ],
    "result": "Pixel count",
    "unit": "MP",
    "note": "Each square panel contains 192 by 192 pixels.",
    "formula": "a*b*192*192/1e6"
  },
  {
    "title": "Quiet Tail",
    "slug": "quiet-tail",
    "prompt": "Estimate decay time from volume and absorption.",
    "inputs": [
      {
        "label": "Room volume (m³)",
        "min": 50.0,
        "max": 2000.0,
        "value": 520.0,
        "step": 1
      },
      {
        "label": "Equivalent absorption (m²)",
        "min": 10.0,
        "max": 500.0,
        "value": 115.0,
        "step": 1
      }
    ],
    "result": "Reverberation time",
    "unit": "s",
    "note": "Sabine estimate for a diffuse sound field.",
    "formula": "0.161*a/b"
  },
  {
    "title": "Mic Pair",
    "slug": "mic-pair",
    "prompt": "Find the arrival-time difference across a stereo pair.",
    "inputs": [
      {
        "label": "Mic spacing (cm)",
        "min": 5.0,
        "max": 80.0,
        "value": 30.0,
        "step": 1
      },
      {
        "label": "Arrival angle (°)",
        "min": 0.0,
        "max": 90.0,
        "value": 45.0,
        "step": 1
      }
    ],
    "result": "Time difference",
    "unit": "ms",
    "note": "Far-field wave and angle measured from the pair's broadside.",
    "formula": "10*a*Math.sin(b*Math.PI/180)/343"
  },
  {
    "title": "Rig Schedule",
    "slug": "rig-schedule",
    "prompt": "Allocate available rehearsal minutes.",
    "inputs": [
      {
        "label": "Rehearsal block (h)",
        "min": 1.0,
        "max": 12.0,
        "value": 4.0,
        "step": 1
      },
      {
        "label": "Reserved setup (min)",
        "min": 0.0,
        "max": 55.0,
        "value": 35.0,
        "step": 1
      }
    ],
    "result": "Time per scene",
    "unit": "min",
    "note": "Divide the remaining block evenly among nine scenes.",
    "formula": "(60*a-b)/9"
  }
].map((study, index) => ({ ...study, calculate: calculate[index] }))
