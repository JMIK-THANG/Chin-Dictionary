import wordnet from './data/wordnet.json'
import { lookupKey } from './data/lookupKey.mjs'
import senseSynonyms from './data/synonyms.json'
import React, { useEffect, useState } from 'react'
import { months, occasions } from './data/wordOfTheDay.js'
import './App.css'

const API_URL = import.meta.env.VITE_API_URL || ''

function initial(){
  const p=new URLSearchParams(location.search)
  return {
    q:p.get('q')||'',
    letter:Array.from('ABCDEFGHIJKLMNOPQRSTUVWXYZ').includes(p.get('letter'))?p.get('letter'):'',
    browse:p.get('browse')==='all',
    page:Number(p.get('page'))||1
  }
}

// Align the extracted example with its original printed fragment so that
// bracketed labels and explanatory tails survive without classifying words.
export function Example({items,source}){
  if(!items?.length)return null
  const fragments=source?.split('○')
  return <div className="examples"><ul>
    {items.map((item,i)=>{
      const example=item.english||item
      const part=fragments?.length===items.length?fragments[i].trim():''
      const at=part.indexOf(example)
      const prefix=at>0?part.slice(0,at).split(':').pop().trim():''
      const tail=at>=0?part.slice(at+example.length):''
      return <li key={i}>
        {prefix && /^\[[^\]]+\]$/.test(prefix) && <span className="usage">{prefix} </span>}
        {example}
        {tail && <span className="sourceTail">{tail}</span>}
        {item.falam && <span className="translated"> · {item.falam}</span>}
      </li>
    })}
  </ul></div>
}

function ExampleGroup({fold,count,children}){
  if(!fold || !count)return children
  return <details className="foldExamples">
    <summary>{count} {count===1?'example':'examples'}</summary>
    {children}
  </details>
}

function matchesSearch(english, query) {
  const clean = text => text.trim().toLowerCase().replace(/\s+/g, ' ').replace(/’/g, "'");
  const typed = clean(query || '');
  if (!typed) return false;
  if (typed === clean(english)) return true;
  if (['MI5', 'MI6', 'QE2'].includes(english)) return false;
  return typed === clean(english.replace(/[1-5]$/, ''));
}

function SearchHelp({query, matches, corrections = [], onWord}) {
  if (matches && !corrections.length) return null
  const subject = encodeURIComponent('Suggest a word: ' + query)
  return <section className="searchHelp" aria-label="Search help">
    {!matches && <p role="status">No results for “{query}”</p>}
    {corrections.length > 0 && <>
      <h2>Did you mean?</h2>
      {corrections.map(item=><button type="button" key={item.text} onClick={()=>onWord(item.english)}>
        <span><strong>{item.text}</strong>{item.meaning}</span><span aria-hidden="true">›</span>
      </button>)}
    </>}
    {!matches && <p>Still can’t find it? <a href={'mailto:support@smdictionary.com?subject='+subject}>Suggest a word</a></p>}
    {matches && <h3>Partial matches</h3>}
  </section>
}

function WordLinks({row,onWord,query,related=false}){
  if(!related && !matchesSearch(row.english,query))return null
  const groups=row.definition.map((sense,i)=>({
    number:i+1,
    words:related ? wordnet.related[row.english+':'+sense.sourceKey]
      : senseSynonyms[row.english+':'+sense.sourceKey] || sense.synonyms || wordnet.synonyms[row.english+':'+sense.sourceKey]
  })).filter(group=>group.words?.length)
  const words=row.synonyms?.length ? row.synonyms : wordnet.entries[lookupKey(row)]
  if(!related && !groups.length && words?.length)groups.push({number:0,words})
  if(!onWord || !groups.length)return null
  return <details className="foldExamples senseSynonyms">
    <summary>{related?'Related words':'Synonyms'}</summary>
    {groups.map(({number,words})=><div key={number}>
      {number>0 && row.definition.length>1 && <span className="num">{number}</span>}
      {words.map(text=><button type="button" key={text} onClick={()=>onWord(text)}>{text}</button>)}
    </div>)}
  </details>
}

function PdfBlocks({row,compact}){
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
          {before.trim()!==':' && before}

          {b.examples.length>0 && (
            <ExampleGroup fold={compact && (i>0 || row.definition.length>0) && !!before.trim()} count={b.examples.length}>
            <div className="examples">

              <ul>
                {b.examples.map((e,j)=>{
                  const tail=text
                    .slice(b.spans[j][1],b.spans[j+1]?.[0]??text.length)
                    .replace(/○ *$/,'')
                    .trim()

                  return (
                    <li key={j}>
                      {e}
                      {tail && <span className="sourceTail"> {tail}</span>}
                    </li>
                  )
                })}
              </ul>
            </div>
            </ExampleGroup>
          )}
        </div>
      </div>
    )
  })}</>
}

const favoriteKey='dictionaryFavorites.v1'
const entryKey=row=>row.letter+':'+(row.entryId ?? row._id)
// Match dictionary-backend/search.js for suggestions and saved entries.
const foldWord = (text) =>
  String(text ?? "")
    .normalize("NFD")
    .toLowerCase()
    .replace(/\p{M}/gu, "")
    .replace(/['‘’ʼ＇]/gu, "")
    .replace(/[\u00ad\u200b]/gu, "")
    .replace(/[‐‑‒–—−]/gu, "-")
    .replace(/\s+/gu, "")
    .replace(/(?<=[\p{L}\p{N}])-(?=[\p{L}\p{N}])/gu, "");

function loadFavorites(){
  try{
    const rows=JSON.parse(localStorage.getItem(favoriteKey))
    if(Array.isArray(rows))return rows.filter(row=>typeof row?.english==='string' && Array.isArray(row.definition))
  }catch{ /* Browsing without device storage is supported. */ }
  return []
}

function highlightPrefix(word,query){
  const prefix=foldWord(query)
  let end=0
  for(const ch of word){
    end+=ch.length
    if(foldWord(word.slice(0,end))===prefix)break
  }
  return <><strong>{word.slice(0,end)}</strong>{word.slice(end)}</>
}

function suggestions(rows,query){
  const prefix=foldWord(query.trim())
  if(!prefix)return []
  const words=new Set()
  for(const row of rows){
    const word=(typeof row==="string"?row:row.english).replace(/\d+$/,'')
    if(foldWord(word).startsWith(prefix))words.add(word)
  }
  return [...words].slice(0,5)
}

function Star({active=false}){
  return <svg width="21" height="21" viewBox="0 0 24 24" aria-hidden="true"
    stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" fill={active?'currentColor':'none'}>
    <path d="m12 2 3.1 6.4 7.1 1-5.1 5 1.2 7-6.3-3.3-6.3 3.3 1.2-7-5.1-5 7.1-1Z"/>
  </svg>
}

// Speech synthesis has a single queue shared by every entry.
let activeSpeech=null
let startTimer
function stopTrackingSpeech(){
  clearTimeout(startTimer)
  activeSpeech=null
}

function displayHeadword(word){
  // These numbers belong to the names, not the dictionary's entry numbering.
  if(['MI5','MI6','QE2'].includes(word))return word
  const match=word.match(/^(.+?)([1-5])$/)
  return match?<>{match[1]}<sup className="entryNumber">{match[2]}</sup></>:word
}

function displayMeaning(word, meaning){
  // Keep the printed translation intact for search and source review.
  if(word==='chair' && meaning==='kalaṭheng, tohkham sang (kutkaih nei khal a um)'){
    return 'tohkham, tohkham sang (kutkaih nei khal a um), kalaṭheng'
  }
  return meaning
}

export function Entry({row,open,favorite,onFavorite,rate=0.65,collapsible=false,parent,compound=false,compact=false,query="",daily,onWord}){
  const [visible,show]=useState(!collapsible || open)
  const [listen,setListen]=useState('')

  const speak=()=>{
    const synth=window.speechSynthesis
    const text=row.english.replace(/\d+$/,'').trim()
    if(!synth || !window.SpeechSynthesisUtterance || !text){
      setListen('Speech is unavailable in this browser.')
      return
    }

    // Keep playback in the tap handler. Let Safari select its English voice.
    const retry=Boolean(listen)
    setListen('')
    stopTrackingSpeech()
    try{
      if(synth.speaking || synth.pending || retry)synth.cancel()
      if(synth.paused)synth.resume()
      const speech=new window.SpeechSynthesisUtterance(text)
      speech.lang='en-US'
      speech.rate=rate
      if(!retry){
        const zira=synth.getVoices().find(v=>v.localService && /^en/i.test(v.lang) && /Microsoft Zira/i.test(v.name))
        if(zira)speech.voice=zira
      }

      activeSpeech=speech
      const failed=()=>{
        if(activeSpeech!==speech)return
        stopTrackingSpeech()
        setListen('Audio didn’t start. Tap Listen again.')
      }
      speech.onstart=()=>{
        if(activeSpeech===speech)clearTimeout(startTimer)
      }
      speech.onend=()=>{
        if(activeSpeech===speech)stopTrackingSpeech()
      }
      speech.onerror=failed
      startTimer=setTimeout(failed,5000)
      synth.speak(speech)
    }catch{
      stopTrackingSpeech()
      setListen('Audio unavailable. Tap Listen again.')
    }
  }

  const Root=parent?'section':'article'
  const Heading=parent?'h3':'h2'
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

  const leadingUsage=header.match(/^\([^)]+\)/)?.[0]
  const label=header.match(/(?:^|\s)\w+\s+(\[[^\]]+\])\s+1\s/)?.[1]

  const phonetic=row.noPhonetic
    ?null
    :row.phonetic || row.text.match(/^[^/]{1,70} \/([^/]+)\//)?.[1]

  const children=<>
      {row.related?.map(child=><Entry key={entryKey(child)} row={child}
        onWord={onWord} parent={row.english} open={open} rate={rate} compact={compact} query={query}/>)}
      {row.compounds?.map(child=><Entry key={entryKey(child)} row={child}
        compound onWord={onWord} parent={row.english} open={open} rate={rate} compact={compact} query={query}/>)}
  </>
  const firstPhrase=compact?defs.findIndex(d=>d.partOfSpeech==='phrase'):-1
  const split=firstPhrase>0 && defs.slice(firstPhrase).every(d=>d.partOfSpeech==='phrase')
    ?firstPhrase:defs.length
  const renderSense=(d,i)=>(
        <React.Fragment key={d.sourceKey || i}>
        {(d.partOfSpeech || printedPOS) && (!i || (d.partOfSpeech || printedPOS)!==(defs[i-1].partOfSpeech || printedPOS)) &&
          <div className="pos">{d.partOfSpeech || printedPOS}{i===0 && label && <span className="usage"> {label}</span>}</div>}
        <div className="sense">
          <span className="num">
            {row.pdfBlocks
              ?d.sense || '·'
              :defs.length>1?i+1:'·'}
          </span>

          <div>
            {d.headword && d.headword!==row.english && (
              <strong>{displayHeadword(d.headword)} </strong>
            )}

            {d.phraseContext && (
              <strong>{d.phraseContext} </strong>
            )}



            {d.falamMeaning ? <strong className="meaning">{displayMeaning(row.english,d.falamMeaning)}</strong> : d.englishMeaning}
            {d.usage && <div className="usage">{d.usage}</div>}

            {d.falamMeaning && d.englishMeaning && (
              <div>{d.englishMeaning}</div>
            )}

            <ExampleGroup fold={compact && i>0 && !!(d.falamMeaning || d.englishMeaning)} count={d.examples?.length}>
              <Example items={d.examples} source={d.sourceText}/>
            </ExampleGroup>
          </div>
        </div>
        </React.Fragment>
  )

  return (
    <Root className={parent?'related':'entry'}>
      <header>
        <Heading>{compound && <span aria-hidden="true">□ </span>}{daily?
          <button className="dailyWord" onClick={onWord}>{displayHeadword(row.english)}</button>:collapsible?
          <button className="savedTitle" aria-expanded={visible} onClick={()=>show(!visible)}>
            {displayHeadword(row.english)}
          </button>:displayHeadword(row.english)}</Heading>

        {visible && 'speechSynthesis' in window && (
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

        {daily && <>
          {phonetic && <span className="pron">/{phonetic}/</span>}
          <em className="pos">{daily.partOfSpeech || printedPOS}</em>
          <span className="dailyMeaning">{daily.falamMeaning}</span>
        </>}
        {onFavorite && <button className="star" aria-pressed={favorite}
          aria-label={(favorite?'Remove from favorites: ':'Add to favorites: ')+row.english}
          onClick={()=>onFavorite(row)}><Star active={favorite}/></button>}
      </header>

      {daily?<>{listen && <div role="status">{listen}</div>}
        <p className="dailyExample">{daily.examples[0].english}</p>
      </>:visible && <>
      {listen && <div role="status">{listen}</div>}

      {leadingUsage && !defs[0]?.sourceText?.startsWith(leadingUsage) &&
        <div className="usage">{leadingUsage}</div>}
      {phonetic && <div className="pron">/{phonetic}/</div>}

      {printedPOS && !defs.length && (
        <div className="pos">{printedPOS}</div>
      )}

      {defs.slice(0,split).map(renderSense)}
      {split<defs.length && <details className="foldGroup">
        <summary>Phrases</summary>
        {defs.slice(split).map((d,i)=>renderSense(d,split+i))}
      </details>}

      {row.pdfBlocks && <PdfBlocks row={row} compact={compact}/>}

      {defs.length>0 || row.pdfBlocks ? (
        <>
          <Example items={row.entryExamples}/>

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
            <details open={!compact && open}>
              <summary>Idioms &amp; phrasal verbs</summary>
              {row.phrases.map((p,i)=><p key={i}>{p.text}</p>)}
            </details>
          )}
        </>
      ):(
        <>
          <p>{row.text}</p>
          <Example items={row.entryExamples}/>
        </>
      )}
      <WordLinks row={row} onWord={onWord} query={query}/>
      <WordLinks row={row} onWord={onWord} related/>
      {compact && (row.related?.length || row.compounds?.length) ?
        <details className="foldGroup" open={matchesChild(row,query)}><summary>Derived words &amp; compounds</summary>{children}</details>
        : children}
      </>}
    </Root>
  )
}

const defaults={theme:'Light',size:20,speed:0.65}

function preferences(){
  try{
    const value=JSON.parse(localStorage.getItem('dictionarySettings'))
    if(value && ['Light','Dark','System'].includes(value.theme) &&
      Number.isInteger(value.size) && value.size>=14 && value.size<=26 &&
      Number.isFinite(value.speed) && value.speed>=0.5 && value.speed<=1.5)return value
  }catch{ /* Use defaults if storage is blocked. */ }
  return defaults
}

function Icon({name}){
  const paths={
    Book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5Q17 3 12 6v14',
    Calendar:'M3 5h18v16H3zM3 10h18M7 3v4M17 3v4',
    Sunrise:'M2 19h20M6 16a6 6 0 0 1 12 0M12 3v3M3 7l2 2M21 7l-2 2M1 14h2M21 14h2',
    Menu:'M3 5h18M3 12h18M3 19h18',
    Close:'M5 5l14 14M19 5 5 19',
    Back:'M15 4l-8 8 8 8',
    Search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6',
    History:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',
    Settings:'M10 2h4l.5 2.3 1.7.7 2-1.3 2.1 2.1-1.3 2 .7 1.7L22 10v4l-2.3.5-.7 1.7 1.3 2-2.1 2.1-2-1.3-1.7.7L14 22h-4l-.5-2.3-1.7-.7-2 1.3-2.1-2.1 1.3-2-.7-1.7L2 14v-4l2.3-.5.7-1.7-1.3-2 2.1-2.1 2 1.3 1.7-.7ZM15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0Z',
    Light:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
    Dark:'M20 15A9 9 0 0 1 9 3a9.5 9.5 0 1 0 11 12Z',
    System:'M2 4h20v13H2zM12 17v4m-4 0h8'
  }
  return <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]}/></svg>
}

function Menu({settings,update,fontSize,sizeKey,savedView,setSavedView,change,recent,setRecent,state}){
  const dialog=React.useRef(null)
  const trigger=React.useRef(null)
  const bar=React.useRef(null)
  const [expanded,setExpanded]=useState(false)
  const [panel,setPanel]=useState('')
  const [warning,warn]=useState(false)
  const close=React.useCallback(async()=>{
    const menu=dialog.current
    if(!menu.open || menu.classList.contains('closing'))return

    // Keep the dialog visible until the CSS slide finishes.
    menu.classList.add('closing')
    const animations=menu.getAnimations?.() ?? []
    await Promise.allSettled(animations.map(animation=>animation.finished))
    menu.close()
    menu.classList.remove('closing')
  },[])

  const showPanel=name=>{
    const menu=dialog.current
    if(name==='Search'){
      if(state.letter || state.browse)search('')
      else {setSavedView(false);close()}
      document.getElementById('query')?.focus()
      return
    }
    if(name==='Favorites'){
      close()
      setSavedView(!savedView)
      return
    }
    if(menu.open && panel===name)return close()
    setPanel(name)
    if(!menu.open)menu.show()
    setExpanded(true)
  }
  const toggleMenu=()=>{
    const menu=dialog.current
    if(menu.open)return close()
    setPanel('')
    if(window.matchMedia('(min-width: 1024px)').matches)menu.show()
    else menu.showModal()
    setExpanded(true)
  }

  useEffect(()=>{
    if(!expanded)return
    const desktop=window.matchMedia('(min-width: 1024px)')
    const dismiss=e=>{
      if(!desktop.matches)return
      if(e.type==='keydown'){
        if(e.key==='Escape')close()
      }else if(!dialog.current.contains(e.target) && !trigger.current.contains(e.target) && !bar.current.contains(e.target)){
        close()
      }
    }
    const reset=()=>dialog.current.close()
    desktop.addEventListener('change',reset)
    document.addEventListener('pointerdown',dismiss)
    document.addEventListener('keydown',dismiss)
    return ()=>{
      desktop.removeEventListener('change',reset)
      document.removeEventListener('pointerdown',dismiss)
      document.removeEventListener('keydown',dismiss)
    }
  },[expanded,close])
  const search=(q,letter='')=>{
    setSavedView(false)
    change({q,letter:letter==='All'?'':letter,browse:letter==='All'})
    close()
  }
  const adjust=patch=>{
    const next={...settings,...patch}
    update(next)
    try{
      localStorage.setItem('dictionarySettings',JSON.stringify(next))
      warn(false)
    }catch{warn(true)}
  }
  const current=savedView?'Favorites':state.letter || state.browse?'Browse A–Z':'Search'
  return <>
    <button ref={trigger} aria-expanded={expanded} aria-controls="dictionary-menu"
      aria-label="Menu" aria-haspopup="dialog" onClick={toggleMenu}><Icon name="Menu"/></button>
    <nav className="desktopLinks" ref={bar} aria-label="Dictionary">
      {['Search','History','Favorites','Browse A–Z','Settings'].map(name=>
        <button key={name} onClick={()=>showPanel(name)} aria-current={current===name?'page':undefined}
          aria-expanded={name==='Search'||name==='Favorites'?undefined:expanded && name===panel}>
          {name==='Favorites'?<Star active={savedView}/>:<Icon name={name==='Browse A–Z'?'Book':name}/>}
          {name}
        </button>)}
    </nav>
    <dialog data-panel={panel} ref={dialog} id="dictionary-menu" onClose={()=>setExpanded(false)} aria-label={panel || 'Main menu'} className="drawer"
      onCancel={e=>{e.preventDefault();close()}}
      onClick={e=>{if(e.target===dialog.current && e.clientX<dialog.current.getBoundingClientRect().left)close()}}>
      <header className="bar">
        {panel && <button aria-label="Back" onClick={()=>setPanel('')}><Icon name="Back"/></button>}
        <h2>{panel || 'English ↔ Chin (Falam)'}</h2>
        <button aria-label="Close menu" onClick={close}><Icon name="Close"/></button>
      </header>
      {!panel && <nav>
        {['Search','History','Favorites','Browse A–Z','Settings'].map(name=>
          <button key={name} aria-current={current===name?'page':undefined} onClick={()=>{
            if(name==='Search' || name==='Favorites'){
              if(name==='Search' && (state.letter || state.browse))search('')
              else {setSavedView(name==='Favorites');close()}
            }else setPanel(name)
          }}>
            {name==='Favorites'?<Star/>:name==='Browse A–Z'?<span aria-hidden="true">A-Z</span>:<Icon name={name}/>}
            {name}
          </button>)}
      </nav>}
      {panel==='History' && (recent.length?<section className="recent">
          <header><h2>Recent searches</h2>
            <button onClick={()=>setRecent([])}>Clear all</button>
          </header>
          {recent.map(word=>(
            <button className="prior" key={word} onClick={()=>search(word)}>
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <path d="M3 4v6h6M3 10a9 9 0 1 1 1 7M12 7v6l4 2"/>
              </svg>
              {word}<span aria-hidden="true">↖</span>
            </button>
          ))}
        </section>:<p>No recent searches.</p>)}
      {panel==='Browse A–Z' && <div className="letters">
        {['All',...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map(letter=>
          <button key={letter} onClick={()=>search('',letter)}>{letter}</button>)}
      </div>}
      {panel==='Settings' && <section className="prefs">
        <h3>Appearance</h3>
        <div className="modes">
          {['Light','Dark','System'].map(theme=><button key={theme} aria-pressed={settings.theme===theme}
            onClick={()=>adjust({theme})}><Icon name={theme}/>{theme}</button>)}
        </div>
        <label htmlFor="size">Font size <span>{fontSize} px</span></label>
        <input id="size" type="range" min="14" max="26" value={fontSize} onChange={e=>adjust({[sizeKey]:+e.target.value})}/>
        <div className="sampleText"><b>car</b><br/><i>noun</i> mawṭawka</div>
        <label htmlFor="speed">Voice speed <span>{settings.speed.toFixed(2)}×</span></label>
        <input id="speed" type="range" min="0.5" max="1.5" step="0.05" value={settings.speed} onChange={e=>adjust({speed:+e.target.value})}/>
        <details><summary>WordNet license</summary><p style={{whiteSpace:"pre-wrap"}}>{wordnet.license}</p></details>
        {warning && <p role="alert">Settings apply only until reload. Browser storage unavailable.</p>}
      </section>}
    </dialog>
  </>
}

function matchesChild(row,query){
  return !!query && [row.related,row.compounds].some(list=>list?.some(child=>
    foldWord(child.english.replace(/\d+$/,''))===foldWord(query) || matchesChild(child,query)))
}

function readingLength(row){
  const senses=[...row.definition,...(row.pdfBlocks || [])]
  const children=[...(row.related || []),...(row.compounds || [])]
  return senses.reduce((n,d)=>n+1+(d.examples?.length || 0),0)
    +(row.phrases?.length || 0)+(row.entryExamples?.length || 0)
    +children.reduce((n,child)=>n+1+readingLength(child),0)
}

function Results({rows,query,...props}){
  const groups=[]
  for(const row of rows){
    const previous=groups.at(-1)
    const base=row.english.replace(/\d+$/,'')
    if(query && previous && base===previous.base && base!==row.english)previous.rows.push(row)
    else groups.push({base,rows:[row]})
  }
  return groups.map(group=><ResultGroup key={entryKey(group.rows[0])} rows={group.rows} query={query} {...props}/>)
}

function ResultGroup({rows,query,rate,savedIds,onFavorite,onWord}){
  const compact=rows.reduce((n,row)=>n+readingLength(row),0)>=6
  const container=React.useRef(null)
  const [expanded,setExpanded]=useState(false)
  const sections=()=>[...container.current.querySelectorAll('details')]
  const toggleAll=()=>{
    for(const section of sections())section.open=!expanded
    setExpanded(!expanded)
  }
  return <div className={compact?"foldable":"shortResult"} ref={container}
    onToggleCapture={()=>setExpanded(sections().every(section=>section.open))}>
    {compact && <button className="foldToggle" data-expanded={expanded} onClick={toggleAll}>{expanded?'Collapse all':'Expand all'}</button>}
    {rows.map((row,i)=>{
      const entry=<Entry key={entryKey(row)} row={row} onWord={onWord} compact={compact} query={query} open={!!query && !compact && i===0}
        rate={rate} favorite={savedIds.has(entryKey(row))} onFavorite={onFavorite}/>
      return compact && i>0 ?
        <details key={entryKey(row)} className="foldGroup"><summary><span>{displayHeadword(row.english)} {row.definition[0]?.partOfSpeech}</span></summary>{entry}</details>
        : entry
    })}
  </div>
}

function DailyWord({change,rate,savedIds,onFavorite}){
  const [today,setToday]=useState(()=>new Date())
  const [item,setItem]=useState(null)
  const month=today.getMonth(),day=today.getDate()
  const date=[month+1,day].map(n=>String(n).padStart(2,'0')).join('-')
  const words=months[month]
  const word=occasions[date] || words[(day-1)%words.length]
  useEffect(()=>{
    const next=new Date(today.getFullYear(),month,day+1)
    const timer=setTimeout(()=>setToday(new Date()),Math.max(0,next-Date.now()))
    return ()=>clearTimeout(timer)
  },[today,month,day])
  useEffect(()=>{
    const abort=new AbortController()
    async function load(){
      try{
        const response=await fetch(API_URL+'/api/search?'+new URLSearchParams({q:word,mode:'en'}),{signal:abort.signal})
        if(!response.ok)return
        const {items}=await response.json()
        for(const row of items){
          const sense=row.definition.find(d=>d.falamMeaning && d.examples?.[0]?.english)
          if(sense && !abort.signal.aborted){
            setItem({word,row,sense})
            break
          }
        }
      }catch{ /* Keep search available when the daily entry is offline. */ }
    }
    load()
    return ()=>abort.abort()
  },[word])
  if(item?.word!==word)return null
  return <section className="daily" aria-label="Word of the day">
    <div className="dailyLabel"><Icon name="Sunrise"/>Word of the day<span/>
      <Icon name="Calendar"/><time>{today.toLocaleDateString('en-US',{month:'long',day:'numeric'})}</time>
    </div>
    <Entry row={item.row} daily={item.sense} rate={rate} onFavorite={onFavorite}
      favorite={savedIds.has(entryKey(item.row))} onWord={()=>change({q:word,letter:'',browse:false})}/>
  </section>
}

export function App(){
  const [settings,update]=useState(preferences)
  const reader=React.useRef(null)
  useEffect(()=>{
    const keyboard=e=>{if(e.key==='Tab')reader.current?.setAttribute('data-keyboard','')}
    document.addEventListener('keydown',keyboard)
    return ()=>document.removeEventListener('keydown',keyboard)
  },[])
  const [mobile,setMobile]=useState(()=>window.matchMedia?.('(max-width: 720px)').matches ?? false)
  useEffect(()=>{
    const screen=window.matchMedia?.('(max-width: 720px)')
    if(!screen)return
    const resize=()=>setMobile(screen.matches)
    screen.addEventListener('change',resize)
    return ()=>screen.removeEventListener('change',resize)
  },[])
  const sizeKey=mobile?'mobileSize':'size'
  const fontSize=mobile
    ? (Number.isInteger(settings.mobileSize) && settings.mobileSize>=14 && settings.mobileSize<=26 ? settings.mobileSize : 16)
    : settings.size
  useEffect(()=>{
    window.speechSynthesis?.getVoices()
  },[])

  const [state,set]=useState(initial)

  const [savedView,setSavedView]=useState(false)
  const [favorites,setFavorites]=useState(loadFavorites)
  const [filter,setFilter]=useState('')

  const [suggest,setSuggest]=useState(false)
  const [storageError,setStorageError]=useState(false)
  const savedIds=new Set(favorites.map(entryKey))
  const favoriteQuery=foldWord(filter)
  const matching=favorites.filter(row=>(!filter.trim() || favoriteQuery) && [row,...(row.related||[]),...(row.compounds||[])].some(item=>foldWord(item.english).includes(favoriteQuery) || foldWord(item.text).includes(favoriteQuery)))
  const toggleFavorite=row=>{
    const id=entryKey(row)
    const next=savedIds.has(id)?favorites.filter(item=>entryKey(item)!==id):[row,...favorites]
    try{
      localStorage.setItem(favoriteKey,JSON.stringify(next))
      setFavorites(next)
      setStorageError(false)
    }catch{
      setStorageError(true)
    }
  }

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

  const cache=React.useRef(new Map())
  const [result,save]=useState(null)
  const [error,fail]=useState(false)
  const [attempt,retry]=useState(0)

  useEffect(()=>{
    const back=()=>{setSavedView(false);setSuggest(false);set(initial())}

    window.addEventListener('popstate',back)

    return ()=>window.removeEventListener('popstate',back)
  },[])

  useEffect(()=>{
    if(idle){
      history.replaceState(null,'',location.pathname)
      return
    }
    const abort=new AbortController()

    const request=async()=>{
      try{
        const params=new URLSearchParams({q:state.q,letter:state.letter,page:state.page})
        if(state.browse)params.set('browse','all')

        if(suggest)params.set('suggest','1')
        const key=params.toString()
        let json=cache.current.get(key)
        if(!json){
        const response=await fetch(
          `${API_URL}/api/search?${params}`,
          {signal:abort.signal}
        )

        if(!response.ok)throw Error()

        json=await response.json()
        if(abort.signal.aborted)return
        if(cache.current.size>=50)cache.current.delete(cache.current.keys().next().value)
        cache.current.set(key,json)
        }

        save(previous=>{
          if(state.q && state.page>1 && previous?.state.q===state.q && previous.page+1===json.page){
            return {...json,state,suggest,items:[...previous.items,...json.items]}
          }
          return {...json,state,suggest}
        })
        fail(false)

        if(suggest)return
        if(state.q)params.set('page','1')
        history.replaceState(null,'','?'+params)
      }catch(e){
        if(e.name!=='AbortError')fail(true)
      }
    }
    const timer=suggest?setTimeout(request,65):null
    if(!suggest)request()

    return ()=>{
      clearTimeout(timer)
      abort.abort()
    }
  },[state,attempt,idle,suggest])

  useEffect(()=>{
    const q=state.q.trim()
    if(suggest || savedView || !q || result?.state!==state || !result.total)return
    const timer=setTimeout(()=>{
      setRecent(old=>[q,...old.filter(word=>word.toLowerCase()!==q.toLowerCase())].slice(0,6))
    },700)
    return ()=>clearTimeout(timer)
  },[state,result,savedView,suggest])

  const words=suggest && result?.state===state?suggestions(result.suggestions ?? result.items,state.q):[]
  const change=patch=>{
    setSuggest(false)
    fail(false)
    set({...state,page:1,...patch})
  }

  const lookupSynonym=word=>{
    setSavedView(false)
    change({q:word,letter:'',browse:false})
    window.scrollTo(0,0)
  }

  const landing=!savedView && (idle || suggest)
  const searchLabel=savedView?'Search favorites':'Search English or Chin'

  const turn=page=>{
    change({page})
    window.scrollTo(0,0)
  }

  return (
    <main className="reader" ref={reader} onPointerDown={e=>e.currentTarget.removeAttribute('data-keyboard')}
      data-landing={landing} data-theme={settings.theme} style={{'--size':fontSize+'px'}}>
      <h1><a aria-label={savedView?"Favorites":"English ↔ Chin (Falam) Dictionary"} className="homeTitle" href={location.pathname} onClick={e=>{
        e.preventDefault()
        setSavedView(false)
        change({q:'',letter:'',browse:false})
      }}>{savedView?'Favorites':<>
        <svg className="readerBook" viewBox="0 0 80 52" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinejoin="round" aria-hidden="true">
          <path d="M40 12Q29 2 9 5V38Q27 35 40 45Q53 35 71 38V5Q51 2 40 12V45"/>
          <path d="M9 11H3V46H34Q40 52 46 46H77V11H71"/>
        </svg>
        <span className="languages">English ↔ Chin (Falam)</span>{' '}
        <span className="dictionaryTitle">{[...'Dictionary'].map((letter,i)=><span key={i}>{letter}</span>)}</span>
      </>}</a></h1>
      <div className="readerBody">
      <header className="readerNav">
        <Menu {...{settings,update,fontSize,sizeKey,savedView,change,recent,setRecent,state}}
          setSavedView={value=>{setFilter('');setSavedView(value)}}/>

      </header>
      <div className="readerContent">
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
            autoComplete="off" enterKeyHint="search"
            id="query" aria-label={searchLabel}
            placeholder={searchLabel}
            value={savedView?filter:state.q}
            maxLength={150}
            onKeyDown={e=>{
              if(savedView || e.nativeEvent.isComposing)return
              if(e.key==='Enter'){setSuggest(false);e.currentTarget.blur()}
              if(e.key==='Escape')change({q:''})
            }}
            onChange={e=>{
              if(savedView)return setFilter(e.target.value)
              change({q:e.target.value,browse:false,letter:''})
              setSuggest(true)
            }}
          />

          {(savedView?filter:state.q) && (
            <button
              onClick={()=>savedView?setFilter(''):change({q:''})}
              aria-label="Clear search"
            >
              ×
            </button>
          )}
          {!savedView && <button className="submitWord" aria-label="Search" onClick={()=>{
            if(!state.q.trim())document.getElementById('query').focus()
            else setSuggest(false)
          }}>
            <span>Search</span>
            <svg viewBox="0 0 24 24" width="23" height="23" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>
            </svg>
          </button>}
        </div>
      </div>

      {idle && !savedView && <DailyWord change={change} rate={settings.speed} savedIds={savedIds} onFavorite={toggleFavorite}/>}
      <div className="readingPane">
      {storageError && <p role="alert">Could not update favorites. Check browser storage or free up space.</p>}
      {savedView?(
        <section aria-label="Saved words">
          {!matching.length && <p role="status">{favorites.length?'No matching favorites.':'Tap the star beside a word to save it here.'}</p>}
          {matching.map((row,i)=><Entry key={entryKey(row)} row={row} open={i===0}
            rate={settings.speed} favorite collapsible onWord={lookupSynonym} onFavorite={toggleFavorite}/>)}
        </section>
      ):idle?null:error?(
        <p role="alert">
          Search unavailable.{' '}
          <button onClick={()=>retry(attempt+1)}>
            Try again
          </button>
        </p>
      ):!result || result.state!==state || result.suggest!==suggest?(
        suggest?null:<p role="status">Searching…</p>
      ):(
        <>
          {words.length>0 && <section aria-label="Search suggestions" className="suggestions">
            {words.map(word=><button className="prior" key={word} onClick={()=>change({q:word})}>
              <span>{highlightPrefix(word,state.q)}</span>
              <span aria-hidden="true">↖</span>
            </button>)}
          </section>}
          {suggest && !words.length && <button className="prior" onClick={()=>setSuggest(false)}>{state.q}</button>}
          {!suggest && <>
          {!state.q && <div className="meta" role="status">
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
          </div>}

          {state.q.trim() && <SearchHelp query={state.q.trim()} matches={result.total>0}
            corrections={result.corrections} onWord={lookupSynonym}/>}
          {!result.total && !state.q.trim() && (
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

          <Results onWord={lookupSynonym} rows={result.items} query={state.q} rate={settings.speed}
            savedIds={savedIds} onFavorite={toggleFavorite}/>

          {state.q && result.page<result.pages &&
            <button className="more" onClick={()=>change({page:result.page+1})}>Show more matches</button>}
          {!state.q && result.pages>1 && (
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
          </>}
        </>
      )}

      </div>
      </div>
      </div>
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

export default App
export { Review }
