# English ↔ Falam Dictionary

## Local review

Install the client dependencies with npm ci --prefix client. Install the backend dependencies with npm ci --prefix dictionary-backend. Build with node client/build-reader.mjs and run Start-Dictionary.cmd on Windows. The reader needs the existing local MongoDB collections, private validation and adjustment files, original PDFs and Python with PyMuPDF. See DICTIONARY-A-Z.md for the data workflow and LETTER-A.md for historical notes.

## Private files

Keep a separate secure backup of scripts/pdf, scripts/output, local extraction scripts, MongoDB and local configuration. A Git clone alone cannot recreate the private dictionary. Extraction scripts may contain verbatim dictionary material. Only the character map and PDF renderer are included from scripts.
