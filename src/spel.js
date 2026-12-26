import { WebGLRenderer, PCFSoftShadowMap } from 'three'
import { marcel } from './marcel.js'
import { sound } from './geluid.js'
import { controls } from './besturing.js'
import { el, icon, greetings } from './scherm.js'
import { chapters } from './wereld.js'
import { adventure } from './avontuur.js'

const saved=key=>{try{return localStorage.getItem('marcel.'+key)}catch{return null}}
const save=(key,value)=>{try{localStorage.setItem('marcel.'+key,value)}catch{}}
let level=0, run, renderer, model, phase='home', previous=0, introStart=0, ready=false
let back, activeMenu='', renderScale=1, avgFrame=16, sampleCount=0
const audio=sound(saved('sound')!=='0')
const options={assist:saved('assist')!=='0',motion:!matchMedia('(prefers-reduced-motion: reduce)').matches}
const active=()=>phase==='game'&&!activeMenu
const input=controls({active,menu:navigate,pause:togglePause,change:inputMode})
const panel=el('panel')
const done=()=>Number(saved('finished'))||0
function inputMode(){
  document.body.classList.toggle('touch',input.mode==='touch')
}
inputMode()
function title(){
  const resume=Number(saved('next'))
  el('start').querySelector('span').textContent=resume?'Verder spelen':'Spelen'
  el('start').classList.toggle('saved',!!resume)
}
title()
function utility(id,image,text){
  const b=el(id)
  b.innerHTML=icon(image)
  b.title=text
  b.setAttribute('aria-label',text)
}
function soundButton(){
  utility('audio',audio.on?'sound':'mute',audio.on?'Geluid uit':'Geluid aan')
}
soundButton()
el('audio').onclick=()=>{save('sound',audio.toggle()?1:0);soundButton()}
let phrase=0, greetingTimer
el('speak').onclick=()=>{
  const word=greetings[phrase++%greetings.length]
  const bubble=el('greeting')
  bubble.dataset.sound=word.toLowerCase()
  audio.speak(bubble.dataset.sound)
  bubble.hidden=false
  bubble.firstElementChild.textContent=word+'!'
  clearTimeout(greetingTimer)
  greetingTimer=setTimeout(()=>bubble.hidden=true,1700)
}
el('screen').hidden=!document.fullscreenEnabled
el('screen').onclick=async()=>{
  try{
    if(document.fullscreenElement)await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  }catch{el('screen').hidden=true}
}
document.addEventListener('fullscreenchange',()=>{
  const full=document.fullscreenElement
  utility('screen',full?'small':'big',full?'Volledig scherm verlaten':'Volledig scherm')
})
function navigate(action){
  if(phase==='loading')return
  const buttons=[...(activeMenu?panel:phase==='intro'?el('intro'):el('home'))
    .querySelectorAll('button:not(.close,#speak)')].filter(n=>n.offsetWidth)
  if(phase==='home'&&!activeMenu)buttons.push(el('speak'))
  if(!buttons.length)return
  const current=document.querySelector('.pad-focus')
  const index=buttons.indexOf(current)
  if(action==='select')return buttons[Math.max(0,index)].click()
  current?.classList.remove('pad-focus')
  const next=buttons[index===-1?(action==='next'?0:buttons.length-1):
    (index+(action==='next'?1:-1)+buttons.length)%buttons.length]
  next.classList.add('pad-focus')
  next.focus({preventScroll:true})
  next.scrollIntoView({block:'nearest'})
}
function clear(){
  input.clear()
  document.activeElement?.blur()
  document.querySelectorAll('.pad-focus').forEach(n=>n.classList.remove('pad-focus'))
}
function close(){
  clear()
  activeMenu=''
  back=null
  panel.replaceChildren()
  el('modal').hidden=true
  el('home').inert=false
  el('tools').inert=false
}
function home(){
  close()
  run?.dispose();run=null
  phase='home'
  audio.motor(null)
  el('home').hidden=false
  for(const name of ['game','intro','hud','loading','pause'])el(name).hidden=true
  el('tools').hidden=false
  title()
}
function menu(name,heading,content,escape=close){
  clear()
  audio.motor(null)
  audio.hush()
  activeMenu=name
  el('modal').hidden=false
  el('home').inert=true
  el('tools').inert=true
  panel.className=name
  back=escape
  panel.innerHTML=`${escape?`<button class="circle close" aria-label="Sluiten">${icon('close')}</button>`:''}
    <h2 id="modalTitle">${heading}</h2>${content}`
  if(escape)panel.querySelector('.close').onclick=escape
  panel.scrollTop=0
}
el('modal').onclick=e=>{if(e.target===el('modal'))back?.()}
function button(key,name,image,primary=false){
  return `<button class="slab${primary?' go':''}" id="${key}">${icon(image)}${name}</button>`
}
function help(){
  const touch=input.mode==='touch'
  const rows=[
    ['Sturen en bewegen','WASD / pijlen','Linkerstick'],
    ['Gas / remmen','W / S','R2 / L2'],
    ['Rondkijken','Slepen','Rechterstick'],
    ['Camera centreren','V / dubbelklik','R3'],
    ['Fantastisch! Springen / stijgen','Spatie','Kruis'],
    ['Bizar! Extra snelheid','Shift','Vierkant'],
    ['Precies! Repareren / foto','E','Driehoek'],
    ['Drone starten / terug','F','Cirkel'],
    ['Drone laten dalen','C','L2'],
    ['Ongelofelijk! Schokgolf','X','R1'],
    ['Genieten in slow motion','Q','L1'],
    ['Terug naar het pad','R','L3'],
    ['Pauzeren','Esc / P','Options']
  ]
  const actions=touch?[
    ['Sturen en bewegen','Duimstick links'],
    ['Rondkijken','Veeg over het beeld'],
    ['Camera centreren','Dubbeltik op het beeld'],
    ['Springen / stijgen','Sprong of Raket'],
    ['Extra snelheid','Boost'],
    ['Auto repareren','Herstel'],
    ['Foto maken','Foto'],
    ['Camera resetten / rotsen breken','Schokgolf'],
    ['Drone starten / landen','Drone / Terug'],
    ['Vliegen','Omhoog / Omlaag'],
    ['Slow motion','Genieten'],
    ['Terug naar het pad','Pauzemenu']
  ]:rows
  menu('help','Besturing',`${touch?'<p class="phone">Houd de duimstick omhoog om vooruit te gaan. Bedien met je rechterduim de actieknoppen. Je kunt je telefoon ook draaien.</p>':''}<table>
    <thead><tr><th>Actie</th>${touch?'<th>Aanraken</th>':'<th>Toetsenbord</th><th>Controller</th>'}</tr></thead>
    <tbody>${actions.map(row=>`<tr>${row.map(cell=>`<td>${cell}</td>`).join('')}</tr>`).join('')}</tbody></table>
    <p>Houd ‘Boost’ vast voor extra snelheid. Pak snacks voor energie. Sta even stil en houd ‘Genieten’ vast om Marcel te laten zwaaien tijdens de wandeling.</p>
    <p>Stuurhulp volgt het pad als je recht vooruit gaat en remt af voor een foto. Je kunt dit uitzetten in het pauzemenu.</p>
    ${touch?'':'<p>Op een aanraakscherm stuur je met de linkerduim en gebruik je de knoppen rechts. Veeg om rond te kijken.</p>'}`,
    run?pause:close)
}
function choose(){
  menu('chapters','Hoofdstukken',`<div class="chaptersList">${chapters.map(({name,location,detail},i)=>
    `<button class="chapter"><span class="number">${done()&(1<<i)?'✓':'0'+(i+1)}</span>
     <span><small>${location}</small><strong>${name}</strong>${detail}</span>${icon('play')}</button>`).join('')}</div>`)
  panel.querySelectorAll('.chapter').forEach((btn,i)=>btn.onclick=()=>begin(i))
}
function pause(){
  menu('pause','Even pauze',`<div class="stack">
    ${button('resume','Verder spelen','play',true)}
    ${button('reset','Terug naar pad','pin')}
    ${button('assist','Stuurhulp','pad')}
    ${button('again','Opnieuw','retry')}
    ${button('explain','Besturing','pad')}
    ${button('return','Hoofdmenu','home')}</div>`)
  el('resume').onclick=close
  const assistance=()=>{el('assist').innerHTML=`${icon('pad')}Stuurhulp: ${options.assist?'aan':'uit'}`}
  assistance()
  el('assist').onclick=()=>{options.assist=!options.assist;save('assist',+options.assist);assistance()}
  el('again').onclick=()=>begin(level,false)
  el('reset').onclick=()=>{run.park();close()}
  el('explain').onclick=help
  el('return').onclick=home
}
function togglePause(){
  if(activeMenu)back?.()
  else if(active())pause()
  else if(phase==='intro')skip()
}
function finish({photos,eaten,crashes,level}) {
  const last=level===2
  phase='won'
  el('hud').hidden=true
  el('tools').hidden=true
  save('finished',done()|(1<<level))
  save('next',last?0:level+1)
  const detail=[
    `Auto ${crashes}× over de kop. Schade: € 0,00.`,
    'Drie dieren gefotografeerd. Geen enkel dier stond vrijwillig model.',
    '“Wat een uitzicht. Fantastisch!”'][level]
  menu('won',last?'Fantastisch!':'Hoofdstuk gehaald!',`
    <p>${detail}</p>
    <div class="album">${photos.map(({name,src})=>`<a href="${src}" download="Marcel-${name}.jpg" title="Foto opslaan">
      <img src="${src}" alt="${name}">${name} ↓</a>`).join('')}</div>
    <p>${eaten} snacks verzameld</p>
    <div class="stack">${button('next',last?'Naar de Indonesiër':'Volgend hoofdstuk','play',true)}
    ${button('return','Hoofdmenu','home')}</div>`,home)
  el('next').onclick=last?restaurant:()=>begin(level+1)
  el('return').onclick=home
}
function restaurant(){
  audio.play('goal')
  menu('restaurant','Weer niet thuis gegeten!',`
    <div class="dinner"><img src="beelden/lach.webp" alt="Marcel">
      <span>“Een rijsttafel en een 0,0’tje, graag.”</span></div>
    <p class="badge">★ &nbsp; Prestatie ontgrendeld &nbsp; ★</p>
    <p>Voor oom Marcel, die van elk ommetje een avontuur maakt.</p>
    <p>Van Stijn</p>
    ${button('return','Hoofdmenu','home',true)}`,home)
  el('return').onclick=home
}
function resize(){
  if(!renderer)return
  const w=innerWidth,h=innerHeight
  const pixels=matchMedia('(pointer:coarse)').matches?970000:2200000
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.8,Math.sqrt(pixels/(w*h)))*renderScale)
  renderer.setSize(w,h,false)
  run?.resize(w,h)
}
window.addEventListener('resize',resize)
function skip(){
  introStart=-1
  if(!ready){el('intro').hidden=true;el('loading').hidden=false;return}
  clear()
  phase='game'
  el('intro').hidden=el('loading').hidden=true
  for(const name of ['tools','hud','pause','game'])el(name).hidden=false
  previous=performance.now()
}
async function begin(chapter,morning=chapter===0){
  close()
  run?.dispose();run=null
  audio.init()
  audio.hush()
  el('greeting').hidden=true
  ready=false
  level=chapter
  phase=morning?'intro':'loading'
  el('home').hidden=el('tools').hidden=el('hud').hidden=el('game').hidden=true
  el('intro').hidden=!morning
  el('loading').hidden=morning
  introStart=performance.now()
  try{
    if(!renderer){
      renderer=new WebGLRenderer({canvas:el('game'),antialias:true,powerPreference:'high-performance'})
      renderer.shadowMap.enabled=true
      renderer.shadowMap.type=PCFSoftShadowMap
    }
    if(!model)model=await marcel()
    run=adventure(level,renderer,model,audio,finish,options)
    resize()
    ready=true
    save('next',level)
    if(!morning||introStart===-1)skip()
  }catch(err){
    console.error(err)
    home()
    menu('error','Ongelofelijk!',`<p>Het spel kon niet starten. Controleer je internetverbinding en of WebGL 2 aanstaat in je browser.</p>${button('retry','Opnieuw proberen','retry',true)}`)
    el('retry').onclick=()=>begin(level)
  }
}
el('help').onclick=help
el('chapters').onclick=choose
el('start').onclick=()=>begin(Number(saved('next'))||0)
el('skip').onclick=skip
el('pause').onclick=pause
document.addEventListener('click',e=>{
  if(e.target.closest('button')){audio.init();audio.play('tap')}
},true)
document.addEventListener('visibilitychange',()=>{if(document.hidden&&active())pause()})
function loop(now){
  const raw=now-previous
  previous=now
  const dt=Math.max(.001,Math.min(.075,raw/1000))
  const state=input.read(dt)
  if(phase==='intro'&&introStart!==-1&&now-introStart>4500)skip()
  if(active()){
    run.frame(dt,state,input.mode)
    avgFrame=.93*avgFrame+.07*raw
    if(++sampleCount>75){
      sampleCount=0
      const before=renderScale
      if(avgFrame>32)renderScale=Math.max(.65,renderScale*.84)
      else if(avgFrame<19)renderScale=Math.min(1,renderScale+.05)
      if(renderScale!==before){
        resize()
      }
    }
  }
  requestAnimationFrame(loop)
}
requestAnimationFrame(loop)
