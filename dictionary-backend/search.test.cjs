const assert=require('node:assert/strict')
const {makeSearch}=require('./search')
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
assert.ok(search('rice').suggestions.includes('rice-paper'))
assert.deepEqual(search('seal').items.map(r=>r.english),['seal1','seal2'])
assert.equal(search('structuralism').items[0].english,'structuralism')
assert.equal(search('car').total,1)
assert.equal(search('banhla').items[0].english,'banana')
assert.ok(search('mawṭawka').items.some(r=>r.english==='car'))
assert.ok(search('ca').suggestions.every(word=>/^ca/i.test(word)))
assert.ok(search('ca').suggestions.length>0)
assert.equal(search('tawlrel kaikhawm').items[0].english,'structure')
const ids=new Set()
let count=0
const browse=search('')
for(let page=1;page<=browse.pages;page++){
  for(const item of search('','all',page).items){
    for(const row of [item,...(item.related||[])]){ count++; ids.add(row.letter+row._id) }
  }
}
assert.equal(count,data.length)
assert.equal(ids.size,data.length)
console.log('Verified',ids.size,'records in',browse.total,'cards')
