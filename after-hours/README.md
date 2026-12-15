# After Hours

[Visit the gallery](https://vadym-rogynskyi.github.io/web-projects/after-hours/)

After Hours is a collection of fifteen standalone web experiences in an illustrated night city by Vadym Rogynskyi. Choose a building or let the tour advance every ten seconds. Drag the block or focus it and use the arrow keys to change the angle. Use **All 15 places** for search and filters.

| Design studios | What to try |
| --- | --- |
| [Neon Works](neon-works/) | Design a glowing sign. |
| [Skyline Lab](skyline-lab/) | Shape a building and see its gross floor area. |
| [Paper Moon](paper-moon/) | Print a custom poster. |
| [Bloom Room](bloom-room/) | Illustrate a flower card. |
| [Pixel Park](pixel-park/) | Draw a transparent sprite with mirror mode and undo. |
| [Sky Ballet](sky-ballet/) | Direct an animated light formation. |

All six studios can export PNG images.

| Sound | What to try |
| --- | --- |
| [Beat Block](beat-block/) | Sequence drums and bass over sixteen steps. |
| [Rain Radio](rain-radio/) | Mix generated ambient sound with an optional sleep timer. |
| [Signal Hill](signal-hill/) | Convert text to international Morse letters and digits or decode them. |

| Games | What to try |
| --- | --- |
| [Bento Bar](bento-bar/) | Complete matching orders against a 45-second clock. |
| [Ghost Run](ghost-run/) | Use a double jump to collect sparks over the rooftops. |
| [Lucky Lanes](lucky-lanes/) | Play five frames with simplified pin-count scoring. |

| City tools | What to try |
| --- | --- |
| [Night Line](night-line/) | Optimize a fictional transit trip with line-change penalties. |
| [Café 24](cafe-24/) | Model a single shift with a fixed overhead and constant cost per cup. |
| [Twin Cinema](twin-cinema/) | Check a fictional double feature against a last train. |

## Local development

Run `python3 -m http.server 8000` from the web-projects repository root, then open [After Hours](http://localhost:8000/after-hours/). The static pages share fonts from the sibling `in-motion/lib` directory. The city renderer projects 3D coordinates onto a Canvas 2D surface. WebGL and live data services are unnecessary. Audio is synthesized locally after a user gesture. Browser storage keeps bookmarks, the beat pattern, pixel artwork, and personal bests on this device.

## Files

- Gallery presentation and building projection live in `gallery.js` and `city.js`.
- The place list and shared controls live in `places.js` and `ui.js`.
- Each route loads a section module from `studios.js`, `games.js`, `audio.js`, or `citylife.js`.
- Each place includes a building thumbnail and its own screenshot for link previews.
