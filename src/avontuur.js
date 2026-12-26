import * as T from 'three'
import { group, shadow, release, PI, abs, atan2, cos, sin, hypot, min, max, clamp, damp, lerp, smoothstep } from './vormen.js'
import { route, world } from './wereld.js'
import { terreinwagen, robot, animal, drone, snowboard } from './voertuigen.js'
import { HUD, greetings } from './scherm.js'

const wrap=a=>atan2(sin(a),cos(a))
const stats={
  car:{top:28,turn:2.21,view:8.41,eye:3.85,jump:9},
  walk:{top:6.5,turn:3.04,view:4.15,eye:2.12,jump:7},
  board:{top:21,turn:2.33,view:5.12,eye:2.49,jump:10},
  mech:{top:12,turn:2.28,view:10.45,eye:4.57,jump:16},
  drone:{top:16,turn:2.54,view:3.49,eye:1.69,jump:0}
}

// Keep a small moving history of tyre marks, carved snow and footprints.
function tracks(scene,height) {
  const capacity=144
  const mesh=new T.InstancedMesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({
    color:0x502945,transparent:true,opacity:.168,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2
  }),capacity)
  const stamp=new T.Object3D()
  let cursor=0,last=null
  mesh.count=0
  mesh.frustumCulled=false
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  scene.add(mesh)
  function print(x,s,a,w,l) {
    const dx=cos(a),ds=-sin(a)
    const slope=atan2(height(x-ds*.3,s+dx*.3)-height(x+ds*.3,s-dx*.3),.6)
    const roll=atan2(height(x+dx*.3,s+ds*.3)-height(x-dx*.3,s-ds*.3),.6)
    stamp.position.set(x,height(x,s)+.043,-s)
    stamp.rotation.set(slope,-a,roll,'YXZ')
    stamp.rotateX(-PI/2)
    stamp.scale.set(w,l,1)
    stamp.updateMatrix()
    mesh.setMatrixAt(cursor,stamp.matrix)
    cursor=(cursor+1)%capacity
    mesh.count=min(capacity,mesh.count+1)
    mesh.instanceMatrix.needsUpdate=true
  }
  return (g,foot)=>{
    const {x,s,yaw,alt,mode}=g
    const car=mode==='car',mech=mode==='mech'
    if(alt||g.crashed||g.drone||abs(g.speed)<.2){last=null;return}
    if(mech||mode==='walk'){
      const step=foot*(mech?.69:.106)
      if(step)print(x+cos(yaw)*step,s-sin(yaw)*step,yaw,mech?1.121:.116,mech?1.592:.256)
      return
    }
    const px=x-sin(yaw)*(car?1.34:.48),ps=s-cos(yaw)*(car?1.34:.48)
    const gap=last?hypot(px-last.x,ps-last.s):0
    if(last&&gap<.47)return
    if(gap&&gap<4){
      for(const side of [-1,1]){
        const offset=(car?1.024:.172)*side
        const u=last.x+cos(last.yaw)*offset,v=last.s-sin(last.yaw)*offset
        const dx=px+cos(yaw)*offset-u,ds=ps-sin(yaw)*offset-v
        print(u+dx/2,v+ds/2,atan2(dx,ds),car?.295:.089,hypot(dx,ds)+.027)
      }
    }
    last={x:px,s:ps,yaw}
  }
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
      Object.assign(p,{x:x+rng()*min(scale,1.91),y:y+.13,z:-s+rng(),vx:rng()*4*scale,vy:Math.random()*2.68*scale,
        vz:rng()*3.04*scale,size:(.124+Math.random()*.32)*scale,life:1,tint,rock:false})
    }
  }
  function shatter({x,y,s}) {
    for(let i=0;i<58;i++){
      const p=pool[cursor++%capacity],dx=rng()*16
      Object.assign(p,{x:x+dx,y:y+1+Math.random()*2.7,z:-s+rng()*3,vx:dx*1.52,vy:3+Math.random()*9,
        vz:rng()*13,size:.19+Math.random()*.914,life:1,tint:[0x673e40,0x923f2c,0xcc774a,0xffbb27][i%4],rock:true})
    }
  }
  function tick(dt){
    let n=0
    for(const p of pool){
      p.life-=dt*(p.rock?.94:1.53)
      if(p.life<=0)continue
      if(p.rock)p.vy-=dt*26
      p.x+=dt*p.vx;p.y+=dt*p.vy;p.z+=dt*p.vz
      obj.position.set(p.x,p.y,p.z)
      obj.scale.setScalar(p.size*(p.rock?smoothstep(p.life,0,.33):sin(p.life*2.7)))
      obj.rotation.set(p.life,p.vy,p.vx)
      obj.updateMatrix()
      cloud.setMatrixAt(n,obj.matrix)
      cloud.setColorAt(n++,color.set(p.tint))
    }
    cloud.count=n;cloud.instanceMatrix.needsUpdate=true
    if(n)cloud.instanceColor.needsUpdate=true
  }
  return {burst,shatter,tick}
}

export function adventure(level,renderer,marcel,audio,finish,options){
  const track=route(level)
  const {height,path,info,stops}=track
  const hud=HUD(level,info,stops.length,audio)
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(61,1,.075,750)
  const {atmosphere,food}=world(scene,track)
  const fx=particles(scene,level), trail=tracks(scene,height), photos=[]
  const pilot=group(scene), chassis=group(pilot)
  const car=level===0?terreinwagen(chassis):null
  const mech=level===2?robot(chassis):null
  const board=level===1?snowboard(chassis):null
  const scout=drone(scene)
  pilot.traverse(o=>{if(o.isMesh&&!o.material.transparent)o.receiveShadow=o.castShadow=true})
  const blob=shadow(scene,level===0?2.18:level===1?.72:2.69,level===0?3.11:level===1?.73:2.36)
  const ring=new T.Mesh(new T.TorusGeometry(1,.012,6,56),new T.MeshBasicMaterial({color:0x9bfeff,transparent:true,depthWrite:false}))
  ring.rotation.x=PI/2
  scene.add(ring)
  const echo=ring.clone()
  echo.material=new T.MeshBasicMaterial({color:0xffcd38,transparent:true,depthWrite:false})
  scene.add(echo)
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
    mode:['car','walk','mech'][level],energy:100,eaten:0,index:0,time:0,speed:0,boost:false,
    s:0,x:0,yaw:0,alt:0,vy:0,stop:stops[0],distance:0,angle:0,drone:null,crashed:false,broken:false
  }
  let stride=0,spin=0,flips=0,crashOnLanding=false,shake=0,
    shock=0,roll=0,airTime=0,crashes=0,shutter=false,orbit=0,pitch=0,orbitHold=0,
    film=false,done=false,step=0,dust=0,stuck=0,pan=0,flyby=false,cheer=0,
    jumpBuffer=0,impact=1,repair=0,heading=0,drift=0,aimTime=0,carve=0,previousDrone=false,
    rampLift=0,opening=options.motion?1:0,demolition=null,droneBlend=0
  const motion={turn:0,land:0,air:0,pulse:0,thrust:0,rise:0,wave:0,aim:0,bug:0,mounted:1}
  const focus=new T.Vector3(), look=new T.Vector3()
  function seat(){
    const root=marcel.root
    ;(mech?mech.chest:car?car.body:chassis).add(root)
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
    hud.say(line,f,life)
  }
  function park(){
    g.drone=null
    g.s=g.index?stops[g.index-1].s+6:0
    g.x=path(g.s)
    g.yaw=atan2(path(g.s+10)-g.x,10)
    g.speed=g.vy=g.alt=orbit=pitch=airTime=spin=flips=roll=pan=0
    heading=g.yaw
    droneBlend=0
    aimTime=drift=jumpBuffer=repair=motion.turn=motion.air=carve=rampLift=0
    impact=1
    motion.mounted=1
    film=false
    flyby=false
    crashOnLanding=g.crashed=false
    stuck=0
    distance()
  }
  park()
  function effect(x,y,s){
    fx.burst(x,y,s,27,1.67,0x76ecff)
    shake=.29
    shock=.8
    ring.position.set(x,y+.66,-s)
    audio.play('shock')
  }
  function land(){
    fx.burst(g.x,height(g.x,g.s),g.s,23,1.67)
    audio.play('step')
    shake=.154
    impact=0
    if(crashOnLanding){
      audio.play('crash');g.crashed=true;crashes++;g.speed=0
      shake=.6
      fx.burst(g.x,height(g.x,g.s),g.s,56,2.38)
      roll=PI
      say('Niks aan de hand.',1,3.8)
    }else if(flips)say('Exact! Zo was het de bedoeling.',2)
    g.alt=g.vy=airTime=flips=spin=0
    crashOnLanding=false
  }
  function jump(force,flip,crash=false){
    if(g.crashed)return
    g.vy=force
    airTime=2*force/18
    jumpBuffer=0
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
      const d=point.height*1.72+1.813
      shot.position.set(point.x+sin(a)*d,point.body.position.y+point.height+(g.drone?1.52:.03),-point.s-cos(a)*d)
      shot.lookAt(point.x,point.body.position.y+point.height*.665,-point.s)
    }else{
      const x=path(track.end)
      shot.position.set(x,height(x,track.end)+4.2,-track.end-2)
      shot.lookAt(x+(level===2?-.7:6),shot.position.y+1.6,-track.end-32)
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
      marcel.pose('walk',0,0,0,0,0)
    }
    atmosphere(shot,g.time)
    const facing=point?.body.rotation.y
    if(point){
      point.body.rotation.y=-atan2(shot.position.x-point.x,-shot.position.z-point.s)+.38
      point.head.rotation.y=-.31
    }
    for(const item of food)item.node.visible=false
    const saved=pilot.visible
    pilot.visible=scout.body.visible=ring.visible=echo.visible=blob.visible=false
    renderer.render(scene,shot)
    for(const item of food)item.node.visible=!item.eaten
    if(point)point.body.rotation.y=facing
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
    if(point)hud.photo(photos.at(-1))
    hud.flash()
    audio.play('camera')
  }
  function advance(){
    const {type,kind,s}=g.stop
    if(type==='finish'){
      done=true
      g.stop.gate.visible=false
      trophy(level===2?'Zonsondergang':'Het uitzicht')
      audio.play('goal')
      finish({photos,eaten:g.eaten,crashes,level})
      return
    }
    if(type==='block'){
      demolition={target:g.stop,delay:g.distance/53}
      say(g.index?'Bizar! Dat ruimt lekker op.':'Ongelofelijk! Dat ruimt lekker op.',2)
    }else if(type==='ramp'){
      rampLift=clamp((g.s-s+6)*.3,0,1.4)
      jump(13.5,g.index?2:1.5,g.index===0)
      say(g.index?'Fantastisch!':'Bizar! Ik zag een afslag.',2,1.51)
    }else if(type==='photo'){
      trophy(kind,g.stop.creature)
      aimTime=.54
      say(['Precies! Nog één stapje…','Exact!','Fantastisch!'][g.index])
      if(g.index===2)g.drone=null
    }else if(type==='board'){
      g.mode='board'
      // Hop onto the moving board and swivel sideways before the bindings catch.
      motion.mounted=0
      if(!g.alt)jump(4.5,0)
      say('Bizar! Klein stukje naar beneden.',2)
    }else say(['Fantastisch!','Exact!','Bizar!','Fantastisch!'][g.index%4],0,2.1)
    g.stop=stops[++g.index]
    g.energy=100
    audio.play('goal')
    distance()
  }
  function interact(keys){
    const c=keys.pressed
    if(c.center){orbit=pitch=orbitHold=0;heading=(g.drone||g).yaw}
    if(c.reset){park();say('Even terug naar het pad.',1);distance();return}
    if(g.crashed){
      if(c.use){
        g.crashed=false
        repair=.48
        audio.play('goal')
        say('Precies! Als nieuw.',2)
        fx.burst(g.x,height(g.x,g.s),g.s,32,1.96,0xffde55)
      }
      return
    }
    if(c.fly && level && g.mode!=='board' && !g.broken){
      if(g.drone)g.drone=null
      else{
        g.drone={x:g.x,s:g.s,alt:level===2?7.2:4.8,yaw:g.yaw,speed:0,climb:0}
        g.speed=0
        say('Even van boven kijken.',2,1.78)
      }
      orbit=pitch=0
      drift=motion.turn=0
      audio.play('jump')
    }
    distance()
    if(c.shock && (g.broken||shock<=0&&mech&&!g.drone)){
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
          say('Ongelofelijk! Nú loopt-ie vast!',1,4)
        }else if(!g.broken)advance()
      }else if(car&&!g.alt)say('Precies. Niks aan de hand!',2)
    }
  }
  function move(dt,input){
    const {down,gas,pressed}=input
    const p=g.drone||g, travel=g.drone?'drone':g.mode
    const spec=stats[travel]
    const brake=g.drone?0:down.brake||0
    const boost=!!down.boost&&gas>0&&!brake&&g.energy>.8&&!g.crashed&&!g.broken
    if(boost){
      if(!g.boost&&g.time>2.6&&!hud.busy)say('Bizar!',2,1.52)
      g.energy=max(0,g.energy-27*dt)
    }
    else if(!down.boost)g.energy=min(100,g.energy+9*dt)
    g.boost=motion.boost=boost
    let throttle=brake?-brake:gas
    if(g.crashed||g.broken)throttle=0
    if(g.mode==='board'&&!throttle)throttle=.31
    // Let Marcel approach the animal without running right through the shot.
    if(options.assist&&throttle>0&&g.stop.kind&&!boost&&!input.turn&&abs(g.angle)<.87){
      throttle*=smoothstep(g.distance,g.drone?8:11,g.drone?21:17)
    }
    const targetSpeed=spec.top*(boost?1.52:1)*throttle*(throttle<0?.57:1)
    const velocity=min(1,abs(p.speed)/spec.top)
    const steer=spec.turn*(1-velocity*(travel==='car'?.548:travel==='board'?.419:.27))
    const oldYaw=p.yaw
    motion.turn=damp(motion.turn,input.turn,input.turn?(travel==='car'?11:16):20,dt)
    const turn=motion.turn
    if(!g.crashed){
      p.yaw+=turn*dt*steer*(travel==='car'&&p.speed<-.5?-1:1)
      if(options.assist&&!input.turn&&throttle>0&&abs(g.angle)<1.22){
        const ahead=clamp(7+abs(p.speed)*.53,7,26)
        const desired=atan2(path(p.s+ahead)-p.x,ahead)
        const delta=wrap(desired-p.yaw)
        const correction=(g.distance<ahead*1.78 || g.stop.kind)?g.angle:delta
        p.yaw+=clamp(correction*3.35,-1.44,1.44)*dt*(1-abs(turn))
      }
    }
    const wheeled=travel==='car'||travel==='board'
    const yawRate=(p.yaw-oldYaw)/dt
    carve=damp(carve,clamp(yawRate/steer,-1,1),12,dt)
    // Short, speed-dependent slip gives turns some weight; no sliding at rest.
    drift=damp(drift,wheeled?clamp(-yawRate*velocity*(travel==='car'?.072:.131),-.23,.23):0,11,dt)
    const braking=throttle*p.speed<0||(!throttle&&abs(p.speed)>2)
    const accel=g.alt&&wheeled?.59:braking?7.34:travel==='car'?2.93:wheeled?4.7:9.66
    motion.braking=braking||g.crashed
    motion.thrust=damp(motion.thrust,clamp((targetSpeed-p.speed)*.113,-1,1),12,dt)
    p.speed=damp(p.speed,targetSpeed,accel,dt)
    if(!throttle&&abs(p.speed)<.025)p.speed=0
    p.x+=sin(p.yaw+drift)*p.speed*dt
    p.s+=cos(p.yaw+drift)*p.speed*dt
    const cap=g.stop.type==='block'&&!g.drone?g.stop.s-4:track.end+19
    if(p.s>cap&&cos(p.yaw)*p.speed>0)p.speed=0
    p.s=clamp(p.s,-14,cap)
    p.x=clamp(p.x,path(p.s)-46,path(p.s)+46)
    if(g.drone){
      p.climb=damp(p.climb,9*((down.jump?1:0)-(down.down?1:0)),11,dt)
      p.alt=clamp(p.alt+dt*p.climb,1.44,25)
    }else if(pressed.jump&&!g.crashed&&!g.broken)jumpBuffer=.17
    if(jumpBuffer>0&&!g.drone&&!g.crashed&&!g.broken&&!g.alt&&g.vy<=0){
      jump(spec.jump*(boost?1.45:1),boost&&g.mode!=='walk'?1:0)
      say(boost?'Bizar!':'Fantastisch!',0,1.25)
    }
    jumpBuffer-=dt
    if(g.alt>0||g.vy>0) {
      g.alt+=dt*(g.vy-9*dt)
      g.vy-=18*dt
      if(flips){
        const u=clamp(.5-g.vy/(18*airTime),0,1)
        spin=2*PI*flips*(u-.047*sin(2*PI*u))
      }
      if(g.alt<=0)land()
    }
    const edge=abs(g.x-path(g.s))
    if(car&&edge>12&&abs(g.speed)>19&&!g.alt&&!g.crashed){
      jump(7,1.5,true)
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
    const cadence=mech?1.15:car?1.83:g.mode==='board'?.32:3.71-1.6*ratio
    stride+=g.speed*dt*cadence*(car?1:1-motion.air*.88)
    const strideStep=Math.floor(stride/PI+.5)
    trail(g,strideStep===step?0:strideStep%2===0?-1:1)
    if(strideStep!==step&&!g.alt&&ratio>.18){
      if(mech){audio.play('step');shake=.043}
      if(g.mode==='walk')audio.play('foot')
    }
    step=strideStep
    dust-=dt
    if(dust<=0){
      if(ratio>.2&&!g.alt){
        const size=car?.65:mech?.79:g.mode==='board'?.42:.207
        const back=car?1.99:mech?.78:.4
        for(const f of [-1,1]){
          const dx=car?f*.97:mech?f*.7:f*.17
          fx.burst(g.x-sin(g.yaw)*back+cos(g.yaw)*dx,ground,g.s-cos(g.yaw)*back-sin(g.yaw)*dx,
            boost?4:car?2:1,size*(1+abs(carve)*.4),g.mode==='board'?0xecfaff:undefined)
        }
      }
      if(g.crashed)fx.burst(g.x,ground+1.41,g.s,2,1.2,0x646371)
      dust=.049
    }
    for(const item of food){
      if(!item.node.visible)continue
      if(abs(item.s-g.s)<95){
        item.node.rotation.y=.72*sin(g.time*2+item.s)-item.angle
        item.node.rotation.z=.084*sin(g.time*3)
        item.node.position.y=item.y+.146*sin(g.time*3+item.s)
        if(hypot(item.x-g.x,item.s-g.s)<(mech?4:2.63)&&g.alt<3){
          item.eaten=true
          item.node.visible=false
          g.energy=min(100,g.energy+38)
          g.eaten++
          audio.play('snack')
          fx.burst(item.x,ground+1,item.s,10,.89,0xffd536)
          if(!hud.busy&&g.time>2.65)say(`${item.name}!`,2,1.24)
        }
      }
    }
  }
  function updateModels(dt){
    const {x,s,yaw,alt,crashed,mode}=g
    const h=height(x,s), speed=min(1,abs(g.speed)/stats[mode].top)
    const dh=(dx,ds)=>atan2(height(x+dx,s+ds)-height(x-dx,s-ds),2)
    const tilt=dh(sin(yaw),cos(yaw)), cant=dh(cos(yaw),-sin(yaw))
    const ramp=g.stop.type==='ramp'&&g.distance<11?clamp((s-g.stop.s+6)*.3,0,1.4):rampLift
    rampLift=damp(rampLift,0,4.2,dt)
    repair=max(0,repair-dt)
    impact+=dt
    aimTime-=dt
    const flying=alt>0||g.vy>0
    motion.air=damp(motion.air,flying?1:0,flying?13:22,dt)
    motion.rise=clamp(g.vy*.14,-1,1)
    motion.land=impact<.47?sin(impact*17.9)*Math.exp(-impact*7.9)*1.78:0
    motion.pulse=shock>0?sin((1-shock/.8)*PI)**2:0
    motion.wave=damp(motion.wave,flyby&&mode==='walk'?1:0,11,dt)
    motion.bug=damp(motion.bug,g.broken&&!g.drone&&!flyby?1:0,10,dt)
    motion.aim=damp(motion.aim,!g.drone&&mode==='walk'&&!flyby&&(aimTime>0||g.stop.kind&&g.distance<24)?1:0,12,dt)
    motion.speak=hud.speaking
    const turn=motion.turn
    motion.steer=abs(turn)>abs(carve)?turn:carve
    const bank=car?0:mech?.058:mode==='board'?-.32:-.084
    roll=crashed?PI+.122*motion.land:repair?-PI*smoothstep(repair,0,.48):damp(wrap(roll),carve*speed*bank,10,dt)
    const rotation=spin+roll
    const pivot=car?1.417:mech?2.44:.92
    const lift=pivot*(1-cos(rotation))
    // Roll around the centre of mass, not around the soles of the boots.
    pilot.position.set(x,h+alt+ramp+lift+.018,-s)
    pilot.rotation.y=-yaw
    chassis.position.x=pivot*sin(rotation)
    const incline=mode==='walk'?0:tilt+ramp*.194
    chassis.rotation.set(incline*(1-motion.air)+motion.air*.19*motion.rise,0,
      rotation+(mode==='walk'?0:cant*(1-motion.air)))
    blob.position.set(x,h+.074,-s)
    blob.rotation.set(-PI/2+dh(0,1),0,dh(1,0),'ZXY')
    blob.material.opacity=.51/(1+alt*.49)
    if(board){
      board.visible=mode==='board'
      if(board.visible){
        motion.mounted=min(1,motion.mounted+dt/.48)
        const u=smoothstep(motion.mounted,0,1)
        marcel.root.position.y=.218*u
        board.position.z=-1.52*(1-u)
        board.position.y=-alt*(1-u)
        board.rotation.y=-.91*(1-u)
      }
    }
    ;(mech||car)?.animate(g.time,stride,speed,motion)
    marcel.pose(mode,g.time,stride,speed,motion.air,hud.expression,motion)
    const d=g.drone
    scout.body.visible=!!d
    if(d){
      scout.body.position.set(d.x,height(d.x,d.s)+d.alt+.083*sin(5*g.time),-d.s)
      scout.body.rotation.set(-d.speed*.011,-d.yaw,-turn*.32,'YXZ')
      scout.animate(g.time)
    }
    for(const animal of animals){
      const dx=animal.x-x,ds=animal.s-s, range=hypot(dx,ds)
      const flee=range<(car?17:9.55)&&abs(animal.x-path(animal.s))<22
      const dir=atan2(dx,ds)
      const relative=flee?-dir:PI-dir+.46
      animal.body.rotation.y+=wrap(relative-animal.body.rotation.y)*(1-Math.exp(-dt*(flee?12:3)))
      animal.run=damp(animal.run||0,flee?1:0,12,dt)
      if(flee){
        animal.x+=dt*sin(dir)*(car?8:4.3)
        animal.s+=dt*cos(dir)*(car?8:4.3)
      }
      const ground=height(animal.x,animal.s)
      animal.animate(g.time+animal.s*.014,animal.run,1-smoothstep(range,11,31))
      animal.shade.position.set(animal.x,ground+.093,-animal.s)
      animal.body.position.set(animal.x,ground+.017+animal.run*.117*abs(sin(g.time*12)),-animal.s)
    }
    shock-=dt
    ring.visible=shock>0
    echo.visible=shock>.08&&shock<.664
    if(ring.visible){
      ring.scale.setScalar(1+53*(.8-shock))
      ring.material.opacity=shock/.8
      echo.position.copy(ring.position)
      echo.position.y+=.442
      echo.scale.setScalar(1+45*(.664-shock))
      echo.material.opacity=shock
    }
    if(demolition){
      demolition.delay-=dt
      if(demolition.delay<=0){
        const {target}=demolition
        target.wall.visible=false
        fx.shatter(target)
        shake=.264
        audio.play('rubble')
        demolition=null
      }
    }
    fx.tick(dt)
  }
  function updateCamera(dt,input){
    const p=g.drone||g, view=stats[g.drone?'drone':g.mode]
    orbit+=input.dx
    pitch=clamp(pitch+input.dy,-.34,.92)
    orbitHold-=dt
    if(input.dx||input.dy||input.drag)orbitHold=1.15
    if(orbitHold<=0&&abs(p.speed)>.5){orbit=damp(wrap(orbit),0,4.2,dt);pitch=damp(pitch,0,4.2,dt)}
    // Staying still with Genieten held turns the chase camera around to Marcel.
    if(g.slow && !input.gas && !input.drag && !g.drone && abs(p.speed)<.48)flyby=true
    if(!g.slow||input.drag||input.gas||g.drone)flyby=false
    const lastPan=pan
    pan=damp(pan,flyby?1:0,flyby?2.16:6,dt)
    if(lastPan<.86&&pan>=.86&&!hud.busy&&!g.crashed&&!g.broken){
      say(greetings[cheer++%greetings.length]+'!',0,2.1)
    }
    if(previousDrone!==!!g.drone){
      previousDrone=!!g.drone
      droneBlend=options.motion?1:0
    }
    if(!film)heading=p.yaw
    heading+=wrap(p.yaw-heading)*(1-Math.exp(-dt*(g.drone?12:car?7.8:10)))
    opening=min(opening,1-smoothstep(g.time,0,2.4))
    if(input.gas||input.drag||input.turn||g.drone||g.slow)opening=damp(opening,0,7.5,dt)
    const angle=heading+orbit+pan*2.94+.54*opening
    const extra=p.alt*(g.drone?1:.86)
    const targetY=height(p.x,p.s)+extra
    const mount=g.drone?1:motion.mounted
    const distance=lerp(stats.walk.view,view.view,mount)*(camera.aspect<1?1.41:1)*(1-pan*(car?.212:mech?.253:.37)+.067*opening)
    const shoulder=motion.aim*.711*(1-pan)*(camera.aspect<1?.67:1)
    const cx=p.x-sin(angle)*distance*cos(pitch)+cos(angle)*shoulder
    const cs=p.s-cos(angle)*distance*cos(pitch)-sin(angle)*shoulder
    const eye=max(height(cx,cs)+1.21,targetY+view.eye*(1-.34*pan+.17*opening)+sin(pitch)*distance)
    const ahead=(g.drone?3.5:mech?2.34:car?2.74:1.55)*(1-pan)
    const tx=p.x+sin(angle)*ahead+cos(angle)*shoulder*.56
    const ts=p.s+cos(angle)*ahead-sin(angle)*shoulder*.56
    const center=g.drone?.205:mech?2.579+pan*.48:car?1.475+pan*.19:1.073+pan*.121
    look.set(tx,targetY+center+clamp(height(tx,ts)-height(p.x,p.s),-1.06,1.63)*.74,-ts)
    if(!film)focus.copy(look)
    focus.lerp(look,1-Math.exp(-dt*(29-22*droneBlend)))
    shake=options.motion?damp(shake,0,7.8,dt):0
    const transition=droneBlend>.01?1-Math.exp(-dt*11/droneBlend):1
    camera.position.x+=(cx+shake*sin(g.time*73)*.51-camera.position.x)*transition
    camera.position.y=film?damp(camera.position.y,eye,12-5*droneBlend,dt):eye
    camera.position.z+=(-cs-camera.position.z)*transition
    droneBlend=damp(droneBlend,0,5,dt)
    camera.position.y+=shake*sin(g.time*94)*.46
    camera.lookAt(focus)
    if(options.motion)camera.rotateZ(-.026*carve*min(1,abs(p.speed)/view.top))
    camera.fov=damp(camera.fov,(g.slow?47:56+min(8,abs(p.speed)*.26)+(g.boost?5:0))+(camera.aspect<.78?8:0),6,dt)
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
    updateModels(elapsed)
    updateCamera(dt,input)
    audio.motor(g.drone?'drone':g.mode,min(abs((g.drone||g).speed)/stats[g.drone?'drone':g.mode].top,1))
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
