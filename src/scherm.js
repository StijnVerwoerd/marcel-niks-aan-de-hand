import { buttons } from './besturing.js'
import { clamp, PI } from './vormen.js'
import { Vector3 } from 'three'

export const el=id=>document.getElementById(id)
export const icon=id=>`<svg aria-hidden="true"><use href="#i-${id}"/></svg>`
export const names=['lach','kalm','grijns']
export function label(key,mode) {
  if(key==='move')return mode==='pad'?'L':'WASD'
  return buttons[key][mode==='pad'?1:0]
}
const tasks={photo:'Fotografeer de ',board:'Pak je snowboard',finish:'Bereik het uitzichtpunt',
  ramp:'Vlieg over de schans',block:'Verpulver de rotsen',gate:'Ga door de poort'}

export function HUD(level,info,count){
  const project=new Vector3()
  let cached='',hint='',speech=0,display=0,view='',gesture=''
  const sayEl=el('say'), tip=el('tips'), prompt=el('prompt'), pin=el('waypoint')
  el('place').innerHTML=`${icon('pin')} ${info.location}`
  const banner=el('banner')
  banner.firstElementChild.textContent=`Hoofdstuk 0${level+1}`
  banner.lastElementChild.textContent=info.name
  for(const n of [sayEl,tip,prompt,pin,banner,el('droneView')]) n.hidden=true
  function say(line,expression=0,duration=3) {
    sayEl.firstElementChild.src=`beelden/${names[expression]}.webp`
    sayEl.lastElementChild.textContent=line
    sayEl.hidden=false
    speech=duration
  }
  function flash(color='white'){
    const node=el('flash')
    node.style.background=color
    node.animate([{opacity:.85},{opacity:0}],{duration:380})
  }
  function render(g,camera,target,dt,mode){
    const {index,mode:vehicle,stop,drone,broken,crashed,energy,eaten,time}=g
    const type=drone?'drone':vehicle
    const next=[mode,type,index,crashed,broken].join()
    if(cached!==next){
      cached=next
      el('task').textContent=crashed?'Repareer de auto':broken?'Camera vastgelopen!':
        tasks[stop.type]+stop.kind
      el('score').textContent=`${index} / ${count}`
      el('progress').style.width=`${100*index/count}%`
      el('droneView').hidden=!drone
      const actions={move:type==='car'?'Rijden':drone?'Vliegen':'Bewegen',
        jump:drone?'Omhoog':type==='mech'?'Raket':'Sprong',boost:'Bizar',enjoy:'Genieten'}
      if(drone)actions.down='Omlaag'
      if(level===2||broken)actions.shock='Schokgolf'
      if(!level||stop.type==='photo')actions.use=level?'Foto':'Herstel'
      if(level&&type!=='board')actions.fly=drone?'Terug':'Drone'
      if(mode==='touch') {
        delete actions.move
        el('touchButtons').innerHTML=Object.entries(actions).map(([k,a])=>
          `<button data-key="${k}">${a}</button>`).join('')
      }else{
        el('keys').innerHTML=Object.entries(actions).map(([k,a])=>
          `<span><kbd>${label(k,mode)}</kbd> ${a}</span>`).join('')
      }
    }
    banner.hidden=time>2.55
    if(speech>0)speech-=dt
    sayEl.hidden=speech<=0
    const key=(k,t)=> mode==='touch'?`<b>${t}</b>`:`<kbd>${label(k,mode)}</kbd> ${t}`
    let msg='',guide=''
    if(crashed)msg=key('use',mode==='touch'?'Herstel':'Precies!')+' Auto repareren'
    else if(broken)msg=key('shock','Schokgolf')+' Camera resetten'
    else if(stop.type==='photo'&&g.distance<=(drone?31:22))msg=key('use','Foto')+` van de ${stop.kind} maken`
    else if(drone&&stop.type!=='photo')msg=key('fly','Terug')+' naar Marcel'
    else if(stop.type==='block'&&g.distance<32)msg=key('shock','Schokgolf')+' op de rotsen'
    else if(g.distance>40 && Math.abs(g.angle)>PI*.68)guide='Even omdraaien!'
    else if(time>2.55 && index===0 && (time<10||Math.abs(g.speed)<.5)){
      guide=level===0?'Volg het zandpad naar de schans!':level===1?'Ga dichterbij of vlieg met je drone.':'Gebruik je schokgolf bij de rotsen.'
    }else if(type==='board' && index===4)guide='Stuur door de poorten naar het dal.'
    if(mode==='touch'){
      const current=crashed||msg&&stop.kind&&!broken?'use':broken||msg&&stop.type==='block'&&!drone?'shock':drone&&msg?'fly':''
      if(current!==gesture||!el('touchButtons').querySelector('.now')){
        gesture=current
        el('touchButtons').querySelectorAll('button').forEach(btn=>btn.classList.toggle('now',btn.dataset.key===gesture))
      }
    }
    if(hint!==msg){
      prompt.innerHTML=hint=msg
      prompt.hidden=!msg
    }
    tip.hidden=!guide||!!msg||!!g.slow
    if(tip.textContent!==guide)tip.textContent=guide
    el('hud').classList.toggle('slow',g.slow)
    if(view!==type||display<=0){
      view=type
      display=.075
      el('energy').style.setProperty('--energy',`${energy}%`)
      el('items').textContent=`× ${eaten}`
      el('speed').innerHTML=drone?`${Math.round(drone.alt)} <small>m hoog</small>`:
        `${Math.round(Math.abs(g.speed)*3.6)} <small>km/u</small>`
    }
    display-=dt
    const {x,s,y}=target
    project.set(x,y+(stop.kind?3.4:10.4),-s).project(camera)
    const across=project.z>1||Math.abs(project.x)>.86
    const direction=g.angle>0?1:-1
    pin.hidden=crashed||broken||(g.distance<10&&!across)||time<1.6
    if(!pin.hidden){
      const horizontal=across?direction*.84:project.x
      pin.style.left=`${50+horizontal*50}%`
      pin.style.top=`${across?46:clamp(50-project.y*50,24,64)}%`
      pin.className=across?direction>0?'right':'left':''
      pin.lastElementChild.textContent=`${Math.round(g.distance)} m`
    }
  }
  return {render,say,flash}
}
