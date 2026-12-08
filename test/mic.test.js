// Testet die Tonprüfung mit künstlichen Klaviertönen (ohne Mikrofon)
const { makeDetector, thresholdFor, freq } = require('../app/mic.js');
const SR = 48000, N = 16384;
let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
function fft(re, im) { const n = re.length;
  for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
  for (let len = 2; len <= n; len <<= 1) { const a = -2 * Math.PI / len, wr = Math.cos(a), wi = Math.sin(a);
    for (let i = 0; i < n; i += len) { let cr = 1, ci = 0; for (let k = 0; k < len / 2; k++) {
      const ur = re[i + k], ui = im[i + k], vr = re[i + k + len / 2] * cr - im[i + k + len / 2] * ci, vi = re[i + k + len / 2] * ci + im[i + k + len / 2] * cr;
      re[i + k] = ur + vr; im[i + k] = ui + vi; re[i + k + len / 2] = ur - vr; im[i + k + len / 2] = ui - vi; const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t; } } } }
// Klavierähnlicher Ton: Obertöne mit leichter Inharmonizität, tiefe Töne mit schwachem Grundton
function piano(notes, { cents = 0, noise = 0.002, amp = 0.3 } = {}) {
  const x = new Float64Array(N);
  for (const m of notes) { const f0 = freq(m) * Math.pow(2, cents / 1200), B = 0.0004;
    for (let h = 1; h <= 12; h++) { const f = h * f0 * Math.sqrt(1 + B * h * h); if (f > SR / 2.2) break;
      let a = amp / Math.pow(h, 1.1); if (m < 48 && h === 1) a *= 0.15; const ph = rnd() * 6.28;
      for (let i = 0; i < N; i++) x[i] += a * Math.sin(2 * Math.PI * f * i / SR + ph) * Math.exp(-i / SR * (1 + h * .3)); } }
  for (let i = 0; i < N; i++) x[i] += noise * (rnd() * 2 - 1);
  const re = new Float64Array(N), im = new Float64Array(N);
  for (let i = 0; i < N; i++) { const w = 0.42 - 0.5 * Math.cos(2 * Math.PI * i / N) + 0.08 * Math.cos(4 * Math.PI * i / N); re[i] = x[i] * w; }
  fft(re, im); const db = new Float32Array(N / 2);
  for (let k = 0; k < N / 2; k++) db[k] = 20 * Math.log10(Math.hypot(re[k], im[k]) / N + 1e-12);
  return db; }
const D = makeDetector(SR, N), thr = thresholdFor(5);
const name = m => ['C','Cis','D','Dis','E','F','Fis','G','Gis','A','B','H'][m % 12] + (Math.floor(m / 12) - 1);
let pass = 0, fail = 0; const bad = [];
function expect(played, m, want, opt, label, others = []) { D.load(piano(played, opt)); const r = D.check(m, thr, others);
  if (r.ok === want) pass++; else { fail++; bad.push(`${label}: gespielt ${played.map(name)} erwartet ${name(m)} → ${r.ok} ${r.why} (Wert ${r.score.toFixed(1)})`); } return r.score; }
const right = [], wrong = [];
for (let m = 40; m <= 88; m++) {
  for (const cents of [0, 20, -25]) for (const noise of [0.002, 0.03]) {
    right.push(expect([m], m, true, { cents, noise }, 'richtig'));
    for (const d of [-12, -1, 1, 12]) wrong.push(expect([m], m + d, false, { cents, noise }, 'falsch'));
  }
  expect([m], m, true, { amp: 0.03, noise: 0.002 }, 'leise');
}
// Akkorde
for (const ch of [[48, 52, 55], [60, 64, 67], [57, 60, 64], [43, 50], [55, 59, 62, 67]]) {
  for (const m of ch) expect(ch, m, true, {}, 'Akkord', ch.filter(x => x !== m));
  for (const m of [ch[0] - 1, ch[0] + 2, ch[ch.length - 1] + 12]) if (!ch.includes(m)) expect(ch, m, false, {}, 'Akkord falsch');
}
// Nur Rauschen
let noiseFalse = 0; for (let m = 40; m <= 88; m++) { D.load(piano([], { noise: 0.01 })); if (D.check(m, thr).ok) noiseFalse++; }
const q = (a, p) => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(p * (s.length - 1))].toFixed(1); };
console.log(`Bestanden ${pass}, Fehler ${fail}, Rauschen-Fehlalarme ${noiseFalse}`);
console.log(`Werte richtig: min ${q(right, 0)} 10% ${q(right, .1)} Median ${q(right, .5)} | falsch: 90% ${q(wrong, .9)} max ${q(wrong, 1)}`);
bad.slice(0, 25).forEach(b => console.log(' -', b));
process.exitCode = fail || noiseFalse ? 1 : 0;
