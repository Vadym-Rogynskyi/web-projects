// Threshold model of a bank run (in the spirit of Granovetter and
// Diamond–Dybvig). Each depositor withdraws when fear + herd × (share
// already withdrawn) passes their personal threshold. When withdrawals
// exceed liquid reserves the bank must fire-sell and fails.
const N = 400;
let dep, vault, vaultIn, sign, rand, th, out, state, acc = 0, cycle = 0;

export default {
  id: 'bank-run',
  intro: 'Four hundred depositors around one bank. Each leaves when the panic they see passes their own threshold. Red means they have pulled their money. The tower is the bank’s liquid reserves.',
  params: [
    { key: 'reserve', label: 'Liquid reserves (share of deposits)', min: 5, max: 60, step: 1, value: 20, unit: '%', dp: 0 },
    { key: 'fear', label: 'Bad news (base fear)', min: 0, max: 0.6, step: 0.01, value: 0.15, dp: 2 },
    { key: 'herd', label: 'Herding (reaction to others)', min: 0, max: 1.5, step: 0.01, value: 0.6, dp: 2 },
    { key: 'insure', label: 'Deposit insurance cover', min: 0, max: 100, step: 1, value: 0, unit: '%', dp: 0 },
  ],
  scenarios: [
    { name: 'Quiet day', values: { fear: 0.1, herd: 0.5, insure: 0, reserve: 20 }, desc: 'A few nervous depositors leave; the rest stay calm.' },
    { name: 'Panic', values: { fear: 0.32, herd: 1.1, insure: 0, reserve: 15 }, desc: 'Bad news plus strong herding: one withdrawal triggers the next.' },
    { name: 'Insured', values: { fear: 0.32, herd: 1.1, insure: 90, reserve: 15 }, desc: 'The same bad news, but insured deposits give little reason to run.' },
  ],
  metrics: [
    { key: 'wd', label: 'Deposits withdrawn', unit: '%', dp: 1 },
    { key: 'res', label: 'Reserves left', unit: '%', dp: 1 },
    { key: 'status', label: 'Bank status' },
    { key: 'fear', label: 'Effective fear', dp: 3 },
    { key: 'day', label: 'Hours into the run', dp: 1 },
    { key: 'runs', label: 'Runs restarted', dp: 0 },
  ],
  chart: { key: 'wd', label: 'Share of deposits withdrawn' },
  clock: 'h',
  camera: { pos: [0, 14, 18], target: [0, 1.5, 0] },
  notes: [
    ['Thresholds', 'Each depositor has a personal panic threshold drawn from a normal distribution with mean 0.5 and spread 0.18.'],
    ['Contagion', 'Every tick a depositor runs if fear × (1 − insurance) + herding × (share already withdrawn) is above their threshold. Each exit raises the pressure on everyone else.'],
    ['Failure', 'The bank pays withdrawals from liquid reserves. If withdrawals exceed reserves it fails. The model restarts every 14 hours of model time so you can compare scenarios.'],
  ],
  setup(ctx) {
    const { THREE } = ctx;
    dep = ctx.instProps(ctx.personGeometry('#ffffff', '#5b6477'), N);
    ctx.building(4, 3, 4, ctx.scene, 7); for (const x of [-1.5, -0.5, 0.5, 1.5]) ctx.mesh(new THREE.CylinderGeometry(0.12, 0.12, 2.6, 10), '#d9dde6').position.set(x, 1.3, 2.15);
    vault = ctx.box(1.2, 1, 1.2, '#7cf0c5'); vaultIn = ctx.label('', '#e9edf5', 0.55);
    sign = ctx.label('', '#ffffff', 0.7); sign.position.set(0, 9, 0);
    ctx.floor(26, 26);
    this.reset(ctx);
  },
  reset(ctx) {
    rand = ctx.rng(3 + cycle); th = Array.from({ length: N }, () => 0.5 + 0.18 * rand.normal());
    out = new Array(N).fill(0); state = { t: 0, failed: false }; acc = 0;
  },
  rebuild() {},
  update(ctx, dt) {
    const P = ctx.P; acc += dt;
    while (acc > 0.1) {
      acc -= 0.1; state.t += 0.1;
      const share = out.reduce((a, b) => a + (b ? 1 : 0), 0) / N;
      const f = P.fear * (1 - P.insure / 100) + 0.04 * Math.sin(state.t * 1.3);
      for (let i = 0; i < N; i++) if (!out[i] && f + P.herd * share + 0.05 * rand.normal() > th[i] && rand() < 0.25) out[i] = state.t;
      if (share * 100 > P.reserve) state.failed = true;
      if (state.t > 14) { cycle++; this.reset(ctx); }
    }
    const share = out.filter(Boolean).length / N;
    for (let i = 0; i < N; i++) {
      const a = i / N * Math.PI * 2 * 7.3, r = 5 + (i % 7) * 0.9 + Math.floor(i / 120);
      const lift = out[i] ? Math.min(3, (state.t - out[i]) * 1.5) : 0;
      const rr = out[i] ? r + lift * 2 : r;
      const px = Math.cos(a) * rr, pz = Math.sin(a) * rr; ctx.setInst(dep, i, px, 0, pz, 0.6, 0.6, 0.6, out[i] ? '#ff5a6e' : ctx.acc, new ctx.THREE.Quaternion().setFromAxisAngle(new ctx.THREE.Vector3(0, 1, 0), Math.atan2(-px, -pz) + (out[i] ? Math.PI : 0)));
    }
    const left = Math.max(0, P.reserve - share * 100), h = left / 5 + 0.05;
    vault.scale.y = h; vault.position.set(0, 3 + h / 2, 0); vault.material.color.set(state.failed ? '#ff5a6e' : ctx.acc);
    ctx.setLabel(vaultIn, left.toFixed(1) + '% reserves'); vaultIn.position.set(0, 3.6 + h, 0);
    ctx.setLabel(sign, state.failed ? 'BANK FAILED' : share > 0.05 ? 'RUN UNDER WAY' : 'OPEN · CALM');
    return { wd: share * 100, res: left, status: state.failed ? 'Failed' : share > 0.05 ? 'Under pressure' : 'Stable', fear: P.fear * (1 - P.insure / 100), day: state.t, runs: cycle };
  },
};
