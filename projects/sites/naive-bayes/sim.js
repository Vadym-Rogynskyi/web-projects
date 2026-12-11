// Naive Bayes — the classic spam filter. It learns how often each word appears in spam and in normal mail, then scores
// a new message by adding up log-probabilities of its words, assuming (naively) that words are independent. Messages
// fall into the Spam or Inbox bin; word towers show each word's spamminess. A real multinomial naive Bayes with smoothing.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { label } from '../kit/chart.js';
const SPAM = ['win a free prize now', 'claim your free money today', 'cheap pills buy now', 'you are a winner claim prize', 'free offer click now', 'urgent money transfer needed', 'limited offer win cash now', 'click to claim free gift', 'buy cheap watches now', 'earn cash fast from home', 'winner winner free cruise', 'act now free bonus money'];
const HAM = ['are we still meeting for lunch today', 'please review the attached report', 'tennis practice moved to four', 'can you send me the notes from class', 'happy birthday hope you have a great day', 'the meeting is at ten tomorrow', 'dinner with the team on friday', 'thanks for the help with the project', 'see you at practice tomorrow', 'your package will arrive on monday', 'lunch is on me today', 'the report draft is ready for review'];
const TEST = [['free cash prize click now', 1], ['lunch meeting moved to friday', 0], ['claim your bonus today', 1], ['notes from the meeting today', 0], ['win a free trip now', 1], ['practice is at four today', 0], ['money for the team dinner', 0], ['cheap offer buy today', 1], ['your free report is ready', 0], ['winner please send money now', 1]];
export async function create(canvas, { params, mode }) {
  const P = { alpha: 1, prior: 0.5, speed: 1, ...params };
  const st = stage(canvas, mode, { clear: 0x08080d, cam: { radius: 28, posterRadius: 23, phi: 1.15, theta: 0.2, target: [0, 3, 0], auto: 0.005 }, hemi: [0xffffff, 0x202030, 1.1], sun: [0xffffff, 1.3, 10, 20, 10] });
  const { scene } = st; const cnt = [{}, {}], tot = [0, 0]; HAM.forEach((m) => m.split(' ').forEach((w) => { cnt[0][w] = (cnt[0][w] || 0) + 1; tot[0]++; })); SPAM.forEach((m) => m.split(' ').forEach((w) => { cnt[1][w] = (cnt[1][w] || 0) + 1; tot[1]++; })); const V = [...new Set([...Object.keys(cnt[0]), ...Object.keys(cnt[1])])];
  const lp = (w, c) => Math.log(((cnt[c][w] || 0) + P.alpha) / (tot[c] + P.alpha * V.length));
  const score = (m) => { let s = Math.log(P.prior) - Math.log(1 - P.prior); m.split(' ').forEach((w) => { s += lp(w, 1) - lp(w, 0); }); return s; };
  const top = V.map((w) => [w, lp(w, 1) - lp(w, 0)]).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, 18).sort((a, b) => a[1] - b[1]);
  const towers = top.map(([w, s], i) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1, 0.9).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ color: s > 0 ? 0xff5a6a : 0x5affb0 })); m.position.set((i - 8.5) * 1.15, 0, -5); m.scale.y = Math.abs(s) * 1.4; scene.add(m); const l = label(w, { size: 0.38, color: '#e8ecff' }); l.position.set(m.position.x, -0.5, -4.2); scene.add(l); return m; });
  const bin = (x, c, t) => { const b = new THREE.Mesh(new THREE.CylinderGeometry(3, 2.6, 2.4, 32, 1, true), new THREE.MeshStandardMaterial({ color: c, transparent: true, opacity: 0.35, side: THREE.DoubleSide })); b.position.set(x, 1.2, 4); scene.add(b); const l = label(t, { size: 0.7, color: '#fff' }); l.position.set(x, 3.2, 4); scene.add(l); }; bin(-7, 0x5affb0, 'Inbox'); bin(7, 0xff5a6a, 'Spam');
  const env = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.4, 0.15), new THREE.MeshStandardMaterial({ color: 0xffffff })); scene.add(env); const msg = label('', { size: 0.5, color: '#ffd27a', bg: 'rgba(0,0,0,0.6)' }); scene.add(msg);
  let k = 0, t = 0, correct = 0, seen = 0, cur = TEST[0], s = 0;
  function next() { cur = TEST[k % TEST.length]; k++; s = score(cur[0]); t = 0; msg.set('"' + cur[0] + '" → ' + (s > 0 ? 'spam' : 'inbox') + ' (log-odds ' + fmt(s, 1) + ')'); seen++; if ((s > 0 ? 1 : 0) === cur[1]) correct++; }
  next(); if (mode === 'poster') t = 1.2;
  return sim({ st, P, set() { seen = 0; correct = 0; },
    step(dt) { if (mode !== 'poster') t += dt * P.speed * 0.6; const u = Math.min(1, t); const x = (s > 0 ? 7 : -7) * Math.max(0, (u - 0.3) / 0.7); env.position.set(x, 7 - Math.max(0, u - 0.3) * 7.5, 4); env.rotation.z = Math.sin(t * 4) * 0.1; msg.position.set(0, 8.6, 4); if (t > 1.6) next(); },
    action(a) { if (a === 'paranoid') P.prior = 0.9; if (a === 'trusting') P.prior = 0.1; if (a === 'balanced') P.prior = 0.5; seen = 0; correct = 0; },
    readouts: () => [['Training messages', SPAM.length + ' spam · ' + HAM.length + ' normal'], ['Vocabulary', V.length + ' words'], ['Current verdict', s > 0 ? 'spam' : 'inbox'], ['Accuracy on test messages', seen ? fmt(correct / seen * 100, 0) + '% (' + correct + '/' + seen + ')' : '—'], ['Prior P(spam)', fmt(P.prior, 2)]] });
}
