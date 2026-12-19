# Axis — 50 automated 3D and 4D websites

Live gallery: https://vadym-rogynskyi.github.io/web-projects/axis/

Fifty self-running 3D and 4D models built by Vadym Rogynskyi with AI (Claude). Every site:

- starts on **autopilot**, cycling through three scenarios and orbiting the camera;
- shows a **live readout** and an **over-time chart** computed from the model's own formulas;
- has sliders for every input, pause and speed controls, and a **Download CSV** button;
- explains its method in a **How it works** panel;
- joins a **guided tour** with `?tour=1` (the gallery's ▶ Play tour button).

Everything runs in the browser with three.js (vendored in `lib/`, MIT). No data is sent anywhere. The models are simplified for teaching and are not advice.

| # | Site | Category | What it does |
|---|---|---|---|
| 1 | [Efficient Frontier](efficient-frontier/) | Markets & finance | Two thousand random three-asset portfolios in 3D, with the Markowitz frontier and the best Sharpe portfolio found live. |
| 2 | [Binomial Tree](binomial-tree/) | Markets & finance | A Cox–Ross–Rubinstein option lattice built in 3D, priced backward node by node, American or European. |
| 3 | [Taylor Rule](taylor-rule/) | Markets & finance | The policy-rate surface over inflation and the output gap, with an economy drifting across it. |
| 4 | [Auction Room](auction-room/) | Markets & finance | First-price and second-price sealed-bid auctions run round after round, with bidders shading their bids. |
| 5 | [Bank Run](bank-run/) | Markets & finance | Depositors watch each other. Past a panic threshold, withdrawals cascade and liquid reserves drain. |
| 6 | [EOQ Sawtooth](eoq-sawtooth/) | Markets & finance | Inventory falls, the reorder point triggers, the truck arrives. The economic order quantity, simulated. |
| 7 | [Price Elasticity](price-elasticity/) | Markets & finance | A demand curve and its revenue and profit, with an autopilot pricing manager hunting for the best price. |
| 8 | [Credit Migration](credit-migration/) | Markets & finance | A rating transition matrix applied year after year: watch a portfolio of bonds spread across AAA to default. |
| 9 | [Market Maker](market-maker/) | Markets & finance | A dealer quotes bid and ask, fills random orders and skews quotes to manage inventory risk. |
| 10 | [Pairs Trade](pairs-trade/) | Markets & finance | Two cointegrated prices, the spread z-score and a rule-based strategy that trades the bands. |
| 11 | [Gordon Growth](gordon-growth/) | Markets & finance | The dividend discount value surface over growth and discount rate, and why g near r explodes. |
| 12 | [Cluster Lab](cluster-lab/) | Data & AI | k-means in three dimensions: centroids move, points reassign, and the within-cluster error falls. |
| 13 | [Decision Tree](decision-tree/) | Data & AI | A classification tree grows split by split, carving 3D blocks out of a two-feature space. |
| 14 | [Regression Plane](regression-plane/) | Data & AI | Ordinary least squares fits a plane to a cloud, with every residual drawn and R² updating live. |
| 15 | [PCA Axes](pca-axes/) | Data & AI | Principal components found by power iteration, drawn as the axes of a rotating data ellipsoid. |
| 16 | [A/B Test](ab-test/) | Data & AI | Visitors arrive, conversions land, and Bayesian posteriors for A and B sharpen into a decision. |
| 17 | [Bootstrap Lab](bootstrap-lab/) | Data & AI | Resample a skewed sample thousands of times and watch the sampling distribution of the mean take shape. |
| 18 | [Neuron Field](neuron-field/) | Data & AI | A small neural network trains in your browser on a spiral, its decision surface rising in 3D. |
| 19 | [kNN Space](knn-space/) | Data & AI | k-nearest-neighbour classification of a moving probe, with its neighbours linked in 3D. |
| 20 | [Court Reach](court-reach/) | Sport | Where can a tennis player get to in time? Reach zones on a 3D court from speed, reaction and ball flight. |
| 21 | [Match Odds](match-odds/) | Sport | From one point-win probability to game, set and match odds: the tennis probability ladder in 3D. |
| 22 | [Elo Ladder](elo-ladder/) | Sport | Sixteen players with hidden skill play a season; Elo ratings climb and fall toward the truth. |
| 23 | [Penalty Kick](penalty-kick/) | Sport | A curling penalty with drag and Magnus force against a diving keeper’s reach. |
| 24 | [Pitch Break](pitch-break/) | Sport | Fastball, curveball and slider flight paths to the plate, with spin-driven movement measured. |
| 25 | [Ski Jump](ski-jump/) | Sport | Take-off speed, lift and drag carry a jumper down a hill profile to the landing distance. |
| 26 | [Javelin Arc](javelin-arc/) | Sport | Release speed, angle and height: the throw and the optimum angle, which is not 45°. |
| 27 | [Draft Line](draft-line/) | Sport | A rotating cycling paceline: aerodynamic drag at each position and the power each rider saves. |
| 28 | [Doppler Cone](doppler-cone/) | Science | A moving sound source, its compressed wavefronts, the frequency shift and the Mach cone past Mach 1. |
| 29 | [Stage Two](stage-two/) | Science | A two-stage rocket ascent from the rocket equation, with gravity loss and staging in 3D. |
| 30 | [Hohmann Transfer](hohmann-transfer/) | Science | Two burns move a spacecraft between circular orbits. Delta-v and transfer time, flown live. |
| 31 | [Lagrange Points](lagrange-points/) | Science | The effective potential of a rotating two-body system as a 3D landscape, with L1 to L5 found. |
| 32 | [Tide Engine](tide-engine/) | Science | The Moon and Sun stretch Earth’s oceans into bulges; spring and neap tides follow from the angle. |
| 33 | [Heat Plate](heat-plate/) | Science | The heat equation on a metal plate, solved on a grid and drawn as a cooling temperature terrain. |
| 34 | [Drumhead](drumhead/) | Science | A circular membrane vibrating in its Bessel modes, mixed and played by the autopilot. |
| 35 | [Field Lines](field-lines/) | Science | Electric field lines and equipotential surface traced from moving point charges. |
| 36 | [Gas Box](gas-box/) | Science | Hundreds of colliding molecules: pressure, temperature and the Maxwell–Boltzmann speed spread. |
| 37 | [Rainbow Angle](rainbow-angle/) | Science | Rays through a raindrop bunch up near 42°. Why rainbows have their angle and their colours. |
| 38 | [Gyro Top](gyro-top/) | Science | A spinning top precesses and nods. Spin rate, tilt and the precession speed from torque. |
| 39 | [Cable Span](cable-span/) | Engineering & city | A suspension bridge cable under deck load: sag, tension and the parabola it hangs in. |
| 40 | [Green Wave](green-wave/) | Engineering & city | A corridor of timed traffic lights; cars ride the green wave or stop, and delay is counted. |
| 41 | [Lift Logic](lift-logic/) | Engineering & city | Three elevators in a tower answer random calls; dispatch rules change the wait time. |
| 42 | [Rotor Power](rotor-power/) | Engineering & city | A wind turbine’s power curve, Betz limit, cut-in and rated speed, in gusty wind. |
| 43 | [Panel Tilt](panel-tilt/) | Engineering & city | Solar panels through a year: sun path, tilt angle and the energy each tilt collects. |
| 44 | [Beam Deflect](beam-deflect/) | Engineering & city | A loaded beam bends: deflection, bending moment and stress for steel, aluminium and wood. |
| 45 | [Klein Bottle](klein-bottle/) | 4D & math | A one-sided surface with no inside, embedded in 4D and rotated through the fourth axis. |
| 46 | [Flat Torus](flat-torus/) | 4D & math | The Clifford torus lives on a 4D sphere. Rotated and projected, it turns itself inside out. |
| 47 | [Glome Slices](glome-slices/) | 4D & math | A 4D sphere passing through our 3D space: slices grow and shrink, with volume measured. |
| 48 | [Pentachoron](pentachoron/) | 4D & math | The 5-cell, the simplest 4D polytope: 5 vertices, 10 edges, 10 faces, 5 cells, rotating. |
| 49 | [Duoprism](duoprism/) | 4D & math | Two polygons multiplied in 4D. Change the sides and watch the m×n prism cells rotate. |
| 50 | [Complex Terrain](complex-terrain/) | 4D & math | The modulus of a complex polynomial as a landscape, its zeros at the valleys and argument as colour. |

## How it is built

- `engine.js` — the shared runtime: scene, orbit controls, autopilot, sliders, readouts, chart, CSV, notes, 4D rotation and projection helpers.
- `sites/<id>.js` — one model per site: parameters, three scenarios, metrics, notes, `setup`, `rebuild` and `update`.
- `catalog.js` — titles, categories and descriptions used by the gallery and every page.
- `tools/build.py` — regenerates each `<id>/index.html` from the catalog.
