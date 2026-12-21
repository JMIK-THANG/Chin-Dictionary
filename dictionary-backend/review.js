const fs=require('node:fs')
const path=require('node:path')
const {execFile}=require('node:child_process')
const express=require('express')
module.exports=function review(app,data,libraries,makeSearch,search){
  const scripts=path.join(__dirname,'../scripts')
  const file=path.join(scripts,'output/visual-review.json')
  const keys=data.map(d=>d.letter+d._id)
  const positions=new Map(keys.map((k,i)=>[k,i]))
  const state=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):{}
  const rows=data.slice()
  function apply(i){
    const edit=state[keys[i]]?.edit
    rows[i]=edit?{...data[i],...edit,definition:[],entryExamples:[],references:[],phrases:[],pdfBlocks:null,phonetic:null,variants:[],manual:true}:data[i]
  }
  rows.forEach((_,i)=>apply(i))
  app.get('/api/search',(req,res)=>{
    search??=makeSearch(rows)
    if(req.query.suggest==="1")return res.json({suggestions:search.suggest(req.query.q)})
    res.json(search(req.query.q,req.query.mode,req.query.page,req.query.letter))
  })
  const cache=new Map()
  app.get('/api/page/:number',(req,res)=>{
    const page=Number(req.params.number)
    const lib=libraries.find(x=>page>=x.start&&page<=x.end)
    if(!lib||!Number.isInteger(page))return res.sendStatus(404)
    res.type('png')
    if(cache.has(page))return res.send(cache.get(page))
    const python=path.join(process.env.LOCALAPPDATA,'Python/pythoncore-3.15-64/python.exe')
    execFile(fs.existsSync(python)?python:'python',['-B',path.join(scripts,'render_review.py'),lib.letter,String(page-lib.start)],{encoding:'buffer',windowsHide:true,maxBuffer:12000000,timeout:20000},(err,buf)=>{
      if(err)return res.sendStatus(500)
      if(cache.size>=6)cache.delete(cache.keys().next().value)
      cache.set(page,buf)
      res.send(buf)
    })
  })
  app.get('/api/review',(req,res)=>{
    const {key,filter,dir,letter}=req.query
    let i=positions.get(key)??0
    const step=dir==='prev'?-1:1
    if(dir)i+=step
    if(letter)i=rows.findIndex(d=>d.letter===letter)
    const counts={correct:0,edited:0,later:0,pending:0}
    for(const k of keys)counts[state[k]?.status||'pending']++
    for(let n=0;n<keys.length;n++,i+=step){
      i=(i+keys.length)%keys.length
      const k=keys[i],record=state[k]||{status:'pending'}
      if(filter==='flagged'){
        if(!rows[i].reviewReason || ['edited','correct'].includes(record.status))continue
      }else if(filter==='adjusted'){
        if(!rows[i].adjusted)continue
      }else if(filter && filter!=='all' && record.status!==filter)continue
      return res.json({key:k,index:i+1,total:keys.length,counts,record,row:rows[i],original:data[i].text})
    }
    res.json({counts,total:keys.length})
  })
  app.post('/api/review',express.json({limit:'192kb'}),(req,res)=>{
    if(req.headers.origin!=='http://'+req.headers.host||!req.is('application/json'))return res.sendStatus(403)
    const {key,status,note='',edit,revision=0}=req.body||{}
    const i=positions.get(key)
    if(i===undefined||!['correct','edited','later','pending','restore'].includes(status)||typeof note!=='string'||note.length>2000)return res.sendStatus(400)
    const prev=state[key]||{}
    if((prev.revision||0)!==revision)return res.sendStatus(409)
    let patch=prev.edit
    if(status==='edited'){
      if(typeof edit?.english!=='string'||typeof edit?.text!=='string'||!edit.english.trim()||!edit.text.trim())return res.sendStatus(400)
      patch={english:edit.english.trim(),text:edit.text.trim()}
    }
    if(status==='restore')patch=undefined
    const record={status:status==='restore'?'pending':status==='correct'&&patch?'edited':status,note,edit:patch,revision:revision+1,date:new Date().toISOString()}
    const next={...state,[key]:record}
    fs.writeFileSync(file+'.tmp',JSON.stringify(next))
    fs.renameSync(file+'.tmp',file)
    state[key]=record
    if(prev.edit!==patch){apply(i);search=null}
    res.json(record)
  })
}
