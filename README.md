# Nulldle

One 3×3 integer matrix a day. Find a nonzero vector in its null space. One guess.

Static site (`index.html` + `puzzle.js`), hosted on GitHub Pages. The daily matrix is generated from the date with a seeded RNG, so everyone gets the same puzzle with no backend.

Puzzle rules: entries in −9..9, rank exactly 2, answer entries in −4..4 with at most one zero. Any nonzero multiple of the answer wins.

Complex days (~30%, and always puzzle #1): the matrix is `B − λI`, where B is an integer matrix with complex eigenvalue λ = p + qi. Complex numbers only appear on the diagonal, and the answer is the eigenvector (Gaussian integers, parts in −2..2). Guesses are typed like `2-i`, `3i`, `-1+2i`; any complex multiple wins.

Play locally: `node serve.cjs` → http://localhost:3002
