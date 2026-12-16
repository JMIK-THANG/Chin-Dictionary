const normalize = text => String(text ?? '').normalize('NFC').toLowerCase()
  .replace(/[‘’]/g,"'").replace(/[‐‑–—]/g,'-').replace(/\s+/g,' ').trim()
const fold = text => normalize(text).normalize('NFD').replace(/\p{M}/gu,'')
const plain = head => normalize(head).replace(/\d+$/, '')

function makeSearch(data) {
  const index=data.map(row=>{
    const head=normalize(row.english)
    const keys=[head,plain(head),row.variant,row.relatedForm,...(row.variants||[]),
      ...row.definition.flatMap(d=>[d.headword,d.phraseContext]),
      ...row.phrases.map(p=>p.text.replace(/^\((idm|phr v)\)\s*/,'').split(/[→⇒=]/)[0])]
      .filter(Boolean).map(normalize)
    if(/\b\w \w \w/.test(head)) keys.push(head.replace(/ /g,''))
    const falam=[...row.definition.map(d=>d.falamMeaning),
      ...(row.pdfBlocks||[]).flatMap(b=>[b.falamMeaning,b.searchText])].filter(Boolean).map(normalize)
    return {row,keys,falam,all:normalize(row.text),looseKeys:keys.map(fold),looseFalam:falam.map(fold)}
  })
  return (input,mode='all',page=1,letter='')=>{
    const q=normalize(input).slice(0,150)
    const loose=fold(q)
    const found=[]
    for (const {row,keys,falam,all,looseKeys,looseFalam} of index) {
      if(!q && /^[A-Z]$/.test(letter) && row.letter!==letter)continue
      let rank=q?Infinity:0
      if(q && mode!=='fa') {
        if(keys.includes(q))rank=0
        else if(keys.some(x=>x.startsWith(q)))rank=2
        else if(keys.some(x=>x.includes(q)))rank=5
        else if(loose && looseKeys.some(x=>x.includes(loose)))rank=7
      }
      if(q && mode!=='en'){
        for(const s of falam){
          if(s===q || s.replace(/[.,;!?]$/,'')===q)rank=Math.min(rank,1)
          else if(s.startsWith(q))rank=Math.min(rank,3)
          else if(s.includes(q))rank=Math.min(rank,4)

        }
      }
      if(rank>6 && mode!=='en' && loose && looseFalam.some(x=>x.includes(loose)))rank=6
      if((mode==='all'||(row.manual && mode==='fa')) && all.includes(q))rank=Math.min(rank,8)
      if(Number.isFinite(rank))found.push({row,rank})
    }
    found.sort((a,b)=>a.rank-b.rank)
    const size=12
    const pages=Math.max(1,Math.ceil(found.length/size))
    const current=Math.min(pages,Math.max(1,parseInt(page,10)||1))
    return {total:found.length,page:current,pages,items:found.slice((current-1)*size,current*size).map(x=>x.row)}
  }
}


const store={}
async function chapter(l){
 const res=await fetch(l+'.bin')
 if(!res.ok)throw Error()
 return new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).json()
}
function get(l){return store[l]??=chapter(l).catch(e=>{delete store[l];throw e})}
let search
onmessage=async ({data:{id,q,page,letter}})=>{
 try{
 let result
 if(!q&&letter)result=makeSearch(await get(letter))('', 'all',page)
 else if(!q&&+page===1)result={items:(await get('A')).slice(0,12),page:1,pages:3673,total:44072}
 else{
 const data=search?null:await Promise.all('ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map(get))
 search??=makeSearch(data.flat())
 result=search(q,'all',page,letter)
 }
 postMessage({id,result})
 }catch{postMessage({id,error:true})}
}
