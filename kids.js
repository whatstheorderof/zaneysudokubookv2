"use strict";
/* =====================================================================
   KIDS SUDOKU
   Small grids, for children who are not ready for nine-by-nine.

   This is NOT part of the site's engine. engine.js is vendored verbatim
   from zaneysudoku.com and hash-locked, and it only knows 9x9, so the
   little grids are made here instead. Everything below follows the same
   rules as the engine so the two behave alike:

     * deterministic — puzzle N at a level is the same puzzle on every
       device, for ever, from the number alone;
     * verified before it is handed over — exactly one solution, and
       that solution reachable by obvious steps only.

   That second promise matters more here than anywhere else in the
   series. A child who has to guess has been handed a broken puzzle, so
   a cell is only emptied if what is left can still be finished by
   singles alone: no chains, no trial and error, nothing to rub out.

   The 9x9 level is not made here. It is the engine's Coward's classic,
   which carries exactly the same guarantee at full size.
   ===================================================================== */

/* Five rungs, easiest first. Four-by-four is the smallest grid a sudoku can
   be — below that there is nothing to deduce — so "easier than 4x4" means
   starting with more of it already filled in, not a smaller grid. A starter
   4x4 leaves five squares to find; by the top rung it is a full 9x9.

   Reading order is the order of this list, so a book set to climb walks down
   it. Do not read a seed off this list — see KIDS_SALT. */
const KIDS_LEVELS = ["4x4-easy", "4x4", "6x6-easy", "6x6", "9x9"];

const KIDS_LABEL = {
  "4x4-easy": "4×4 Starter", "4x4": "4×4",
  "6x6-easy": "6×6 Starter", "6x6": "6×6",
  "9x9": "9×9 Easy"
};

/* Roughly who each rung suits. Printed on the about page so a parent can see
   where to start, not stamped on the puzzles themselves. */
const KIDS_AGES = {
  "4x4-easy": "about 3 to 5, with a grown-up", "4x4": "about 4 to 6",
  "6x6-easy": "about 5 to 7", "6x6": "about 6 to 8", "9x9": "about 8 to 10"
};

/* Grid shape per size, and how many digits each rung leaves showing. */
const KIDS_SHAPES = {
  4: { n: 4, boxW: 2, boxH: 2, givens: 8 },
  6: { n: 6, boxW: 3, boxH: 2, givens: 18 },
  9: { n: 9, boxW: 3, boxH: 3, givens: 47 }
};
const KIDS_SIZE   = { "4x4-easy": 4, "4x4": 4, "6x6-easy": 6, "6x6": 6, "9x9": 9 };
const KIDS_GIVENS = { "4x4-easy": 11, "4x4": 8, "6x6-easy": 24, "6x6": 18, "9x9": 47 };

/* The seed salt per level, written out rather than taken from the position in
   KIDS_LEVELS. It used to be the index, which meant inserting an easier rung
   at the front silently re-dealt every puzzle in every kids book already
   printed. These numbers are part of the published record: add to them, never
   reorder or reuse them. */
const KIDS_SALT = { "4x4": 3, "6x6": 4, "9x9": 5, "4x4-easy": 6, "6x6-easy": 7 };

function kidsShape(n){ return KIDS_SHAPES[n] || KIDS_SHAPES[9]; }

/* Same generator as the engine, seeded from the puzzle number and the
   level so no two levels deal the same grid. The constants differ from
   every one in engine.js on purpose. */
function kidsSeedFor(num, level){
  let h = num >>> 0;
  h = Math.imul(h ^ 0x6B79F55D, 2246822519) >>> 0;
  h = (h ^ Math.imul(KIDS_SALT[level] || 0, 0x9E3779B1)) >>> 0;
  return h || 3;
}
function kidsShuffle(a, rng){
  for(let i = a.length - 1; i > 0; i--){
    const j = (rng() * (i + 1)) | 0;
    const t = a[i]; a[i] = a[j]; a[j] = t;
  }
  return a;
}

function kidsUnits(n, boxW, boxH){
  /* row, column and box index for every cell, worked out once. */
  const boxOf = new Int16Array(n*n);
  for(let i = 0; i < n*n; i++){
    const r = (i / n) | 0, c = i % n;
    boxOf[i] = ((r / boxH) | 0) * ((n / boxW) | 0) + ((c / boxW) | 0);
  }
  return boxOf;
}

/* A complete, legal grid. Plain backtracking with a shuffled digit order —
   at these sizes it finds one immediately. */
function kidsFull(rng, n, boxW, boxH){
  const boxOf = kidsUnits(n, boxW, boxH);
  const g = new Uint8Array(n*n);
  const rows = new Int32Array(n), cols = new Int32Array(n), boxes = new Int32Array(n);
  const digits = [];
  for(let d = 1; d <= n; d++) digits.push(d);
  const fill = function(i){
    if(i === n*n) return true;
    const r = (i / n) | 0, c = i % n, b = boxOf[i];
    for(const d of kidsShuffle(digits.slice(), rng)){
      const bit = 1 << d;
      if((rows[r] & bit) || (cols[c] & bit) || (boxes[b] & bit)) continue;
      g[i] = d; rows[r] |= bit; cols[c] |= bit; boxes[b] |= bit;
      if(fill(i+1)) return true;
      g[i] = 0; rows[r] &= ~bit; cols[c] &= ~bit; boxes[b] &= ~bit;
    }
    return false;
  };
  if(!fill(0)) throw new Error("kids: could not build a "+n+"x"+n+" grid");
  return g;
}

/* Count solutions, stopping at `limit`. Used to prove a puzzle has only
   one answer before it is printed. */
function kidsCount(vals, n, boxW, boxH, limit){
  limit = limit || 2;
  const boxOf = kidsUnits(n, boxW, boxH);
  const val = Uint8Array.from(vals);
  const rows = new Int32Array(n), cols = new Int32Array(n), boxes = new Int32Array(n);
  for(let i = 0; i < n*n; i++){
    if(!val[i]) continue;
    const bit = 1 << val[i], r = (i/n)|0, c = i%n, b = boxOf[i];
    if((rows[r] & bit) || (cols[c] & bit) || (boxes[b] & bit)) return 0;
    rows[r] |= bit; cols[c] |= bit; boxes[b] |= bit;
  }
  const all = (1 << (n+1)) - 2;   /* bits 1..n */
  let found = 0;
  const step = function(){
    /* Always branch on the most constrained empty cell. */
    let best = -1, bestMask = 0, bestCount = n + 1;
    for(let i = 0; i < n*n; i++){
      if(val[i]) continue;
      const r = (i/n)|0, c = i%n, b = boxOf[i];
      const mask = all & ~(rows[r] | cols[c] | boxes[b]);
      let k = 0;
      for(let m = mask; m; m &= m-1) k++;
      if(k === 0) return false;
      if(k < bestCount){ bestCount = k; best = i; bestMask = mask; if(k === 1) break; }
    }
    if(best < 0){ found++; return found >= limit; }
    const r = (best/n)|0, c = best%n, b = boxOf[best];
    for(let d = 1; d <= n; d++){
      const bit = 1 << d;
      if(!(bestMask & bit)) continue;
      val[best] = d; rows[r] |= bit; cols[c] |= bit; boxes[b] |= bit;
      const stop = step();
      val[best] = 0; rows[r] &= ~bit; cols[c] &= ~bit; boxes[b] &= ~bit;
      if(stop) return true;
    }
    return false;
  };
  step();
  return found;
}

/* Can this be finished without ever guessing? Naked singles (a cell with
   one candidate left) and hidden singles (a digit with one home left in a
   row, column or box) only — the two moves a child can actually see. */
function kidsSinglesSolvable(vals, n, boxW, boxH){
  const boxOf = kidsUnits(n, boxW, boxH);
  const val = Uint8Array.from(vals);
  const rows = new Int32Array(n), cols = new Int32Array(n), boxes = new Int32Array(n);
  let empty = 0;
  for(let i = 0; i < n*n; i++){
    if(!val[i]){ empty++; continue; }
    const bit = 1 << val[i];
    rows[(i/n)|0] |= bit; cols[i%n] |= bit; boxes[boxOf[i]] |= bit;
  }
  const all = (1 << (n+1)) - 2;
  const candAt = function(i){
    return all & ~(rows[(i/n)|0] | cols[i%n] | boxes[boxOf[i]]);
  };
  const place = function(i, d){
    const bit = 1 << d;
    val[i] = d; rows[(i/n)|0] |= bit; cols[i%n] |= bit; boxes[boxOf[i]] |= bit;
    empty--;
  };
  while(empty > 0){
    let moved = false;
    /* naked singles */
    for(let i = 0; i < n*n && !moved; i++){
      if(val[i]) continue;
      const m = candAt(i);
      if(m === 0) return false;
      if((m & (m-1)) === 0){ place(i, Math.log2(m) | 0); moved = true; }
    }
    if(moved) continue;
    /* hidden singles, over every row, column and box */
    const units = [];
    for(let u = 0; u < n; u++){
      const row = [], col = [], box = [];
      for(let k = 0; k < n*n; k++){
        if(((k/n)|0) === u) row.push(k);
        if((k%n) === u) col.push(k);
        if(boxOf[k] === u) box.push(k);
      }
      units.push(row, col, box);
    }
    for(const unit of units){
      for(let d = 1; d <= n && !moved; d++){
        const bit = 1 << d;
        let seen = false, spot = -1, count = 0;
        for(const i of unit){
          if(val[i] === d){ seen = true; break; }
          if(!val[i] && (candAt(i) & bit)){ count++; spot = i; }
        }
        if(seen || count !== 1) continue;
        place(spot, d); moved = true;
      }
      if(moved) break;
    }
    if(!moved) return false;
  }
  return true;
}

/* Deal kids puzzle `num` at `level`. */
function dealKids(num, level){
  if(KIDS_LEVELS.indexOf(level) < 0) throw new Error("kids: unknown level "+level);
  if(level === "9x9"){
    /* The engine's Coward's classic already is the kids 9x9: 47 digits
       showing and solvable by singles start to finish. Re-labelled, not
       re-made, so there is one 9x9 generator in this project and not two. */
    const P = dealClassic(num, "cowards");
    return { num: num, diff: level, kind: "kids", n: 9, boxW: 3, boxH: 3,
             sol: P.sol, given: P.given, cages: [], cageOf: P.cageOf };
  }
  const n = KIDS_SIZE[level], sh = kidsShape(n);
  const target = KIDS_GIVENS[level];
  const rng = mulberry32(kidsSeedFor(num, level));
  const sol = kidsFull(rng, n, sh.boxW, sh.boxH);
  const vals = Uint8Array.from(sol);
  const order = kidsShuffle(Array.from({length: n*n}, function(_, i){ return i; }), rng);
  let shown = n*n;
  for(const i of order){
    if(shown <= target) break;
    const keep = vals[i];
    vals[i] = 0;
    const ok = kidsCount(vals, n, sh.boxW, sh.boxH, 2) === 1 &&
               kidsSinglesSolvable(vals, n, sh.boxW, sh.boxH);
    if(ok) shown--; else vals[i] = keep;
  }
  const given = new Uint8Array(n*n);
  for(let i = 0; i < n*n; i++) if(vals[i]) given[i] = 1;
  return { num: num, diff: level, kind: "kids", n: n, boxW: sh.boxW, boxH: sh.boxH,
           sol: sol, given: given, cages: [], cageOf: new Int16Array(n*n).fill(-1) };
}
