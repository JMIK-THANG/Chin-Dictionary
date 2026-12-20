const mongoose = require("mongoose");

const normalize = (text) =>
  String(text ?? "")
    .normalize("NFC")
    .toLowerCase()
    .replace(/[‘’]/g, "'")
    .replace(/[‐-–—]/g, "-")
    .replace(/\s+/g, " ")
    .trim();

const fold = (text) =>
  normalize(text).normalize("NFD").replace(/\p{M}/gu, "");

const plain = (head) => normalize(head).replace(/\d+$/, "");

// The PDF ranges use the original per-letter record numbers, not Mongo ObjectIds.
const ranges = require("./groups.json");
function families(data) {
  const byId = new Map(data.map(r => [r.letter + ":" + (r.entryId ?? r._id), r]));
  const groups = new Map();
  for (const [letter, spans] of Object.entries(ranges)) {
    for (const [first, last] of spans) {
      const members = [];
      for (let id = first; id <= last; id++) members.push(byId.get(letter + ":" + id));
      if (members.some(r => !r)) continue;
      // The PDF's indented derivatives precede the square-marked compound list.
      // Keep that list independently searchable, including unmarked continuations.
      const boundary = members.findIndex((row, i) => i > 0 && /^\s*□/.test(row.text));
      const end = boundary < 0 ? members.length : boundary;
      const sections = [members.slice(0, end)];
      for (const row of members.slice(end)) {
        const previous = sections.at(-1);
        if (previous !== sections[0] && plain(previous[0].english) === plain(row.english)) {
          previous.push(row);
        } else {
          sections.push([row]);
        }
      }
      for (const rows of sections) {
        if (rows.length < 2) continue;
        const [parent, ...related] = rows;
        const card = { ...parent, related };
        for (const row of rows) groups.set(row, card);
      }
    }
  }
  return groups;
}

function makeSearch(data) {
  // The verified italic example on p. 1419 continues past the extracted comma.
  data = data.map(row => {
    const d = row.definition?.[0];
    if (row.letter !== "S" || row.page !== 1419 || row.english !== "structural" ||
        d?.examples?.length !== 1 || !d.examples[0].english) return row;
    const full = d.sourceText?.split(": ").at(-1);
    if (!full?.startsWith(d.examples[0].english + ", eg ")) return row;
    const example = { ...d.examples[0], english: full };
    return { ...row, definition: [{ ...d, examples: [example] }, ...row.definition.slice(1)] };
  });
  const groups = families(data);
  const index = data.map((row) => {
    const head = normalize(row.english);

    const keys = [
      head,
      plain(head),
      row.variant,
      row.relatedForm,
      ...(row.variants || []),
      ...(row.definition || []).flatMap((d) => [
        d.headword,
        d.phraseContext
      ]),
      ...(row.phrases || []).map((p) =>
        p.text.replace(/^\((idm|phr v)\)\s*/, "").split(/[→⇒=]/)[0]
      )
    ]
      .filter(Boolean)
      .map(normalize);

    if (/\b\w \w \w/.test(head)) {
      keys.push(head.replace(/ /g, ""));
    }

    const falam = [
      ...(row.definition || []).map((d) => d.falamMeaning),
      ...(row.pdfBlocks || []).flatMap((b) => [
        b.falamMeaning,
        b.searchText
      ])
    ]
      .filter(Boolean)
      .map(normalize);

    return {
      row,
      keys,
      falam,
      all: row.manual ? normalize(row.text) : "",
      looseKeys: keys.map(fold),
      looseFalam: falam.map(fold)
    };
  });

  const catalog = [...new Set(data.map(row => groups.get(row) || row))];
  function paginate(items, page, suggestions = []) {
    const size = 12;
    const pages = Math.max(1, Math.ceil(items.length / size));
    const current = Math.min(pages, Math.max(1, parseInt(page, 10) || 1));
    return {
      suggestions, total: items.length, page: current, pages,
      items: items.slice((current - 1) * size, current * size)
    };
  }

  return (input, mode = "all", page = 1, letter = "") => {
    const q = normalize(input).slice(0, 150);
    if (!q) {
      const cards = /^[A-Z]$/.test(letter) ? catalog.filter(r => r.letter === letter) : catalog;
      return paginate(cards, page);
    }
    const loose = fold(q);
    let found = [];

    for (const {
      row,
      keys,
      falam,
      all,
      looseKeys,
      looseFalam
    } of index) {

      let rank = Infinity;

      if (q && mode !== "fa") {
        if (keys.includes(q)) {
          rank = 0;
        } else if (keys.some((x) => x.startsWith(q))) {
          rank = 2;
        } else if (keys.some((x) => x.includes(q))) {
          rank = 5;
        } else if (
          loose &&
          looseKeys.some((x) => x.includes(loose))
        ) {
          rank = 7;
        }
      }

      if (q && mode !== "en") {
        for (const s of falam) {
          if (s === q || s.replace(/[.,;!?]$/, "") === q) {
            rank = Math.min(rank, 1);
          } else if (s.startsWith(q)) {
            rank = Math.min(rank, 3);
          } else if (s.includes(q)) {
            rank = Math.min(rank, 4);
          }
        }
      }

      if (
        rank > 6 &&
        mode !== "en" &&
        loose &&
        looseFalam.some((x) => x.includes(loose))
      ) {
        rank = 6;
      }

      if (
        row.manual && mode !== "en" &&
        all.includes(q)
      ) {
        rank = Math.min(rank, 6);
      }

      if (Number.isFinite(rank)) {
        found.push({ row, rank });
      }
    }

    found.sort((a, b) => a.rank - b.rank);

    // Rank each record independently, then paginate unique PDF entries.
    const suggestions = [];
    if (mode !== "fa") {
      for (const {row} of found) {
        if (plain(row.english).startsWith(q)) suggestions.push(row.english);
        if (suggestions.length === 12) break;
      }
    }
    if (q) {
      const exact = found.filter(({row}) =>
        mode !== "fa" && [normalize(row.english), plain(row.english)].includes(q));
      if (exact.length) {
        found = exact;
      } else {
        const best = found[0]?.rank;
        const prefixes = mode === "fa" ? [] :
          found.filter(({row}) => plain(row.english).startsWith(q));
        if (best <= 1) {
          found = found.filter(hit => hit.rank <= 1);
        } else if (prefixes.length) {
          found = prefixes;
        } else {
          found = found.filter(hit => hit.rank <= (best <= 3 ? 3 : 7));
        }
      }
    }
    found = [...new Set(found.map(({row}) => groups.get(row) || row))];
    return paginate(found, page, suggestions);

  };
}

let searchPromise = null;

async function getSearch() {
  if (!searchPromise) {
    searchPromise = (async () => {
      const collection = mongoose.connection
        .useDb("dictionary")
        .collection("entries");

      // Load entries without MongoDB sorting.
      const data = await collection.find({}).toArray();

      // Sort entries in Node.js instead.
      data.sort(
        (a, b) =>
          a.letter.localeCompare(b.letter) ||
          a.entryId - b.entryId ||
          String(a._id).localeCompare(String(b._id))
      );

      console.log(`Search index loaded: ${data.length} entries`);

      return makeSearch(data);
    })().catch((error) => {
      searchPromise = null;
      throw error;
    });
  }

  return searchPromise;
}

async function searchDictionary(req, res) {
  try {
    const q = String(req.query.q || "").trim().slice(0, 150);
    const letter = String(req.query.letter || "").toUpperCase();
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);

    const mode = ["all", "en", "fa"].includes(req.query.mode)
      ? req.query.mode
      : "all";

    const search = await getSearch();

    res.json(search(q, mode, page, letter));
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Search unavailable" });
  }
}

module.exports = { searchDictionary, makeSearch };