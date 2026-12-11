// Tokenizer (BPE) — language models don't read letters or whole words; they read tokens. Byte-pair encoding starts with
// single characters and repeatedly merges the most frequent adjacent pair into a new token. Watch a vocabulary grow
// from letters into syllables and words, and the text shrink to fewer tokens. A real BPE implementation.
import { stage, sim, THREE, fmt } from '../kit/stage.js';
import { label } from '../kit/chart.js';
const TEXT = 'the cat sat on the mat. the hat on the cat is flat. that cat thinks the mat is not that flat. the other cat sat at the back of the mat.';
export async function create(canvas, { params, mode }) {
  const P = { speed: 1.2, ...params };
  const st = stage(canvas, mode, { clear: 0x08070c, cam: { radius: 26, posterRadius: 22, phi: 1.25, theta: 0.0, target: [0, 1, 0], auto: 0.004 }, hemi: [0xffffff, 0x202040, 1.1], sun: [0xffffff, 1.2, 10, 20, 10] });
  const { scene } = st; const grp = new THREE.Group(); scene.add(grp); let words, merges, vocab, lastPair = '';
  const hl = label('', { size: 0.6, color: '#ffd27a' }); hl.position.set(0, 7, 0); scene.add(hl);
  function reset() { words = TEXT.split(/(\s+)/).filter((w) => w.trim()).map((w) => [...w]); merges = []; vocab = new Set([...TEXT.replace(/\s/g, '')]); lastPair = ''; draw(); }
  function merge() { const c = new Map(); words.forEach((w) => { for (let i = 0; i < w.length - 1; i++) { const k = w[i] + '\u0000' + w[i + 1]; c.set(k, (c.get(k) || 0) + 1); } }); let best = null, bc = 1; c.forEach((v, k) => { if (v > bc) { bc = v; best = k; } }); if (!best) return false; const [a, b] = best.split('\u0000'); const nt = a + b; words = words.map((w) => { const o = []; for (let i = 0; i < w.length; i++) { if (i < w.length - 1 && w[i] === a && w[i + 1] === b) { o.push(nt); i++; } else o.push(w[i]); } return o; }); merges.push([a, b, bc]); vocab.add(nt); lastPair = nt; draw(); return true; }
  function draw() { grp.clear(); let x = -14, y = 3.5; const tok = words.reduce((s, w) => s + w.length, 0); words.forEach((w) => { const wlen = w.reduce((s, t) => s + t.length * 0.32 + 0.12, 0); if (x + wlen > 14) { x = -14; y -= 1.4; } w.forEach((t) => { const wd = t.length * 0.32 + 0.05; const h = (t.length * 37) % 360; const m = new THREE.Mesh(new THREE.BoxGeometry(wd, 0.9, 0.5), new THREE.MeshStandardMaterial({ color: new THREE.Color().setHSL(h / 360, 0.65, t === lastPair ? 0.65 : 0.45), emissive: t === lastPair ? 0x332200 : 0x000000 })); m.position.set(x + wd / 2, y, 0); grp.add(m); const l = label(t === '.' ? '.' : t, { size: 0.42, color: '#ffffff' }); l.position.set(x + wd / 2, y, 0.3); grp.add(l); x += wd + 0.07; }); x += 0.5; }); hl.set(merges.length ? 'merge #' + merges.length + ': "' + merges[merges.length - 1][0] + '" + "' + merges[merges.length - 1][1] + '" → "' + lastPair + '" (' + merges[merges.length - 1][2] + '×)' : 'Start: one token per character'); grp.userData.tok = tok; }
  reset(); if (mode === 'poster') for (let k = 0; k < 18; k++) merge(); let t = 0;
  return sim({ st, P,
    step(dt) { if (mode === 'poster') return; t += dt * P.speed; if (t > 1) { t = 0; if (!merge()) { t = -4; reset(); } } },
    action(a) { if (a === 'reset') reset(); if (a === 'step') merge(); if (a === 'ten') for (let k = 0; k < 10; k++) merge(); },
    readouts: () => { const chars = TEXT.replace(/\s/g, '').length; const tok = grp.userData.tok; return [['Merges learned', String(merges.length)], ['Vocabulary size', String(vocab.size)], ['Tokens in text', String(tok)], ['Characters per token', fmt(chars / tok, 2)], ['Newest token', lastPair ? '"' + lastPair + '"' : '—']]; } });
}
