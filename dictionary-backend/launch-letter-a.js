const {spawn} = require('node:child_process')
const path = require('node:path')
const {setTimeout: delay} = require('node:timers/promises')
const url='http://127.0.0.1:5189/'
async function ready(){
  try{
    const res=await fetch(url+'api/search?q=A-OK&mode=en',{signal:AbortSignal.timeout(1600)})
    return res.ok && (await res.json()).items[0].english==='A-OK'
  }catch{return false}
}
async function run(){
  if(!(await ready())){
    const server=spawn(process.execPath,[path.join(__dirname,'letter-a.js')],{stdio:'inherit'})
    let ok=false
    for(let i=0;i<180 && server.exitCode===null;i++){
      await delay(350)
      if(await ready()){ok=true;break}
    }
    if(!ok)throw new Error('Check local MongoDB and the A-Z import.')
    console.log('Keep this window open while using the dictionary.')
  }
  console.log(url)
  spawn('explorer.exe',[url],{stdio:'ignore',windowsHide:true}).on('error',()=>console.log('Open '+url))
}
run().catch(e=>{console.error(e.message);process.exitCode=1})
