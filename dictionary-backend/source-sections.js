// Printed inline headings verified against the original page images.
// These are lookup aliases only. Do not infer new meanings or synonyms.
const embedded = {
  "A62": [
    "-ability",
    "-ibility",
    "-ably",
    "-ibly"
  ],
  "A774": [
    "-ally"
  ],
  "A933": [
    "alternately"
  ],
  "A1059": [
    "amputation"
  ],
  "A1125": [
    "anecdotal"
  ],
  "A1317": [
    "anti-Semitic",
    "anti-Semitism"
  ],
  "A1450": [
    "appositely",
    "appositeness"
  ],
  "A1576": [
    "arduously"
  ],
  "A1693": [
    "articulated vehicle",
    "articulated lorry"
  ],
  "B634": [
    "-bedded"
  ],
  "B705": [
    "-behaved"
  ],
  "I1205": [
    "inoffensively"
  ],
  "M328": [
    "-mania",
    "-maniac"
  ],
  "P1335": [
    "phone book",
    "phone booth",
    "phone box",
    "phone-in"
  ],
  "P2293": [
    "pope’s nose"
  ],
  "P2715": [
    "preferentially"
  ],
  "R976": [
    "relieved"
  ],
  "R2045": [
    "roughcast"
  ],
  "S52": [
    "sadden"
  ],
  "S596": [
    "-scopic(al)",
    "-scopy"
  ],
  "S1002": [
    "seizure"
  ],
  "S2661": [
    "snatch at sth"
  ],
  "S4016": [
    "steerage-way"
  ],
  "S4237": [
    "stoppage"
  ],
  "U247": [
    "the underprivileged"
  ]
};

// Read-only corrections for verified extraction boundaries. Never alter Mongo documents.
function projectRow(original) {
  const key = original.letter + (original.entryId ?? original._id);
  const aliases = embedded[key]?.filter(word => original.text.includes(word));
  let row = aliases?.length ? {...original, variants:[...new Set([...(original.variants || []),...aliases])]} : original;
  const definitions = row.definition || [];
  if (definitions.some(d => d.usage?.includes(":"))) {
    row = {...row, definition: definitions.map(d => {
      if (!d.usage?.includes(":")) return d;
      const usage = d.usage.replaceAll(":", "ː");
      return row.text.includes(usage) ? {...d, usage} : d;
    })};
  }
  if (row.letter !== "A" || row.page !== 25 || row.english !== "the aged" ||
      definitions.length !== 9) return [row];

  // p. 25: two indented nouns and one new margin-aligned suffix.
  const second = row.text.indexOf(" ageing (also aging)");
  const third = row.text.indexOf(" -age suff ");
  if (second < 0 || third <= second) return [row];
  const parts = [row.text.slice(0,second), row.text.slice(second+1,third), row.text.slice(third+1)];
  const id = row.entryId ?? row._id;
  const sections = parts.map((text,i) => {
    const english = ["the aged","ageing","-age"][i];
    const defs = row.definition.filter(d => d.headword === english);
    const definition = defs.map((d,j) => {
      const start = text.indexOf(d.falamMeaning);
      const next = defs[j+1];
      const end = next ? text.indexOf(" "+next.sense+" "+next.falamMeaning,start) : text.length;
      if (start < 0 || end < start) return d;
      const sourceText = text.slice(start,end);
      const examples = sourceText.split(": ")[1]?.split(" ○ ").map(english => ({english}));
      return {...d,sourceText,...(examples ? {examples} : {})};
    });
    return {...row,english,text,definition,entryExamples:[],
      ...(i ? {entryId:id+":"+i, sourceEntryId:id} : {})};
  });
  if (sections.map(r=>r.definition.length).join() !== "1,2,6") return [row];
  return sections;
}

module.exports = {projectRow};
