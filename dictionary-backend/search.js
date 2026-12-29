const { vocabulary, variants, closest } = require('../mobile/spelling');
const mongoose = require("mongoose");

// Canonical lookup only. Keep the printed form and affix hyphens intact.
const normalize = (text) =>
  String(text ?? "")
    .normalize("NFD")
    .toLowerCase()
    .replace(/\p{M}/gu, "")
    .replace(/['‘’ʼ＇]/gu, "")
    .replace(/[\u00ad\u200b]/gu, "")
    .replace(/[‐‑‒–—−]/gu, "-")
    .replace(/\s+/gu, "")
    .replace(/(?<=[\p{L}\p{N}])-(?=[\p{L}\p{N}])/gu, "");

// Use the actual spelling to disambiguate "cant" and "can't", etc.
const spelling = text => String(text ?? "").normalize("NFC").toLowerCase()
  .replace(/[‘’ʼ＇]/gu, "'").replace(/[‐‑‒–—−]/gu, "-").trim().replace(/\s+/gu, " ");
// User-supplied query variant only. It is not a printed translation.
const falamAliases = new Map([["songtingtang", "tingtang"]]);

// Additional Falam lookups keep existing matches and the original printed wording.
const preferredHeads = new Map([["tokham", "chair"], ["tohkham", "chair"]]);

const plain = (head) => normalize(head).replace(/\d+$/, "");

// The PDF ranges use the original per-letter record numbers, not Mongo ObjectIds.
const {projectRow} = require("./source-sections");
const squares = require("./compounds.json");
const ranges = require("./groups.json");
function families(data) {
  const byId = new Map(data.map(r => [r.letter + ":" + (r.entryId ?? r._id), r]));
  const groups = new Map();
  for (const [letter, spans] of Object.entries(ranges)) {
    for (const [first, last] of spans) {
      const members = [];
      for (let id = first; id <= last; id++) {
        const key = letter + ":" + id;
        members.push(byId.get(key));
        if (byId.has(key + ":1")) members.push(byId.get(key + ":1"));
      }
      if (members.some(r => !r)) continue;
      // The generator has already separated square-marked compounds.
      const [parent, ...related] = members;
      const card = { ...parent, related };
      for (const row of members) groups.set(row, card);
    }
  }
  // Direct compound lookups keep their own card. Only the parent gets the
  // additional sections, and browsing visits each source record once.
  const compounds = new Map();
  const nested = new Set();
  for (const [letter, links] of Object.entries(squares)) {
    for (const [main, child] of links) {
      const root = byId.get(letter + ":" + main);
      const row = byId.get(letter + ":" + child);
      if (!root || !row) continue;
      const parent = groups.get(root) || root;
      const card = groups.get(row) || row;
      if (parent === card) continue;
      if (!compounds.has(parent)) compounds.set(parent, []);
      compounds.get(parent).push(card);
      nested.add(card);
    }
  }
  return {groups, compounds, nested};
}

function buildIndex(data) {
  // The verified italic example on p. 1419 continues past the extracted comma.
  data = data.flatMap(projectRow).map(row => {
    const d = row.definition?.[0];
    if (row.letter !== "S" || row.page !== 1419 || row.english !== "structural" ||
        d?.examples?.length !== 1 || !d.examples[0].english) return row;
    const full = d.sourceText?.split(": ").at(-1);
    if (!full?.startsWith(d.examples[0].english + ", eg ")) return row;
    const example = { ...d.examples[0], english: full };
    return { ...row, definition: [{ ...d, examples: [example] }, ...row.definition.slice(1)] };
  });
  const {groups, compounds, nested} = families(data);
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
      // A trailing parenthesis qualifies the translation, e.g. ṭingṭang (phaidar).
      // Preserve the complete meaning for searches including the parenthesis.
      qualified: falam.flatMap(s => {
        const base = s.replace(/(?:\([^()]*\))+[.,;!?]?$/u, "");
        // Match the final translation in lists like "ihnak, ihkhun (ihphah thawn)".
        // Remove the note before splitting so its examples aren't translations.
        const last = Math.max(base.lastIndexOf(","), base.lastIndexOf(";"));
        return base !== s && last >= 0 && last < base.length - 1
          ? [base, base.slice(last + 1)] : [base];
      }),
      meanings: (row.definition || []).flatMap(d => (d.falamMeaning || "")
        .split(/[,;]+/).map(part => normalize(part).replace(/[.!?]+$/, "")).filter(Boolean)),
      all: row.manual ? normalize(row.text) : ""
    };
  });

  // Keep every original spelling in a bucket, including numbered homonyms.
  const heads = new Map();
  for (const row of data) {
    for (const key of new Set([normalize(row.english), plain(row.english)])) {
      if (!heads.has(key)) heads.set(key, []);
      heads.get(key).push(row);
    }
  }
  return { data, index, groups, compounds, nested, heads };
}

function makeSearch(rows) {
  const { data, index, groups, compounds, nested, heads } = buildIndex(rows);
  let spellings;
  function corrections(q, mode) {
    const scores = variants(q);
    if (!scores.size) return [];
    if (!spellings) {
      spellings = new Map();
      for (const item of vocabulary(index, normalize)) {
        spellings.set(item.language + ':' + item.key, item);
      }
    }
    const matches = [];
    for (const key of scores.keys()) {
      for (const lang of mode === 'all' ? ['en','fa'] : [mode]) {
        const item = spellings.get(lang + ':' + key);
        if (item) matches.push(item);
      }
    }
    return closest(scores, matches);
  }
  // Locate the prefix in sorted lookup keys without scanning definitions.
  const sortedHeads = [...heads.keys()].sort();
  function complete(q, preferred = []) {
    const words = new Set(preferred.map(row => row.english));
    if (!q) return [];
    let lo = 0, hi = sortedHeads.length;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      if (sortedHeads[mid] < q) lo = mid + 1;
      else hi = mid;
    }
    for (let i = lo; i < sortedHeads.length && words.size < 12; i++) {
      const key = sortedHeads[i];
      if (!key.startsWith(q)) break;
      for (const row of heads.get(key)) words.add(row.english);
    }
    return [...words];
  }

  const catalog = [...new Set(data.map(row => groups.get(row) || row))].filter(card => !nested.has(card));
  function paginate(items, page, suggestions = []) {
    const size = 12;
    const pages = Math.max(1, Math.ceil(items.length / size));
    const current = Math.min(pages, Math.max(1, parseInt(page, 10) || 1));
    return {
      suggestions, total: items.length, page: current, pages,
      items: items.slice((current - 1) * size, current * size).map(card =>
        compounds.has(card) ? {...card, compounds: compounds.get(card)} : card
      )
    };
  }

  const search = (input, mode = "all", page = 1, letter = "") => {
    const typedKey = normalize(input).slice(0, 150);
    const q = mode === "en" ? typedKey : (falamAliases.get(typedKey) ?? typedKey);
    if (!q && String(input ?? "").trim()) return paginate([], 1);
    if (!q) {
      const cards = /^[A-Z]$/.test(letter) ? catalog.filter(r => r.letter === letter) : catalog;
      return paginate(cards, page);
    }
    const matches = mode === "fa" ? null : heads.get(q);
    if (matches?.length) {
      const typed = spelling(input);
      const exact = matches.filter(row => {
        const word = spelling(row.english);
        return typed === word || typed === word.replace(/\d+$/, "");
      });
      const chosen = exact.length ? exact : matches;
      const suggestions = complete(q, chosen);
      return paginate([...new Set(chosen.map(row => groups.get(row) || row))], page, [...suggestions]);
    }
    let found = [];

    for (const {
      row,
      keys,
      falam,
      qualified,
      meanings,
      all
    } of index) {

      let rank = Infinity;

      if (q && mode !== "fa") {
        if (keys.includes(q)) {
          rank = 0;
        } else if (keys.some((x) => x.startsWith(q))) {
          rank = 2;
        } else if (keys.some((x) => x.includes(q))) {
          rank = 5;
        }
      }

      if (q && mode !== "en") {
        // A standalone translation outranks an item in a list of meanings.
        if (qualified.includes(q)) rank = Math.min(rank, 1);
        if (meanings.includes(q)) rank = Math.min(rank, 1.5);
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
    const best = found[0]?.rank;
    const prefixes = mode === "fa" ? [] :
      found.filter(({row}) => plain(row.english).startsWith(q));
    if (best < 2) {
      found = found.filter(hit => hit.rank <= Math.max(1, best));
    } else if (prefixes.length) {
      found = prefixes;
    } else {
      found = found.filter(hit => hit.rank <= (best <= 3 ? 3 : 7));
    }
    const preferred = mode === "en" ? null : preferredHeads.get(q);
    if (preferred) {
      for (const row of heads.get(preferred) || []) found.unshift({row});
    }
    found = [...new Set(found.map(({row}) => groups.get(row) || row))];
    const result = paginate(found, page, suggestions);
    if (!preferred && (!found.length || (page === 1 && best >= 3 && q.length >= 5))) {
      result.corrections = corrections(q, mode);
    }
    return result;

  };
  search.suggest = input => complete(normalize(input).slice(0, 150));
  return search;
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

    if (req.query.suggest === "1") {
      return res.json({suggestions: search.suggest(q)});
    }
    res.json(search(q, mode, page, letter));
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Search unavailable" });
  }
}

module.exports = { getSearch, searchDictionary, makeSearch, normalize, buildIndex };