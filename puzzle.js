// Nulldle puzzle generator: one 3x3 matrix of rank 2 per day.
// Same date -> same matrix for everyone, no server needed.
//
// Numbers are Gaussian integers stored as [re, im] pairs.
// Real days: an integer matrix with an integer null vector.
// Complex days: A = B - λI for an integer matrix B with a complex eigenvalue
// λ = p + qi, so complex numbers only sit on the diagonal and the answer is
// the eigenvector for λ.

(function (root) {
  const EPOCH = Date.UTC(2026, 11, 3); // puzzle #1 = 3 Dec 2026
  const COMPLEX_RATE = 0.3; // roughly two days a week; puzzle #1 always complex

  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Gaussian integer arithmetic
  const C = (re, im = 0) => [re, im];
  const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
  const mul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
  const cz = (a) => a[0] === 0 && a[1] === 0;
  const isZero = (v) => v.every(cz);
  const cdot = (row, x) => row.reduce((s, a, j) => add(s, mul(a, x[j])), C(0));

  // integer helpers (real days)
  const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a; };
  const dot = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
  const cross = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const det3 = (m) => dot(m[0], cross(m[1], m[2]));
  const matmul = (a, b) => a.map((r) => b[0].map((_, j) => r.reduce((s, x, k) => s + x * b[k][j], 0)));

  // Puzzle number for a local calendar date (puzzle #1 on EPOCH).
  function dayNumber(date = new Date()) {
    const local = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
    return Math.round((local - EPOCH) / 86400000) + 1;
  }

  // Real rules: entries in -9..9, no zero rows, no two rows parallel;
  // null vector entries in -4..4, at most one zero, gcd 1; rank exactly 2.
  function realPuzzle(ri) {
    for (;;) {
      const n = [ri(-4, 4), ri(-4, 4), ri(-4, 4)];
      if (n.filter((x) => x === 0).length > 1) continue;
      if (gcd(gcd(n[0], n[1]), n[2]) !== 1) continue;
      const rows = [];
      for (let tries = 0; rows.length < 3 && tries < 20000; tries++) {
        const r = [ri(-9, 9), ri(-9, 9), ri(-9, 9)];
        if (r.every((x) => x === 0) || dot(r, n) !== 0) continue;
        if (rows.some((q) => cross(q, r).every((x) => x === 0))) continue;
        rows.push(r);
      }
      if (rows.length < 3) continue;
      const s = Math.sign(n.find((x) => x !== 0));
      return { matrix: rows.map((r) => r.map((x) => C(x))), answer: n.map((x) => C(x * s)) };
    }
  }

  // Complex rules: B = S R S⁻¹ with S unimodular (entries -2..2) and
  // R = [[p,q,0],[-q,p,0],[0,0,r]], so B is an integer matrix with
  // eigenvalues p±qi and r. The eigenvector for p+qi is S·(1, i, 0):
  // column 1 of S plus i times column 2. B entries stay in -9..9.
  function complexPuzzle(ri, rand) {
    for (;;) {
      const S = [0, 1, 2].map(() => [ri(-2, 2), ri(-2, 2), ri(-2, 2)]);
      const d = det3(S);
      if (Math.abs(d) !== 1) continue;
      const adj = [0, 1, 2].map((i) => [0, 1, 2].map((j) => {
        const c = cross(S[(j + 1) % 3], S[(j + 2) % 3]); // cofactor column
        return c[i] * d; // inverse of a unimodular matrix: adj / d = adj * d
      }));
      const p = ri(-3, 3), q = ri(1, 3) * (rand() < 0.5 ? -1 : 1), r = ri(-4, 4);
      const B = matmul(matmul(S, [[p, q, 0], [-q, p, 0], [0, 0, r]]), adj);
      if (B.flat().some((x) => Math.abs(x) > 9)) continue;
      if (B.flat().filter((x, k) => x !== 0 && k % 4 !== 0).length < 4) continue; // keep it coupled
      let v = S.map((row) => C(row[0], row[1]));
      if (v.filter(cz).length > 1) continue;
      // canonical form: multiply by a unit so the first nonzero entry has re > 0, im >= 0
      const f = v.find((z) => !cz(z));
      for (const u of [C(1), C(0, 1), C(-1), C(0, -1)]) {
        const g = mul(f, u);
        if (g[0] > 0 && g[1] >= 0) { v = v.map((z) => mul(z, u)); break; }
      }
      const matrix = B.map((row, i) => row.map((x, j) => (i === j ? C(x - p, -q) : C(x))));
      return { matrix, answer: v, lambda: C(p, q) };
    }
  }

  function puzzle(day) {
    const rand = mulberry32(Math.imul(day, 2654435761) ^ 0x5eed);
    const ri = (lo, hi) => lo + Math.floor(rand() * (hi - lo + 1));
    const complex = day === 1 || rand() < COMPLEX_RATE;
    return Object.assign({ day, complex }, complex ? complexPuzzle(ri, rand) : realPuzzle(ri));
  }

  // A·x for a guess x of Gaussian integers
  const check = (matrix, x) => matrix.map((row) => cdot(row, x));

  // "3", "-2i", "i", "1-2i", "−4+i" -> [re, im]; null if not a Gaussian integer
  function parse(s) {
    s = s.replace(/\s+/g, '').replace(/[−–]/g, '-').toLowerCase().replace(/j/g, 'i');
    let m;
    if ((m = s.match(/^([+-]?\d{1,4})$/))) return C(+m[1]);
    const coef = (t) => (t === '' || t === '+' ? 1 : t === '-' ? -1 : +t);
    if ((m = s.match(/^([+-]?\d{0,4})\*?i$/))) return C(0, coef(m[1]));
    if ((m = s.match(/^([+-]?\d{1,4})([+-]\d{0,4})\*?i$/))) return C(+m[1], coef(m[2]));
    return null;
  }

  // [re, im] -> "3", "−2i", "i", "1−2i"
  function format([re, im]) {
    const n = (x) => (x < 0 ? '−' + -x : String(x));
    if (im === 0) return n(re);
    const ims = (Math.abs(im) === 1 ? '' : Math.abs(im)) + 'i';
    if (re === 0) return (im < 0 ? '−' : '') + ims;
    return n(re) + (im < 0 ? '−' : '+') + ims;
  }

  const api = { dayNumber, puzzle, check, isZero, parse, format, EPOCH };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Nulldle = api;
})(this);
