# Moving Parts

Eleven interactive 3D machines that really work. Each one is calculated live from its real gears and geometry, runs its own guided tour, and explains what is exact and what is simplified. Below each machine is a lab: an experiment with its own controls and live charts.

**Live: https://vadym-rogynskyi.github.io/web-projects/moving-parts/**

| Machine | What drives it | In the lab |
|---|---|---|
| [Caliber](caliber/) | A mechanical watch. Hands follow a count of balance swings through real tooth counts, set to your clock. Perpetual calendar, moon phase and hour strike. | Why no mechanical watch keeps perfect time |
| [Antikythera](antikythera/) | The ancient Greek computer, with the tooth counts of the 2006 reconstruction, opening on today's date. | Predicts the solar eclipses of 2031 to 2040, marked against NASA's table |
| [By Steam](by-steam/) | Babbage's Difference Engine No. 2: eight 31-digit columns printing tables by addition alone. | Type your own formula, or slip one tooth and watch the error grow |
| [Valve Gear](valve-gear/) | A steam locomotive. Every joint of the Walschaerts valve gear is solved each frame. | Cylinder pressure, steam use, and whether it can pull your train |
| [Firing Order](firing-order/) | A 5.7 litre V8 firing 1-8-4-3-6-5-7-2, with a switchable crankshaft. | Cross-plane against flat-plane: torque, shaking and sound |
| [Swashplate](swashplate/) | A helicopter rotor head with collective, cyclic and the 90 degree lag. | Forward flight, and why helicopters cannot go very fast |
| [Lockstitch](lockstitch/) | How a sewing machine locks two threads together. | Fix the seam: tension, timing and speed |
| [Shear Line](shear-line/) | A pin tumbler lock with true key and pin dimensions. | Master keys for a whole building, and their hidden price |
| [Split-Flap](split-flap/) | A departure board with live world time and temperatures (Open-Meteo). | Searches for a faster spool than A to Z |
| [Next Car](next-car/) | Four elevators, three dispatch rules, identical crowds. | 378 simulated half-hours with 95% confidence bands |
| [Twenty-Four](twenty-four/) | A film projector with a Geneva drive and shutter. | Redesign the star, the speed and the shutter |

## How it is built

Plain HTML, CSS and JavaScript with [three.js](https://threejs.org/). No build step and no API keys. `lib/stage.js` holds the shared stage (camera, light, tour, controls, gear teeth). `lib/lab.js` holds the shared controls and charts. Each machine is a `main.js` with a `lab.js` beside it. Fonts are open licensed and served from `lib/fonts`.

To run it locally: `python3 -m http.server` in this folder, then open `http://localhost:8000`.

## Checks

`tests/verify.py` opens every machine in a browser and tests its numbers: the watch hands against the clock, 270 table rows against direct calculation, 3,000 random keys, rod lengths, firing order, elevator deliveries and more. It also tests the labs: 36,218 calendar days, 22 eclipses against NASA's table, rotor lift against weight, piston forces against the textbook formula, and 560 master-keyed locks.

Designed and built by Vadym Rogynskyi, with Claude.
