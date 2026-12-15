export const places = [
  [
    'Neon Works',
    'Design',
    'Shape a glowing storefront sign. Pick the lettering, bend the light and take a PNG home.',
    'Design a sign',
    'NEON',
    '#ff51ae',
    '#44eafa',
    6.8,
    5.2,
    4.8,
    0,
  ],
  [
    'Beat Block',
    'Sound',
    'Build a drum loop on a sixteen-step sequencer. Layer four instruments and set the tempo.',
    'Make a beat',
    'BEAT',
    '#ad87ff',
    '#f7ef6e',
    6.6,
    5,
    3.9,
    1,
  ],
  [
    'Skyline Lab',
    'Design',
    'Stack a tower, set the floor plan and rotate your build to see how it fits the block.',
    'Build a tower',
    'SKY',
    '#48d8ff',
    '#ffb762',
    4.5,
    4.1,
    9,
    2,
  ],
  [
    'Bento Bar',
    'Games',
    'Keep the dinner rush moving. Assemble each order in sequence before the kitchen closes.',
    'Start a shift',
    'BENTO',
    '#ff694e',
    '#ffde74',
    7.5,
    4.6,
    3.4,
    3,
  ],
  [
    'Night Line',
    'City',
    'Choose two stations and find the fastest trip across a fictional transit network, including transfers.',
    'Plan a ride',
    'METRO',
    '#58e9ba',
    '#58bcff',
    7,
    4.1,
    3.2,
    4,
  ],
  [
    'Ghost Run',
    'Games',
    'Race across the rooftops. Jump the gaps, collect sparks and beat your best distance.',
    'Play the game',
    'ARCADE',
    '#c486ff',
    '#ff57a0',
    5.6,
    5.8,
    5.1,
    5,
  ],
  [
    'Paper Moon',
    'Design',
    'Create a gig poster with bold lettering, geometric prints and a palette of your own.',
    'Make a poster',
    'PRINT',
    '#ff9557',
    '#ffdc86',
    6.7,
    5.6,
    4.9,
    6,
  ],
  [
    'Bloom Room',
    'Design',
    'Arrange a digital bouquet, choose the flower mix and save an illustrated postcard.',
    'Arrange flowers',
    'BLOOM',
    '#f88ccf',
    '#6ff3b3',
    6.4,
    5.4,
    3.5,
    7,
  ],
  [
    'Rain Radio',
    'Sound',
    'Blend rain, low wind and soft chimes into a soundscape with its own sleep timer.',
    'Open the mixer',
    'RAIN',
    '#70baff',
    '#b8b0ff',
    4.5,
    4.3,
    5.7,
    8,
  ],
  [
    'Café 24',
    'City',
    'Run the numbers for a late-night coffee shop. Set prices and costs to see when a shift turns a profit.',
    'Run a shift',
    'CAFÉ 24',
    '#ffc169',
    '#ff6e56',
    6.3,
    4.8,
    4.1,
    9,
  ],
  [
    'Pixel Park',
    'Design',
    'Draw a tiny character on a pixel grid. Try mirror mode, undo a stroke and export your sprite.',
    'Draw a sprite',
    'PIXEL',
    '#a7ef66',
    '#54e3fb',
    5.5,
    5.2,
    4.3,
    10,
  ],
  [
    'Twin Cinema',
    'City',
    'Schedule a double feature. Pick the movies and break length, then compare your finish with the last train.',
    'Plan a screening',
    'CINEMA',
    '#ff647c',
    '#ffd767',
    7.6,
    5.8,
    5.1,
    11,
  ],
  [
    'Signal Hill',
    'Sound',
    'Turn text into Morse code. Watch the beacon, listen to the pulses or decode a message.',
    'Send a signal',
    'SIGNAL',
    '#ff9661',
    '#94d6ff',
    4.2,
    4,
    2.7,
    12,
  ],
  [
    'Sky Ballet',
    'Design',
    'Choreograph hundreds of lights above the skyline. Set a formation and watch the fleet move into place.',
    'Direct the show',
    'DRONES',
    '#57f2df',
    '#908bff',
    6.6,
    5.5,
    3.8,
    13,
  ],
  [
    'Lucky Lanes',
    'Games',
    'Line up a shot, add spin and send the ball down the lane. See how many pins fall in five frames.',
    'Go bowling',
    'BOWL',
    '#ffd65e',
    '#f081c7',
    7.7,
    5,
    3.1,
    14,
  ],
].map(([name, category, description, cta, sign, color, alt, width, depth, height, id]) => ({
  name,
  category,
  description,
  cta,
  sign,
  color,
  alt,
  width,
  depth,
  height,
  id,
  slug: name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(' ', '-'),
}))
export const num = (n) => String(n).padStart(2, '0')
export const $ = (id) => document.getElementById(id)
export const icons = {
  arrow: 'M5 19 19 5M5 5h14v14',
  right: 'M4 12h16m-7-7 7 7-7 7',
  left: 'M20 12H4m7-7-7 7 7 7',
  close: 'M6 6l12 12M18 6 6 18',
  play: 'M6 4v16l14-8z',
  pause: 'M8 5v14M16 5v14',
  grid: 'M3 3h7v7H3zm11 0h7v7h-7zM3 14h7v7H3zm11 0h7v7h-7z',
  share: 'M8 8l4-5 4 5m-4-5v12M6 11H3v10h18V11h-3',
  orbit: 'M3 12c0-6 15-7 18-1m-1-4 1 4-4 1M21 13c-2 6-15 6-18 1m4-1-4 1 1 4',
  save: 'M5 3h14v18l-7-5-7 5z',
  down: 'M12 3v14m-6-6 6 6 6-6M4 17v4h16v-4',
  info: 'M12 16v-5m0-4v.1M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0',
}
export function icon(n, k = 20) {
  return (
    '<svg width="' +
    k +
    '" height="' +
    k +
    '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' +
    icons[n] +
    '"/></svg>'
  )
}
export const logo =
  '<svg viewBox="0 0 36 36" fill="currentColor" width="36" aria-hidden="true"><path d="M1 32V14l6-3v21zm9 0V6l7-4v30zm10 0V12l6-3v23zm9 0V19l6-3v16z"/></svg>After Hours'
export const read = (key, def) => {
  try {
    return JSON.parse(localStorage.getItem('after-hours.' + key)) ?? def
  } catch {
    return def
  }
}
export const save = (key, val) => {
  try {
    localStorage.setItem('after-hours.' + key, JSON.stringify(val))
    return true
  } catch {
    return false
  }
}
