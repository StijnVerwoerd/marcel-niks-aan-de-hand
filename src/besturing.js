import { clamp } from './vormen.js'

export const buttons = {
  jump:['Spatie','✕'], boost:['Shift','□'], use:['E','△'], fly:['F','○'],
  shock:['X','R1'], enjoy:['Q','L1'], reset:['R','L3'], down:['C','L2']
}
const codes = {Space:'jump',ShiftLeft:'boost',ShiftRight:'boost',KeyE:'use',
  KeyF:'fly',KeyX:'shock',KeyR:'reset',KeyQ:'enjoy',KeyC:'down',
  ArrowUp:'up',ArrowDown:'back',ArrowLeft:'left',ArrowRight:'right',
  KeyW:'up',KeyS:'back',KeyA:'left',KeyD:'right'}
const padButtons = ['jump','fly','boost','use','enjoy','shock','down',null,null,'pause','reset']
export function controls({active,menu,pause,change}){
  let held={}, once={}, prev={}, mode=matchMedia('(pointer:coarse)').matches?'touch':'key'
  let turn=0, gas=0, dx=0, dy=0, drag=null
  const touches=new Map()
  const knob=document.querySelector('#stick div')
  const stick=knob.parentNode
  const canvas=document.querySelector('#game')
  let canReadPads=typeof navigator.getGamepads==='function'
  function setMode(m){
    if(mode===m)return
    mode=m
    document.body.classList.remove('pad')
    document.querySelectorAll('.pad-focus').forEach(el=>el.classList.remove('pad-focus'))
    change()
  }
  function key(k,down){
    if (down && !held[k])once[k]=true
    held[k]=down
  }
  function clear(){
    held={};once={}
    touches.clear()
    gas=turn=dx=dy=0
    drag=null
    knob.style.transform=''
  }
  window.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey)return
    setMode('key')
    if(e.code==='Escape'){
      if(!e.repeat)pause()
      return
    }
    if(active()){
      if(codes[e.code]){
        e.preventDefault()
        if(!e.repeat)key(codes[e.code],true)
      }else if(e.code==='KeyP'&&!e.repeat)pause()
    }else if(['ArrowDown','ArrowUp','ArrowLeft','ArrowRight'].includes(e.code)){
      e.preventDefault()
      menu(e.code==='ArrowDown'||e.code==='ArrowRight'?'next':'prev')
    }else if((e.code==='Enter'||e.code==='Space')&&!e.repeat&&
      (!document.activeElement?.matches('button,a')||document.querySelector('.pad-focus'))){
      e.preventDefault()
      menu('select')
    }
  })
  window.addEventListener('keyup',e=>key(codes[e.code],false))
  window.addEventListener('blur',clear)
  window.addEventListener('pointerdown',e=>setMode(e.pointerType==='touch'?'touch':'key'),true)
  canvas.onpointerdown=e=>{
    canvas.setPointerCapture(e.pointerId)
    drag=e
  }
  canvas.onpointermove=e=>{
    if(!drag||e.pointerId!==drag.pointerId)return
    dx+=(drag.clientX-e.clientX)*.007
    dy+=(e.clientY-drag.clientY)*.005
    drag=e
  }
  canvas.onlostpointercapture=()=>drag=null
  function moveStick(e){
    const r=stick.getBoundingClientRect()
    const x=(e.clientX-r.left-r.width/2)/(.32*r.width)
    const y=(e.clientY-r.top-r.height/2)/(.32*r.height)
    const norm=Math.max(1,Math.hypot(x,y))
    knob.style.transform=`translate(${x/norm*72}%,${y/norm*72}%)`
    turn=Math.abs(x)<.23?0:clamp(x,-1,1)
    gas=clamp(-y,-1,1)
  }
  stick.onpointerdown=e=>{stick.setPointerCapture(e.pointerId);moveStick(e)}
  stick.onpointermove=e=>{if(stick.hasPointerCapture(e.pointerId))moveStick(e)}
  stick.onlostpointercapture=()=>{turn=gas=0;knob.style.transform=''}
  document.querySelector('#prompt').onpointerdown=e=>{
    const action=e.currentTarget.dataset.key
    if(action)once[action]=true
  }
  document.querySelector('#touchButtons').onpointerdown=e=>{
    const el=e.target.closest('button')
    if(!el)return
    key(el.dataset.key,true)
    touches.set(e.pointerId,el.dataset.key)
    el.setPointerCapture(e.pointerId)
  }
  // The HUD may change while a thumb is pressing a button (e.g. after repair).
  // Listen on window so the old element need not still be attached at release.
  function release(e) {
    const k=touches.get(e.pointerId)
    if(k){touches.delete(e.pointerId);key(k,false)}
  }
  window.addEventListener('pointerup',release,true)
  window.addEventListener('pointercancel',release,true)
  function read(dt) {
    let horizontal=turn, vertical=gas
    let pad
    if(canReadPads){
      try{pad=Array.from(navigator.getGamepads()).find(p=>p?.connected)}
      catch{canReadPads=false}
    }
    const down={...held}
    if(pad) {
      const axis=i=>Math.abs(pad.axes[i])>.17 ? pad.axes[i] : 0
      const now={}
      padButtons.forEach((s,i)=>{if(s)now[s]=!!pad.buttons[i]?.pressed})
      now.next=axis(1)>.55||axis(0)>.55||pad.buttons[13]?.pressed||pad.buttons[15]?.pressed
      now.prev=axis(1)<-.55||axis(0)<-.55||pad.buttons[12]?.pressed||pad.buttons[14]?.pressed
      if(Object.values(now).some(Boolean)||axis(0)||axis(1)||pad.buttons[7]?.pressed)setMode('pad')
      if(active()){
        horizontal+=axis(0)
        vertical+=-axis(1)+(pad.buttons[7]?.value||0)
        dx+=axis(2)*2.5*dt
        dy+=axis(3)*dt
        for (const k in now){
          if(!now[k])continue
          down[k]=true
          if(!prev[k])once[k]=true
        }
        if(once.pause)pause()
      }else{
        if(now.next&&!prev.next)menu('next')
        if(now.prev&&!prev.prev)menu('prev')
        if(now.jump&&!prev.jump)menu('select')
        if(now.fly&&!prev.fly||now.pause&&!prev.pause)pause()
      }
      prev=now
    }else if(mode==='pad'){setMode('key');prev={}}
    horizontal+=(+!!held.right)-(+!!held.left)
    vertical+=(+!!held.up)-(+!!held.back)
    const state={down,pressed:once,turn:clamp(horizontal,-1,1),gas:clamp(vertical,-1,1),dx,dy,drag:!!drag}
    dx=dy=0;once={}
    return state
  }
  return {read,clear,get mode(){return mode}}
}
