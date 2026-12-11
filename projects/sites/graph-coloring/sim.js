// Graph colouring: give every node a colour so that no edge joins two nodes of the same colour, using as few colours as
// possible (the chromatic number). The DSatur heuristic colours the most-constrained node first; the step-by-step
// animation shows each choice. Planar maps never need more than four colours (Appel & Haken, 1976).
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { edgeSet, nodeSet } from '../kit/four.js';
const PAL = [0xff5a6a, 0x5ab0ff, 0xffd23a, 0x6aff9a, 0xc78af2, 0xff9a3a, 0x6ae0d2, 0xffffff];
function graphs() {
  const G = [];
  { const V = [], E = []; for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; V.push([Math.cos(a) * 4, 0.8, Math.sin(a) * 4]); V.push([Math.cos(a) * 2, -0.8, Math.sin(a) * 2]); } for (let i = 0; i < 5; i++) E.push([2 * i, 2 * ((i + 1) % 5)], [2 * i, 2 * i + 1], [2 * i + 1, 2 * ((i + 2) % 5) + 1]); G.push({ n: 'Petersen graph', V, E, chi: 3 }); }
  { const V = [], E = []; for (let m = 0; m < 16; m++) { const s = (m >> 3 & 1) ? 3.4 : 2; V.push([0, 1, 2].map((k) => (m >> k & 1 ? 1 : -1) * s)); } for (let i = 0; i < 16; i++) for (let k = 0; k < 4; k++) { const j = i ^ (1 << k); if (j > i) E.push([i, j]); } G.push({ n: 'Tesseract graph', V, E, chi: 2 }); }
  { const V = [], E = [], N = 26; for (let i = 0; i < N; i++) { const y = 1 - 2 * (i + 0.5) / N, r = Math.sqrt(1 - y * y), a = i * 2.39996; V.push([Math.cos(a) * r * 4, y * 4, Math.sin(a) * r * 4]); } const has = (a, b) => E.some(([p, q]) => (p === a && q === b) || (p === b && q === a)); for (let i = 0; i < N; i++) { const d = V.map((v, j) => [Math.hypot(v[0] - V[i][0], v[1] - V[i][1], v[2] - V[i][2]), j]).sort((a, b) => a[0] - b[0]); for (let k = 1; k <= 4; k++) { const j = d[k][1]; if (!has(i, j)) E.push([i, j]); } } G.push({ n: 'Map on a globe', V, E, chi: null }); }
  { const V = [], E = []; for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; V.push([Math.cos(a) * 4, Math.sin(a * 2) * 0.8, Math.sin(a) * 4]); } for (let i = 0; i < 7; i++) for (let j = i + 1; j < 7; j++) E.push([i, j]); G.push({ n: 'Complete graph K₇', V, E, chi: 7 }); }
  { const V = [], E = [], R = 4, C = 5; for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) V.push([(c - 2) * 2, (r % 2) * 0.6, (r - 1.5) * 2]); for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) { const i = r * C + c; if (c < C - 1) E.push([i, i + 1]); if (r < R - 1) E.push([i, i + C]); if (r < R - 1 && c < C - 1) E.push([i, i + C + 1]); } G.push({ n: 'Triangulated grid', V, E, chi: 3 }); }
  return G;
}
export async function create(canvas, { params, mode }) {
  const P = { graph: 0, speed: 2, ...params };
  const st = stage(canvas, mode, { clear: 0x09090e, cam: { radius: 16, posterRadius: 13, phi: 1.0, theta: 0.5, auto: 0.03 }, hemi: [0xffffff, 0x223, 1.1], sun: [0xffffff, 1.4, 10, 14, 8] });
  const G = graphs(); const es = edgeSet(120, 0.05, new THREE.MeshStandardMaterial({ roughness: 0.5 })), ns = nodeSet(32, 0.38, new THREE.MeshStandardMaterial({ roughness: 0.3 })); st.scene.add(es.mesh, ns.mesh);
  let g, adj, colr, step = 0, used = 0, key = -1, T = 0, done = false, chi = 0;
  function exact(gr, adj) { const n = gr.V.length; for (let k = 1; k <= 8; k++) { const c = new Array(n).fill(-1); let cnt = 0; const bt = (i) => { if (++cnt > 3e5) return false; if (i === n) return true; for (let x = 0; x < k; x++) if (adj[i].every((j) => c[j] !== x)) { c[i] = x; if (bt(i + 1)) return true; c[i] = -1; } return false; }; if (bt(0)) return k; } return '?'; }
  function reset() { g = G[Math.round(P.graph)]; adj = Array.from({ length: g.V.length }, () => []); g.E.forEach(([a, b]) => { adj[a].push(b); adj[b].push(a); }); colr = new Array(g.V.length).fill(-1); step = 0; done = false; used = 0; chi = g.chi ?? exact(g, adj); }
  function dsat() { let best = -1, bs = -1, bd = -1; for (let i = 0; i < g.V.length; i++) { if (colr[i] >= 0) continue; const sat = new Set(adj[i].map((j) => colr[j]).filter((x) => x >= 0)).size; if (sat > bs || (sat === bs && adj[i].length > bd)) { best = i; bs = sat; bd = adj[i].length; } } if (best < 0) { done = true; return; } let c = 0; while (adj[best].some((j) => colr[j] === c)) c++; colr[best] = c; used = Math.max(used, c + 1); step++; }
  function draw(t) { g.E.forEach(([a, b], k) => es.set(k, g.V[a], g.V[b], colr[a] >= 0 && colr[a] === colr[b] ? 0xff0000 : 0x667088)); es.done(g.E.length); g.V.forEach((v, i) => ns.set(i, v, colr[i] < 0 ? 0.7 : 1 + 0.08 * Math.sin(t * 3 + i), colr[i] < 0 ? 0x333844 : PAL[colr[i] % PAL.length])); ns.done(g.V.length); }
  reset(); key = Math.round(P.graph); if (mode === 'poster') while (!done) dsat(); draw(0); let hold = 0;
  return sim({ st, P, step(dt, t) { if (Math.round(P.graph) !== key) { key = Math.round(P.graph); reset(); } if (mode !== 'poster') { T += dt * P.speed; if (T > 1) { T = 0; if (!done) dsat(); else if (++hold > 4 * P.speed) { hold = 0; P.graph = (Math.round(P.graph) + 1) % G.length; } } } draw(t || 0); },
    action(a) { if (a === 'next') P.graph = (Math.round(P.graph) + 1) % G.length; if (a === 'restart') reset(); if (a === 'finish') while (!done) dsat(); if (a === 'petersen') P.graph = 0; if (a === 'map') P.graph = 2; if (a === 'k7') P.graph = 3; },
    readouts: () => [['Graph', g.n], ['Nodes · edges', g.V.length + ' · ' + g.E.length], ['Coloured so far', step + ' / ' + g.V.length], ['Colours used (DSatur)', String(used)], ['Chromatic number χ', String(chi)], ['Clashes', String(g.E.filter(([a, b]) => colr[a] >= 0 && colr[a] === colr[b]).length)]] });
}
