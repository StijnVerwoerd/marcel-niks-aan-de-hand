import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { Parts, group, dark, honey, ice, PI, sin, cos, clamp, lerp, smoothstep } from './vormen.js'

// Keep the boot planted through the support half of the stride. Both the
// walking cycle and a crouched landing use the same two-link leg.
function plant({thigh,knee,ankle},drop,forward,toe,spread) {
  const a=.445,b=.38,d=clamp(Math.hypot(drop,forward),.071,a+b-.0001)
  thigh.rotation.set(-Math.atan2(forward,drop)-Math.acos((a*a+d*d-b*b)/(2*a*d)),0,spread,'ZXY')
  knee.rotation.x=Math.acos((d*d-a*a-b*b)/(2*a*b))
  ankle.rotation.set(toe-thigh.rotation.x-knee.rotation.x,0,-spread)
}

// Solve for the elbow in chest space. Leave the wrist free to turn a palm
// towards the player, or inwards around the camera grip.
const dir=new T.Vector3(), pole=new T.Vector3(), upper=new T.Vector3(), lower=new T.Vector3()
const axis=new T.Vector3(), q1=new T.Quaternion(),q2=new T.Quaternion()
const wrist=new T.Quaternion(),wristRotation=new T.Quaternion()
const palm=new T.Euler()
function reachFor({s,shoulder,elbow,hand},amount,x,y,z,angle,inward=0){
  dir.set(s*x,y,z).sub(shoulder.position)
  const d=clamp(dir.length(),.044,.54)
  dir.normalize()
  pole.set(s*.618,-1,-.169)
  pole.addScaledVector(dir,-pole.dot(dir)).normalize()
  const along=(.26**2+d*d-.281**2)/(2*d)
  upper.copy(dir).multiplyScalar(along).addScaledVector(pole,Math.sqrt(.26**2-along**2))
  lower.copy(dir).multiplyScalar(d).sub(upper)
  axis.set(s,0,0)
  q1.setFromUnitVectors(axis,upper.normalize())
  q2.setFromUnitVectors(axis,lower.normalize())
  wrist.setFromEuler(palm.set(0,-s*inward,s*angle)).premultiply(wristRotation.copy(q2).invert())
  shoulder.quaternion.slerp(q1,amount)
  elbow.quaternion.slerp(q2.premultiply(q1.invert()),amount)
  hand.quaternion.slerp(wrist,amount)
}

function rucksack(back) {
  const pack = new Parts()
    .panel(0x282435,0,0,0,.39,.45,.207)
    .panel(0xac3520,0,0,-.045,.355,.43,.192)
    .panel(0x61252b,0,-.055,-.126,.31,.244,.092)
    .panel(0xef601c,0,-.066,-.14,.3,.2,.08)
    .panel(0xf49b1c,0,.071,-.125,.36,.15,.126)
    .box(ice,0,-.054,-.187,.085,.085,.014,0,0,PI/4)
    .box(0x195352,0,-.054,-.196,.058,.058,.01,0,0,PI/4)
    .tip(ice,0,-.045,-.202,.04,.038,.007)
    .barrel(0x246871,0,.211,-.074,.146,.5,.146,0,0,PI/2)
    .barrel(0x78cad0,0,.211,-.074,.115,.51,.115,0,0,PI/2)
    .barrel(0x203951,0,.211,-.074,.069,.514,.069,0,0,PI/2)
    .barrel(0x53b9d1,.215,-.077,-.088,.078,.218,.078)
    .barrel(ice,.215,.041,-.088,.053,.041,.053)
    .panel(0x393844,.209,-.13,-.084,.109,.115,.128)
  for(const s of [-1,1]){
    pack.barrel(dark,s*.135,.211,-.074,.157,.039,.157,0,0,PI/2)
      .box(0x363539,s*.112,-.018,-.182,.033,.326,.025)
      .box(0xc9a573,s*.112,-.012,-.2,.047,.046,.017)
      .box(dark,s*.112,-.012,-.21,.03,.021,.01)
      .rod(dark,s*.117,.17,.029,s*.119,.106,.251,.049)
      .rod(dark,s*.119,.106,.251,s*.158,-.085,.249,.044)
      .rod(dark,s*.158,-.085,.249,s*.167,-.134,.026,.043)
  }
  return pack.add(back,0,.262,-.156)
}

function cameraProp(back) {
  return new Parts().panel(dark,0,0,0,.287,.168,.104)
    .box(0xcad4d3,0,.056,0,.284,.035,.109)
    .panel(dark,0,.088,.012,.124,.063,.078)
    .barrel(0x43383c,0,0,.134,.139,.217,.139,PI/2)
    .barrel(0xe78427,0,0,.177,.146,.026,.146,PI/2)
    .barrel(dark,0,0,.231,.159,.059,.159,PI/2)
    .barrel(0x198fa2,0,0,.262,.111,.008,.111,PI/2)
    .round(ice,-.022,.023,.271,.028,.028,.01)
    .add(back)
}

// The original GLB is a static T-pose. Weight each clothing piece and its ink
// shell in the same model space, including meshes spanning both hands or legs.
export async function marcel() {
  const {scenes} = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
    .loadAsync('marcel.glb')
  const root = group()
  const rig = group(root)
  rig.rotation.y = PI
  const bones = []
  function bone(parent,x,y,z) {
    const b = new T.Bone()
    parent.add(b)
    b.position.set(x,y,z)
    bones.push(b)
    return b
  }
  const hips = bone(rig,0,.91,.025)
  const back = bone(hips,0,.03,0)
  const head = bone(back,0,.575,0)
  const sides = [-1,1].map(s => {
    const index=bones.length
    const shoulder = bone(back,s*.177,.466,-.015)
    const elbow = bone(shoulder,s*.26,0,0)
    const thigh = bone(hips,s*.095,0,0)
    const knee = bone(thigh,0,-.445,0)
    const ankle = bone(knee,0,-.38,0)
    const hand = bone(elbow,s*.281,0,0)
    const fingers = bone(hand,s*.075,0,0)
    const tips = bone(fingers,s*.049,0,0)
    return {s,index,shoulder,elbow,thigh,knee,ankle,hand,fingers,tips}
  })
  rig.updateMatrixWorld(true)
  const skeleton = new T.Skeleton(bones)
  const expressions = scenes.map(()=>[])
  const v = new T.Vector3()
  scenes.forEach((scene,f) => {
    scene.updateMatrixWorld(true)
    for (const node of scene.children) {
      if (!node.isMesh) continue
      const {geometry:g,material,name} = node
      const pos = g.attributes.position
      const positions = new Float32Array(pos.count*3)
      const joints = new Uint16Array(pos.count*4)
      const weights = new Float32Array(pos.count*4)
      for (let i=0;i<pos.count;i++) {
        v.fromBufferAttribute(pos,i).applyMatrix4(node.matrixWorld).toArray(positions,i*3)
        const x = Math.abs(v.x)
        const limb = sides[v.x<0?0:1].index
        let a=1,b=1,t=0
        if (/^(Portrait|Ears|Frame|Lenses|Spectacle|Hinges|Pads|Pad_|Bridge)/.test(name)) {
          a=2
        } else if (name.startsWith('Neck_') || name==='Neck') {
          b=2; t=smoothstep(v.y,1.51,1.59)
        } else if (/^(Sleeve|Armhole|Cuff|Palm|Finger|Nail|Cuticle|Thumb)/.test(name)) {
          a=limb; b=limb+1; t=smoothstep(x,.375,.5)
          if (x>.68) {a=limb+1;b=limb+5;t=smoothstep(x,.689,.749)}
          if (x>.77 && !name.startsWith('Thumb')) {
            a=limb+5;b=limb+6;t=smoothstep(x,.773,.812)
            if(x>.819){a=limb+6;b=limb+7;t=smoothstep(x,.819,.861)}
          }
          if (x<.219) {a=1;b=limb;t=smoothstep(x,.104,.219)}
        } else if (/^(Trouser|Shoes|Toecap)/.test(name)) {
          a=limb+2;b=limb+3;t=1-smoothstep(v.y,.389,.542)
          if (v.y>.79) {a=0;b=limb+2;t=1-smoothstep(v.y,.79,.953)}
          if (v.y<.172) {a=limb+3;b=limb+4;t=/^Trouser/.test(name)?1-smoothstep(v.y,.09,.17):1}
        }
        joints[i*4]=a; joints[i*4+1]=b
        weights[i*4]=1-t; weights[i*4+1]=t
      }
      g.setAttribute('position',new T.BufferAttribute(positions,3))
      g.setAttribute('skinIndex',new T.BufferAttribute(joints,4))
      g.setAttribute('skinWeight',new T.BufferAttribute(weights,4))
      const mesh = new T.SkinnedMesh(g,material)
      mesh.frustumCulled = false
      mesh.castShadow=/^(Portrait|Shirt|Sleeve|Trouser_leg|Shoes)(_\d+)?$/.test(name)
      rig.add(mesh)
      mesh.bind(skeleton,rig.matrixWorld)
      if (name.startsWith('Portrait')) expressions[f].push(mesh)
    }
  })
  // A slightly larger head reads well at the chase camera distance.
  head.scale.setScalar(1.16)
  const bag=rucksack(back),camera=cameraProp(back)
  const scarf=new Parts().oval(0xc9371b,0,0,0,.248,.082,.211)
    .oval(0xf34a20,0,.024,0,.239,.055,.209)
    .round(honey,-.081,-.009,-.092,.092,.098,.086).add(back,0,.54,.021)
  const tail=group(scarf,-.09,0,-.113)
  new Parts().panel(0xf34020,0,0,-.124,.083,.021,.256)
    .box(honey,0,0,-.204,.085,.022,.035).add(tail)
  function pose(mode,clock,stride,moving,air,face,motion={}) {
    const seated = mode==='car' || mode==='mech'
    const board = mode==='board' ? motion.mounted : 0
    const {steer:turn=0,land=0,aim=0,wave=0,speak=0,rise=0,bug=0}=motion
    const walk = seated ? 0 : moving*(1-air)*(1-board)
    const cycle=sin(stride), breath=sin(clock*2.7),twist=turn*moving
    const crouch=board*(.1+.062*Math.abs(twist)+air*.117)+land*.145
    const bob=(.077*cycle*cycle-.04)*walk
    const lean=lerp(.088,.21,board)*twist
    expressions.forEach((list,i)=>list.forEach(mesh=>mesh.visible=i===face))
    hips.position.set(.03*cycle*walk,.903+bob+.004*breath-crouch,.025)
    hips.rotation.set(0,board*(1.32-.13*twist)-.104*cycle*walk,.053*cos(stride)*walk+lean*.27)
    const swivel=.245*cycle*walk*(1-aim)-(seated?.033:.158)*turn-.12*wave
    back.rotation.set(.176*walk*(1-aim)+.019*breath+.55*crouch+board*.19+.13*air,
      lerp(swivel,-.64+.22*twist,board),lean+.045*cycle*walk)
    const glance=-.5*swivel-.32*turn+(1-aim)*(.17*sin(clock*1.63)+wave*.31)+bug*.12*sin(clock*22)
    head.rotation.set(-.76*back.rotation.x+.041*sin(clock*2)+speak*.094*sin(clock*16)-rise*.12+.37*bug,
      lerp(glance,-.67-.3*turn,board),
      -.61*lean+.05*sin(clock*2.3)+wave*.17)
    bag.visible=!seated
    bag.position.y=.262+walk*.022*sin(stride*2-.6)-land*.031
    bag.rotation.set(.047*breath+.07*walk*cos(stride*2),.058*cycle*walk,-.07*cycle*walk)
    scarf.visible=!seated
    tail.rotation.set(.01+moving*.19+.105*sin(clock*14),.75+.23*sin(clock*9),.43*cos(clock*10))
    camera.visible=aim>.04
    camera.position.set(.128*bug,.325+.407*aim-bug*(.247+.026*sin(clock*21)),.19+.073*aim+.086*bug)
    camera.rotation.set(-back.rotation.x+(1-aim)*.54+.571*bug,0,bug*.145*sin(clock*21))
    for(const side of sides) {
      const {s,shoulder,elbow,hand,fingers,tips}=side
      const phase=s*cycle, swing=s*cos(stride)
      const lift=Math.max(0,swing)
      const reach=lerp(s*cycle*.82*walk-.41*walk-.07,-.48+s*.28*cycle,board)
      const open=lerp(1.399-.116*walk+.036*breath,.37+s*.24*twist,board)
      const bend=lerp(.21+(.89-.29*phase)*walk,.33,board)
      shoulder.rotation.set(lerp(reach,-.76,air),s*lerp(.06,.41,board),-s*lerp(open,.26+.36*rise,air))
      elbow.rotation.set(1.29,-s*lerp(bend,.25,air),0,'YXZ')
      hand.rotation.set(-.36+.2*walk,s*.26*walk,-s*walk*.16)
      const grip=seated?1:(.1+.32*walk+.65*aim)*(1-wave)*(s<0?1-bug:1)
      fingers.rotation.y=-s*grip*1.16
      tips.rotation.y=-s*grip*1.31
      if(mode==='car'){
        const angle=turn*.68, lift=s*.212*sin(angle)
        reachFor(side,1,.246*cos(angle),.19+lift,.435-.28*lift,1.56,1.24)
      }else if(seated){
        reachFor(side,1,.403,.247+s*turn*.075,.407,1.56,1.32)
      }else if(s<0&&wave>.001){
        reachFor(side,wave,.441+.077*sin(clock*17),.719+.029*sin(clock*10),.19,1.54-.431*sin(clock*17))
      }else if(aim>.001){
        reachFor(side,aim,.184,.657,.259,1.69,1.27)
        if(bug>.001){
          if(s>0)reachFor(side,bug,.247,.412-.026*sin(clock*21),.34,1.74)
          else reachFor(side,bug,.465,.529+sin(clock*12)*.106,.227,.645)
        }
      }
      const foot=walk*(lift*.24+.09*phase*phase)
      const raised=air*(1-board)*(.245+.122*s*rise)
      const forward=seated?.42:board*.025+.382*walk*phase+air*(1-board)*(.26*s+.065)
      plant(side,seated?.352:hips.position.y-.085-foot-raised,forward,
        -.22*phase*walk+.46*lift*walk+.4*air*(1-board),s*lerp(.021,.183,board))
    }
  }
  return {root,pose}
}
