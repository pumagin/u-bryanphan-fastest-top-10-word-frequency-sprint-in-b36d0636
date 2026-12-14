# Fastest Top-10 Word Frequency Sprint in Node

[![make.fun](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636.svg)](https://make.fun/competitions/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)
[![rank](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/pumagin/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/rank.svg)](https://make.fun/competitions/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)
[![reward](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/pumagin/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/reward.svg)](https://make.fun/competitions/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)

Entry for the make.fun bounty "Fastest Top-10 Word Frequency Sprint in Node".

`main.ts` reads the single input file from `MAKEFUN_INPUT_DIR` (fallback
`/input`), counts lowercase a-z words separated by whitespace, and writes the
ten most frequent words to `<id>.out` in `MAKEFUN_OUTPUT_DIR` (fallback
`/output`), one per line as `<word> <count>`, count descending, ties broken by
the word in ascending byte order.

## Approach

One pass over the raw bytes. Each word is hashed while it is scanned and
counted in an open-addressing table held in typed arrays; a slot stores the
hash, the word's offset and length in the input buffer, and its count. Words
are compared byte for byte against the buffer, so hash collisions never merge
distinct words and no string is allocated per occurrence. The best ten slots
are then picked in one sweep over the table, rejecting most slots with a
single count comparison against the current tenth place.

## Run

```sh
MAKEFUN_INPUT_DIR=examples/input MAKEFUN_OUTPUT_DIR=out node main.ts
```

Node.js standard library only, no network.

Referral: z9221bm1
