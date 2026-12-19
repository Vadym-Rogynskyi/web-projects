// Bloom filter: an m-bit array and k hash functions. Adding an item sets its
// k bits; a query answers "maybe present" if all k bits are set. False
// positives happen; false negatives never do. Theory: FP ≈ (1 − e^(−kn/m))^k,
// best k = (m/n)·ln 2.
let cubes, beams, lbl, bits, n, qTot, qFP, acc = 0, flash = [];
function fnv(s, seed) { let h = 2166136261 ^ seed; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15; return h >>> 0; }

export default {
  id: 'bloom-filter',
  intro: 'A cube of bits. Each new word lights up a few bits chosen by hash functions. To check a word that was never added, look at its bits: if all happen to be lit, the filter wrongly says “maybe”. As it fills, false positives rise, exactly as the formula predicts.',
  params: [
    { key: 'm', label: 'Bits in the filter', min: 64, max: 1000, step: 1, value: 512, dp: 0 },
    { key: 'k', label: 'Hash functions k', min: 1, max: 12, step: 1, value: 4, dp: 0 },
    { key: 'rate', label: 'Words added per second', min: 1, max: 40, step: 1, value: 8, dp: 0 },
    { key: 'cap', label: 'Words before the filter resets', min: 20, max: 400, step: 5, value: 150, dp: 0 },
  ],
  scenarios: [
    { name: 'Well sized', values: { m: 1000, k: 5, cap: 120 }, desc: 'About 8 bits per word and 5 hashes: false positives stay near 2%.' },
    { name: 'Too full', values: { m: 256, k: 4, cap: 250 }, desc: 'Too many words for the bits: almost every query says “maybe”.' },
    { name: 'Too many hashes', values: { m: 512, k: 12, cap: 120 }, desc: 'Extra hashes fill the array faster and hurt accuracy.' },
  ],
  metrics: [
    { key: 'n', label: 'Words added', dp: 0 },
    { key: 'fill', label: 'Bits set', unit: '%', dp: 1 },
    { key: 'fp', label: 'Measured false positives', unit: '%', dp: 2 },
    { key: 'th', label: 'Theory (1 − e^(−kn/m))^k', unit: '%', dp: 2 },
    { key: 'kopt', label: 'Best k for this load', dp: 1 },
    { key: 'bpi', label: 'Bits per word', dp: 1 },
  ],
  chart: { key: 'fp', label: 'Measured false-positive rate' },
  camera: { pos: [9, 8, 11], target: [0, 0, 0] },
  notes: [
    ['Adding', 'A word is hashed k times (FNV-1a with different seeds), giving k positions. Those bits are set to 1. Bits are never cleared, so the filter cannot forget.'],
    ['Checking', 'If any of a word’s k bits is 0, it was definitely never added. If all are 1, it might have been: they may have been set by other words.'],
    ['Measured', 'After each addition the page tests 200 random words that were never added and counts how many come back “maybe”. Browsers have used Bloom filters to screen unsafe web addresses.'],
  ],
  setup(ctx) { cubes = ctx.inst(new ctx.THREE.BoxGeometry(0.42, 0.42, 0.42), 1000, '#ffffff'); beams = ctx.line([], '#ffd166', ctx.scene, { segments: true }); lbl = ctx.label('', '#ffffff', 0.5); lbl.position.set(0, 6, 0); },
  rebuild(ctx) { bits = new Uint8Array(1000); n = 0; qTot = 0; qFP = 0; flash = []; },
  update(ctx, dt) {
    const P = ctx.P, m = Math.round(P.m), k = Math.round(P.k), side = Math.ceil(Math.cbrt(m));
    const pos = i => [(i % side - side / 2) * 0.55, (Math.floor(i / side) % side - side / 2) * 0.55, (Math.floor(i / side / side) - side / 2) * 0.55];
    acc += dt * P.rate;
    while (acc >= 1) {
      acc--; if (n >= P.cap) this.rebuild(ctx);
      const w = 'word' + n + '-' + Math.floor(ctx.t * 1000); flash = [];
      for (let j = 0; j < k; j++) { const b = fnv(w, j * 7919) % m; bits[b] = 1; flash.push(b); }
      n++; let fp = 0; for (let q = 0; q < 200; q++) { const s = 'probe' + q + '-' + n; let all = true; for (let j = 0; j < k; j++) if (!bits[fnv(s, j * 7919) % m]) { all = false; break; } if (all) fp++; }
      qTot = 200; qFP = fp;
    }
    let set = 0;
    for (let i = 0; i < 1000; i++) { if (i >= m) { ctx.setInst(cubes, i, 0, -50, 0, 0, 0, 0); continue; } const on = bits[i]; set += on; const [x, y, z] = pos(i), lit = flash.includes(i); ctx.setInst(cubes, i, x, y, z, on ? 1 : 0.35, on ? 1 : 0.35, on ? 1 : 0.35, lit ? '#ffd166' : on ? ctx.acc : '#2a3248'); }
    const seg = []; for (const b of flash) seg.push([0, 4.5, 0], pos(b)); ctx.setLine(beams, seg);
    ctx.setLabel(lbl, `${n} words · ${(qFP / Math.max(1, qTot) * 100).toFixed(1)}% false “maybe”`);
    return { n, fill: set / m * 100, fp: qFP / Math.max(1, qTot) * 100, th: (1 - Math.exp(-k * n / m)) ** k * 100, kopt: n ? m / n * Math.LN2 : 0, bpi: n ? m / n : 0 };
  },
};
