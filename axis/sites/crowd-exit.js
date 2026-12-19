// Crowd evacuation with a simple social-force model (Helbing-style): each
// person accelerates toward the nearest door at preferred speed v0 with
// relaxation time τ, is pushed away from neighbours and walls. Doors have a
// set width; a pillar in front of the door can smooth the outflow.
const N = 300, R = 0.25;
let people, walls, pillar, lbl, st, rand;

export default {
  id: 'crowd-exit',
  intro: 'Three hundred people leave a hall through its doors. Each one heads for the nearest exit, keeps a little space from others and squeezes through the gap. Wider doors clear the room faster, and a well-placed pillar in front of a door can even help by breaking up the jam.',
  params: [
    { key: 'door', label: 'Door width (m)', min: 0.8, max: 4, step: 0.05, value: 1.6, dp: 2 },
    { key: 'doors', label: 'Number of exits', min: 1, max: 3, step: 1, value: 2, dp: 0 },
    { key: 'v0', label: 'Walking speed (m/s)', min: 0.6, max: 3, step: 0.05, value: 1.3, dp: 2 },
    { key: 'pillar', label: 'Pillar in front of exit 1 (1 = yes)', min: 0, max: 1, step: 1, value: 0, dp: 0 },
  ],
  scenarios: [
    { name: 'Two doors', values: { door: 1.6, doors: 2, v0: 1.3, pillar: 0 }, desc: 'Two 1.6 m doors: steady flow of about 1.3 people per metre per second.' },
    { name: 'One narrow door', values: { door: 1, doors: 1, v0: 1.3 }, desc: 'A single 1 m door: a big queue forms and evacuation takes minutes.' },
    { name: 'Rushing crowd', values: { door: 1.2, doors: 1, v0: 2.5 }, desc: 'Pushing harder clogs the door: hurrying can make everyone slower.' },
  ],
  metrics: [
    { key: 'out', label: 'People out', dp: 0 },
    { key: 't', label: 'Time elapsed', unit: 's', dp: 0 },
    { key: 'rate', label: 'Flow through exits', unit: 'people/s', dp: 2 },
    { key: 'spec', label: 'Flow per metre of door', unit: 'people/m/s', dp: 2 },
    { key: 'est', label: 'Time to clear (estimate)', unit: 's', dp: 0 },
    { key: 'last', label: 'Last full run', unit: 's', dp: 0 },
  ],
  chart: { key: 'out', label: 'People out' },
  camera: { pos: [0, 26, 22], target: [0, 0, 1] },
  sky: ['#1c2438', '#0b0f1a'],
  notes: [
    ['Social force', 'Each person is pulled toward a door at their wished-for speed and pushed away from people and walls who get too close. This simple rule reproduces queues, arches at exits and lanes.'],
    ['Faster is slower', 'When people push, they jam at the door and the flow drops. Helbing, Farkas and Vicsek showed this in a 2000 Nature paper.'],
    ['Design', 'Building codes size exits by flow: about 1.3 people per metre of door per second is a common planning value.'],
  ],
  fine: 'A simplified 2D model for learning, not for designing real exits.',
  setup(ctx) {
    const T = ctx.THREE; const floor = ctx.mesh(new T.PlaneGeometry(20, 14), '#2a3142'); floor.rotation.x = -Math.PI / 2;
    people = ctx.instProps(ctx.personGeometry ? ctx.personGeometry('#ffd166') : new T.BoxGeometry(0.4, 1.7, 0.3), N); walls = ctx.group(); pillar = ctx.mesh(new T.CylinderGeometry(0.4, 0.4, 2.5, 16), '#8d97ab'); lbl = ctx.label('', '#ffffff', 0.8); lbl.position.set(0, 4, -8);
  },
  rebuild(ctx) {
    const P = ctx.P; rand = ctx.rng(9); ctx.clear(walls);
    const exits = [[10, 0], [-10, 0], [0, 7]].slice(0, P.doors); // door centres on walls
    const wallSeg = (x1, z1, x2, z2) => { const L = Math.hypot(x2 - x1, z2 - z1), m = ctx.box(L, 2, 0.2, '#6b7280', walls); m.position.set((x1 + x2) / 2, 1, (z1 + z2) / 2); m.rotation.y = -Math.atan2(z2 - z1, x2 - x1); };
    const h = P.door / 2;
    const xr = exits.some(e => e[0] === 10), xl = exits.some(e => e[0] === -10), zt = exits.some(e => e[1] === 7);
    if (xr) { wallSeg(10, -7, 10, -h); wallSeg(10, h, 10, 7); } else wallSeg(10, -7, 10, 7);
    if (xl) { wallSeg(-10, -7, -10, -h); wallSeg(-10, h, -10, 7); } else wallSeg(-10, -7, -10, 7);
    if (zt) { wallSeg(-10, 7, -h, 7); wallSeg(h, 7, 10, 7); } else wallSeg(-10, 7, 10, 7);
    wallSeg(-10, -7, 10, -7);
    pillar.position.set(8.6, 1.25, 0); pillar.visible = !!P.pillar;
    const ppl = []; while (ppl.length < N) { const x = -8 + rand() * 16, z = -6 + rand() * 12; if (ppl.every(p => Math.hypot(p.x - x, p.z - z) > 0.55)) ppl.push({ x, z, vx: 0, vz: 0, out: false, v0: P.v0 * (0.85 + 0.3 * rand()) }); }
    st = { ppl, exits, t: 0, out: 0, hist: [], last: st?.last ?? null };
  },
  update(ctx, dt) {
    const P = ctx.P, h = Math.min(0.05, dt) , steps = 3, q = new ctx.THREE.Quaternion();
    for (let s = 0; s < steps; s++) {
      st.t += h;
      for (const p of st.ppl) { if (p.out) continue;
        let best = null, bd = 1e9; for (const [ex, ez] of st.exits) { const d = Math.hypot(ex - p.x, ez - p.z); if (d < bd) { bd = d; best = [ex, ez]; } }
        // aim at the door, then a point beyond it
        const tx = best[0] === 0 ? Math.max(-P.door / 2 + 0.3, Math.min(P.door / 2 - 0.3, p.x)) : best[0], tz = best[0] === 0 ? best[1] : Math.max(-P.door / 2 + 0.3, Math.min(P.door / 2 - 0.3, p.z));
        const dx = tx - p.x, dz = tz - p.z, dd = Math.hypot(dx, dz) || 1; let fx = (p.v0 * dx / dd - p.vx) / 0.5, fz = (p.v0 * dz / dd - p.vz) / 0.5;
        for (const o of st.ppl) { if (o === p || o.out) continue; const ox = p.x - o.x, oz = p.z - o.z, d = Math.hypot(ox, oz); if (d < 1.2 && d > 1e-6) { const f = 2000 / 80 * Math.exp((2 * R - d) / 0.08) + (d < 2 * R ? 120000 / 80 * (2 * R - d) : 0); fx += f * ox / d * 0.02; fz += f * oz / d * 0.02; } }
        // walls (with door gaps)
        const inGapX = Math.abs(p.z) < P.door / 2 - 0.15, inGapZ = Math.abs(p.x) < P.door / 2 - 0.15;
        const hasR = st.exits.some(e => e[0] === 10), hasL = st.exits.some(e => e[0] === -10), hasT = st.exits.some(e => e[1] === 7);
        if (10 - p.x < 0.6 && !(hasR && inGapX)) fx -= 60 * (0.6 - (10 - p.x)); if (p.x + 10 < 0.6 && !(hasL && inGapX)) fx += 60 * (0.6 - (p.x + 10));
        if (7 - p.z < 0.6 && !(hasT && inGapZ)) fz -= 60 * (0.6 - (7 - p.z)); if (p.z + 7 < 0.6) fz += 60 * (0.6 - (p.z + 7));
        if (P.pillar) { const ox = p.x - 8.6, oz = p.z, d = Math.hypot(ox, oz); if (d < 0.9) { fx += 80 * (0.9 - d) * ox / d; fz += 80 * (0.9 - d) * oz / d; } }
        p.vx += fx * h; p.vz += fz * h; const sp = Math.hypot(p.vx, p.vz), cap = p.v0 * 1.3; if (sp > cap) { p.vx *= cap / sp; p.vz *= cap / sp; }
        p.x += p.vx * h; p.z += p.vz * h;
        if (Math.abs(p.x) > 10.4 || p.z > 7.4) { p.out = true; st.out++; }
      }
    }
    st.hist.push([st.t, st.out]); while (st.hist.length > 2 && st.hist[0][0] < st.t - 5) st.hist.shift();
    const rate = st.hist.length > 1 ? (st.out - st.hist[0][1]) / (st.t - st.hist[0][0] || 1) : 0;
    st.ppl.forEach((p, i) => { q.setFromAxisAngle(new ctx.THREE.Vector3(0, 1, 0), Math.atan2(p.vx, p.vz)); ctx.setInst(people, i, p.out ? 0 : p.x, p.out ? -50 : 0, p.out ? 0 : p.z, 1, 1, 1, null, q); }); people.instanceMatrix.needsUpdate = true;
    if (st.out >= N) { st.last = st.t; const keep = st.last; this.rebuild(ctx); st.last = keep; }
    ctx.setLabel(lbl, `${st.out} of ${N} out · ${Math.round(st.t)} s`);
    const left = N - st.out;
    return { out: st.out, t: st.t, rate, spec: rate / (P.door * P.doors), est: rate > 0.05 ? st.t + left / rate : '—', last: st.last ?? '—' };
  },
};
