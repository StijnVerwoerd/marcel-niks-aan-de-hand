import { buttons } from './besturing.js'
import { clamp, PI } from './vormen.js'
import { Vector3 } from 'three'

export const el=id=>document.getElementById(id)
export const icon=id=>`<svg aria-hidden="true"><use href="#i-${id}"/></svg>`
export const names=['lach','kalm','grijns']
export const greetings=['Fantastisch','Precies','Bizar','Exact','Ongelofelijk']
export function label(key,mode) {
  if(key==='move')return mode==='pad'?'L':'WASD'
  return buttons[key][mode==='pad'?1:0]
}
const tasks={photo:'Fotografeer de ',board:'Pak je snowboard',finish:'Bereik het uitzichtpunt',
  ramp:'Vlieg over de schans',block:'Verpulver de rotsen',gate:'Ga door de poort'}

export function HUD(level,info,count,audio){
  const project=new Vector3()
  let cached='',hint='',speech=0,display=0,view='',hold=0,pending=null,greet=true,preview=0
  let face=0,call=0
  const sayEl=el('say'), tip=el('tips'), prompt=el('prompt'), pin=el('waypoint')
  const burst=sayEl.querySelector('.pow'), remark=sayEl.querySelector('span')
  const motion=!matchMedia('(prefers-reduced-motion: reduce)').matches
  el('place').innerHTML=`${icon('pin')} ${info.location}`
  const banner=el('banner')
  banner.firstElementChild.textContent=`Hoofdstuk 0${level+1}`
  banner.lastElementChild.textContent=info.name
  const picture=el('print')
  for(const n of [sayEl,tip,prompt,pin,banner,picture,el('droneView')]) n.hidden=true
  function photo({name,src}){
    picture.firstElementChild.src=src
    picture.lastElementChild.textContent=name
    picture.hidden=false
    preview=2.24
    if(motion)picture.animate([{translate:'120% -18%',rotate:'14deg'},{translate:'-4% 2%',rotate:'-6deg',offset:.72},
      {translate:'0 0',rotate:'0deg'}],{duration:480,easing:'ease-out'})
  }
  function say(line,expression=0,duration=3) {
    const tag=line.match(/^(precies|exact|bizar|ongelofelijk|fantastisch|niks aan de hand)[.!]?/i)
    if(hold>0){
      if(tag&&tag[1]!==burst.firstElementChild.textContent.slice(0,-1))pending=[line,expression,duration]
      return false
    }
    if(tag){
      const word=tag[1]
      const key=word.toLowerCase().split(' ')[0]
      burst.firstElementChild.textContent=word+(key==='niks'?'.':'!')
      burst.dataset.sound=key
      audio.speak(key)
      hold=1.38
      call=.92
      pending=null
    }else call=0
    face=expression
    burst.hidden=!tag
    remark.textContent=tag?line.slice(tag[0].length).trim():line
    sayEl.classList.toggle('catch',!!tag)
    sayEl.firstElementChild.src=`beelden/${names[expression]}.webp`
    sayEl.hidden=false
    if(motion){
      sayEl.animate([{scale:'.38',rotate:'-12deg'},{scale:'1.11',rotate:'2deg',offset:.61},{scale:'1',rotate:'0deg'}],
        {duration:280,easing:'ease-out'})
    }
    speech=tag?Math.max(duration,2.1):duration
    return true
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
    const changed=cached!==next
    if(changed){
      cached=next
      el('task').textContent=crashed?'Repareer de auto':broken?'Camera vastgelopen!':
        tasks[stop.type]+stop.kind
      el('score').textContent=`${index} / ${count}`
      el('progress').style.width=`${100*index/count}%`
      el('droneView').hidden=!drone
      const actions={move:type==='car'?'Rijden':drone?'Vliegen':'Bewegen'}
      if(level&&type!=='board'&&!broken)actions.fly=drone?'Terug':'Drone'
      if(drone)actions.down='Omlaag'
      else if(!broken)actions.enjoy='Genieten'
      if(level===2&&!drone||broken)actions.shock='Schokgolf'
      if(crashed||stop.type==='photo'&&!broken)actions.use=level?'Foto':'Herstel'
      actions.boost='Boost'
      actions.jump=drone?'Omhoog':type==='mech'?'Raket':'Sprong'
      if(mode==='touch') {
        delete actions.move
        el('touchButtons').classList.toggle('odd',!!(Object.keys(actions).length%2))
        el('touchButtons').innerHTML=Object.entries(actions).map(([k,a])=>
          `<button data-key="${k}">${k==='boost'?icon('bolt'):k==='use'&&level?icon('cam'):''}${a}</button>`).join('')
      }else{
        el('keys').innerHTML=Object.entries(actions).map(([k,a])=>
          `<span><kbd>${label(k,mode)}</kbd> ${a}</span>`).join('')
      }
    }
    banner.hidden=time>2.55||speech>0
    speech-=dt;hold-=dt;preview-=dt;call-=dt
    picture.hidden=preview<=0
    if(pending&&hold<=0)say(...pending)
    if(greet&&time>2.66){
      greet=false
      if(speech<=0&&index===0&&Math.abs(g.speed)<.5&&!drone)say(
        ['Fantastisch! We gaan een blokje om.','Precies! Daar is de beer.','Bizar! Wandelschoenen met raketten.'][level],0,2.53)
    }
    sayEl.hidden=speech<=0
    el('wind').hidden=!motion||!g.boost
    const key=(k,t)=> mode==='touch'?`<b>${t}</b>`:`<kbd>${label(k,mode)}</kbd> ${t}`
    let msg='',guide=''
    if(crashed)msg=key('use','Auto repareren')
    else if(broken)msg=key('shock','Schokgolf')+' Camera resetten'
    else if(stop.type==='photo'&&g.distance<=(drone?31:22))msg=key('use','Foto')+` van de ${stop.kind} maken`
    else if(drone&&stop.type!=='photo')msg=key('fly','Terug')+' naar Marcel'
    else if(stop.type==='block'&&g.distance<32)msg=key('shock','Schokgolf')+' op de rotsen'
    else if(g.distance>40 && Math.abs(g.angle)>PI*.68)guide='Even omdraaien!'
    else if(time>2.55 && index===0 && (time<10||Math.abs(g.speed)<.5)){
      guide=level===0?'Volg het zandpad naar de schans!':level===1?'Ga dichterbij of vlieg met je drone.':'Gebruik je schokgolf bij de rotsen.'
    }else if(type==='board' && index===4)guide='Stuur door de poorten naar het dal.'
    if(changed||hint!==msg){
      prompt.innerHTML=hint=msg
      prompt.hidden=!msg
      prompt.dataset.key=crashed||msg&&stop.kind&&!broken?'use':broken||msg&&stop.type==='block'&&!drone?'shock':drone&&msg?'fly':''
      el('touchButtons').querySelectorAll('button').forEach(btn=>btn.classList.toggle('now',btn.dataset.key===prompt.dataset.key))
    }
    tip.hidden=!guide||!!msg||!!g.slow||speech>0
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
      const wideTouch=mode==='touch'&&camera.aspect>1
      const minHeight=wideTouch&&horizontal<-.36&&speech>0?58:
        mode==='touch'&&camera.aspect<1&&speech>0?31:24
      pin.style.top=`${clamp(across?46:50-project.y*50,minHeight,64)}%`
      pin.className=across?direction>0?'right':'left':''
      pin.lastElementChild.textContent=`${Math.round(g.distance)} m`
    }
  }
  return {render,say,flash,photo,
    get busy(){return speech>0},
    get expression(){return speech>0?face:0},
    get speaking(){return clamp(call*3,0,1)}
  }
}
