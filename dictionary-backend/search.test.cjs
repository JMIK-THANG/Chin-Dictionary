const assert=require('node:assert/strict')
const {makeSearch,normalize}=require('./search')
const data=require('../scripts/output/AZ_pdf_checked_v2.json')
const search=makeSearch(data)
for(const word of ['structure','structural','structurally']){
  const result=search(word)
  assert.equal(result.total,1)
  const entry=result.items[0]
  assert.equal(entry.english,'structure')
  assert.deepEqual(entry.related.map(r=>[r.english,r.grammar]),[
    ['structure','v'],['structural','adj'],['structurally','adv']
  ])
  assert.ok(entry.related[1].definition[0].examples[0].english.endsWith('rooms bigger.'))
}
for(const word of ['rice','rice-paper']){
  const result=search(word)
  assert.equal(result.total,1)
  assert.equal(result.items[0].english,word)
  assert.equal(result.items[0].related?.length || 0,0)
}
for(const [word,compound] of [['rice','rice-paper'],['ribbon','ribbon development']]){
  const result=search(word)
  assert.equal(result.total,1)
  const section=result.items[0].compounds.find(r=>r.english===compound)
  assert.deepEqual(section,search(compound).items[0])
  assert.equal(section.english,compound)
}
const seals=search('seal').items
assert.ok(seals[0].compounds.some(r=>r.english==='sealskin'))
assert.ok(!seals[1].compounds.some(r=>r.english==='sealskin'))
assert.ok(search('rice').suggestions.includes('rice-paper'))
assert.deepEqual(search('seal').items.map(r=>r.english),['seal1','seal2'])
assert.equal(search('structuralism').items[0].english,'structuralism')
assert.equal(search('car').total,1)
assert.equal(search('banhla').items[0].english,'banana')
assert.ok(search('mawṭawka').items.some(r=>r.english==='car'))
assert.ok(search('ca').suggestions.every(word=>/^ca/i.test(word)))
assert.ok(search('ca').suggestions.length>0)
assert.equal(search('tawlrel kaikhawm').items[0].english,'structure')
const age=search("ageing").items[0]
assert.equal(age.english,'age2')
assert.ok(age.related.some(r=>r.english==='ageing' && r.definition.length===2))
const suffix=search('-age').items[0]
assert.equal(suffix.english,'-age')
assert.equal(suffix.definition.length,6)
assert.equal(suffix.definition[5].examples[1].english,'dosage.')
assert.equal(search('abatement').items[0].english,'abate')
assert.equal(search('seventeen').items[0].related[0].english,'seventeen')
assert.equal(search('bullet-proof').items[0].english,'bullet-proof')
assert.ok(search('alumna').items[0].definition[0].usage.includes('ː'))
for(const word of ['amputation','seizure','preferentially','stoppage']){
  assert.ok(search(word).items.some(card=>[card,...(card.related||[])].some(r=>
    r.english===word || r.variants?.includes(word))))
}
// Typed variants must retain the PDF spelling and the same ranked results.
for(const [word, variants, expected] of [
  ['tidai',['TI DAI','TiDai','  ti   dai  '],'water1'],
  ['ṭha',['tha','ṬHA','T\u0323ha'],'good1'],
  ['mawṭawka',['mawtawka','MAW TAW KA'],'car'],
  ['rice-paper',['ricepaper','RICE PAPER','rice‑paper','rice–paper'],'rice-paper'],
  ['ribbon development',['ribbondevelopment'],'ribbon development'],
  ['ice-cream',['Ice Cream','ICECREAM'],'ice-cream']
]){
  const original=search(word)
  assert.ok(original.items.some(row=>row.english===expected),word)
  for(const query of variants)assert.deepEqual(search(query),original,query)
}
assert.equal(search('ti dai','fa').items[0].english,'water1')
assert.equal(search('ricepaper','en').items[0].english,'rice-paper')
assert.ok(search('ricep').suggestions.includes('rice-paper'))
assert.equal(search('-age').items[0].english,'-age')
for(const [query,printed] of [
  ['quarterfinal','quarter-final'], ['quarter final','quarter-final'],
  ['dont','don’t'], ["don't",'don’t'], ['adamsapple','Adam’s apple'],
  ['ADAMS APPLE','Adam’s apple'], ['aide memoire','aide-mémoire']
]){
  assert.deepEqual(search(query),search(printed),query)
}
for(const [word,contraction] of [['cant','can’t'],['well','we’ll'],['its','it’s'],['shell','she’ll']]){
  const direct=search(word)
  assert.ok(direct.suggestions.includes(contraction))
  assert.ok(!direct.items.some(r=>r.english===contraction))
  assert.ok(search(contraction).items.some(r=>r.english===contraction))
}
assert.equal(search("'").total,0)
// Exercise the actual lookup for common Falam splits in both search modes.
for(const mode of ['all','fa']){
  const joined=search('vainim',mode)
  assert.ok(joined.items.some(row=>row.english==='maize'))
  for(const variant of ['vai nim','VAI NIM','va inim','vai  n im']){
    assert.deepEqual(search(variant,mode),joined)
  }
}
// Search normalizes both the query and indexed meaning before ranking.
const tokens=new Set()
let splits=0,phrases=0
for(const row of data){
  const fields=[...row.definition,...(row.pdfBlocks||[])]
  for(const {falamMeaning:value} of fields){
    if(!value)continue
    if(/\s/u.test(value)){
      assert.equal(normalize(value),normalize(value.replace(/\s+/gu,'')))
      phrases++
    }
    for(const token of value.normalize('NFC').toLowerCase().match(/[\p{L}\p{M}]+/gu)||[]){
      if(token.length>1)tokens.add(token)
    }
  }
}
for(const token of tokens){
  const key=normalize(token)
  const letters=Array.from(token)
  for(let i=1;i<letters.length;i++){
    const spaced=letters.slice(0,i).join('')+' '+letters.slice(i).join('')
    assert.equal(normalize(spaced),key,spaced)
    splits++
  }
}
console.log({tokens:tokens.size,splits,phrases})
for (const mode of ['all','fa']) {
  for (const term of ['tokham','to kham','TO-KHAM','tohkham','toh kham','tohkham sang']) {
    const chair=search(term,mode).items[0]
    assert.equal(chair?.english,'chair',term)
    assert.equal(chair.definition[0].falamMeaning,'kalaṭheng, tohkham sang (kutkaih nei khal a um)')
  }
  assert.ok(search('tokham',mode).items.some(r=>r.english==='seat1'))
  for (const term of ['ihkhun','ih khun','IH KHUN','ih-khun']) {
    const bed=search(term,mode).items[0]
    assert.equal(bed?.english,'bed1',term)
    assert.equal(bed.definition[0].falamMeaning,'ihnak, ihkhun (ihphah thawn)')
  }
  for (const term of ['ṭingṭang','tingtang','TING TANG','song tingtang','Song Ṭing Ṭang']) {
    const match=search(term,mode).items[0]
    assert.equal(match?.english,'guitar',term)
    assert.equal(match.definition[0].falamMeaning,'ṭingṭang (phaidar)')
  }
}
assert.ok(!search('tokham','en').items.some(r=>r.english==='chair'))
assert.equal(search('song').items[0].english,'song')
assert.equal(search('finger-board').items[0].english,'finger-board')
assert.ok(search('phaidar').items.some(r=>r.english==='guitar'))
assert.deepEqual(search.suggest('guit'),['guitar','guitarist'])
assert.deepEqual(search.suggest('GUITAR'),['guitar','guitarist'])
assert.ok(search.suggest('ricep').includes('rice-paper'))
assert.deepEqual(search.suggest(''),[])
const ids=new Set()
let count=0
const browse=search('')
for(let page=1;page<=browse.pages;page++){
  for(const item of search('','all',page).items){
    for(const row of [item,...(item.compounds||[])].flatMap(r=>[r,...(r.related||[])])){ if(!row.sourceEntryId) count++; ids.add(row.letter+row._id) }
  }
}
assert.equal(count,data.length)
assert.equal(ids.size,data.length)
console.log('Verified',ids.size,'records in',browse.total,'cards')
