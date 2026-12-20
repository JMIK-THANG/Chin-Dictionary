// Rebuild from private PDF line coordinates. Only numeric group boundaries ship.
const fs = require('node:fs')
const path = require('node:path')
const load = name => require(path.join(__dirname,'output',name+'.json'))
const clean = text => text.normalize('NFC').replace(/\s/g,'')
const groups = {}
for(const letter of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'){
  const rows = load(letter+'_library_'+(letter==='A'?'v11':letter==='B'?'v1':'v2'))
  const lines = letter==='A'
    ? load('A_positions').flatMap(p=>p.lines.map(l=>({
        page:p.page,x:Math.round(l.bbox[0]),text:l.spans.map(s=>s.text).join(''),
        styles:/Root|Bold/.test(l.spans.find(s=>s.text.trim())?.font)?'b':''
      })))
    : load(letter+'_positions_v1')
  const pages = new Map()
  for(const line of lines){
    if(!pages.has(line.page))pages.set(line.page,[])
    pages.get(line.page).push({...line,key:clean(line.text)})
  }
  groups[letter]=[]
  let parent
  for(const row of rows){
    const key=clean(row.text)
    const matches=pages.get(row.page)?.filter(l=>l.key.length>=3 &&
      (key.startsWith(l.key)||l.key.startsWith(key)))
    const candidates=matches?.length?matches:pages.get(row.page)?.filter(l=>
      l.key.startsWith(key.slice(0,14)) && l.styles.startsWith('b'))
    const line=candidates?.length===1?candidates[0]:null
    const inline=!line && pages.get(row.page)?.some((l,i,page)=>{
      const start=l.text.lastIndexOf(row.english+' ')
      return start>0 && l.styles[start]==='b' && l.styles[start-1]!=='b' &&
        clean(l.text.slice(start)+(page[i+1]?.text||'')).startsWith(key.slice(0,22))
    })
    const id=row._id
    const marked=/^[▷□]/.test(row.text)
    const child=inline || marked || (line && [121,313].includes(line.x) && line.styles.startsWith('b'))
    if(child && parent && parent[1]+1===id && !/\d+$/.test(row.english)){
      if(parent[0]===parent[1])groups[letter].push(parent)
      parent[1]=id
    }else{
      parent=(!child && ([112,304].includes(line?.x) || /\d+$/.test(row.english)))?[id,id]:null
    }
  }
}
fs.writeFileSync(path.join(__dirname,'../dictionary-backend/groups.json'),JSON.stringify(groups).replace(/],/g,'],\n')+'\n')
