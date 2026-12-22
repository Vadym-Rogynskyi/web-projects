# Moving Parts

Eleven interactive 3D machines that really work. Each one is calculated live from its real gears and geometry, runs its own guided tour, and explains what is exact and what is simplified.

**Live: https://vadym-rogynskyi.github.io/web-projects/moving-parts/**

| Machine | What drives it |
|---|---|
| [Caliber](caliber/) | A mechanical watch. Hands follow a count of balance swings through real tooth counts, set to your clock. |
| [Antikythera](antikythera/) | The ancient Greek computer, with the tooth counts of the 2006 reconstruction, opening on today's date. |
| [By Steam](by-steam/) | Babbage's Difference Engine No. 2: eight 31-digit columns printing tables by addition alone. |
| [Valve Gear](valve-gear/) | A steam locomotive. Every joint of the Walschaerts valve gear is solved each frame. |
| [Firing Order](firing-order/) | A 5.7 litre V8 firing 1-8-4-3-6-5-7-2. |
| [Swashplate](swashplate/) | A helicopter rotor head with collective, cyclic and the 90 degree lag. |
| [Lockstitch](lockstitch/) | How a sewing machine locks two threads together. |
| [Shear Line](shear-line/) | A pin tumbler lock with true key and pin dimensions. |
| [Split-Flap](split-flap/) | A departure board with live world time and temperatures (Open-Meteo). |
| [Next Car](next-car/) | Four elevators, three dispatch rules, identical crowds. |
| [Twenty-Four](twenty-four/) | A film projector with a Geneva drive and shutter. |

## How it is built

Plain HTML, CSS and JavaScript with [three.js](https://threejs.org/). No build step and no API keys. `lib/stage.js` holds the shared stage (camera, light, tour, controls, gear teeth). Each machine is one `main.js`. Fonts are open licensed and served from `lib/fonts`.

To run it locally: `python3 -m http.server` in this folder, then open `http://localhost:8000`.

## Checks

`tests/verify.py` opens every machine in a browser and tests its numbers: the watch hands against the clock, 270 table rows against direct calculation, 3,000 random keys, rod lengths, firing order, elevator deliveries and more.

Designed and built by Vadym Rogynskyi, with Claude.
