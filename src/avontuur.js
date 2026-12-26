import * as T from 'three'
import { group, shadow, release, PI, abs, atan2, cos, sin, hypot, min, max, clamp, damp } from './vormen.js'
import { route, world } from './wereld.js'
import { terreinwagen, robot, animal, drone, snowboard } from './voertuigen.js'
import { HUD } from './scherm.js'

const wrap=a=>atan2(sin(a),cos(a))
const stats={
  car:{top:28,turn:1.75,view:8.6,eye:4.6,jump:9},
  walk:{top:6.5,turn:2.55,view:4.6,eye:2.63,jump:7},
  board:{top:21,turn:1.82,view:6.19,eye:3.39,jump:10},
  mech:{top:12,turn:1.87,view:10,eye:5.72,jump:16},
  drone:{top:16,turn:2.1,view:3.05,eye:1.21,jump:0}
}

// Pool the dust and sparks; a long off-road drive allocates no new WebGL buffers.
function particles(scene,level) {
  const capacity=84, pool=[]
  const geometry=new T.IcosahedronGeometry(1,0)
  const cloud=new T.InstancedMesh(geometry,new T.MeshBasicMaterial({transparent:true,opacity:.63,depthWrite:false}),capacity)
  cloud.frustumCulled=false
  const obj=new T.Object3D(), color=new T.Color()
  let cursor=0
  scene.add(cloud)
  for(let i=0;i<capacity;i++)pool.push({life:0})
  const rng=()=>Math.random()-.5
  function burst(x,y,s,count,scale=1,tint=[0xffda89,0xe6f8e9,0xffbc66][level]){
    for(let i=0;i<count;i++){
      const p=pool[cursor++%capacity]
      Object.assign(p,{x:x+rng()*1.91,y:y+.13,z:-s+rng(),vx:rng()*4*scale,vy:Math.random()*2.68*scale,
        vz:rng()*3.04*scale,size:(.124+Math.random()*.32)*scale,life:1,tint})
    }
  }
  function tick(dt){
    let n=0
    for(const p of pool){
      p.life-=dt*1.53
      if(p.life<=0)continue
      p.x+=dt*p.vx;p.y+=dt*p.vy;p.z+=dt*p.vz
      obj.position.set(p.x,p.y,p.z)
      obj.scale.setScalar(p.size*sin(p.life*2.7))
      obj.rotation.set(p.life,p.vy,p.vx)
      obj.updateMatrix()
      cloud.setMatrixAt(n,obj.matrix)
      cloud.setColorAt(n++,color.set(p.tint))
    }
    cloud.count=n;cloud.instanceMatrix.needsUpdate=true
    if(n)cloud.instanceColor.needsUpdate=true
  }
  return {burst,tick}
}

export function adventure(level,renderer,marcel,audio,finish){
  const track=route(level)
  const {height,path,info,stops}=track
  const hud=HUD(level,info,stops.length)
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(61,1,.075,750)
  const {atmosphere,food}=world(scene,track)
  const fx=particles(scene,level), photos=[]
  const pilot=group(scene), chassis=group(pilot)
  const car=level===0?terreinwagen(chassis):null
  const mech=level===2?robot(chassis):null
  const board=level===1?snowboard(chassis):null
  const scout=drone(scene)
  const blob=shadow(scene,level===0?1.64:level===1?.67:2.24,level===0?2.45:level===1?.78:1.79)
  const ring=new T.Mesh(new T.TorusGeometry(1,.024,6,56),new T.MeshBasicMaterial({color:0xffdd37,transparent:true}))
  ring.rotation.x=PI/2
  scene.add(ring)
  const animals=[]
  if(level===1){
    for(const stop of stops.slice(0,3)){
      const creature=animal(scene,stop.kind)
      creature.x=stop.x; creature.s=stop.s
      creature.shade=shadow(scene,1,1.14)
      creature.body.rotation.y=-PI*.82
      animals.push(creature)
      stop.creature=creature
    }
  }else if(!level){
    for(const [s,d] of [[45,-6],[46,-7],[161,5],[176,-4],[350,4],[523,-2]]){
      const fox=animal(scene,'vos')
      fox.x=path(s)+d;fox.s=s;fox.shade=shadow(scene,.62,.47)
      animals.push(fox)
    }
  }
  const g={
    mode:['car','walk','mech'][level],energy:100,eaten:0,index:0,time:0,speed:0,
    s:0,x:0,yaw:0,alt:0,vy:0,stop:stops[0],distance:0,angle:0,drone:null,crashed:false,broken:false
  }
  let face=0,faceTime=0,stride=0,spin=0,flips=0,crashOnLanding=false,shake=0,
    shock=0,roll=0,airTime=0,crashes=0,shutter=false,orbit=0,pitch=0,orbitHold=0,
    film=false,done=false,step=0,dust=0,stuck=0,pan=0,flyby=false
  const focus=new T.Vector3(), look=new T.Vector3()
  function seat(){
    const root=marcel.root
    ;(mech?mech.chest:chassis).add(root)
    if(car)root.position.set(-.42,.253,-.066)
    if(mech)root.position.set(0,.15,-.41)
    if(board)root.position.set(0,g.mode==='board'?.218:0,0)
  }
  seat()
  const target=()=>{
    const c=g.stop.creature||g.stop
    return {x:c.x,s:c.s,y:height(c.x,c.s)}
  }
  function distance(){
    const p=g.drone||g,{x,s}=target()
    g.distance=hypot(x-p.x,s-p.s)
    g.angle=wrap(atan2(x-p.x,s-p.s)-p.yaw)
  }
  function say(line,f=0,life=2.58) {
    face=f;faceTime=life;hud.say(line,f,life)
  }
  function park(){
    g.drone=null
    g.s=g.index?stops[g.index-1].s+6:0
    g.x=path(g.s)
    g.yaw=atan2(path(g.s+10)-g.x,10)
    g.speed=g.vy=g.alt=orbit=pitch=airTime=spin=flips=roll=pan=0
    flyby=false
    crashOnLanding=g.crashed=false
    stuck=0
  }
  park()
  function effect(x,y,s){
    fx.burst(x,y,s,39,3,0xffb429)
    shake=.29
    shock=.8
    ring.position.set(x,y+.66,-s)
    audio.play('shock')
  }
  function land(){
    fx.burst(g.x,height(g.x,g.s),g.s,23,1.67)
    audio.play('step')
    shake=.154
    if(crashOnLanding){
      audio.play('crash');g.crashed=true;crashes++;g.speed=0
      shake=.6
      fx.burst(g.x,height(g.x,g.s),g.s,56,2.38)
      say('Niks aan de hand.',1,3.8)
    }else if(flips)say('Bizar!',2)
    g.alt=g.vy=airTime=flips=spin=0
    crashOnLanding=false
  }
  function jump(force,flip,crash=false){
    if(g.crashed)return
    g.vy=force
    airTime=2*force/18
    flips=flip
    crashOnLanding=crash
    audio.play('jump')
    fx.burst(g.x,height(g.x,g.s),g.s,18,1.51)
  }
  function trophy(name,point){
    // Frame the actual 3D subject from the player's side, including a slice of the landscape.
    const shot=camera.clone()
    shot.aspect=1.6
    shot.fov=38
    shot.updateProjectionMatrix()
    if(point){
      const p=g.drone||g
      const a=atan2(p.x-point.x,p.s-point.s)
      const d=(point.height+1.91)*1.59
      shot.position.set(point.x+sin(a)*d,point.body.position.y+point.height+(g.drone?1.92:.32),-point.s-cos(a)*d)
      shot.lookAt(point.x,point.body.position.y+point.height*.68,-point.s)
    }else{
      const x=path(track.end)
      shot.position.set(x,height(x,track.end)+4.2,-track.end-2)
      shot.lookAt(x+(level===2?-.7:6),shot.position.y+1.6,-track.end-32)
      atmosphere(shot,g.time)
    }
    // At the summit Marcel takes a selfie, on the side opposite the sun.
    // Place the 3D model in camera space so the postcard works on a tall phone too.
    const side=level===2?1:-1
    const rig=marcel.root
    let selfie
    if(!point){
      selfie=group(scene)
      selfie.position.copy(shot.position)
      selfie.quaternion.copy(shot.quaternion)
      selfie.add(rig)
      rig.position.set(side*.298,-1.545,-1.19)
      rig.rotation.y=PI-side*.39
      marcel.pose('walk',0,0,0,false,0)
    }
    const saved=pilot.visible
    pilot.visible=scout.body.visible=ring.visible=blob.visible=false
    renderer.render(scene,shot)
    if(selfie){
      rig.rotation.y=0
      seat()
      selfie.removeFromParent()
    }
    pilot.visible=saved
    const canvas=document.createElement('canvas')
    canvas.width=768;canvas.height=480
    canvas.getContext('2d').drawImage(renderer.domElement,0,0,768,480)
    photos.push({name,src:canvas.toDataURL('image/jpeg',.9)})
    hud.flash()
    audio.play('camera')
  }
  function advance(){
    const {type,kind,x,s}=g.stop
    if(type==='finish'){
      done=true
      g.stop.gate.visible=false
      trophy(level===2?'Zonsondergang':'Het uitzicht')
      audio.play('goal')
      finish({photos,eaten:g.eaten,crashes,level})
      return
    }
    if(type==='block'){
      g.stop.wall.visible=false
      fx.burst(x,height(x,s)+1,s,68,5.1,0xa66555)
      say('Dat ruimt lekker op!',2)
    }else if(type==='ramp'){
      jump(13.5,3,g.index===0)
      say(g.index?'Bizar!':'Ik zag een afslag.',2,1.38)
    }else if(type==='photo'){
      trophy(kind,g.stop.creature)
      say(['Precies.','Exact.','Fantastisch!'][g.index])
      if(g.index===2)g.drone=null
    }else if(type==='board'){
      g.mode='board'
      seat()
      say('Klein stukje naar beneden.',2)
    }else say(['Fantastisch!','Precies.','Bizar!','Exact.'][g.index%4],0,1.53)
    g.stop=stops[++g.index]
    g.energy=100
    audio.play('goal')
    distance()
  }
  function interact(keys){
    const c=keys.pressed
    if(c.reset){park();say('Even terug naar het pad.',1);distance();return}
    if(g.crashed){
      if(c.use){
        g.crashed=false
        audio.play('goal')
        say('Precies. Als nieuw!',2)
        fx.burst(g.x,height(g.x,g.s),g.s,32,1.96,0xffde55)
      }
      return
    }
    if(c.fly && level && g.mode!=='board' && !g.broken){
      if(g.drone)g.drone=null
      else{
        g.drone={x:g.x,s:g.s,alt:level===2?7.2:4.8,yaw:g.yaw,speed:0}
        g.speed=0
        say('Even van boven kijken.',2,1.78)
      }
      orbit=pitch=0
      audio.play('jump')
    }
    distance()
    if(c.shock && shock<=0){
      const p=g.drone||g
      effect(p.x,height(p.x,p.s),p.s)
      if(g.broken){g.broken=false;say('Zo. Hij doet het weer.',2)}
      if(g.stop.type==='block' && g.distance<32 && !g.drone)advance()
      else if(!g.broken && level===2)say('Ongelofelijk!',1,1.3)
    }
    if(c.use){
      if(g.stop.type==='photo'){
        if(g.distance>(g.drone?31:22))say('Nog íéts dichterbij…',2)
        else if(!shutter){
          shutter=g.broken=true
          audio.play('bug')
          say('Ongelofelijk! Nu loopt-ie vast!',1,4)
        }else if(!g.broken)advance()
      }else if(car&&!g.alt){say('Precies. Niks aan de hand!',2);audio.play('snack')}
    }
  }
  function move(dt,input){
    const {down,gas,turn,pressed}=input
    const p=g.drone||g, travel=g.drone?'drone':g.mode
    const spec=stats[travel]
    const boost=down.boost && g.energy>.8 && !g.crashed
    if(gas && boost)g.energy=max(0,g.energy-27*dt)
    else if(!down.boost)g.energy=min(100,g.energy+9*dt)
    let throttle=gas
    if(g.crashed||g.broken)throttle=0
    if(g.mode==='board' && !gas)throttle=.31
    const targetSpeed=spec.top*(boost?1.52:1)*throttle*(throttle<0?.57:1)
    const steer=spec.turn*(.54+.46*(1-min(1,abs(p.speed)/spec.top)))
    if(!g.crashed){
      p.yaw+=turn*dt*steer
      // Subtle steering assist helps with bends while leaving free exploration possible.
      if(!turn && gas>0 && Math.abs(g.angle)<1.17){
        const ahead=clamp(7+abs(p.speed)*.53,7,26)
        const desired=atan2(path(p.s+ahead)-p.x,ahead)
        const delta=wrap(desired-p.yaw)
        const correction=(g.distance<ahead*1.78 || g.stop.kind)?g.angle:delta
        p.yaw+=clamp(correction*2.7,-1.23,1.23)*dt
      }
    }
    p.speed=damp(p.speed,targetSpeed,travel==='car'?(g.alt?.61:2.68):5.81,dt)
    p.x+=sin(p.yaw)*p.speed*dt
    p.s+=cos(p.yaw)*p.speed*dt
    const cap=g.stop.type==='block'&&!g.drone?g.stop.s-4:track.end+19
    p.s=clamp(p.s,-14,cap)
    p.x=clamp(p.x,path(p.s)-46,path(p.s)+46)
    if(g.drone){
      g.drone.alt=clamp(g.drone.alt+dt*9*((down.jump?1:0)-(down.down?1:0)),1.44,25)
    }else if(pressed.jump && !g.crashed && !g.broken && !g.alt && g.vy<=0){
      jump(spec.jump*(boost?1.45:1),boost&&g.mode!=='walk'?1:0)
      say(boost?'Bizar!':'Fantastisch!',0,1.25)
    }
    if(g.alt>0||g.vy>0) {
      g.alt+=dt*(g.vy-9*dt)
      g.vy-=18*dt
      if(flips)spin=2*PI*flips*clamp((airTime/2-g.vy/18)/airTime,0,1)
      if(g.alt<=0)land()
    }
    const edge=abs(g.x-path(g.s))
    if(car&&edge>12&&abs(g.speed)>19&&!g.alt&&!g.crashed){
      jump(7,2,true)
    }
    distance()
    if(!g.drone && !g.crashed && !g.stop.kind && g.stop.type!=='block'){
      if(g.distance<track.info.width+1.63 && (g.stop.type!=='ramp'||g.s>g.stop.s-3.1))advance()
    }
    if(done)return
    stuck=edge>10?stuck+dt:0
    if(stuck>3.32&&!g.crashed && !g.drone){
      say('Verdwaald? Terug via het pauzemenu.',1,3.2)
      stuck=-7
    }
    const ground=height(g.x,g.s)
    const ratio=min(1,abs(g.speed)/stats[g.mode].top)
    stride+=g.speed*dt*(mech?.99:car?1.87:2)
    const strideStep=Math.floor(stride/PI)
    if(mech&&strideStep!==step&&!g.alt){
      audio.play('step')
      shake=.065
    }
    step=strideStep
    dust-=dt
    if(dust<=0){
      if(ratio>.2&&!g.alt)fx.burst(g.x-sin(g.yaw),ground,g.s-cos(g.yaw),car||mech?3:1,car?1.15:.62)
      if(g.crashed)fx.burst(g.x,ground+1.41,g.s,2,1.2,0x646371)
      dust=.049
    }
    for(const item of food){
      if(!item.node.visible)continue
      if(abs(item.s-g.s)<95){
        item.node.rotation.y=g.time*1.73
        item.node.rotation.z=.14*sin(g.time*3)
        if(hypot(item.x-g.x,item.s-g.s)<(mech?4:2.63)&&g.alt<3){
          item.node.visible=false
          g.energy=min(100,g.energy+38)
          g.eaten++
          audio.play('snack')
          fx.burst(item.x,ground+1,item.s,10,.89,0xffd536)
          if(faceTime<=0&&g.time>2.65)say(`${item.name}!`,2,1.24)
        }
      }
    }
  }
  function updateModels(dt,turn){
    const {x,s,yaw,alt,crashed,mode}=g
    const h=height(x,s), speed=min(1,abs(g.speed)/stats[mode].top)
    const dh=(dx,ds)=>atan2(height(x+dx,s+ds)-height(x-dx,s-ds),2)
    const tilt=dh(sin(yaw),cos(yaw)), cant=dh(cos(yaw),-sin(yaw))
    const ramp=g.stop.type==='ramp'&&g.distance<11?clamp((s-g.stop.s+6)*.3,0,1.4):0
    pilot.position.set(x,h+alt+ramp+(crashed?2.13:.046),-s)
    pilot.rotation.y=-yaw
    roll=damp(roll,crashed?PI*.885:-turn*speed*(car?.057:.194),crashed?21:8,dt)
    chassis.rotation.set(alt?.13*g.vy/10:mode==='walk'?0:tilt+ramp*.224,0,spin+roll+(alt||mode==='walk'?0:cant))
    blob.position.set(x,h+.112,-s)
    blob.rotation.set(-PI/2+dh(0,1),0,dh(1,0),'ZXY')
    blob.material.opacity=.35/(1+alt*.38)
    if(board)board.visible=mode==='board'
    ;(mech||car)?.animate(g.time,stride,speed,alt>0,turn)
    faceTime-=dt
    marcel.pose(mode,g.time,stride,speed,alt>.15,faceTime>0?face:0)
    const d=g.drone
    scout.body.visible=!!d
    if(d){
      scout.body.position.set(d.x,height(d.x,d.s)+d.alt+.083*sin(5*g.time),-d.s)
      scout.body.rotation.set(-d.speed*.01,-d.yaw,-turn*.29,'YXZ')
      scout.animate(g.time)
    }
    for(const animal of animals){
      const dx=animal.x-x,ds=animal.s-s, range=hypot(dx,ds)
      const flee=range<(car?17:9.55)&&abs(animal.x-path(animal.s))<22
      if(flee){
        const dir=atan2(dx,ds)
        animal.body.rotation.y=-dir
        animal.x+=dt*sin(dir)*(car?8:4.3)
        animal.s+=dt*cos(dir)*(car?8:4.3)
      }
      const ground=height(animal.x,animal.s)
      animal.animate(g.time,flee)
      animal.shade.position.set(animal.x,ground+.093,-animal.s)
      animal.body.position.set(animal.x,ground+.04+(flee?.117*abs(sin(g.time*13)):0),-animal.s)
    }
    shock-=dt
    ring.visible=shock>0
    if(ring.visible){
      ring.scale.setScalar(1+31*(1-shock/.8))
      ring.material.opacity=shock/.8
    }
    fx.tick(dt)
  }
  function updateCamera(dt,input){
    const p=g.drone||g, view=stats[g.drone?'drone':g.mode]
    orbit+=input.dx
    pitch=clamp(pitch+input.dy,-.34,.92)
    orbitHold-=dt
    if(input.dx||input.dy||input.drag)orbitHold=1.15
    if(orbitHold<=0&&abs(p.speed)>.5){orbit=damp(wrap(orbit),0,3,dt);pitch=damp(pitch,0,3,dt)}
    // Staying still with Genieten held turns the chase camera around to Marcel.
    if(g.slow && !input.gas && !input.drag && !g.drone && abs(p.speed)<.48)flyby=true
    if(!g.slow||input.drag||input.gas||g.drone)flyby=false
    pan=damp(pan,flyby?1:0,flyby?2.16:6,dt)
    const angle=p.yaw+orbit+pan*2.88
    const extra=p.alt*(g.drone?1:.76)
    const targetY=height(p.x,p.s)+extra
    const distance=view.view*(camera.aspect<1?1.46:1)*(1-pan*(car?.47:mech?.44:.51))
    const cx=p.x-sin(angle)*distance*cos(pitch),cs=p.s-cos(angle)*distance*cos(pitch)
    const eye=max(height(cx,cs)+1.35,targetY+view.eye*(1-.34*pan)+sin(pitch)*distance)
    const ahead=(g.drone?3:mech?4:car?4:2.41)*(1-pan)
    const tx=p.x+sin(angle)*ahead, ts=p.s+cos(angle)*ahead
    const center=g.drone?-.39:mech?2.51+pan:car?1.39+pan*.27:1.1+pan*.26
    look.set(tx,targetY+center+clamp(height(tx,ts)-height(p.x,p.s),-1.11,1.81)*.72,-ts)
    if(!film)focus.copy(look)
    focus.lerp(look,1-Math.exp(-dt*29))
    shake=damp(shake,0,6.35,dt)
    camera.position.set(cx+shake*(Math.random()-.5),film?damp(camera.position.y,eye,11.38,dt):eye,-cs)
    camera.position.y+=shake*(Math.random()-.5)
    camera.lookAt(focus)
    camera.fov=damp(camera.fov,(g.slow?44:57+min(11,abs(p.speed)*.33))+(camera.aspect<.78?8:0),6,dt)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    film=true
    atmosphere(camera,g.time)
  }
  function frame(dt,input,mode){
    if(done)return
    g.slow=!!input.down.enjoy
    const elapsed=dt*(g.slow?.25:1)
    g.time+=elapsed
    interact(input)
    move(elapsed,input)
    if(done)return
    updateModels(elapsed,input.turn)
    updateCamera(dt,input)
    audio.motor(g.drone?'drone':g.mode,min(abs(g.speed)/stats[g.mode].top,1))
    renderer.render(scene,camera)
    hud.render(g,camera,target(),dt,mode)
  }
  function resize(w,h){
    camera.aspect=w/h
    camera.updateProjectionMatrix()
  }
  function dispose(){
    marcel.root.removeFromParent()
    release(scene)
  }
  return {frame,resize,dispose,park}
}
