# 3×3 Calculation Puzzle

A little arithmetic puzzle website. You're shown a 3×3 grid of numbers in which
**every row and every column is an equation** — except the digits are hidden
behind ten circular symbols. Your job: figure out the digit → symbol mapping
that makes all six equations true.

**Live site:** <https://michaelduerrwhiteduck.github.io/calculation-puzzle/>

```
  a  op1  b  =  c
 op4     op5   op6
  d  op2  e  =  f
  =       =
  g  op3  h  =  i
```

* The **operations** (`+ − × ÷`) and the `=` signs are given.
* The **values** are integers from 1 to 999, each digit rendered as a symbol.
* Every cell belongs to two equations, so a correct mapping satisfies all of:

```
rows:     a op1 b = c      d op2 e = f      g op3 h = i
columns:  a op4 d = g      b op5 e = h      c op6 f = i
```

## How to play

1. Pick a difficulty (**Easy** or **Hard**) and hit **New Puzzle**.
2. Work out which symbol stands for which digit (the solution panel reveals the
   mapping, the real number grid, and all six calculations when you give up).

**Difficulty levels**

| Level | Rules |
|-------|-------|
| Easy  | All six equations must be valid; any mix of `+ − × ÷`. |
| Hard  | Like Easy, but at least one of the six operations must be `×` or `÷`. |

Both levels use only integer results in 1–999 and forbid trivial
multiplications/divisions (anything `× 1`, `÷ 1`, or `a ÷ a`).

## Exporting a puzzle

The **Export SVG** button downloads the current puzzle as a standalone
black-and-white SVG. It contains only the symbol calculation: the digit
symbols, the given operations, the `=` signs and the separator line above
the column results. There is no symbol → digit mapping and no calculation
with the actual numbers, so the exported file is safe to share and print.

## Running

There is no build step and no dependency — just open `index.html` in a
browser:

```sh
# option 1: double-click / open index.html directly

# option 2: serve the folder (handy for live editing)
python3 -m http.server
# or: npx serve
```

That's it.

## Repository layout

```
.
├── index.html        # Page + styling
├── puzzle-site.js    # Generator, symbol mapping, and DOM wiring
└── icons/            # The circular digit symbols (SVG)
```

The ten symbols in use are selected in the `SYMBOLS` array at the top of
`puzzle-site.js`; the extra variants in `icons/` are available if you'd like a
different look. Every puzzle gets a fresh random digit → icon assignment.

## Implementation notes

* Pure vanilla JavaScript + CSS, no frameworks, no build tools.
* The generator is a faithful port of a Python original (`puzzle.py`).
  It fixes the four "free" cells `a`, `b`, `d`, `e` in the grid and cyclically
  searches over all of them (starting at random offsets, wrapping around),
  checking the six equations as it goes. The search space always contains a
  valid grid, so a puzzle is guaranteed.
* The core logic in `puzzle-site.js` is exposed via `module.exports` under
  Node.js (`generatePuzzle`, `validResults`, `toSymbolic`, …), so it can be
  reused or tested outside the browser.
