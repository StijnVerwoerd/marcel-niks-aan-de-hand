import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { Parts, group, dark, honey, PI, sin, smoothstep } from './vormen.js'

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
    const shoulder = bone(back,s*.177,.466,-.015)
    const elbow = bone(shoulder,s*.26,0,0)
    const thigh = bone(hips,s*.095,0,0)
    const knee = bone(thigh,0,-.445,0)
    return {s,shoulder,elbow,thigh,knee}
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
        const limb = v.x < 0 ? 3 : 7
        let a=1,b=1,t=0
        if (/^(Portrait|Ears|Frame|Lenses|Spectacle|Hinges|Pads|Pad_|Bridge)/.test(name)) {
          a=2
        } else if (name.startsWith('Neck_') || name==='Neck') {
          b=2; t=smoothstep(v.y,1.51,1.59)
        } else if (/^(Sleeve|Armhole|Cuff|Palm|Finger|Nail|Cuticle|Thumb)/.test(name)) {
          a=limb; b=limb+1; t=smoothstep(x,.375,.5)
          if (x<.219) {a=1;b=limb;t=smoothstep(x,.104,.219)}
        } else if (/^(Trouser|Shoes|Toecap)/.test(name)) {
          a=limb+2;b=limb+3;t=1-smoothstep(v.y,.389,.542)
          if (v.y>.79) {a=0;b=limb+2;t=1-smoothstep(v.y,.79,.953)}
        }
        joints[i*4]=a; joints[i*4+1]=b
        weights[i*4]=1-t; weights[i*4+1]=t
      }
      g.setAttribute('position',new T.BufferAttribute(positions,3))
      g.setAttribute('skinIndex',new T.BufferAttribute(joints,4))
      g.setAttribute('skinWeight',new T.BufferAttribute(weights,4))
      const mesh = new T.SkinnedMesh(g,material)
      mesh.frustumCulled = false
      rig.add(mesh)
      mesh.bind(skeleton,rig.matrixWorld)
      if (name.startsWith('Portrait')) expressions[f].push(mesh)
    }
  })
  // A slightly larger head reads well at the chase camera distance.
  head.scale.setScalar(1.16)
  const pack = new Parts()
    .box(0x302a2b,0,0,0,.37,.45,.19)
    .box(0xae492a,0,0,-.04,.34,.43,.17)
    .box(0xe56826,0,-.07,-.115,.3,.2,.1)
    .box(0x393e3d,0,.16,-.065,.375,.12,.17)
    .box(honey,0,.05,-.147,.09,.09,.025,0,0,PI/4)
    .box(dark,0,.05,-.165,.04,.04,.01,0,0,PI/4)
  for (const s of [-1,1]) pack.box(0x363539,s*.112,-.02,-.16,.037,.39,.025)
  const bag = pack.add(back,0,.271,-.175)
  function pose(mode,clock,stride,moving,air,face) {
    const seated = mode==='car' || mode==='mech'
    const boarding = mode==='board'
    const walk = seated || boarding ? 0 : moving
    const bob = Math.abs(sin(stride))
    expressions.forEach((list,i)=>list.forEach(mesh=>mesh.visible=i===face))
    hips.position.y=.91+.047*bob*walk+.005*sin(clock*3)-(boarding?.086:0)
    back.rotation.set(.138*walk+.025*sin(clock*2.7)+(boarding?.2:0),boarding?-.58:.13*sin(stride)*walk,0)
    head.rotation.set(-.084*walk+.04*sin(clock*2),boarding?-.7:.19*sin(clock*1.7),.04*sin(clock))
    hips.rotation.y=boarding?1.13:0
    bag.visible=!seated
    for(const {s,shoulder,elbow,thigh,knee} of sides) {
      const phase=s*sin(stride)
      shoulder.rotation.set(seated?-.95:phase*.83*walk-.1,0,-s*(seated?1.49:air?.31:boarding?.67:1.415-.09*walk))
      elbow.rotation.set(1.09,-s*(seated?.59:air?.08:.2+.76*walk),0,'YXZ')
      thigh.rotation.x=seated?-1.48:boarding?-.44:air?-.62+s*.42:-.74*walk*phase
      knee.rotation.x=seated?1.4:boarding?.83:air?.85:walk*(.29+.79*Math.max(0,-s*sin(stride+1)))
    }
  }
  return {root,pose}
}
