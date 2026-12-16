# English ↔ Falam Dictionary

The client preview and the local PDF reviewer are separate. The original development client and API are retained.

## Private client preview

Run these commands from the repository root with Node.js and npm installed.

```sh
npm ci --prefix client
node client/build-preview.mjs
cd client
npx vite preview --outDir preview-dist
```

The preview requires the private scripts/output/AZ_pdf_checked_v2.json export. The build creates client/preview-dist and includes the dictionary in downloadable compressed chapters. Keep this directory private. The preview source is in client/preview. Pushing this repository does not change the hosted preview.

## Local review

Install the backend dependencies with npm ci --prefix dictionary-backend. Build with node client/build-reader.mjs and run Start-Dictionary.cmd on Windows. The reader needs the existing local MongoDB collections, private validation and adjustment files, original PDFs and Python with PyMuPDF. See DICTIONARY-A-Z.md for the data workflow and LETTER-A.md for historical notes.

## Private files

Keep a separate secure backup of scripts/pdf, scripts/output, local extraction scripts, MongoDB and local configuration. A Git clone alone cannot recreate the private dictionary. Extraction scripts may contain verbatim dictionary material. Only the character map and PDF renderer are included from scripts.
