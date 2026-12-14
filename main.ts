// Fastest Top-10 Word Frequency Sprint in Node.
//
// Reads the single input file from MAKEFUN_INPUT_DIR (fallback /input),
// counts lowercase a-z words separated by whitespace, and writes the ten
// most frequent words to <id>.out in MAKEFUN_OUTPUT_DIR (fallback /output),
// one per line as "<word> <count>", count descending, ties broken by the
// word in ascending byte order.
//
// Method: one pass over the raw bytes. Each word is hashed while it is
// scanned and counted in an open-addressing table held in typed arrays;
// a slot stores the hash, the word's offset and length in the input
// buffer, and its count. Words are compared byte for byte against the
// buffer, so hash collisions (including the crafted equal-hash pairs)
// never merge distinct words, and no string is allocated per occurrence.
// The best ten slots are then picked in one sweep over the table.

const fs = require('fs');

const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

const names = fs.readdirSync(inDir);
let name = names[0];
for (let i = 0; i < names.length; i++) {
  if (names[i].endsWith('.in')) { name = names[i]; break; }
}
const buf = fs.readFileSync(inDir + '/' + name);
const n = buf.length;

// Hash table, capacity a power of two, sized from the input length so
// the distinct-word count of a megabyte-scale text fits without a
// rehash. lens[slot] === 0 marks an empty slot (every real word has
// length at least 1).
let cap = 4096;
while (cap < 262144 && cap * 12 < n) cap *= 2;
let mask = cap - 1;
let hashes = new Uint32Array(cap);
let starts = new Int32Array(cap);
let lens = new Int32Array(cap);
let counts = new Int32Array(cap);
let used = 0;

function grow() {
  const oldHashes = hashes, oldStarts = starts, oldLens = lens, oldCounts = counts;
  cap *= 2;
  mask = cap - 1;
  hashes = new Uint32Array(cap);
  starts = new Int32Array(cap);
  lens = new Int32Array(cap);
  counts = new Int32Array(cap);
  for (let i = 0; i < oldLens.length; i++) {
    const l = oldLens[i];
    if (l === 0) continue;
    const h = oldHashes[i];
    let idx = (h ^ (h >>> 16)) & mask;
    while (lens[idx] !== 0) idx = (idx + 1) & mask;
    hashes[idx] = h;
    starts[idx] = oldStarts[i];
    lens[idx] = l;
    counts[idx] = oldCounts[i];
  }
}

let i = 0;
while (i < n) {
  let c = buf[i];
  if (c < 97 || c > 122) { i++; continue; }
  const start = i;
  let h = 0;
  while (i < n) {
    c = buf[i];
    if (c < 97 || c > 122) break;
    h = (h * 39 + c) | 0;
    i++;
  }
  const len = i - start;
  const hu = h >>> 0;

  if ((used + 1) * 10 > cap * 7) grow();

  let idx = (hu ^ (hu >>> 16)) & mask;
  for (;;) {
    const l = lens[idx];
    if (l === 0) {
      hashes[idx] = hu;
      starts[idx] = start;
      lens[idx] = len;
      counts[idx] = 1;
      used++;
      break;
    }
    if (l === len && hashes[idx] === hu) {
      const s = starts[idx];
      let eq = true;
      for (let k = 0; k < len; k++) {
        if (buf[s + k] !== buf[start + k]) { eq = false; break; }
      }
      if (eq) { counts[idx]++; break; }
    }
    idx = (idx + 1) & mask;
  }
}

// Is the word at (s1, l1) before the word at (s2, l2) in byte order?
function wordBefore(s1, l1, s2, l2) {
  const m = l1 < l2 ? l1 : l2;
  for (let k = 0; k < m; k++) {
    const a = buf[s1 + k], b = buf[s2 + k];
    if (a !== b) return a < b;
  }
  return l1 < l2;
}

// Keep the best ten slots, best first: count descending, then word
// ascending. Most slots are rejected by one count comparison against
// the current tenth place.
const best = [];
for (let idx = 0; idx < cap; idx++) {
  const l = lens[idx];
  if (l === 0) continue;
  const cnt = counts[idx];
  if (best.length === 10) {
    const worst = best[9];
    if (cnt < counts[worst]) continue;
    if (cnt === counts[worst] &&
        !wordBefore(starts[idx], l, starts[worst], lens[worst])) continue;
    best.pop();
  }
  let pos = best.length;
  while (pos > 0) {
    const other = best[pos - 1];
    if (counts[other] > cnt) break;
    if (counts[other] === cnt &&
        wordBefore(starts[other], lens[other], starts[idx], l)) break;
    pos--;
  }
  best.splice(pos, 0, idx);
}

let out = '';
for (let j = 0; j < best.length; j++) {
  const idx = best[j];
  out += buf.toString('latin1', starts[idx], starts[idx] + lens[idx]) +
         ' ' + counts[idx] + '\n';
}
const outName = name.endsWith('.in') ? name.slice(0, -3) + '.out' : name + '.out';
fs.writeFileSync(outDir + '/' + outName, out);
