import React, { useEffect, useState } from 'react'
import {createRoot} from 'react-dom/client'
import './LetterA.css'

const API_URL = import.meta.env.VITE_API_URL || ''
const isOnline = Boolean(API_URL)

function initial(){
  const p=new URLSearchParams(location.search)
  return {
    q:p.get('q')||'',
    letter:Array.from('ABCDEFGHIJKLMNOPQRSTUVWXYZ').includes(p.get('letter'))?p.get('letter'):'',
    browse:p.get('browse')==='all',
    page:Number(p.get('page'))||1
  }
}

export function Example({items,open=true}){
  return items?.length ? (
    <details className="sample" open={open}>
      <summary>{items.length===1?"Example":"Examples"}</summary>
      <div className="examples">
      <ul>
        {items.map((e,i)=>(
          <li key={i}>
            {e.english||e}
            {e.falam && <span> · {e.falam}</span>}
          </li>
        ))}
      </ul>
      </div>
    </details>
  ):null
}

function PdfBlocks({row}){
  if(!row.pdfBlocks)return null

  if(!row.definition.length && row.pdfBlocks.every(b=>b.kind==='grammar')){
    return <p>{row.text}</p>
  }

  return <>{row.pdfBlocks.map((b,i)=>{
    const label=b.sense || '·'
    const text=b.sourceText
    const before=b.spans.length
      ?text.slice(0,b.spans[0][0]).replace(/[:○ ]+$/,'')
      :text

    return (
      <div
        className="sense"
        style={{
          gridTemplateColumns:"minmax(22px, max-content) 1fr",
          gap:"6px"
        }}
        key={i}
      >
        <span className="num">{label}</span>
        <div>
          {b.kind==='reference' && <b>See also </b>}
          {before}

          {b.examples.length>0 && (
            <div className="examples">
              <b>{b.examples.length===1?'Example':'Examples'}</b>
              <ul>
                {b.examples.map((e,j)=>{
                  const tail=text
                    .slice(b.spans[j][1],b.spans[j+1]?.[0]??text.length)
                    .replace(/○ *$/,'')
                    .trim()

                  return (
                    <li key={j}>
                      {e}
                      {tail && <span> {tail}</span>}
                    </li>
                  )
                })}
              </ul>
            </div>
          )}
        </div>
      </div>
    )
  })}</>
}

export function Entry({row,open}){
  const [expanded,setExpanded]=useState(open)
  const [listen,setListen]=useState('')

  const speak=()=>{
    const speech=new SpeechSynthesisUtterance(
      row.english.replace(/\d+$/,'')
    )

    const synth=window.speechSynthesis
    const voices=synth.getVoices().filter(
      v=>v.localService && /^en/i.test(v.lang)
    )

    const voice=voices.find(v=>/Microsoft Zira/i.test(v.name)) || voices[0]

    if(voice)speech.voice=voice
    speech.lang=voice?.lang || 'en-US'
    speech.rate=0.65

    speech.onerror=e=>{
      if(!['interrupted','canceled'].includes(e.error)){
        setListen('Audio unavailable.')
      }
    }

    setListen('')
    synth.cancel()
    synth.speak(speech)
  }

  const defs=row.definition
  const source=row.text.replace(/^[▷□]\s*/,'')
  const header=source.startsWith(row.english+' ')
    ?source.slice(row.english.length).trim()
    :''

  const tag=header.match(
    /^(?:\/[^/]+\/\s+)?(n|v|adj|adv|prep|pron|conj|interj|abbr|symb|det|art|pref|suff)(?=\s|[.,:])/
  )?.[1]

  const printedPOS={
    n:'noun',
    v:'verb',
    adj:'adjective',
    adv:'adverb',
    prep:'preposition',
    pron:'pronoun',
    conj:'conjunction',
    interj:'interjection',
    abbr:'abbreviation',
    symb:'symbol',
    det:'determiner',
    art:'article',
    pref:'prefix',
    suff:'suffix'
  }[tag]

  const page=row.page===row.endPage
    ?row.page
    :row.page+'–'+row.endPage

  const phonetic=row.noPhonetic
    ?null
    :row.phonetic || row.text.match(/^[^/]{1,70} \/([^/]+)\//)?.[1]

  return (
    <article>
      <header>
        <h2>{row.english}</h2>

        {'speechSynthesis' in window && (
          <button
            className="sound"
            onClick={speak}
            aria-label={'Listen to '+row.english}
            title="Listen"
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              aria-hidden="true"
            >
              <path d="M3 9h4l5-4v14l-5-4H3zM16 8q4 4 0 8M19 5q7 7 0 14"/>
            </svg>
          </button>
        )}

        <small>
          {isOnline || location.search.includes('review=') ? (
            'p. '+page
          ):(
            <a
              className="reviewLink"
              href={'?review='+row.letter+row._id}
              onClick={()=>sessionStorage.setItem(
                'dictionaryReturn','/'+location.search
              )}
            >
              p. {page}
            </a>
          )}
        </small>
      </header>

      {listen && <div role="status">{listen}</div>}

      {phonetic && <div className="pron">/{phonetic}/</div>}

      {printedPOS && !defs.some(d=>d.partOfSpeech) && (
        <em>{printedPOS}</em>
      )}

      {defs.slice(0,expanded?defs.length:2).map((d,i)=>(
        <div className="sense" key={d.sourceKey}>
          <span className="num">
            {row.pdfBlocks
              ?d.sense || '·'
              :defs.length>1?i+1:'·'}
          </span>

          <div>
            {d.headword && d.headword!==row.english && (
              <strong>{d.headword} </strong>
            )}

            {d.phraseContext && (
              <strong>{d.phraseContext} </strong>
            )}

            {d.partOfSpeech && <em>{d.partOfSpeech} </em>}

            {d.falamMeaning ? <strong className="meaning">{d.falamMeaning}</strong> : d.englishMeaning}
            {d.usage && <div className="usage">{d.usage}</div>}

            {d.falamMeaning && d.englishMeaning && (
              <div>{d.englishMeaning}</div>
            )}

            <Example items={d.examples} open={i===0}/>
          </div>
        </div>
      ))}

      {defs.length>2 && (
        <button
          className="more"
          onClick={()=>setExpanded(!expanded)}
          aria-expanded={expanded}
        >
          {expanded
            ?'Show fewer meanings'
            :'Show all '+defs.length+' meanings'}
        </button>
      )}

      {row.pdfBlocks && <PdfBlocks row={row}/>}

      {defs.length>0 || row.pdfBlocks ? (
        <>
          {row.entryExamples.length>0 && (
            <details>
              <summary>Other examples</summary>
              <Example items={row.entryExamples}/>
            </details>
          )}

          {defs.length>0 &&
            row.references.some(
              ref=>!row.pdfBlocks?.some(b=>b.sourceText===ref)
            ) && (
              <div className="examples">
                <b>See also</b>
                {row.references
                  .filter(
                    ref=>!row.pdfBlocks?.some(b=>b.sourceText===ref)
                  )
                  .map((ref,i)=><div key={i}>{ref}</div>)}
              </div>
          )}

          {defs.length>0 && row.phrases.length>0 && (
            <details open={open}>
              <summary>Idioms &amp; phrasal verbs</summary>
              {row.phrases.map((p,i)=><p key={i}>{p.text}</p>)}
            </details>
          )}

          <details>
            <summary>Full dictionary text</summary>
            <p>{row.text}</p>
          </details>
        </>
      ):(
        <>
          <p>{row.text}</p>
          <Example items={row.entryExamples}/>
        </>
      )}
    </article>
  )
}

export function App(){
  useEffect(()=>{
    window.speechSynthesis?.getVoices()
  },[])

  const [state,set]=useState(initial)

  const idle=!state.q.trim() && !state.letter && !state.browse
  const [recent,setRecent]=useState(()=>{
    try{
      const list=JSON.parse(localStorage.getItem('dictionaryRecent'))
      if(Array.isArray(list))return list.filter(q=>typeof q==='string').slice(0,6)
    }catch{ /* Storage can be unavailable in private browsing. */ }
    return []
  })

  useEffect(()=>{
    try{localStorage.setItem('dictionaryRecent',JSON.stringify(recent))}
    catch{ /* Keep history in memory only. */ }
  },[recent])

  const [result,save]=useState(null)
  const [error,fail]=useState(false)
  const [attempt,retry]=useState(0)

  useEffect(()=>{
    const back=()=>set(initial())

    window.addEventListener('popstate',back)

    return ()=>window.removeEventListener('popstate',back)
  },[])

  useEffect(()=>{
    if(idle){
      history.replaceState(null,'',location.pathname)
      return
    }
    const abort=new AbortController()

    const timer=setTimeout(async()=>{
      try{
        const params=new URLSearchParams({q:state.q,letter:state.letter,page:state.page})
        if(state.browse)params.set('browse','all')

        const response=await fetch(
          `${API_URL}/api/search?${params}`,
          {signal:abort.signal}
        )

        if(!response.ok)throw Error()

        const json=await response.json()

        if(abort.signal.aborted)return

        save({...json,state})
        fail(false)

        history.replaceState(null,'','?'+params)
      }catch(e){
        if(e.name!=='AbortError')fail(true)
      }
    },160)

    return ()=>{
      clearTimeout(timer)
      abort.abort()
    }
  },[state,attempt,idle])

  useEffect(()=>{
    const q=state.q.trim()
    if(!q || result?.state!==state || !result.total)return
    const timer=setTimeout(()=>{
      setRecent(old=>[q,...old.filter(word=>word.toLowerCase()!==q.toLowerCase())].slice(0,6))
    },700)
    return ()=>clearTimeout(timer)
  },[state,result])

  const change=patch=>{
    fail(false)
    set({...state,page:1,...patch})
  }

  const turn=page=>{
    change({page})
    window.scrollTo(0,0)
  }

  return (
    <main className="reader">
      <div className="mast">
        <span className="book">Aa</span>

        <div>English <span>↔</span> Falam</div>

        <select className="alphabet" aria-label="Browse letters"
          value={state.letter || (state.browse?'all':'')}
          onChange={e=>{
            const value=e.target.value
            change({q:'',letter:value==='all'?'':value,browse:value==='all'})
          }}>
          <option value="">A–Z</option>
          <option value="all">All</option>
          {[...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map(letter=><option key={letter}>{letter}</option>)}
        </select>

        {!isOnline && (
          <a
            className="reviewLink"
            href="?review"
            onClick={()=>sessionStorage.setItem(
              'dictionaryReturn','/'+location.search
            )}
          >
            PDF review
          </a>
        )}
      </div>

      <div className="search">

        <div className="field">
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            stroke="currentColor"
            fill="none"
            strokeWidth="2"
            aria-hidden="true"
          >
            <circle cx="10" cy="10" r="7"/>
            <path d="m15 15 6 6"/>
          </svg>

          <input
            autoComplete="off"
            id="query" aria-label="Search English or Falam"
            placeholder="Search English or Falam"
            value={state.q}
            maxLength={150}
            onChange={e=>change({
              q:e.target.value,browse:false,
              letter:''
            })}
          />

          {state.q && (
            <button
              onClick={()=>change({q:''})}
              aria-label="Clear search"
            >
              ×
            </button>
          )}
        </div>

      </div>

      {idle?(
        recent.length>0 && <section className="recent">
          <header><h2>Recent searches</h2>
            <button onClick={()=>setRecent([])}>Clear all</button>
          </header>
          {recent.map(word=>(
            <button className="prior" key={word} onClick={()=>change({q:word})}>
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <path d="M3 4v6h6M3 10a9 9 0 1 1 1 7M12 7v6l4 2"/>
              </svg>
              {word}<span aria-hidden="true">↖</span>
            </button>
          ))}
        </section>
      ):error?(
        <p role="alert">
          Search unavailable.{' '}
          <button onClick={()=>retry(attempt+1)}>
            Try again
          </button>
        </p>
      ):!result || result.state!==state?(
        <p role="status">Searching…</p>
      ):(
        <>
          <div className="meta" role="status">
            <span>
              {result.total.toLocaleString('en-US')}{' '}
              {result.total===1?'entry':'entries'}
            </span>

            {result.total>0 && (
              <span className="steps">{result.page} / {result.pages}
                <button aria-label="Previous page" disabled={result.page===1} onClick={()=>turn(result.page-1)}>‹</button>
                <button aria-label="Next page" disabled={result.page===result.pages} onClick={()=>turn(result.page+1)}>›</button>
              </span>
            )}
          </div>

          {!result.total && (
            <p>
              No results in A–Z.{' '}
              <button
                className="more"
                onClick={()=>change({q:'',letter:'',browse:true})}
              >
                Browse dictionary
              </button>
            </p>
          )}

          {result.items.map((row,i)=>(
            <Entry
              key={row.letter+row._id}
              row={row}
              open={!!state.q && i===0}
            />
          ))}

          {result.pages>1 && (
            <div className="pager">
              <button
                disabled={result.page===1}
                onClick={()=>turn(result.page-1)}
              >
                ← Previous
              </button>

              {result.page} / {result.pages}

              <button
                disabled={result.page===result.pages}
                onClick={()=>turn(result.page+1)}
              >
                Next →
              </button>
            </div>
          )}
        </>
      )}

      {!idle && <footer>
        English ↔ Falam · A–Z · Pages 1–1672
        {!isOnline && ' · Local review edition'}
      </footer>}
    </main>
  )
}

function Review(){
  const [item,set]=useState(null)
  const [error,fail]=useState('')
  const [busy,wait]=useState(false)

  const [filter,choose]=useState('all')
  const [page,show]=useState(1)
  const [zoom,scale]=useState(125)

  const [editing,edit]=useState(false)
  const [word,title]=useState('')
  const [text,write]=useState('')
  const [note,annotate]=useState('')

  async function load(params){
    wait(true)
    fail('')

    try{
      const r=await fetch(
        '/api/review?'+new URLSearchParams(params)
      )

      if(!r.ok)throw Error()

      const d=await r.json()

      set(d)
      edit(false)
      choose(params.filter||'all')

      if(d.row){
        title(d.row.english)
        write(d.row.text)
        show(d.row.page)
        annotate(d.record.note||'')

        localStorage.setItem('lastReview',d.key)
        history.replaceState(null,'','?review='+d.key)
      }
    }catch{
      fail('Could not load this entry. Refresh to try again.')
    }finally{
      wait(false)
    }
  }

  useEffect(()=>{
    load({
      key:new URLSearchParams(location.search).get('review')
        ||localStorage.getItem('lastReview')
        ||'A1'
    })
  },[])

  async function mark(status){
    wait(true)
    fail('')

    try{
      const r=await fetch('/api/review',{
        method:'POST',
        headers:{
          'Content-Type':'application/json'
        },
        body:JSON.stringify({
          key:item.key,
          revision:item.record.revision||0,
          status,
          note,
          edit:{
            english:word,
            text
          }
        })
      })

      if(!r.ok){
        throw Error(
          r.status===409
            ?'Another tab saved changes. Refresh before saving.'
            :'Could not save. Check your entry and try again.'
        )
      }

      await load({
        key:item.key,
        filter,
        dir:['correct','later'].includes(status)?'next':''
      })
    }catch(e){
      fail(e.message)
      wait(false)
    }
  }

  const row=item?.row
  const c=item?.counts

  const move=dir=>load({
    key:item.key,
    dir,
    filter
  })

  const back=sessionStorage.getItem('dictionaryReturn')||'/'

  return (
    <main className="review">
      <div className="mast">
        <a href={back.startsWith('/?')?back:'/'}>
          ← Dictionary
        </a>

        <h2>PDF review</h2>
        <small>A–Z</small>
      </div>

      {error && <p role="alert">{error}</p>}

      {!item && !error && <p>Loading…</p>}

      {item && (
        <>
          <div className="stats">
            <strong>
              {(c.correct+c.edited).toLocaleString()} /{' '}
              {item.total.toLocaleString()} visually reviewed
            </strong>

            <progress
              value={c.correct+c.edited}
              max={item.total}
            />

            <span>
              {c.pending.toLocaleString()} awaiting visual review
            </span>

            <span>{c.later} later</span>
            <span>{c.edited} edited</span>
          </div>

          <div className="sourceStatus">
            PDF text checked · {item.total.toLocaleString()} entries

            {row?.adjusted && ' · Correction applied'}

            {row?.reviewReason && (
              <strong> · {row.reviewReason}</strong>
            )}
          </div>

          <fieldset disabled={busy||editing} className="controls">
            <select
              aria-label="Browse letter"
              value={row?.letter||''}
              onChange={e=>load({
                letter:e.target.value,
                filter:'all'
              })}
            >
              {Array.from('ABCDEFGHIJKLMNOPQRSTUVWXYZ',l=>(
                <option key={l}>{l}</option>
              ))}
            </select>

            <select
              aria-label="Review filter"
              value={filter}
              onChange={e=>load({
                key:item.key||'A1',
                filter:e.target.value
              })}
            >
              {Object.entries({
                all:'All entries',
                flagged:'Flagged by PDF check',
                adjusted:'PDF corrections',
                pending:'Awaiting visual review',
                later:'Review later',
                edited:'Edited',
                correct:'Correct'
              }).map(([v,t])=>(
                <option key={v} value={v}>{t}</option>
              ))}
            </select>

            {row && (
              <>
                <span>{item.key} · {item.record.status}</span>

                <button onClick={()=>move('prev')}>
                  ← Previous
                </button>

                <button onClick={()=>move('next')}>
                  Next →
                </button>
              </>
            )}
          </fieldset>

          {!row?(
            <p>
              No entries in this group. Select All entries to continue.
            </p>
          ):(
            <div className="compare">
              <section>
                <div className="controls">
                  <strong>Original PDF</strong>

                  <button
                    aria-label="Previous page"
                    disabled={page<=1}
                    onClick={()=>show(page-1)}
                  >
                    ‹
                  </button>

                  <button
                    title="Return to entry page"
                    onClick={()=>show(row.page)}
                  >
                    p. {page}
                  </button>

                  <button
                    aria-label="Next page"
                    disabled={page>=1672}
                    onClick={()=>show(page+1)}
                  >
                    ›
                  </button>

                  <select
                    aria-label="Zoom"
                    value={zoom}
                    onChange={e=>scale(+e.target.value)}
                  >
                    {[100,125,150,200,250,300].map(n=>(
                      <option value={n} key={n}>{n}%</option>
                    ))}
                  </select>
                </div>

                <div className="paper" key={item.key+':'+page}>
                  <img
                    alt={'Original PDF page '+page}
                    src={'/api/page/'+page}
                    width={zoom+'%'}
                    onError={()=>fail(
                      'PDF page unavailable. Check the local PDF before marking this entry.'
                    )}
                  />
                </div>
              </section>

              <section className="proof" key={item.key}>
                <div className="copy">
                  {editing?(
                    <>
                      <h2>Edit transcription</h2>

                      <p>
                        Copy only what appears in the PDF. This replaces
                        the displayed entry with your text. The original
                        stays available.
                      </p>

                      <input
                        aria-label="Headword"
                        value={word}
                        onChange={e=>title(e.target.value)}
                      />

                      <textarea
                        aria-label="Full dictionary text"
                        rows={12}
                        value={text}
                        onChange={e=>write(e.target.value)}
                      />
                    </>
                  ):(
                    <>
                      <Entry row={row} open rate={0.8}/>

                      {item.record.edit && (
                        <details>
                          <summary>Original extraction</summary>
                          <p>{item.original}</p>
                        </details>
                      )}

                      <textarea
                        aria-label="Review note"
                        maxLength={2000}
                        rows={2}
                        value={note}
                        placeholder="Optional note saved with your decision"
                        onChange={e=>annotate(e.target.value)}
                      />
                    </>
                  )}
                </div>

                <fieldset
                  className="controls actions"
                  disabled={busy}
                >
                  {editing?(
                    <>
                      <button
                        className="accept"
                        disabled={!word.trim()||!text.trim()}
                        onClick={()=>mark('edited')}
                      >
                        Save edit
                      </button>

                      <button onClick={()=>edit(false)}>
                        Cancel
                      </button>
                    </>
                  ):(
                    <>
                      <button
                        className="accept"
                        onClick={()=>mark('correct')}
                      >
                        ✓ Correct
                      </button>

                      <button
                        onClick={()=>{
                          write(row.text)
                          title(row.english)
                          edit(true)
                        }}
                      >
                        Edit
                      </button>

                      <button onClick={()=>mark('later')}>
                        Review later
                      </button>

                      {item.record.status!=='pending' && (
                        <button onClick={()=>mark('pending')}>
                          Unmark
                        </button>
                      )}

                      {item.record.edit && (
                        <button
                          onClick={()=>confirm(
                            'Restore the original extraction?'
                          ) && mark('restore')}
                        >
                          Restore
                        </button>
                      )}
                    </>
                  )}
                </fieldset>
              </section>
            </div>
          )}
        </>
      )}
    </main>
  )
}

createRoot(document.getElementById('root')).render(
  !isOnline && new URLSearchParams(location.search).has('review')
    ?<Review/>
    :<App/>
)