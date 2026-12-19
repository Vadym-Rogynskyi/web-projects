# Axis — 100 automated 3D and 4D websites

Live gallery: https://vadym-rogynskyi.github.io/web-projects/axis/

One hundred self-running 3D and 4D models built by Vadym Rogynskyi with AI (Claude). Every site:

- starts on **autopilot**, cycling through three scenarios and orbiting the camera;
- shows a **live readout** and an **over-time chart** computed from the model's own formulas;
- has sliders for every input, pause and speed controls, and a **Download CSV** button;
- explains its method in a **How it works** panel;
- has a rendered **preview picture** (`shots/<id>.jpg`, 1200×630) used for link previews and the gallery cards;
- joins a **guided tour** with `?tour=1` (the gallery's ▶ Play tour button).

Everything runs in the browser with three.js (vendored in `lib/`, MIT). No data is sent anywhere. The models are simplified for teaching and are not advice.

| # | Site | Category | What it does |
|---|---|---|---|
| 1 | [Binomial Tree](binomial-tree/) | Markets & finance | A Cox–Ross–Rubinstein option lattice built in 3D, priced backward node by node, American or European. |
| 2 | [Taylor Rule](taylor-rule/) | Markets & finance | The policy-rate surface over inflation and the output gap, with an economy drifting across it. |
| 3 | [Auction Room](auction-room/) | Markets & finance | First-price and second-price sealed-bid auctions run round after round, with bidders shading their bids. |
| 4 | [Bank Run](bank-run/) | Markets & finance | Depositors watch each other. Past a panic threshold, withdrawals cascade and liquid reserves drain. |
| 5 | [EOQ Sawtooth](eoq-sawtooth/) | Markets & finance | Inventory falls, the reorder point triggers, the truck arrives. The economic order quantity, simulated. |
| 6 | [Price Elasticity](price-elasticity/) | Markets & finance | A demand curve and its revenue and profit, with an autopilot pricing manager hunting for the best price. |
| 7 | [Credit Migration](credit-migration/) | Markets & finance | A rating transition matrix applied year after year: watch a portfolio of bonds spread across AAA to default. |
| 8 | [Market Maker](market-maker/) | Markets & finance | A dealer quotes bid and ask, fills random orders and skews quotes to manage inventory risk. |
| 9 | [Pairs Trade](pairs-trade/) | Markets & finance | Two cointegrated prices, the spread z-score and a rule-based strategy that trades the bands. |
| 10 | [Gordon Growth](gordon-growth/) | Markets & finance | The dividend discount value surface over growth and discount rate, and why g near r explodes. |
| 11 | [Vasicek Rates](vasicek-rates/) | Markets & finance | Fifty simulated short-rate paths pulled toward a long-run mean, and the bond yield curve they imply. |
| 12 | [Risk Pool](risk-pool/) | Markets & finance | Insurance by the law of large numbers: as the pool grows, claims per member steady and the fair premium settles. |
| 13 | [Cournot Duel](cournot-duel/) | Markets & finance | Two firms choose output in turn on their profit surfaces and converge to the Nash equilibrium. |
| 14 | [Cap and Trade](cap-trade/) | Markets & finance | Factories with different abatement costs trade emission permits until one carbon price clears the market. |
| 15 | [VaR Backtest](var-backtest/) | Markets & finance | Daily 99% Value-at-Risk against simulated fat-tailed returns, with every exception flagged and counted. |
| 16 | [DCA Race](dca-race/) | Markets & finance | Lump sum versus dollar-cost averaging across hundreds of simulated markets: how often does each win? |
| 17 | [Momentum Run](momentum-run/) | Markets & finance | A trend-following rule rides simulated markets with and without real trends, net of trading costs. |
| 18 | [Bullwhip](bullwhip/) | Markets & finance | A four-stage supply chain where small swings in shop demand grow into huge swings at the factory. |
| 19 | [Surge Pricing](surge-pricing/) | Markets & finance | Riders and drivers on a city grid; a surge multiplier rises with demand and pulls drivers to the hotspot. |
| 20 | [Stablecoin Peg](stablecoin-peg/) | Markets & finance | A token meant to be worth $1: arbitrageurs mint and redeem to defend the peg until reserves run short. |
| 21 | [Tax Brackets](tax-brackets/) | Markets & finance | A progressive tax staircase in 3D: marginal versus effective rate for every income, with 2025 US brackets. |
| 22 | [Yard Sale](yard-sale/) | Markets & finance | Fair coin-flip trades between 400 people still pile wealth up at the top. The Gini coefficient climbs live. |
| 23 | [Bootstrap Lab](bootstrap-lab/) | Data & AI | Resample a skewed sample thousands of times and watch the sampling distribution of the mean take shape. |
| 24 | [Logistic Fit](logistic-fit/) | Data & AI | Logistic regression learns an S-shaped probability surface over two features by gradient descent. |
| 25 | [DBSCAN Lab](dbscan-lab/) | Data & AI | Density-based clustering grows clusters point by point and leaves the outliers as noise. |
| 26 | [Gaussian Process](gaussian-process/) | Data & AI | A Gaussian process fits noisy points with a mean curve and an uncertainty band that pinches at the data. |
| 27 | [Dendrogram](dendrogram/) | Data & AI | Agglomerative clustering merges the closest groups one at a time and builds the tree in 3D. |
| 28 | [Anomaly Scan](anomaly-scan/) | Data & AI | Mahalanobis distance finds the odd transactions in a correlated cloud, with a threshold you set. |
| 29 | [Rec Factors](rec-factors/) | Data & AI | Matrix factorisation learns hidden taste factors from a sparse ratings grid and fills in the blanks. |
| 30 | [Bloom Filter](bloom-filter/) | Data & AI | Words hash into a bit array; membership checks are fast, and the false-positive rate is measured live. |
| 31 | [Boost Stumps](boost-stumps/) | Data & AI | AdaBoost stacks one-split stumps, reweighting the mistakes, until the weak learners form a strong one. |
| 32 | [CV Folds](cv-folds/) | Data & AI | K-fold cross-validation picks a polynomial degree: training error keeps falling, validation error turns up. |
| 33 | [Holt Forecast](holt-forecast/) | Data & AI | Holt–Winters exponential smoothing tracks level, trend and season and forecasts ahead with error bands. |
| 34 | [Survivor Bias](survivor-bias/) | Data & AI | Only funds that survive get counted. See how the average return looks better than it really was. |
| 35 | [Simpson’s Paradox](simpson-paradox/) | Data & AI | A trend that holds in every group reverses when the groups are pooled. Drawn as bars in 3D. |
| 36 | [GMM by EM](gmm-em/) | Data & AI | Expectation–maximisation fits a mixture of Gaussian ellipsoids with soft, probabilistic memberships. |
| 37 | [Court Reach](court-reach/) | Sport | Where can a tennis player get to in time? Reach zones on a 3D court from speed, reaction and ball flight. |
| 38 | [Match Odds](match-odds/) | Sport | From one point-win probability to game, set and match odds: the tennis probability ladder in 3D. |
| 39 | [Elo Ladder](elo-ladder/) | Sport | Sixteen players with hidden skill play a season; Elo ratings climb and fall toward the truth. |
| 40 | [Penalty Kick](penalty-kick/) | Sport | A curling penalty with drag and Magnus force against a diving keeper’s reach. |
| 41 | [Pitch Break](pitch-break/) | Sport | Fastball, curveball and slider flight paths to the plate, with spin-driven movement measured. |
| 42 | [Ski Jump](ski-jump/) | Sport | Take-off speed, lift and drag carry a jumper down a hill profile to the landing distance. |
| 43 | [Javelin Arc](javelin-arc/) | Sport | Release speed, angle and height: the throw and the optimum angle, which is not 45°. |
| 44 | [Draft Line](draft-line/) | Sport | A rotating cycling paceline: aerodynamic drag at each position and the power each rider saves. |
| 45 | [Sprint 100](sprint-100/) | Sport | Eight sprinters race 100 m with reaction time, acceleration and top speed from a real velocity model. |
| 46 | [High Jump](high-jump/) | Sport | Fosbury flop versus straddle: how arching the back lets the body clear a bar its centre of mass passes under. |
| 47 | [Rowing Eight](rowing-eight/) | Sport | Boat speed from crew power against water drag: why eight rowers are only about 20–25% faster than one. |
| 48 | [Curling Stone](curling-stone/) | Sport | A rotating granite stone slides and curls toward the house as sweeping changes the ice friction. |
| 49 | [Putt Break](putt-break/) | Sport | A golf putt across a sloped green: aim point, speed and the curve gravity puts on the roll. |
| 50 | [Corner Speed](corner-speed/) | Sport | A race car through a corner: grip, banking and downforce set the fastest speed before it slides. |
| 51 | [Sweet Spot](sweet-spot/) | Sport | Where to hit on a tennis racquet: the centre of percussion and vibration node that make a shot feel clean. |
| 52 | [Bracket Odds](bracket-odds/) | Sport | A 32-player tennis draw simulated thousands of times: how seeding and luck shape who lifts the trophy. |
| 53 | [Skydive Drag](skydive-drag/) | Sport | A skydiver accelerates to terminal velocity, then the parachute opens. Drag, speed and g-force, live. |
| 54 | [Marathon Wall](marathon-wall/) | Sport | Glycogen burns faster at faster paces. Run a marathon and see whether you hit the wall, and where. |
| 55 | [Drumhead](drumhead/) | Science | A circular membrane vibrating in its Bessel modes, mixed and played by the autopilot. |
| 56 | [Buoyancy](buoyancy/) | Science | Archimedes in 3D: a block floats at the depth where displaced water equals its weight, and bobs there. |
| 57 | [Cyclotron](cyclotron/) | Science | A charged particle spirals in a magnetic field, kicked by an alternating voltage every half turn. |
| 58 | [Ballistic Pendulum](ballistic-pendulum/) | Science | A projectile sticks in a hanging block; the swing height measures its speed through momentum and energy. |
| 59 | [Otto Cycle](otto-cycle/) | Science | A petrol engine’s four strokes as a moving piston and a pressure–volume loop, with efficiency from compression. |
| 60 | [Muon Clock](muon-clock/) | Science | Muons born high in the sky reach the ground only because their clocks run slow. Special relativity, counted. |
| 61 | [Newton’s Cannon](newton-cannon/) | Science | Fire faster and faster from a mountain top until the cannonball falls around the Earth: an orbit. |
| 62 | [Coffee Cooling](coffee-cooling/) | Science | Newton’s law of cooling in a mug: milk now or milk later, and which cup is warmer when you drink it. |
| 63 | [Fizeau Wheel](fizeau-wheel/) | Science | The 1849 toothed-wheel experiment that measured the speed of light, recreated and timed. |
| 64 | [Oil Drop](oil-drop/) | Science | Millikan’s experiment: balance charged oil drops in an electric field and find the charge comes in lumps. |
| 65 | [Cavendish Balance](cavendish-balance/) | Science | A torsion balance twisted by the gravity of lead spheres: weighing the Earth in a room. |
| 66 | [Eddy Brake](eddy-brake/) | Science | A magnet falls through a copper tube and slows to a crawl as induced currents push back. |
| 67 | [Boiling Altitude](boiling-altitude/) | Science | Air pressure falls with height and water boils cooler. From sea level to Everest, with the physics. |
| 68 | [Inverse Square](inverse-square/) | Science | Light from a point spreads over larger spheres: double the distance, a quarter of the intensity. |
| 69 | [Michelson](michelson/) | Science | An interferometer splits a laser beam; moving one mirror by half a wavelength flips the fringes. |
| 70 | [Compton Shift](compton-shift/) | Science | X-rays bounce off electrons and come out with longer wavelengths: light behaving as particles. |
| 71 | [Cable Span](cable-span/) | Engineering & city | A suspension bridge cable under deck load: sag, tension and the parabola it hangs in. |
| 72 | [Green Wave](green-wave/) | Engineering & city | A corridor of timed traffic lights; cars ride the green wave or stop, and delay is counted. |
| 73 | [Lift Logic](lift-logic/) | Engineering & city | Three elevators in a tower answer random calls; dispatch rules change the wait time. |
| 74 | [Beam Deflect](beam-deflect/) | Engineering & city | A loaded beam bends: deflection, bending moment and stress for steel, aluminium and wood. |
| 75 | [Coaster Loop](coaster-loop/) | Engineering & city | A roller coaster drops into a loop: speed from energy and the g-forces riders feel at every point. |
| 76 | [Tank Drain](tank-drain/) | Engineering & city | Torricelli’s law: a tank empties fast, then slowly, as the water level and outflow speed fall together. |
| 77 | [Water Tower](water-tower/) | Engineering & city | Why towns put water up high: tower height sets the pressure at every tap across a small town. |
| 78 | [Truss Forces](truss-forces/) | Engineering & city | A Pratt truss bridge solved joint by joint: which members pull, which push, as a truck crosses. |
| 79 | [EV Range](ev-range/) | Engineering & city | An electric car’s range against speed, temperature and climate control, from a real energy model. |
| 80 | [Heat Pump](heat-pump/) | Engineering & city | A house kept warm by moving heat in from cold outdoor air. Coefficient of performance versus a furnace. |
| 81 | [Crowd Exit](crowd-exit/) | Engineering & city | Three hundred people evacuate a hall through the doors; exit width and a pillar change the flow. |
| 82 | [Hydro Dam](hydro-dam/) | Engineering & city | Water head and flow turn turbines: power output, reservoir level and the energy stored behind the wall. |
| 83 | [Stack Effect](stack-effect/) | Engineering & city | Warm air rises through a tall building and pulls cold air in at the bottom. Pressure by floor. |
| 84 | [Archimedes Screw](archimedes-screw/) | Engineering & city | A turning helix lifts water uphill bucket by bucket. Tilt, speed and flow rate, animated. |
| 85 | [Pulley Block](pulley-block/) | Engineering & city | Block and tackle: more rope segments, less effort, more rope to pull. Mechanical advantage made visible. |
| 86 | [Car Suspension](car-suspension/) | Engineering & city | A quarter-car model over a bumpy road: spring stiffness and damping trade comfort for grip. |
| 87 | [Braking Distance](braking-distance/) | Engineering & city | Reaction distance plus braking distance on dry, wet and icy roads. Why speed limits near schools matter. |
| 88 | [Pipe Loss](pipe-loss/) | Engineering & city | Water through a long pipe loses pressure to friction: Darcy–Weisbach, laminar versus turbulent flow. |
| 89 | [Duoprism](duoprism/) | 4D & math | Two polygons multiplied in 4D. Change the sides and watch the m×n prism cells rotate. |
| 90 | [Boy’s Surface](boy-surface/) | 4D & math | The real projective plane squeezed into 3D: a one-sided surface with threefold symmetry, slowly turning. |
| 91 | [Riemann Sphere](riemann-sphere/) | 4D & math | The complex plane wrapped onto a sphere by stereographic projection, with infinity at the north pole. |
| 92 | [Ruled Hyperboloid](ruled-hyperboloid/) | 4D & math | Straight strings between two twisted rings make a curved surface, the shape of cooling towers. |
| 93 | [Determinant Box](determinant-box/) | 4D & math | A 3×3 matrix bends the unit cube into a box; its volume is the determinant, and it flips when negative. |
| 94 | [Gauss Curvature](gauss-curvature/) | 4D & math | Sphere, saddle and torus coloured by Gaussian curvature, with triangles whose angles do not add to 180°. |
| 95 | [Gray Hypercube](gray-hypercube/) | 4D & math | Cubes in 3, 4, 5 and 6 dimensions drawn as graphs, walked by a Gray code that changes one bit per step. |
| 96 | [Sphere Triangle](sphere-triangle/) | 4D & math | A triangle on a globe whose angles add to more than 180°. The excess equals its area. |
| 97 | [16-Cell](cell-16/) | 4D & math | The 4D cross-polytope: 8 vertices, 24 edges and 16 tetrahedra, turning in two 4D planes at once. |
| 98 | [Steinmetz Solid](steinmetz/) | 4D & math | Where two or three cylinders cross: a curved solid whose volume Archimedes found without calculus. |
| 99 | [Dupin Cyclide](dupin-cyclide/) | 4D & math | A torus squeezed by inversion in a sphere: every curvature line is a circle. |
| 100 | [Cube Symmetry](cube-symmetry/) | 4D & math | All 24 rotations of a cube, played one after another, grouped by their axes: a group in motion. |

## How it is built

- `engine.js` — the shared runtime: scene, orbit controls, autopilot, sliders, readouts, chart, CSV, notes, 4D rotation and projection helpers.
- `sites/<id>.js` — one model per site: parameters, three scenarios, metrics, notes, `setup`, `rebuild` and `update`.
- `catalog.js` — titles, categories and descriptions used by the gallery and every page.
- `tools/build.py` — regenerates each `<id>/index.html` from the catalog, with link-preview tags.
- `shots/` — preview pictures rendered from each live model in headless Chrome.
