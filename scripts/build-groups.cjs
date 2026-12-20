// Run scripts/audit-layout.py first. Only numeric boundaries are published.
const fs=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')
const load=name=>require(path.join(__dirname,'output',name+'.json'))
const groups={}
const squares={}
for(const letter of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'){
  const rows=load(letter+'_library_'+(letter==='A'?'v11':letter==='B'?'v1':'v2'))
  const positions=load(letter+'_layout_check')
  assert.equal(rows.length,positions.length)
  const markers=new Map()
  if(letter!=='A'){
    for(const line of load(letter+'_positions_v1')){
      if(!/^[□▷]$/.test(line.text.trim()))continue
      if(!markers.has(line.page))markers.set(line.page,[])
      markers.get(line.page).push(line)
    }
  }
  groups[letter]=[]
  squares[letter]=[]
  let main, parent, compounds=false
  for(const [i,row] of rows.entries()){
    const [id,page,,x,y,offset]=positions[i]
    assert.equal(id,row._id)
    assert.equal(id,i+1)
    // A marker can start at the outer margin. Inline headings are indented
    // logically even if the containing line begins at a main heading.
    const triangle=row.text.startsWith('▷')
    // Some detached glyphs sort behind their heading in the raw text stream.
    const detached=row.text.includes('□') && markers.get(page)?.some(m=>
      m.text.trim()==='□' && Math.abs(m.y-y)<=3 && m.x<x && x-m.x<=50)
    const square=row.text.startsWith('□') || detached
    const margin=offset===0 && (x===112 || x===304)
    const numbered=/\d+$/.test(row.english)
    // Page 1280 starts seventeen inside the seven compound list.
    // Page 160 prints bullet-proof after bullet-headed as a distinct compound.
    if(margin && !triangle || numbered || letter==='S' && id===1341)compounds=false
    // Keep the main PDF heading across the whole square-marked list.
    if(square){
      assert(main && main<id,letter+id+' lacks a compound parent')
      squares[letter].push([main,id])
      compounds=true
    }else if(!compounds && (numbered || (margin && !triangle) || !main)){
      main=id
    }
    if(letter==='S' && id===1341)main=id
    const child=!numbered && !square && (triangle || !margin) &&
      (!compounds || parent && rows[parent[0]-1].english===row.english)
    if(child)assert(parent,letter+id+' lacks a parent')
    if(child && parent){
      if(parent[0]===parent[1])groups[letter].push(parent)
      parent[1]=id
    }else{
      parent=[id,id]
    }
  }
}
fs.writeFileSync(path.join(__dirname,'../dictionary-backend/groups.json'),JSON.stringify(groups).replace(/],/g,'],\n')+'\n')
fs.writeFileSync(path.join(__dirname,'../dictionary-backend/compounds.json'),JSON.stringify(squares).replace(/],/g,'],\n')+'\n')
