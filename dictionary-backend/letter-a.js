// English–Falam reader. This local-only service never modifies the existing words collection.
const { MongoClient } = require("mongoose").mongo;
const express = require("express");
const path = require("node:path");
const fs = require("node:fs");
const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");
const libraries = [
  {
    letter: "A",
    name: "english_falam_a_v11",
    file: "A_library_v11.json",
    size: 2168,
    start: 1,
    end: 78,
  },
  {
    letter: "B",
    name: "english_falam_b_v1",
    file: "B_library_v1.json",
    size: 2590,
    start: 79,
    end: 168,
  },
  ...Array.from("CDEFGHIJKLMNOPQRSTUVWXYZ", (letter) => {
    const { summary } = JSON.parse(
      fs.readFileSync(
        path.join(
          __dirname,
          "../scripts/output",
          letter + "_validation_v1.json",
        ),
        "utf8",
      ),
    );
    return {
      letter,
      name: "english_falam_" + letter.toLowerCase() + "_v2",
      file: letter + "_library_v2.json",
      size: summary.entries,
      start: summary.firstPage,
      end: summary.lastPage,
    };
  }),
];
const port = 5189;
const root = path.join(__dirname, "..", "client", "reader-dist");
const normalize = (text) =>
  String(text ?? "")
    .normalize("NFC")
    .toLowerCase()
    .replace(/[‘’]/g, "'")
    .replace(/[‐‑–—]/g, "-")
    .replace(/\s+/g, " ")
    .trim();
const fold = (text) => normalize(text).normalize("NFD").replace(/\p{M}/gu, "");
const plain = (head) => normalize(head).replace(/\d+$/, "");

async function load({ letter, name, file, size, start, end }, importData) {
  const db = new MongoClient("mongodb://127.0.0.1:27017", {
    serverSelectionTimeoutMS: 4000,
  });
  try {
    await db.connect();
    const local = db.db("dictionary");
    const list = (col) => col.find().sort({ _id: 1 }).toArray();
    const col = local.collection(name);
    if (importData) {
      const docs = JSON.parse(
        fs.readFileSync(
          path.join(__dirname, "../scripts/output", file),
          "utf8",
        ),
      );
      assert.equal(docs.length, size);
      docs.forEach((doc, i) => {
        assert.equal(doc._id, i + 1);
        assert(
          doc.text && doc.english && doc.page >= start && doc.endPage <= end,
        );
      });
      if (!(await local.listCollections({ name }).hasNext())) {
        const stage = await local.createCollection(
          name + "_stage_" + randomUUID(),
        );
        await stage.insertMany(docs);
        assert.deepEqual(await list(stage), docs);
        await stage.rename(name, { dropTarget: false });
      }
      assert.deepEqual(await list(col), docs);
      console.log(
        "Verified all " + docs.length + " records in dictionary." + name,
      );
    }
    const data = await list(col);
    assert.equal(data.length, size, "Run node letter-a.js --import first");
    return data.map((doc) => ({ ...doc, letter }));
  } finally {
    await db.close();
  }
}

function makeSearch(data) {
  const index = data.map((row) => {
    const head = normalize(row.english);
    const keys = [
      head,
      plain(head),
      row.variant,
      row.relatedForm,
      ...(row.variants || []),
      ...row.definition.flatMap((d) => [d.headword, d.phraseContext]),
      ...row.phrases.map(
        (p) => p.text.replace(/^\((idm|phr v)\)\s*/, "").split(/[→⇒=]/)[0],
      ),
    ]
      .filter(Boolean)
      .map(normalize);
    if (/\b\w \w \w/.test(head)) keys.push(head.replace(/ /g, ""));
    const falam = [
      ...row.definition.map((d) => d.falamMeaning),
      ...(row.pdfBlocks || []).flatMap((b) => [b.falamMeaning, b.searchText]),
    ]
      .filter(Boolean)
      .map(normalize);
    return {
      row,
      keys,
      falam,
      all: normalize(row.text),
      looseKeys: keys.map(fold),
      looseFalam: falam.map(fold),
    };
  });
  return (input, mode = "all", page = 1, letter = "") => {
    const q = normalize(input).slice(0, 150);
    const loose = fold(q);
    const found = [];
    for (const { row, keys, falam, all, looseKeys, looseFalam } of index) {
      if (!q && /^[A-Z]$/.test(letter) && row.letter !== letter) continue;
      let rank = q ? Infinity : 0;
      if (q && mode !== "fa") {
        if (keys.includes(q)) rank = 0;
        else if (keys.some((x) => x.startsWith(q))) rank = 2;
        else if (keys.some((x) => x.includes(q))) rank = 5;
        else if (loose && looseKeys.some((x) => x.includes(loose))) rank = 7;
      }
      if (q && mode !== "en") {
        for (const s of falam) {
          if (s === q || s.replace(/[.,;!?]$/, "") === q)
            rank = Math.min(rank, 1);
          else if (s.startsWith(q)) rank = Math.min(rank, 3);
          else if (s.includes(q)) rank = Math.min(rank, 4);
        }
      }
      if (
        rank > 6 &&
        mode !== "en" &&
        loose &&
        looseFalam.some((x) => x.includes(loose))
      )
        rank = 6;
      if ((mode === "all" || (row.manual && mode === "fa")) && all.includes(q))
        rank = Math.min(rank, 8);
      if (Number.isFinite(rank)) found.push({ row, rank });
    }
    found.sort((a, b) => a.rank - b.rank);
    const size = 12;
    const pages = Math.max(1, Math.ceil(found.length / size));
    const current = Math.min(pages, Math.max(1, parseInt(page, 10) || 1));
    return {
      total: found.length,
      page: current,
      pages,
      items: found
        .slice((current - 1) * size, current * size)
        .map((x) => x.row),
    };
  };
}

async function main() {
  const data = [];
  for (const lib of libraries) {
    const importing =
      (process.argv.includes("--import-cz") && lib.letter >= "C") ||
      process.argv.includes("--import") ||
      process.argv.includes("--import-" + lib.letter.toLowerCase());
    data.push(...(await load(lib, importing)));
  }
  // Printed page 1 gives grammar and examples, without separate Falam glosses.
  const article = data.find((d) => d.letter === "A" && d._id === 5);
  if (
    article?.english === "a2" &&
    article.entryExamples.length === 4 &&
    !article.definition.some((d) => d.sense === "5")
  ) {
    const additions = [
      ["5", "5 (used with ns", " 6 (used in front"],
      ["6", "6 (used in front", " 7 cuzat"],
    ].map(([sense, start, end]) => {
      const a = article.text.indexOf(start),
        b = article.text.indexOf(end, a);
      if (a < 0 || b <= a) return null;
      const sourceText = article.text.slice(a, b);
      const [grammar, ...rest] = sourceText.slice(2).split(": ");
      const examples = rest
        .join(": ")
        .split(" ○ ")
        .map((english) => ({ english }));
      return {
        sense,
        sourceText,
        sourceKey: "A5.pdf." + sense,
        englishMeaning: grammar,
        partOfSpeech: "article",
        examples,
      };
    });
    if (
      additions.every((d) => d && d.examples.length === 2) &&
      additions
        .flatMap((d) => d.examples)
        .every((e, i) => e.english.startsWith(article.entryExamples[i]))
    ) {
      article.definition.splice(4, 0, ...additions);
      article.entryExamples = [];
    }
  }
  assert.equal(data.filter((x) => x.pdfBlocks).length, 6267);
  assert.equal(
    data
      .flatMap((x) => x.pdfBlocks || [])
      .reduce((n, b) => n + b.examples.length, 0),
    2058,
  );
  const output = path.join(__dirname, "../scripts/output");
  const adjustments = JSON.parse(
    fs.readFileSync(path.join(output, "az_adjustments.json"), "utf8"),
  );
  const audit = JSON.parse(
    fs.readFileSync(path.join(output, "az_source_check.json"), "utf8"),
  );
  assert.equal(audit.records.length, data.length);
  for (const [i, row] of data.entries()) {
    const key = row.letter + row._id;
    const check = audit.records[i];
    assert.equal(check.key, key);
    const patch = adjustments[key];
    if (patch) {
      if (patch.english && patch.english !== row.english)
        patch.variants = [
          ...(row.variants || []),
          row.english,
          ...(patch.variants || []),
        ];
      Object.assign(row, patch);
    }
    assert(
      row.page === check.page &&
        row.endPage === check.endPage &&
        row.page <= row.endPage,
    );
    if (check.flags.length) row.reviewReason = check.flags.join(" ");
    if (check.changes.length) row.adjusted = true;
  }
  const search = makeSearch(data);
  assert.equal(
    search("").total,
    libraries.reduce((sum, lib) => sum + lib.size, 0),
  );
  let next = 1;
  for (const lib of libraries) {
    assert.equal(lib.start, next);
    next = lib.end + 1;
    assert.equal(search("", "all", 1, lib.letter).total, lib.size);
  }
  assert.equal(next, 1673);
  assert.equal(search("", "all", 1, "B").total, 2590);
  assert.equal(search("baby", "en").items[0].english, "baby");
  assert(search("book", "en").items.some((r) => r.english === "book1"));
  assert(search("cabu", "fa").items.some((r) => r.english === "book1"));
  assert(search("banhla", "fa").items.some((r) => r.english === "banana"));
  assert.equal(search("A-OK", "en").items[0].english, "A-OK");
  for (const query of ["a ṭha zet", "a tha zet"])
    assert(search(query, "fa").items.some((r) => r.english === "A-OK"));
  assert(
    search("add fuel to the flames", "en").items.some(
      (r) => r.english === "add",
    ),
  );
  assert(search("a/c", "en").items.some((r) => r.english === "a/c"));
  assert.equal(search("not-a-real-entry-123456", "en").total, 0);
  assert(search("cuap nat", "fa").items.some((x) => x.english === "TB"));
  assert.equal(data.find((x) => x.letter === "Z").page, 1671);
  assert(
    search("duh lo ih do", "fa").items.some(
      (x) => x.english === "go against sb/sth",
    ),
  );
  assert(
    search("outboard motor", "en").items.some(
      (x) => x.english === "outboard motor",
    ),
  );
  console.log("Search checks passed");
  if (process.argv.includes("--export-checked")) {
    const target = path.join(output, "AZ_pdf_checked_v2.json");
    const contents = JSON.stringify(data, null, 1);
    if (fs.existsSync(target))
      assert.equal(
        fs.readFileSync(target, "utf8") === contents,
        true,
        "Existing export differs",
      );
    else fs.writeFileSync(target, contents, { flag: "wx" });
    assert.deepEqual(JSON.parse(fs.readFileSync(target, "utf8")), data);
    console.log("Verified export", data.length);
    return;
  }
  if (
    process.argv.some((arg) => arg.startsWith("--import")) ||
    process.argv.includes("--test")
  )
    return;
  const app = express();
  app.disable("x-powered-by");
  app.use((req, res, next) => {
    if (
      req.headers.host !== "127.0.0.1:" + port &&
      req.headers.host !== "localhost:" + port
    )
      return res.sendStatus(403);
    if (req.headers["sec-fetch-site"] === "cross-site")
      return res.sendStatus(403);
    res.set({
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      "X-Frame-Options": "DENY",
      "Content-Security-Policy":
        "default-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'",
    });
    next();
  });
  require("./review")(app, data, libraries, require("./search").makeSearch, null);
  app.get("/", (req, res) => res.sendFile(path.join(root, "letter-a.html")));
  app.use(express.static(root));
  app.listen(port, "127.0.0.1", () => console.log("http://127.0.0.1:" + port));
}
main().catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});
