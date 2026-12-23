/* Jarvis Memory: the records. Sample memories, importers and sorting. No drawing here; also runs in Node. */
(function (root) {
  'use strict';
  const CATS = [
    ['School', '#338ced', /\b(class|exam|quiz|homework|assign|professor|lecture|canvas|mba|course|syllabus|study|essay|thesis|finance 5|bus \d|grade|semester|university|campus|registrar)\w*/gi],
    ['Tennis', '#e76624', /\b(tennis|serve|forehand|backhand|match|practice|racket|racquet|coach|court|tournament|drill|lineup|volley|athlet)\w*/gi],
    ['Building', '#00a888', /\b(code|app|website|python|github|deploy|bug|api|javascript|html|design|prototype|jarvis|claude|agent|model|script|server|vercel|prompt|3d|figma)\w*/gi],
    ['Career', '#d28e05', /\b(job|intern|resume|cv|interview|linkedin|handshake|recruit|application|cover letter|career|offer|networking|salary)\w*/gi],
    ['Money', '#e24d8b', /\b(stock|invest|market|budget|bill|rent|bank|tax|price|payment|invoice|portfolio|dividend|earnings|expense|insurance|subscription)\w*/gi],
    ['People', '#0aac23', /\b(mom|dad|family|friend|birthday|dinner|party|call with|team|meeting|visit|wedding|thank|congrat|roommate)\w*/gi],
    ['Ideas', '#9887ef', /\b(idea|what if|dream|write|writing|book|story|learn|why|how does|philosoph|think|note|brainstorm|video|music|art)\w*/gi],
    ['Daily life', '#eb6263', /$^/g]
  ];
  const STOP = new Set('the a an and or of to in on for with my is it at by from be this that are was i you we me your our as about how what can do does did not but so if have has had will would should could just into out up down new get got make made let its it’s im i’m re fw fwd who when where which there here they he she him her them then than too very more most some any all no yes one two use using help need want please hi hello thanks thank please via per vs also over after before between'.split(' '));

  function rng(seed) { return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  /* ---------- invented sample memories ---------- */
  const WORDS = [
    [['Outline for', 'Questions about', 'Study plan for', 'Summary of', 'Stuck on', 'Final draft of'], ['capital budgeting', 'the statistics exam', 'the marketing case', 'regression homework', 'the ethics essay', 'supply chains', 'the group project', 'accounting ratios']],
    [['Drills for', 'Notes after', 'Fixing', 'Plan for', 'Film review of', 'Warm-up before'], ['second serve', 'doubles practice', 'the backhand slice', 'conference match', 'return of serve', 'footwork', 'the Saturday tournament', 'net play']],
    [['Bug in', 'First version of', 'Redesign of', 'Deploying', 'Idea to improve', 'Tests for'], ['the 3D globe', 'the agent dashboard', 'the club website', 'the notes app', 'the login page', 'the Python script', 'the voice assistant', 'the data pipeline']],
    [['Resume for', 'Interview prep for', 'Follow-up on', 'Cover letter for', 'Questions to ask about', 'Notes from'], ['the analyst internship', 'the career fair', 'the summer role', 'the club manager job', 'the informational call', 'the data team opening']],
    [['Checking', 'Research on', 'Plan for', 'Comparing', 'Thoughts on', 'Reminder about'], ['the monthly budget', 'index funds', 'earnings season', 'rent and groceries', 'the travel budget', 'chip stocks', 'interest rates', 'the phone plan']],
    [['Call with', 'Gift ideas for', 'Dinner with', 'Message to', 'Planning a trip with', 'Catching up with'], ['the team', 'my parents', 'old friends', 'my roommate', 'the whole family', 'the doubles partner', 'the club officers']],
    [['What if', 'Why', 'A note on', 'Sketch about', 'Reading about', 'A video on'], ['memory palaces', 'attention and focus', 'how cities grow', 'learning languages', 'chess openings', 'long walks and thinking', 'the history of maps', 'teaching beginners']],
    [['Groceries for', 'Fixing', 'Booking', 'Recipe for', 'Cleaning', 'Packing for'], ['the week', 'the car', 'the flight home', 'chicken and rice', 'the apartment', 'the away match', 'the laundry room', 'a quiet Sunday']]
  ];
  function sample(n = 7200) {
    const r = rng(11), out = [], a = Date.UTC(2023, 0, 9) / 1e3, b = Date.UTC(2026, 11, 20) / 1e3, base = [1.5, 1.2, 0.5, 0.5, 0.6, 0.8, 0.9, 0.8], grow = [0.2, -0.3, 3.2, 1.5, 1, 0.1, 0.7, 0], hour = [[14, 5], [16, 2.5], [21, 3.5], [11, 3], [9, 4], [19, 3], [23, 3], [12, 5]];
    const src = ['Chat', 'Chat', 'Note', 'Email', 'Calendar'];
    while (out.length < n) {
      const u = Math.pow(r(), 0.62), w = base.map((v, i) => Math.max(0.05, v + grow[i] * u + 0.55 * Math.sin(u * 25 + i * 1.7) * v)), s = w.reduce((x, y) => x + y); let k = r() * s, c = 0; while ((k -= w[c]) > 0 && c < 7) c++;
      const day = a + u * (b - a), d = new Date(day * 1e3), wd = d.getUTCDay(); if ((wd === 0 || wd === 6) && r() < 0.35 && c !== 5) continue; if (c === 0 && (d.getUTCMonth() === 6 || d.getUTCMonth() === 5) && r() < 0.85) continue;
      const g = (r() + r() + r() - 1.5) * 1.6, h = ((hour[c][0] + g * hour[c][1]) % 24 + 24) % 24, W = WORDS[c], topic = W[1][Math.floor(r() * W[1].length)], burst = r() < 0.3 ? 1 + Math.floor(r() * 4) : 1;
      for (let q = 0; q < burst; q++) out.push({ t: Math.round(Math.floor(day / 86400) * 86400 + h * 3600 + q * 240 + r() * 60 + 18000), title: W[0][Math.floor(r() * W[0].length)] + ' ' + topic, text: '', g: topic, src: src[Math.floor(r() * 5)], c });
    }
    return out.slice(0, n).sort((x, y) => x.t - y.t);
  }

  /* ---------- sorting ---------- */
  function classify(o) { const s = o.title + ' ' + (o.g || '') + ' ' + (o.text || ''); let best = 7, top = 0; for (let i = 0; i < 7; i++) { const m = s.match(CATS[i][2]); if (m && m.length > top) { top = m.length; best = i; } } return best; }
  const words = s => (s.toLowerCase().match(/[\p{L}][\p{L}\p{N}'’-]{2,}/gu) || []).filter(w => !STOP.has(w));
  function topics(recs, k = 18) {
    const df = new Map(), W = recs.map(o => { const w = words(o.title + ' ' + (o.g !== o.title ? o.g || '' : '')).slice(0, 24), set = new Set(w); for (let i = 1; i < w.length; i++) set.add(w[i - 1] + ' ' + w[i]); for (const x of set) df.set(x, (df.get(x) || 0) + 1); return set; });
    const min = Math.max(3, recs.length * 0.002), rank = [...df].filter(([w, n]) => n >= min && n < recs.length * 0.4).sort((a, b) => b[1] * (b[0].includes(' ') ? 1.7 : 1) - a[1] * (a[0].includes(' ') ? 1.7 : 1)), pick = [];
    for (const [w] of rank) { if (pick.length >= k) break; if (!pick.some(p => p.includes(w) || w.includes(p) || w.split(' ').some(q => p.split(' ').includes(q)))) pick.push(w); }
    const of = W.map(s => pick.findIndex(p => s.has(p))); return { names: pick, of };
  }

  /* ---------- importers ---------- */
  const clip = (s, n) => { s = String(s ?? '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
  const sec = v => { if (typeof v === 'number') return v > 1e11 ? v / 1e3 : v; const t = Date.parse(v); return isNaN(t) ? 0 : t / 1e3; };
  const rec = (t, title, text, g, src) => ({ t: Math.round(t), title: clip(title, 120) || 'Untitled', text: clip(text, 260), g: clip(g, 90), src });
  function fromJSON(j, src) {
    let list = Array.isArray(j) ? j : j.conversations || j.items || j.records || j.messages || j.data; if (!Array.isArray(list)) throw new Error('This JSON has no list of conversations or notes.');
    const out = [];
    for (const c of list) {
      if (Array.isArray(c?.chat_messages)) { for (const m of c.chat_messages) if (m.sender === 'human') { const x = m.text || (m.content || []).map(q => q.text || '').join(' '); if (x) out.push(rec(sec(m.created_at || c.created_at), x, x, c.name, 'Claude')); } }
      else if (c?.mapping) { for (const n of Object.values(c.mapping)) { const m = n?.message; if (m?.author?.role !== 'user') continue; const x = (m.content?.parts || []).filter(q => typeof q === 'string').join(' '); if (x.trim()) out.push(rec(sec(m.create_time || c.create_time), x, x, c.title, 'ChatGPT')); } }
      else if (c && typeof c === 'object') { const t = sec(c.date ?? c.time ?? c.timestamp ?? c.created_at ?? c.create_time ?? c.created), x = c.title ?? c.name ?? c.text ?? c.content; if (t && typeof x === 'string') { const o = rec(t, x, c.text ?? c.content ?? '', c.group ?? c.folder ?? '', typeof c.source === 'string' ? c.source.slice(0, 20) : src), k = CATS.findIndex(q => q[0] === c.part); if (k >= 0) o.c = k; out.push(o); } }
    }
    return out;
  }
  function csvRows(s) { const rows = [[]]; let q = false, v = ''; for (let i = 0; i < s.length; i++) { const c = s[i]; if (q) { if (c === '"') { if (s[i + 1] === '"') { v += '"'; i++; } else q = false; } else v += c; } else if (c === '"') q = true; else if (c === ',') { rows.at(-1).push(v); v = ''; } else if (c === '\n') { rows.at(-1).push(v.replace(/\r$/, '')); v = ''; rows.push([]); } else v += c; } rows.at(-1).push(v); return rows; }
  function fromCSV(s) { const r = csvRows(s), h = r[0].map(x => x.trim().toLowerCase()), f = (...n) => h.findIndex(x => n.some(y => x.includes(y))), d = f('date', 'time', 'created'), a = f('title', 'name', 'subject', 'task', 'summary'), b = f('text', 'content', 'body', 'note', 'description'); if (d < 0 || (a < 0 && b < 0)) throw new Error('The CSV needs a date column and a title or text column.'); return r.slice(1).filter(x => x.length > 1).map(x => rec(sec(x[d]), x[a < 0 ? b : a], x[b] || '', '', 'File')); }
  function fromText(s, name, when) { const day = name.match(/(20\d\d)[-_.]?(\d\d)[-_.]?(\d\d)/), t = day ? Date.UTC(+day[1], day[2] - 1, +day[3], 17) / 1e3 : when, g = name.replace(/\.\w+$/, '').replace(/.*\//, ''); return s.replace(/^---[\s\S]*?\n---/, '').split(/\n\s*\n/).map(p => p.replace(/^#+\s*/, '').trim()).filter(p => p.length > 25).map((p, i) => rec(t + i * 60, p, p, g, 'Note')); }
  /* reads a .zip in the browser, so exports need no unpacking */
  async function unzip(buf) {
    const v = new DataView(buf), out = []; let e = buf.byteLength - 22; while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--; if (e < 0) throw new Error('This zip file could not be read.');
    let p = v.getUint32(e + 16, true); const n = v.getUint16(e + 10, true), dec = new TextDecoder();
    for (let i = 0; i < n && v.getUint32(p, true) === 0x02014b50; i++) {
      const how = v.getUint16(p + 10, true), size = v.getUint32(p + 20, true), nl = v.getUint16(p + 28, true), xl = v.getUint16(p + 30, true), cl = v.getUint16(p + 32, true), at = v.getUint32(p + 42, true), name = dec.decode(new Uint8Array(buf, p + 46, nl)); p += 46 + nl + xl + cl;
      if (!/\.(json|md|txt|csv)$/i.test(name) || size === 0xffffffff) continue; const s = at + 30 + v.getUint16(at + 26, true) + v.getUint16(at + 28, true), raw = new Uint8Array(buf, s, size);
      out.push({ name, text: async () => how === 0 ? dec.decode(raw) : new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text() });
    }
    return out;
  }
  async function read(file) {
    const n = file.name.toLowerCase(), when = (file.lastModified || Date.now()) / 1e3;
    if (n.endsWith('.zip')) { const out = [], all = await unzip(await file.arrayBuffer()), chats = all.filter(f => /conversations[^/]*\.json$/i.test(f.name)); for (const f of (chats.length ? chats : all).slice(0, 3000)) try { out.push(...parse(await f.text(), f.name, when)); } catch {} if (!out.length) throw new Error('No conversations or notes were found in that zip.'); return out; }
    return parse(await file.text(), file.name, when);
  }
  function parse(s, name, when) { const n = name.toLowerCase(); if (n.endsWith('.json')) { let j; try { j = JSON.parse(s); } catch { throw new Error(name + ' is not valid JSON.'); } return fromJSON(j, 'File'); } return n.endsWith('.csv') ? fromCSV(s) : fromText(s, name, when); }
  function tidy(recs, max = 24000) { const seen = new Set(), lo = Date.UTC(1995, 0) / 1e3, hi = Date.now() / 1e3 + 400 * 86400, out = []; for (const o of recs) { if (!(o.t > lo && o.t < hi)) continue; const k = o.t + '|' + o.title; if (seen.has(k)) continue; seen.add(k); if (o.c == null) o.c = classify(o); out.push(o); } return out.sort((a, b) => a.t - b.t).slice(-max); }
  root.Corpus = { CATS, sample, classify, topics, words, read, parse, tidy, rec, rng };
})(typeof window === 'undefined' ? globalThis : window);
