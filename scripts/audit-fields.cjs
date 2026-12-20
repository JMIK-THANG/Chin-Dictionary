const fs=require('node:fs')
const assert=require('node:assert/strict')
const read=name=>require('./output/'+name+'.json')
const rows=read('AZ_pdf_checked_v2')
const ranges=require('../dictionary-backend/groups.json')
const clean=t=>String(t).normalize('NFC').replace(/[\s\u00ad]/g,'').replace(/[\uf075\uf084\uf09f\uf062\uf06e]/g,c=>({'\uf075':'▶','\uf084':'▸','\uf09f':'•','\uf062':'♭','\uf06e':'♮'})[c])
const {projectRow}=require('../dictionary-backend/source-sections')
const stats={},review=[],pages=new Set()
function count(k){stats[k]=(stats[k]||0)+1}
for(const L of Object.keys(ranges)){
 const source=read(L+'_library_'+(L==='A'?'v11':L==='B'?'v1':'v2'))
 const coords=read(L+'_layout_check')
 const markers=L==='A'?[]:read(L+'_positions_v1').filter(m=>/^[▷□]$/.test(m.text.trim()))
 const chapter=rows.filter(r=>r.letter===L)
 assert.equal(chapter.length,source.length)
 const parents=new Map()
 for(const [a,b] of ranges[L]){
   for(let i=a+1;i<=b;i++){
     assert(!parents.has(i))
     parents.set(i,a)
   }
 }
 for(const [i,r] of chapter.entries()){
   const [id,p,end,x,y,offset]=coords[i]
   const key=L+id
   function flag(reason){count(reason);review.push({key,page:p,reason})}
   assert.equal(id,r._id)
   assert.equal(clean(source[i].text),clean(r.text),key)
   assert.deepEqual([r.page,r.endPage],[p,end],key)
   for(let page=p;page<=end;page++)pages.add(page)
   count('records')
   if(r.text.startsWith('▷')){
     count('triangles')
     if(!parents.has(id)){
       assert.equal(key,'B2360')
       count('independent compound')
     }
   }
   if(parents.has(id)){
     count('children')
     assert(!r.text.startsWith('□') && !/\d+$/.test(r.english),key)
     if(!offset && [112,304].includes(x) && !r.text.startsWith('▷'))flag('root conflict')
   }
   if(/[▷□]/.test(r.text.slice(1))){
     const detached=markers.find(m=>m.page===p && m.x<x && x-m.x<=50 &&
       Math.abs(y-m.y)<=3 && r.text.slice(1).includes(m.text.trim()))
     if(detached){
       count('detached markers')
       if(detached.text.trim()==='□')assert(!parents.has(id),key)
       else if(!parents.has(id))flag('detached triangle without parent')
     }else if(r.text.endsWith('▷') && parents.get(id+1)===id)count('trailing triangles')
     else flag('embedded marker')
   }
   const parts=projectRow(r)
   assert.equal(clean(parts.map(s=>s.text).join('')),clean(r.text))
   for(const part of parts){
   const text=clean(part.text)
   const check=(value,k,within=text)=>{
     if(!value)return
     count(k)
     if(!within.includes(clean(value)))flag('check '+k)
   }
   check(part.grammar,'grammar')
   for(const d of part.definition){
     count('definitions')
     check(d.sourceText,'definition blocks')
     for(const field of ['falamMeaning','englishMeaning','usageText','phraseContext','referenceText','headword'])check(d[field],field)
     if(d.usage && !text.includes(clean(d.usage)) && text.includes(clean(d.usage.replaceAll(':','ː'))))count('IPA length normalization')
     else check(d.usage,'usage')
     if(d.sense)for(const token of d.sense.split(/\s+/))check(token,'sense tokens')
     for(const e of d.examples||[])check(e.english||e,'examples',clean(d.sourceText||part.text))
   }
   for(const b of r.pdfBlocks||[]){
     check(b.sourceText,'pdf blocks')
     for(const [j,e] of b.examples.entries()){
       count('example spans')
       if(b.sourceText.slice(...b.spans[j])!==e)flag('example span mismatch')
     }
   }
   for(const e of part.entryExamples)check(e.english||e,'entry examples')
   for(const phrase of r.phrases)check(phrase.text,'phrases')
   for(const ref of r.references)check(ref,'references')
   }
 }
}
assert.equal(pages.size,1672)
console.log(stats)
fs.writeFileSync(__dirname+'/output/layout_review.json',JSON.stringify({stats,review},null,2))
