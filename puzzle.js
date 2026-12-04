// Nulldle puzzle generator: one 3x3 integer matrix of rank 2 per day.
// Same date -> same matrix for everyone, no server needed.

(function (root) {
  const EPOCH = Date.UTC(2026, 11, 3); // puzzle #1 = 3 Dec 2026

  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a; };
  const dot = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
  const cross = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const isZero = (v) => v.every((x) => x === 0);
  const parallel = (u, v) => isZero(cross(u, v));

  // Puzzle number for a local calendar date (puzzle #1 on EPOCH).
  function dayNumber(date = new Date()) {
    const local = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
    return Math.round((local - EPOCH) / 86400000) + 1;
  }

  // Rules that keep it fair:
  //  - matrix entries in -9..9, no zero rows, no two rows parallel
  //  - null vector entries in -4..4, at most one zero, primitive (gcd 1)
  //  - rank exactly 2, so the null space is a single line
  function puzzle(day) {
    const rand = mulberry32(Math.imul(day, 2654435761) ^ 0x5eed);
    const ri = (lo, hi) => lo + Math.floor(rand() * (hi - lo + 1));
    for (;;) {
      const n = [ri(-4, 4), ri(-4, 4), ri(-4, 4)];
      if (n.filter((x) => x === 0).length > 1) continue;
      if (gcd(gcd(n[0], n[1]), n[2]) !== 1) continue;
      const rows = [];
      for (let tries = 0; rows.length < 3 && tries < 20000; tries++) {
        const r = [ri(-9, 9), ri(-9, 9), ri(-9, 9)];
        if (isZero(r) || dot(r, n) !== 0) continue;
        if (rows.some((q) => parallel(q, r))) continue;
        rows.push(r);
      }
      if (rows.length < 3) continue;
      // canonical answer: first nonzero entry positive
      const s = Math.sign(n.find((x) => x !== 0));
      return { day, matrix: rows, answer: n.map((x) => x * s) };
    }
  }

  const check = (matrix, x) => matrix.map((row) => dot(row, x));

  const api = { dayNumber, puzzle, check, isZero, EPOCH };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Nulldle = api;
})(this);
