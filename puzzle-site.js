/*
 * 3x3 Calculation Puzzle - website script
 *
 * A faithful JavaScript translation of puzzle.py, plus the DOM wiring for
 * the page.
 *
 * The puzzle is a 3x3 grid of integers (1 .. 999) in which every row and
 * every column is a simple equation  operand1 op operand2 = result.  Each
 * cell is part of two equations.  The generator searches the four free
 * operands a, b, d and e with cyclic loops that each start at a random
 * value between 1 and 999 and wrap around, exactly like the Python
 * original.
 *
 * Grid layout (operators are given, only the digits are hidden as symbols):
 *
 *      a  op1  b   =   c
 *   op4
 *      d  op2  e   =   f
 *      g  op3  h   =   i
 *
 * rows:    a op1 b = c      d op2 e = f      g op3 h = i
 * columns: a op4 d = g      b op5 e = h      c op6 f = i
 *
 * The digits are hidden as ten circular SVG icons (see the icons/ folder).
 * The mapping digit -> icon is random for every puzzle.
 *
 * Difficulty:
 *   'easy' - every calculation must be valid, but the six operations do
 *            not have to include a * or /;
 *   'hard' - like 'easy', but at least one of the six operations must be
 *            a * or /.
 * Both levels forbid trivial multiplications/divisions (by 1, or a number
 * divided by itself) and require integer results in 1 .. 999.
 */
(function () {
  'use strict';

  // ------------------------------------------------------------------
  // Constants
  // ------------------------------------------------------------------
  var MIN_VAL = 11;
  var MAX_VAL = 999;
  var OPERATIONS = ['+', '-', '*', '/'];
  var STAR_OPS = ['*', '/'];

  // The ten digit symbols: one circular SVG icon per digit.  All follow
  // the same schema (outer white circle with 2 px black border, inner
  // circle at 66% diameter) and differ only in the inner circle:
  // empty, half black (top / bottom / left / right), and solid black or
  // white with white or black bars (cross, horizontal, vertical,
  // diagonal /, diagonal \).
  var SYMBOLS = [
    'icons/circle-empty.svg',
    'icons/circle-half-top.svg',
    'icons/circle-half-bottom.svg',
    'icons/circle-half-left.svg',
    'icons/circle-half-right.svg',
    'icons/circle-plus-black.svg',
    'icons/circle-plus-white.svg',
    'icons/circle-minus-black.svg',
    'icons/circle-minus-white.svg',
    'icons/circle-bar-v-black.svg',
  ];

  // ------------------------------------------------------------------
  // Helpers
  // ------------------------------------------------------------------

  // Apply a single operation; return null when the result is not an
  // integer in 1 .. 999, or the division is fractional / by zero.
  function applyOp(x, y, op) {
    var z;
    if (op === '+') {
      z = x + y;
    } else if (op === '-') {
      z = x - y;
    } else if (op === '*') {
      z = x * y;
    } else if (op === '/') {
      if (y === 0 || x % y !== 0) return null;
      z = Math.floor(x / y);
    } else {
      throw new Error('unknown operator ' + op);
    }
    if (z >= MIN_VAL && z <= MAX_VAL) return z;
    return null;
  }

  // All (op, result) pairs for x op y that give a valid integer in
  // 1 .. 999.  Trivial * and / are omitted (by 1, or a / a).
  function validResults(x, y) {
    var res = [];
    for (var k = 0; k < OPERATIONS.length; k++) {
      var op = OPERATIONS[k];
      if (op === '*') {
        if (x === 1 || y === 1) continue;
      } else if (op === '/') {
        if (y === 1 || x === y) continue;
      }
      var z = applyOp(x, y, op);
      if (z !== null) res.push({ op: op, z: z });
    }
    return res;
  }

  // 1 .. n starting at start, wrapping around (after n it continues 1 ..).
  function cyclicRange(n, start) {
    var arr = [];
    var v;
    for (v = start; v <= n; v++) arr.push(v);
    for (v = 1; v < start; v++) arr.push(v);
    return arr;
  }

  // Random bijection from the digit chars '0'..'9' to ten distinct symbols.
  function randomSymbolMapping() {
    var symbols = SYMBOLS.slice();
    // Fisher-Yates shuffle.
    for (var i = symbols.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = symbols[i];
      symbols[i] = symbols[j];
      symbols[j] = t;
    }
    var mapping = {};
    for (var d = 0; d < 10; d++) {
      mapping[String(d)] = symbols[d];
    }
    return mapping;
  }

  // Replace each decimal digit of num with its mapped symbol (an SVG
  // icon file reference).  Cells render the returned string as HTML.
  function toSymbolic(num, mapping) {
    var s = String(num);
    var out = '';
    for (var i = 0; i < s.length; i++) {
      out += '<img class="sym" src="' + mapping[s.charAt(i)] +
             '" alt="" width="28" height="28">';
    }
    return out;
  }

  // ------------------------------------------------------------------
  // Puzzle generation
  // ------------------------------------------------------------------

  // Returns { grid, opsRows, opsCols } where
  //   grid    = [[a,b,c],[d,e,f],[g,h,i]]
  //   opsRows = [op1, op2, op3]   (row equations)
  //   opsCols = [op4, op5, op6]   (column equations)
  function generatePuzzle(difficulty) {
    if (difficulty !== 'easy' && difficulty !== 'hard') {
      throw new Error("difficulty must be 'easy' or 'hard', got '" +
                      String(difficulty) + "'");
    }
    var needStar = difficulty === 'hard';
    var n = MAX_VAL;

    var a0 = MIN_VAL + Math.floor(Math.random() * (n - MIN_VAL + 1));
    var b0 = MIN_VAL + Math.floor(Math.random() * (n - MIN_VAL + 1));
    var d0 = MIN_VAL + Math.floor(Math.random() * (n - MIN_VAL + 1));
    var e0 = MIN_VAL + Math.floor(Math.random() * (n - MIN_VAL + 1));

    var A = cyclicRange(n, a0);
    var B = cyclicRange(n, b0);
    var D = cyclicRange(n, d0);
    var E = cyclicRange(n, e0);

    for (var ia = 0; ia < A.length; ia++) {
      var a = A[ia];
      for (var ib = 0; ib < B.length; ib++) {
        var b = B[ib];
        var ab = validResults(a, b);           // a op1 b = c
        if (ab.length === 0) continue;
        for (var id = 0; id < D.length; id++) {
          var d = D[id];
          var ad = validResults(a, d);         // a op4 d = g
          if (ad.length === 0) continue;
          for (var ie = 0; ie < E.length; ie++) {
            var e = E[ie];
            var be = validResults(b, e);       // b op5 e = h
            if (be.length === 0) continue;
            var de = validResults(d, e);       // d op2 e = f
            if (de.length === 0) continue;

            for (var p1 = 0; p1 < ab.length; p1++) {
              var op1 = ab[p1].op;
              var c = ab[p1].z;
              for (var p2 = 0; p2 < de.length; p2++) {
                var op2 = de[p2].op;
                var f = de[p2].z;

                // column 3: c op6 f = i  (map result i -> op6)
                var cfList = validResults(c, f);
                if (cfList.length === 0) continue;
                var cf = {};
                for (var p6 = 0; p6 < cfList.length; p6++) {
                  cf[cfList[p6].z] = cfList[p6].op;
                }

                for (var p5 = 0; p5 < be.length; p5++) {
                  var op5 = be[p5].op;
                  var h = be[p5].z;
                  for (var p4 = 0; p4 < ad.length; p4++) {
                    var op4 = ad[p4].op;
                    var g = ad[p4].z;
                    var gh = validResults(g, h);  // g op3 h = i
                    for (var p3 = 0; p3 < gh.length; p3++) {
                      var op3 = gh[p3].op;
                      var i = gh[p3].z;
                      if (cf[i] === undefined) continue;
                      var op6 = cf[i];
                      var ops = [op1, op2, op3, op4, op5, op6];
                      if (needStar) {
                        var hasStar = false;
                        for (var q = 0; q < 6; q++) {
                          if (STAR_OPS.indexOf(ops[q]) !== -1) {
                            hasStar = true;
                            break;
                          }
                        }
                        if (!hasStar) continue;
                      }
                      return {
                        grid: [[a, b, c], [d, e, f], [g, h, i]],
                        opsRows: [op1, op2, op3],
                        opsCols: [op4, op5, op6],
                      };
                    }
                  }
                }
              }
            }
          }
        }
      }
    }

    // The search space always contains a valid grid (e.g. a=b=d=e=2), so
    // this point is never reached.
    throw new Error('no valid 3x3 calculation puzzle found');
  }

  // ------------------------------------------------------------------
  // Rendering helpers (pure, no DOM)
  // ------------------------------------------------------------------

  function flatten(grid) {
    return [
      grid[0][0], grid[0][1], grid[0][2],
      grid[1][0], grid[1][1], grid[1][2],
      grid[2][0], grid[2][1], grid[2][2],
    ];
  }

  // Describe the 5x5 layout (1-based grid-row / grid-column) for a cell
  // grid that shows the row and column operators in place.
  function buildGridCells(values, opsRows, opsCols) {
    var a = values[0], b = values[1], c = values[2];
    var d = values[3], e = values[4], f = values[5];
    var g = values[6], h = values[7], i = values[8];
    var op1 = opsRows[0], op2 = opsRows[1], op3 = opsRows[2];
    var op4 = opsCols[0], op5 = opsCols[1], op6 = opsCols[2];
    return [
      { row: 1, col: 1, content: a, type: 'value' },
      { row: 1, col: 2, content: op1, type: 'op' },
      { row: 1, col: 3, content: b, type: 'value' },
      { row: 1, col: 4, content: '=', type: 'eq' },
      { row: 1, col: 5, content: c, type: 'value' },

      { row: 2, col: 1, content: op4, type: 'op' },
      { row: 2, col: 3, content: op5, type: 'op' },
      { row: 2, col: 5, content: op6, type: 'op' },

      { row: 3, col: 1, content: d, type: 'value' },
      { row: 3, col: 2, content: op2, type: 'op' },
      { row: 3, col: 3, content: e, type: 'value' },
      { row: 3, col: 4, content: '=', type: 'eq' },
      { row: 3, col: 5, content: f, type: 'value' },

      { row: 5, col: 1, content: g, type: 'value' },
      { row: 5, col: 2, content: op3, type: 'op' },
      { row: 5, col: 3, content: h, type: 'value' },
      { row: 5, col: 4, content: '=', type: 'eq' },
      { row: 5, col: 5, content: i, type: 'value' },
    ];
  }

  // ------------------------------------------------------------------
  // SVG export
  // ------------------------------------------------------------------

  // Vector content of the digit symbols: exactly what the files in
  // icons/ contain, minus the outer <svg> wrapper.  Kept in sync with
  // the icon files on purpose, so buildSymbolSvg() can emit a fully
  // self-contained SVG with no external references that still works
  // when the page is opened straight from the file system.
  var SYMBOL_SHAPES = {
    'icons/circle-empty.svg':
      '<circle cx="24" cy="24" r="23" fill="#FFFFFF" stroke="#000000" stroke-width="2"/>' +
      '<circle cx="24" cy="24" r="15" fill="#FFFFFF" stroke="#000000" stroke-width="2"/>',
    'icons/circle-half-top.svg':
      '<circle cx="24" cy="24" r="23" fill="#FFFFFF" stroke="#000000" stroke-width="2"/>' +
      '<circle cx="24" cy="24" r="15" fill="#FFFFFF"/>' +
      '<path d="M 9 24 A 15 15 0 0 1 39 24 Z" fill="#000000"/>' +
      '<circle cx="24" cy="24" r="15" fill="none" stroke="#000000" stroke-width="2"/>',
    'icons/circle-half-bottom.svg':
      '<circle cx="24" cy="24" r="23" fill="#FFFFFF" stroke="#000000" stroke-width="2"/>' +
      '<circle cx="24" cy="24" r="15" fill="#FFFFFF"/>' +
      '<path d="M 9 24 A 15 15 0 0 0 39 24 Z" fill="#000000"/>' +
      '<circle cx="24" cy="24" r="15" fill="none" stroke="#000000" stroke-width="2"/>',
    'icons/circle-half-left.svg':
      '<circle cx="24" cy="24" r="23" fill="#FFFFFF" stroke="#000000" stroke-width="2"/>' +
      '<circle cx="24" cy="24" r="15" fill="#FFFFFF"/>' +
      '<path d="M 24 9 A 15 15 0 0 0 24 39 Z" fill="#000000"/>' +
      '<circle cx="24" cy="24" r="15" fill="none" stroke="#000000" stroke-width="2"/>',
    'icons/circle-half-right.svg':
      '<circle cx="24" cy="24" r="23" fill="#FFFFFF" stroke="#000000" stroke-width="2"/>' +
      '<circle cx="24" cy="24" r="15" fill="#FFFFFF"/>' +
      '<path d="M 24 9 A 15 15 0 0 1 24 39 Z" fill="#000000"/>' +
      '<circle cx="24" cy="24" r="15" fill="none" stroke="#000000" stroke-width="2"/>',
    'icons/circle-plus-black.svg':
      '<circle cx="24" cy="24" r="23" fill="#FFFFFF" stroke="#000000" stroke-width="2"/>' +
      '<circle cx="24" cy="24" r="15" fill="#000000"/>' +
      '<rect x="8.16" y="20" width="31.68" height="8" fill="#FFFFFF"/>' +
      '<rect x="20" y="8.16" width="8" height="31.68" fill="#FFFFFF"/>',
    'icons/circle-plus-white.svg':
      '<circle cx="24" cy="24" r="23" fill="#FFFFFF" stroke="#000000" stroke-width="2"/>' +
      '<circle cx="24" cy="24" r="15" fill="#FFFFFF" stroke="#000000" stroke-width="2"/>' +
      '<rect x="8.16" y="20" width="31.68" height="8" fill="#000000"/>' +
      '<rect x="20" y="8.16" width="8" height="31.68" fill="#000000"/>',
    'icons/circle-minus-black.svg':
      '<circle cx="24" cy="24" r="23" fill="#FFFFFF" stroke="#000000" stroke-width="2"/>' +
      '<circle cx="24" cy="24" r="15" fill="#000000"/>' +
      '<rect x="8.16" y="20" width="31.68" height="8" fill="#FFFFFF"/>',
    'icons/circle-minus-white.svg':
      '<circle cx="24" cy="24" r="23" fill="#FFFFFF" stroke="#000000" stroke-width="2"/>' +
      '<circle cx="24" cy="24" r="15" fill="#FFFFFF" stroke="#000000" stroke-width="2"/>' +
      '<rect x="8.16" y="20" width="31.68" height="8" fill="#000000"/>',
    'icons/circle-bar-v-black.svg':
      '<circle cx="24" cy="24" r="23" fill="#FFFFFF" stroke="#000000" stroke-width="2"/>' +
      '<circle cx="24" cy="24" r="15" fill="#000000"/>' +
      '<rect x="20" y="8.16" width="8" height="31.68" fill="#FFFFFF"/>',
  };

  // Geometry of the exported SVG (viewBox units).
  var EXPORT = {
    symbolSize: 48,   // natural size of the digit symbols
    symbolGap: 8,     // between two symbols of one number
    valueCol: 160,    // three symbols + two gaps
    opCol: 48,        // one operator or '='
    colGap: 16,
    margin: 20,
    rowContent: 56,   // rows 1, 3, 5
    rowOp: 40,        // row 2 (the column operators)
    rowSep: 24,       // separator row
    sepStroke: 3,
    fontSize: 36,
    // Vertical offset that optically centers a 36 px sans-serif glyph
    // in its row.
    textBaseline: 13,
  };

  // Build a standalone black-and-white SVG of the symbolic
  // calculation: only the digit symbols, the given operators, the '='
  // signs and the separator line above the column results.  No mapping,
  // no actual numbers, no colors, no boxes.
  function buildSymbolSvg(values, mapping, opsRows, opsCols) {
    var S = EXPORT.symbolSize, SG = EXPORT.symbolGap;
    var M = EXPORT.margin, GC = EXPORT.colGap;

    // Columns: value / op / value / op / value.
    var colW = [EXPORT.valueCol, EXPORT.opCol, EXPORT.valueCol,
                EXPORT.opCol, EXPORT.valueCol];
    var centers = [];
    var x = M;
    for (var k = 0; k < colW.length; k++) {
      centers.push(x + colW[k] / 2);
      x += colW[k] + GC;
    }
    var width = x - GC + M;

    // Rows: content / op / content / separator / content (row centers).
    var rowY = [
      M + EXPORT.rowContent / 2,
      M + EXPORT.rowContent + EXPORT.rowOp / 2,
      M + EXPORT.rowContent + EXPORT.rowOp + EXPORT.rowContent / 2,
      M + 2 * EXPORT.rowContent + EXPORT.rowOp + EXPORT.rowSep / 2,
      M + 2 * EXPORT.rowContent + EXPORT.rowOp + EXPORT.rowSep +
        EXPORT.rowContent / 2,
    ];
    var sepY = rowY[3];
    var height = M + 3 * EXPORT.rowContent + EXPORT.rowOp +
                 EXPORT.rowSep + M;

    // Only the symbols that actually appear in the grid are defined.
    var used = {};
    for (var v = 0; v < values.length; v++) {
      var ds = String(values[v]);
      for (var i = 0; i < ds.length; i++) {
        used[mapping[ds.charAt(i)]] = true;
      }
    }
    var ids = {};
    var defs = [];
    var idx = 0;
    for (var s = 0; s < SYMBOLS.length; s++) {
      if (!used[SYMBOLS[s]]) continue;
      var id = 'sym' + idx++;
      ids[SYMBOLS[s]] = id;
      defs.push('    <symbol id="' + id + '" viewBox="0 0 48 48">' +
                SYMBOL_SHAPES[SYMBOLS[s]] + '</symbol>');
    }

    var out = [];
    out.push('<svg xmlns="http://www.w3.org/2000/svg" ' +
             'xmlns:xlink="http://www.w3.org/1999/xlink" ' +
             'width="' + width + '" height="' + height +
             '" viewBox="0 0 ' + width + ' ' + height + '">');
    out.push('  <rect width="' + width + '" height="' + height +
             '" fill="#FFFFFF"/>');
    out.push('  <defs>');
    out.push(defs.join('\n'));
    out.push('  </defs>');

    // The digit symbols, right-aligned in their value columns, like on
    // the board.
    for (var r = 0; r < 3; r++) {
      var top = rowY[r * 2] - S / 2;
      for (var c = 0; c < 3; c++) {
        var num = String(values[r * 3 + c]);
        var right = centers[c * 2] + EXPORT.valueCol / 2;
        var left = right - num.length * S - (num.length - 1) * SG;
        for (var d = 0; d < num.length; d++) {
          var symId = ids[mapping[num.charAt(d)]];
          out.push('  <use xlink:href="#' + symId + '" href="#' + symId +
                   '" x="' + (left + d * (S + SG)) + '" y="' + top +
                   '" width="' + S + '" height="' + S + '"/>');
        }
      }
    }

    // Operators and '=' signs: [char, column index, row index].
    var texts = [
      [opsRows[0], 1, 0], ['=', 3, 0],
      [opsCols[0], 0, 1], [opsCols[1], 2, 1], [opsCols[2], 4, 1],
      [opsRows[1], 1, 2], ['=', 3, 2],
      [opsRows[2], 1, 4], ['=', 3, 4],
    ];
    out.push('  <g font-family="sans-serif" font-size="' + EXPORT.fontSize +
             '" fill="#000000" text-anchor="middle">');
    for (var t = 0; t < texts.length; t++) {
      out.push('    <text x="' + centers[texts[t][1]] + '" y="' +
               (rowY[texts[t][2]] + EXPORT.textBaseline) + '">' +
               texts[t][0] + '</text>');
    }
    out.push('  </g>');

    // Separator line above the column calculation results.
    out.push('  <line x1="' + M + '" y1="' + sepY +
             '" x2="' + (width - M) + '" y2="' + sepY +
             '" stroke="#000000" stroke-width="' + EXPORT.sepStroke + '"/>');
    out.push('</svg>');
    return out.join('\n');
  }

  // ------------------------------------------------------------------
  // Node exports (for testing / reuse)
  // ------------------------------------------------------------------
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
      generatePuzzle: generatePuzzle,
      randomSymbolMapping: randomSymbolMapping,
      toSymbolic: toSymbolic,
      validResults: validResults,
      applyOp: applyOp,
      cyclicRange: cyclicRange,
      flatten: flatten,
      buildGridCells: buildGridCells,
      buildSymbolSvg: buildSymbolSvg,
      MIN_VAL: MIN_VAL,
      MAX_VAL: MAX_VAL,
      OPERATIONS: OPERATIONS,
      STAR_OPS: STAR_OPS,
      SYMBOLS: SYMBOLS,
    };
  }

  // ------------------------------------------------------------------
  // Browser wiring
  // ------------------------------------------------------------------
  if (typeof document !== 'undefined' &&
      typeof document.getElementById === 'function') {

    var state = {
      grid: null,
      opsRows: null,
      opsCols: null,
      mapping: null,
      solutionVisible: false,
      difficulty: 'hard',
    };

    var toggle, showBtn, exportBtn, statusEl;

    function $(id) { return document.getElementById(id); }

    // Render a 4x5 cell grid (symbols or numbers) into containerId.
    function renderGrid(containerId, values) {
      var container = $(containerId);
      container.innerHTML = '';
      // Horizontal divider between the operand rows (1-2) and the result
      // row (3), in the color of the '=' symbols.
      var sep = document.createElement('div');
      sep.className = 'sep';
      // Place the divider in the thin second grid row, between the first
      // and second content rows (row 1 and row 3 hold the cell content).
      sep.style.gridRow = '4';
      container.appendChild(sep);
      var cells = buildGridCells(values, state.opsRows, state.opsCols);
      for (var k = 0; k < cells.length; k++) {
        var cell = cells[k];
        var div = document.createElement('div');
        div.className = 'cell ' + cell.type;
        div.style.gridRow = String(cell.row);
        div.style.gridColumn = String(cell.col);
        if (cell.type === 'value') {
          // value cells hold HTML: an <img> per digit symbol
          div.innerHTML = String(cell.content);
        } else {
          div.textContent = String(cell.content);
        }
        container.appendChild(div);
      }
    }

    function renderSymbolGrid() {
      var vals = flatten(state.grid);
      var out = [];
      for (var k = 0; k < vals.length; k++) {
        out.push(toSymbolic(vals[k], state.mapping));
      }
      renderGrid('puzzleGrid', out);
    }

    function renderActualGrid() {
      var vals = flatten(state.grid);
      var out = [];
      for (var k = 0; k < vals.length; k++) out.push(String(vals[k]));
      renderGrid('actualGrid', out);
    }

    function renderMapping() {
      var list = $('mappingList');
      list.innerHTML = '';
      var digits = Object.keys(state.mapping).sort();
      for (var k = 0; k < digits.length; k++) {
        var d = digits[k];
        var item = document.createElement('div');
        item.className = 'mapping-item';

        var dig = document.createElement('span');
        dig.className = 'digit';
        dig.textContent = d;

        var arrow = document.createElement('span');
        arrow.className = 'arrow';
        arrow.textContent = '\u2192';

        var sym = document.createElement('img');
        sym.className = 'sym';
        sym.src = state.mapping[d];
        sym.alt = '';
        sym.setAttribute('width', '28');
        sym.setAttribute('height', '28');

        item.appendChild(dig);
        item.appendChild(arrow);
        item.appendChild(sym);
        list.appendChild(item);
      }
    }

    function renderEquations() {
      var v = flatten(state.grid);
      var a = v[0], b = v[1], c = v[2];
      var d = v[3], e = v[4], f = v[5];
      var g = v[6], h = v[7], i = v[8];
      var op1 = state.opsRows[0], op2 = state.opsRows[1], op3 = state.opsRows[2];
      var op4 = state.opsCols[0], op5 = state.opsCols[1], op6 = state.opsCols[2];

      var box = $('actualEquations');
      box.innerHTML = '';

      var groups = [
        {
          title: 'Row equations',
          lines: [
            [a, op1, b, c],
            [d, op2, e, f],
            [g, op3, h, i],
          ],
        },
        {
          title: 'Column equations',
          lines: [
            [a, op4, d, g],
            [b, op5, e, h],
            [c, op6, f, i],
          ],
        },
      ];

      for (var gi = 0; gi < groups.length; gi++) {
        var grp = groups[gi];
        var gdiv = document.createElement('div');
        gdiv.className = 'eq-group';
        var t = document.createElement('div');
        t.className = 'eq-title';
        t.textContent = grp.title;
        gdiv.appendChild(t);
        for (var li = 0; li < grp.lines.length; li++) {
          var line = grp.lines[li];
          var l = document.createElement('div');
          l.className = 'eq-line';
          l.textContent = line[0] + ' ' + line[1] + ' ' + line[2] + ' = ' + line[3];
          gdiv.appendChild(l);
        }
        box.appendChild(gdiv);
      }
    }

    function updateDifficultyLabels() {
      var easyL = $('easyLabel');
      var hardL = $('hardLabel');
      if (state.difficulty === 'easy') {
        easyL.classList.add('active');
        hardL.classList.remove('active');
      } else {
        easyL.classList.remove('active');
        hardL.classList.add('active');
      }
    }

    function setSolutionVisible(visible) {
      state.solutionVisible = visible;
      var section = $('solutionSection');
      if (visible) {
        renderMapping();
        renderActualGrid();
        renderEquations();
        section.classList.remove('hidden');
        showBtn.textContent = 'Hide Solution';
      } else {
        section.classList.add('hidden');
        showBtn.textContent = 'Show Solution';
      }
    }

    function newPuzzle() {
      try {
        var result = generatePuzzle(state.difficulty);
        state.grid = result.grid;
        state.opsRows = result.opsRows;
        state.opsCols = result.opsCols;
        state.mapping = randomSymbolMapping();
        renderSymbolGrid();
        setSolutionVisible(false);
        statusEl.textContent =
          'New "' + state.difficulty + '" puzzle ready. ' +
          'Find the symbol \u2192 digit mapping that makes every row and ' +
          'column work.';
      } catch (err) {
        statusEl.textContent = 'Error generating puzzle: ' + err.message;
      }
    }

    // Download a standalone black-and-white SVG of the current symbol
    // calculation (no mapping, no actual numbers).
    function exportSvg() {
      var svg = buildSymbolSvg(flatten(state.grid), state.mapping,
                               state.opsRows, state.opsCols);
      var blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var link = document.createElement('a');
      link.href = url;
      link.download = 'calculation-puzzle.svg';
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 0);
      statusEl.textContent =
        'Exported the symbol calculation as calculation-puzzle.svg';
    }

    function init() {
      toggle = $('difficultyToggle');
      showBtn = $('showSolutionBtn');
      exportBtn = $('exportSvgBtn');
      statusEl = $('status');

      // Default difficulty is 'hard' (checkbox checked).
      toggle.checked = (state.difficulty === 'hard');
      updateDifficultyLabels();

      // Changing the difficulty does NOT create a new puzzle; it only
      // changes what the next "New Puzzle" will generate.
      toggle.addEventListener('change', function () {
        state.difficulty = toggle.checked ? 'hard' : 'easy';
        updateDifficultyLabels();
      });

      $('newPuzzleBtn').addEventListener('click', newPuzzle);

      showBtn.addEventListener('click', function () {
        setSolutionVisible(!state.solutionVisible);
      });

      exportBtn.addEventListener('click', exportSvg);

      newPuzzle();
    }

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', init);
    } else {
      init();
    }
  }

})();
