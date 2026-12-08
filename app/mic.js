/* Tastenregen – Tonprüfung über das Mikrofon
   Die App weiss, welche Töne als Nächstes kommen. Darum muss sie nicht
   «alles heraushören», sondern nur prüfen: Klingt genau dieser Ton gerade?
   Dafür sucht sie im Spektrum den Grundton und seine Obertöne, und zwar
   auf wenige Cent genau. Zusätzliche Prüfungen verhindern, dass die
   falsche Oktave oder ein Nachbarton durchgeht. */
(function (root) {
  const freq = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const B = 0.0003; // leichte Inharmonizität von Klaviersaiten

  function makeDetector(sampleRate, fftSize) {
    const binHz = sampleRate / fftSize;
    let lin = null, ldb = null, noise = 1e-9;

    // dB-Spektrum (wie von AnalyserNode.getFloatFrequencyData) laden
    function load(db) {
      if (!lin || lin.length !== db.length) { lin = new Float32Array(db.length); ldb = new Float32Array(db.length); }
      for (let i = 0; i < db.length; i++) {
        const v = isFinite(db[i]) && db[i] > -300 ? db[i] : -300;
        ldb[i] = v;
        lin[i] = v > -299 ? Math.pow(10, v / 20) : 0;
      }
      // Grundrauschen = Median zwischen 40 Hz und 5 kHz
      const a = Math.max(1, Math.floor(40 / binHz));
      const b = Math.min(lin.length - 1, Math.floor(5000 / binHz));
      const arr = Array.from(lin.subarray(a, b)).sort((x, y) => x - y);
      noise = Math.max(1e-9, arr[arr.length >> 1] || 1e-9);
    }

    // Spitze in der Nähe von fr (±50 Cent): Stärke und Abweichung in Cent.
    // Nur echte Spitzen zählen, nicht die Flanke eines Nachbartons.
    function harm(fr) {
      const c = fr / binHz;
      if (c < 3 || c >= lin.length - 3) return { mag: 0, cents: 999 };
      const w = Math.max(2, Math.ceil(c * 0.03));
      let best = -1;
      for (let k = Math.max(1, Math.floor(c - w)); k <= Math.min(lin.length - 2, Math.ceil(c + w)); k++) {
        if (lin[k] >= lin[k - 1] && lin[k] > lin[k + 1] && (best < 0 || lin[k] > lin[best])) best = k;
      }
      if (best < 0) return { mag: 0, cents: 999 };
      const a = ldb[best - 1], b = ldb[best], g = ldb[best + 1];
      const den = a - 2 * b + g;
      const p = den !== 0 ? Math.max(-0.5, Math.min(0.5, 0.5 * (a - g) / den)) : 0;
      return { mag: lin[best], cents: 1200 * Math.log2(((best + p) * binHz) / fr) };
    }

    const partial = (f, h) => f * h * Math.sqrt(1 + B * h * h);
    // Liegt fr auf einem Oberton eines anderen Tons, der gerade auch klingen darf?
    function explained(fr, others) {
      for (const o of others) {
        const fo = freq(o);
        for (let h = 1; h <= 8; h++) if (Math.abs(1200 * Math.log2(fr / partial(fo, h))) < 45) return true;
      }
      return false;
    }
    const at = (fr, tol = 40) => { const r = harm(fr); return Math.abs(r.cents) <= tol ? r.mag : 0; };

    // Prüft, ob Ton m klingt.
    // thr = Schwelle über dem Rauschen (kleiner = empfindlicher),
    // others = Töne, die gleichzeitig klingen dürfen (Rest des Akkords, Begleitung)
    function check(m, thr, others = []) {
      const f = freq(m);
      // Tiefe Klaviertöne haben einen schwachen Grundton: dort zählen die Obertöne
      const H = m < 48 ? [2, 3, 4, 5] : m < 60 ? [1, 2, 3, 4] : [1, 2, 3];
      let s = 0;
      for (const h of H) s += at(partial(f, h));
      const score = s / H.length / noise;
      if (score < thr) return { ok: false, score, why: 'leise' };

      const h1 = at(f), h2 = at(partial(f, 2)), h3 = at(partial(f, 3)), h4 = at(partial(f, 4)), h5 = at(partial(f, 5));
      // Oktave darüber gespielt? Dann fehlen die ungeraden Obertöne (1, 3, 5)
      if (m >= 48) {
        if (h1 / noise < thr * 0.3 || h1 < 0.08 * h2) return { ok: false, score, why: 'oktave-hoch' };
      } else if (h3 + h5 < 0.1 * (h2 + h4)) return { ok: false, score, why: 'oktave-hoch' };

      // Oktave darunter gespielt? Dann gibt es Energie bei 0.5·f, 1.5·f und 2.5·f
      let sub = 0;
      for (const k of [0.5, 1.5, 2.5]) {
        const fr = f * k;
        if (fr < 50 || explained(fr, others)) continue;
        sub += harm(fr).mag; // breit suchen: die tiefere Saite kann etwas verstimmt sein
      }
      const even = m < 48 ? h2 + h3 : h1 + h2;
      if (sub > 0.3 * even) return { ok: false, score, why: 'oktave-tief' };
      return { ok: true, score, why: '' };
    }

    return { load, check, get noise() { return noise; }, binHz };
  }

  // Empfindlichkeit 1–10 in eine Schwelle umrechnen (5 = Standard)
  const thresholdFor = (sens) => 20 * Math.pow(2, (5 - sens) / 1.5);

  const api = { makeDetector, thresholdFor, freq };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.PitchCheck = api;
})(typeof window !== 'undefined' ? window : globalThis);
