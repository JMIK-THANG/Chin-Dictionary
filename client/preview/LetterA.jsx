import React, { useEffect, useState } from 'react'
import {createRoot} from 'react-dom/client'
import './LetterA.css'

function initial(){
  const p=new URLSearchParams(location.search)
  return {q:p.get('q')||'',letter:Array.from('ABCDEFGHIJKLMNOPQRSTUVWXYZ').includes(p.get('letter'))?p.get('letter'):'',page:Number(p.get('page'))||1}
}

export function Example({items}){
  return items?.length ? <div className="examples"><b>{items.length===1?"Example":"Examples"}</b><ul>{items.map((e,i)=><li key={i}>{e.english||e}{e.falam && <span> · {e.falam}</span>}</li>)}</ul></div>:null
}
function PdfBlocks({row}){
  if(!row.pdfBlocks)return null
  if(!row.definition.length && row.pdfBlocks.every(b=>b.kind==='grammar'))return <p>{row.text}</p>
  return <>{row.pdfBlocks.map((b,i)=>{
    const label=b.sense || '·'
    const text=b.sourceText
    const before=b.spans.length?text.slice(0,b.spans[0][0]).replace(/[:○ ]+$/,''):text
    return <div className="sense" style={{gridTemplateColumns:"minmax(22px, max-content) 1fr",gap:"6px"}} key={i}>
      <span className="num">{label}</span>
      <div>{b.kind==='reference' && <b>See also </b>}{before}
        {b.examples.length>0 && <div className="examples">
          <b>{b.examples.length===1?'Example':'Examples'}</b>
          <ul>{b.examples.map((e,j)=>{
            const tail=text.slice(b.spans[j][1],b.spans[j+1]?.[0]??text.length).replace(/○ *$/,'').trim()
            return <li key={j}>{e}{tail && <span> {tail}</span>}</li>
          })}</ul>
        </div>}
      </div>
    </div>
  })}</>
}
export function Entry({row,open,rate}){
  const [expanded,setExpanded]=useState(open)
  const [listen,setListen]=useState('')
  const speak=()=>{
    const speech=new SpeechSynthesisUtterance(row.english.replace(/\d+$/,''))
    const synth=window.speechSynthesis
    const voices=synth.getVoices().filter(v=>v.localService && /^en/i.test(v.lang))
    const voice=voices.find(v=>/Microsoft Zira/i.test(v.name)) || voices[0]
    if(!voice){
      setListen(voices.length ? 'English audio is unavailable on this device.' : 'No local voices loaded yet. Try Listen again.')
      return
    }
    speech.voice=voice
    speech.lang=voice.lang
    speech.rate=rate
    speech.onerror=e=>{if(!['interrupted','canceled'].includes(e.error))setListen('Audio unavailable.')}
    setListen('')
    synth.cancel()
    synth.speak(speech)
  }
  const defs=row.definition
  const source=row.text.replace(/^[▷□]\s*/,'')
  const header=source.startsWith(row.english+' ')?source.slice(row.english.length).trim():''
  const tag=header.match(/^(?:\/[^/]+\/\s+)?(n|v|adj|adv|prep|pron|conj|interj|abbr|symb|det|art|pref|suff)(?=\s|[.,:])/)?.[1]
  const printedPOS={n:'noun',v:'verb',adj:'adjective',adv:'adverb',prep:'preposition',pron:'pronoun',conj:'conjunction',interj:'interjection',abbr:'abbreviation',symb:'symbol',det:'determiner',art:'article',pref:'prefix',suff:'suffix'}[tag]
  const page=row.page===row.endPage?row.page:row.page+'–'+row.endPage
  const phonetic=row.noPhonetic?null:row.phonetic || row.text.match(/^[^/]{1,70} \/([^/]+)\//)?.[1]
  return <article>
    <header><h2>{row.english}</h2>
      {'speechSynthesis' in window && <button className="sound" onClick={speak} aria-label={'Listen to '+row.english} title="Listen">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M3 9h4l5-4v14l-5-4H3zM16 8q4 4 0 8M19 5q7 7 0 14"/></svg></button>}
      <small>p. {page}</small>
    </header>
    {listen && <div role="status">{listen}</div>}
    {phonetic && <div className="pron">/{phonetic}/</div>}
    {printedPOS && !defs.some(d=>d.partOfSpeech) && <em>{printedPOS}</em>}
    {defs.slice(0,expanded?defs.length:2).map((d,i)=><div className="sense" key={d.sourceKey}>
       <span className="num">{row.pdfBlocks ? d.sense || '·' : defs.length>1?i+1:'·'}</span><div>
       {d.headword && d.headword!==row.english && <strong>{d.headword} </strong>}
       {d.phraseContext && <strong>{d.phraseContext} </strong>}
       {d.partOfSpeech && <em>{d.partOfSpeech} </em>}
       {d.usage && <span className="usage">{d.usage} </span>}
       {d.falamMeaning || d.englishMeaning}
       {d.falamMeaning && d.englishMeaning && <div>{d.englishMeaning}</div>}
       <Example items={d.examples}/>
       </div></div>)}
    {defs.length>2 && <button className="more" onClick={()=>setExpanded(!expanded)} aria-expanded={expanded}>{expanded?'Show fewer meanings':'Show all '+defs.length+' meanings'}</button>}
    {row.pdfBlocks && <PdfBlocks row={row}/>}
    {defs.length>0 || row.pdfBlocks ? <>
      {row.entryExamples.length>0 && <details><summary>Other examples</summary><Example items={row.entryExamples}/></details>}
      {defs.length>0 && row.references.some(ref=>!row.pdfBlocks?.some(b=>b.sourceText===ref)) && <div className="examples"><b>See also</b>{row.references.filter(ref=>!row.pdfBlocks?.some(b=>b.sourceText===ref)).map((ref,i)=><div key={i}>{ref}</div>)}</div>}
      {defs.length>0 && row.phrases.length>0 && <details open={open}><summary>Idioms &amp; phrasal verbs</summary>{row.phrases.map((p,i)=><p key={i}>{p.text}</p>)}</details>}
      <details><summary>Full dictionary text</summary><p>{row.text}</p></details>
    </>:<><p>{row.text}</p><Example items={row.entryExamples}/></>}
  </article>
}

export function App(){
  useEffect(()=>{window.speechSynthesis?.getVoices()},[])
  const [state,set]=useState(initial)
  const [rate,setRate]=useState(()=>Number(localStorage.getItem('ziraSpeed'))||0.8)
  const [result,save]=useState(null)
  const [error,fail]=useState(false)
  const [attempt,retry]=useState(0)
  useEffect(()=>{
    const back=()=>set(initial())
    window.addEventListener('popstate',back)
    return ()=>window.removeEventListener('popstate',back)
  },[])
  useEffect(()=>{
    const abort=new AbortController()
    const timer=setTimeout(async()=>{
      try{
        const params=new URLSearchParams(state)
        const json=await lookup(state)
        if(abort.signal.aborted)return
        save({...json,state})
        fail(false)
        history.replaceState(null,'','?'+params)
      }catch(e){if(e.name!=='AbortError')fail(true)}
    },160)
    return ()=>{clearTimeout(timer);abort.abort()}
  },[state,attempt])
  const change=patch=>set({...state,page:1,...patch})
  const turn=page=>{change({page});window.scrollTo(0,0)}
  return <main>
    <div className="mast"><span className="book">Aa</span><div>English <span>↔</span> Falam</div><small>A–Z</small></div>
    <div className="search">
      <label htmlFor="query">Find a word</label>
      <div className="field">
        <svg width="22" height="22" viewBox="0 0 24 24" stroke="currentColor" fill="none" strokeWidth="2" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>
        <input autoComplete="off" id="query" placeholder="Search English or Falam" value={state.q} maxLength={150} onChange={e=>change({q:e.target.value,letter:''})}/>
        {state.q && <button onClick={()=>change({q:''})} aria-label="Clear search">×</button>}
      </div>
      <div className="settings">
      <label className="pace">Listen speed
        <select value={rate} onChange={e=>{setRate(Number(e.target.value));localStorage.setItem('ziraSpeed',e.target.value)}}>
          <option value="0.65">0.65×</option>
          <option value="0.8">0.8×</option>
          <option value="0.9">0.9×</option>
          <option value="1">1×</option>
        </select>
      </label>
      <div className="browse" role="group" aria-label="Browse letters">
        {['',...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map(letter=><button key={letter} aria-pressed={!state.q && state.letter===letter}
          onClick={()=>change({q:'',letter})}>{letter||'A–Z'}</button>)}
      </div>
      </div>
    </div>
    {error?<p role="alert">Search unavailable. <button onClick={()=>retry(attempt+1)}>Try again</button></p>
    :!result || result.state!==state?<p role="status">Searching…</p>:<>
      <div className="meta" role="status"><span>{result.total.toLocaleString('en-US')} {result.total===1?'entry':'entries'}</span>{result.total>0 && <span>{result.page} / {result.pages}</span>}</div>
      {!result.total && <p>No results in A–Z. <button className="more" onClick={()=>change({q:''})}>Browse dictionary</button></p>}
      {result.items.map((row,i)=><Entry rate={rate} key={row.letter+row._id} row={row} open={!!state.q && i===0}/>)}
      {result.pages>1 && <div className="pager">
        <button disabled={result.page===1} onClick={()=>turn(result.page-1)}>← Previous</button>
        {result.page} / {result.pages}
        <button disabled={result.page===result.pages} onClick={()=>turn(result.page+1)}>Next →</button>
      </div>}
    </>}
    <footer>English ↔ Falam · A–Z · Pages 1–1672 · 44,072 entries</footer>
  </main>
}

const worker=new Worker('/search.js')
let serial=0
const pending=new Map()
worker.onmessage=({data})=>{
 const pair=pending.get(data.id)
 if(pair){pending.delete(data.id);data.error?pair.reject():pair.resolve(data.result)}
}
worker.onerror=()=>{pending.forEach(p=>p.reject());pending.clear()}
function lookup(state){
 return new Promise((resolve,reject)=>{
 const id=++serial;pending.set(id,{resolve,reject});worker.postMessage({...state,id})
 })
}
createRoot(document.getElementById('root')).render(<App/>)
