# In Motion

[Open the gallery](https://vadym-rogynskyi.github.io/web-projects/in-motion/) · [Play the guided sequence](https://vadym-rogynskyi.github.io/web-projects/in-motion/highline/?tour=1)

Eleven interactive 3D studies by Vadym Rogynskyi. Change two inputs on each page, see the results, and use **How it works** for equations, units, assumptions, and animation timing. The scenes illustrate idealized systems with stylized geometry. All calculations run in the browser.

| Project | Inputs | Results |
| --- | --- | --- |
| [Highline](highline/) | Speed, cabin spacing | Travel time and full one-way capacity |
| [Lockstep](lockstep/) | Lift, water flow | Volume and fill time |
| [Jubilee](jubilee/) | Wheel diameter, ride duration | Peak cabin height and tangential speed |
| [Nightwatch](nightwatch/) | Rotation, beam count | Flash frequency and interval |
| [Via Alta](via-alta/) | Speed, cars | Train length and bridge clearance time |
| [Side A](side-a/) | Platter speed, radius | Groove speed and audible test tone |
| [Green Arc](green-arc/) | Radius, flow | Irrigated area and water depth |
| [Crossing](crossing/) | Lift angle, leaf length | Central gap and tip rise |
| [Overprint](overprint/) | Feed, repeat | Complete posters and paper usage |
| [Pursuit](pursuit/) | Two rider speeds | Time to first catch and faster rider |
| [Updraft](updraft/) | Wind, climb rate | Time and drift over a 600 m ascent |

## Running locally

Serve the repository root using `python3 -m http.server 8000`, then open [the gallery](http://localhost:8000/in-motion/). The site uses static ES modules and requires no keys, build step, or external assets. Three.js r180 and the fonts are included with their licenses in [lib](lib/).

## Controls

Drag on the scene, use the arrow keys on the focused canvas, or cycle through three camera positions. The sliders update the numbers even when motion is paused. Reduced motion starts paused. Play tour advances every 15 seconds of playback and returns to the gallery. Audio in Side A is opt-in. Browsers without WebGL receive a still view with working calculations.

## Structure

- `catalog.js` defines parameter ranges, model equations, and explanatory copy.
- `engine.js` provides the shared camera, renderer, materials, and geometry helpers.
- `highline.js` and `studies.js` describe the animated scenes.
- `app.js` connects the controls, playback, and tour to each model.
- Each subdirectory contains a direct page, a scene render, and a social preview.
