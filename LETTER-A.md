# Letter A local dictionary

Double-click Start-Dictionary.cmd or open http://127.0.0.1:5189/ if the reader is running.
If the launcher opens a server window, leave it open while reading. The reader uses the local MongoDB service.

## Data and checks

The source is scripts/pdf/01-Aa_final.pdf. All files under scripts/output are private. Keep scripts containing quoted dictionary text private as well.
The original words collection and the original client are separate from this reader.
The 2,177 source records are mapped to 2,168 reading entries through sourceRecords. Numbers are one-based.
Each definition has a sourceKey consisting of its source record number and definition number.
Full dictionary text preserves surrounding material, including examples whose specific sense is uncertain.
Entry-level examples have no assigned sense. Automated source checks verify text presence, not every interpretation or entry boundary.
No human proofreading of the entire dictionary has been completed.

## Local commands from the project root

- Run `python -B scripts/build_a_v11.py` to validate the input and reproduce V11 from the existing private intermediate files. Use the Python environment with PyMuPDF.
- Run `node dictionary-backend/letter-a.js --import-a` to create or verify dictionary.english_falam_a_v11. An existing collection must match exactly. The command does not replace it.
- Run `node client/build-reader.mjs` to build the Letter A page.
- Run `node dictionary-backend/letter-a.js --test` to check local search.
- Run `node dictionary-backend/letter-a.js` to serve the local reader. Restart it after changes to the local collection.

The reader binds only to 127.0.0.1. Nothing needs to be uploaded.
