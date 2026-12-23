// Runs lab experiments off the main thread, so the page stays smooth.
import { trial } from './sim.js';
let cur = 0;
onmessage = async ({ data: { id, jobs } }) => { cur = id; for (const j of jobs) { if (cur !== id) return; const r = trial(j.mode, j.pattern, j.seed, j.rate, j.cars, j.minutes || 30, .125); postMessage({ id, j, total: r.total, wait: r.wait, left: r.left, trips: j.keep ? r.trips : null }); await new Promise(f => setTimeout(f)); } postMessage({ id, end: true }); };
