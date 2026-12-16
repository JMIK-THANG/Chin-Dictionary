# English ↔ Falam A–Z

Open Start-Dictionary.cmd with local MongoDB running. Search either language in the same box. Clear the search to browse by letter.

The C chapter is from Downloads. D through Z are from the [English to Falam chapter list](https://chin-dictionary.com/english-falam-dictionary/). No sidebar dictionaries, preface or appendix were imported. Keep the source PDFs and output directory private.

## C through Z PDF review V2

C–Z now use separate v2 collections. V1 files and collections are retained. The table below records the original V1 review queue. The new pdfBlocks field preserves printed sense labels and example context. An example with no printed sense stays with its source block. Three nested fragments are retained within their full examples. Search text uses language cues and can contain mixed English and Falam. The classifications are automated and still need editorial confirmation.

See scripts/output/CZ_review_v2.json and the per-letter review_v2 reports. Run both review scripts in order after building V1. Check all 24 letters before importing.

## V1 automated checks

The parser compares normalized page text and glyph counts. It checks the source for extracted meanings and examples. Entry boundaries and meaning assignments still need editorial review. See scripts/output for each letter’s validation JSON. Source-only entries retain their text. Unassigned examples remain at entry level.

| Letter | Pages | Entries | Source only | Unassigned examples |
|---|---|---:|---:|---:|
| C | 169–315 | 4242 | 546 | 150 |
| D | 316–405 | 2648 | 477 | 175 |
| E | 406–459 | 1511 | 188 | 101 |
| F | 460–543 | 2054 | 280 | 60 |
| G | 544–605 | 1627 | 220 | 74 |
| H | 606–668 | 1710 | 231 | 105 |
| I | 669–732 | 1985 | 510 | 178 |
| J | 733–747 | 379 | 48 | 14 |
| K | 748–762 | 302 | 46 | 19 |
| L | 763–823 | 1546 | 226 | 80 |
| M | 824–887 | 2254 | 369 | 113 |
| N | 888–914 | 831 | 133 | 79 |
| O | 915–959 | 1026 | 129 | 77 |
| P | 960–1116 | 3900 | 520 | 153 |
| Q | 1117–1124 | 221 | 45 | 13 |
| R | 1125–1223 | 2294 | 360 | 112 |
| S | 1224–1454 | 5381 | 824 | 280 |
| T | 1455–1548 | 2376 | 370 | 93 |
| U | 1549–1577 | 848 | 176 | 62 |
| V | 1578–1600 | 633 | 113 | 45 |
| W | 1601–1663 | 1310 | 182 | 55 |
| X | 1664–1664 | 17 | 5 | 0 |
| Y | 1665–1670 | 151 | 18 | 23 |
| Z | 1671–1672 | 68 | 11 | 0 |

For a local rebuild with existing A and B collections and the original PDFs, run from the project root. Imports verify existing collections and stop if different. Restart the reader after a rebuild.

```
python -B scripts/build_c_v1.py
python -B scripts/build_d_z.py
python -B scripts/review_pdf.py
python -B scripts/review_cz.py
node dictionary-backend/letter-a.js --import-cz
node client/build-reader.mjs
node dictionary-backend/letter-a.js --test
```
## A–Z source comparison

Run python -B scripts/audit_az.py, then python -B scripts/repair_az.py from the project root after preparing A, B and C–Z V2. Confirm all 26 chapters passed. The local reader applies scripts/output/az_adjustments.json to the base collections before indexing, then applies manual reviews separately. The original collections stay unchanged. The comparison uses normalized characters, ignores whitespace and soft hyphens and checks printed page boundaries. It cannot establish meaning or example accuracy by itself.

Run node dictionary-backend/letter-a.js --export-checked for the checked data before manual overrides. Existing differing exports are protected. Keep scripts/output/visual-review.json for manual decisions. In PDF review, choose PDF corrections to browse changed rows or Flagged by PDF check to inspect unclear print.
