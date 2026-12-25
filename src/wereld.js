import * as T from 'three'
import { Parts, group, dark, ice, honey, flame, PI, sin, cos, abs, clamp, smoothstep, seed, instances } from './vormen.js'

export const chapters=[
  {name:'Niks aan de hand', location:'Tabernas, Spanje', detail:'Scheur met je terreinwagen door de woestijn.',
    stops:[76,193,328,468,616], width:7, haze:0xffcea0, sky:0x238cbf, soil:0xe49954, road:0xffbf72},
  {name:'Iets dichterbij', location:'De Rockies, Canada', detail:'Fotografeer het wild en snowboard naar het dal.',
    stops:[41,91,140,183,246,322,414], width:4.7, haze:0xfff6d5, sky:0x3886c7, soil:0x8db952, road:0xd9b579},
  {name:'Operatie Berggeit', location:'Sierra Nevada, VS', detail:'Klim in je mech naar het mooiste uitzicht.',
    stops:[69,152,232,311,420], width:8, haze:0xffb375, sky:0x625294, soil:0xae6754, road:0xe68c47}
]

// Coordinates: x is east, s is distance north (-Z), y is altitude.
export function route(level){
  const info=chapters[level], end=info.stops.at(-1)
  const path = level===0 ? s=>24*sin(s*.021)-13*sin(s*.039)
    : level===1 ? s=>11*sin(s*.04)-6*sin(s*.07) : s=>23*sin(s*.03)-11*sin(s*.051)
  const slope = level===0 ? s=>2.1*sin(s*.037)+1.5*sin(s*.065)+18*smoothstep(s,478,614)
    : level===1 ? s=>s*.08-68*smoothstep(s,184,440)+1.2*sin(s*.065)
    : s=>.18*s+5*sin(s*.064)+17*smoothstep(s,330,416)
  function height(x,s){
    const r=abs(x-path(s))
    const side=smoothstep(r,info.width-2,info.width+17)
    const hill=smoothstep(r,12,95)
    return slope(s)-95*smoothstep(s,end+7,end+99)+.218*cos(x*.183+s*.083)+side*(1.15+.9*sin(x*.32)*cos(s*.23))
      +hill*(11+6.6*sin(s*.066+x*.076)+3.6*cos(s*.115))
  }
  const snow = s=>level===1?smoothstep(s,101,178):level===2?smoothstep(s,342,440):0
  const stops=info.stops.map((s,i)=>{
    const kind=level===1 && i<3 ? ['beer','berggeit','eland'][i] : ''
    const x=path(s)+(kind?(i===1?-6:5):0)
    const type=kind?'photo':i===info.stops.length-1?'finish':level===1&&i===3?'board'
      :level===2&&i%2===0?'block':level===0&&i%2===0?'ramp':'gate'
    return {x,s,y:height(x,s),type,kind,angle:Math.atan((path(s+4)-path(s-4))/8)}
  })
  return {level,info,end,path,height,snow,stops}
}

function sky(scene,{info,level}) {
  const evening=level===2
  const sky=new T.Mesh(new T.SphereGeometry(640,36,22),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    uniforms:{
      high:{value:new T.Color(info.sky)}, horizon:{value:new T.Color(info.haze)},
      sun:{value:new T.Vector3(evening?-.16:.38,evening?.186:.285,-1).normalize()},
      radius:{value:evening?.104:.061}
    },
    vertexShader:`varying vec3 dir;
      void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 dir;
      uniform vec3 high,horizon,sun; uniform float radius;
      void main(){
        vec3 d=normalize(dir);float l=distance(d,sun);
        vec3 base=mix(horizon,high,smoothstep(-.05,.43,d.y));
        base+=vec3(.9,.48,.12)*pow(max(0.,1.-l),7.);
        gl_FragColor=vec4(mix(base,vec3(1.,.98,.68),1.-smoothstep(radius-.003,radius,l)),1.);
        #include <colorspace_fragment>
      }`
  }))
  sky.renderOrder=-5
  scene.add(sky)
  scene.fog=new T.FogExp2(info.haze,level===1?.0061:.00485)
  const light=new T.DirectionalLight(evening?0xffbe80:0xffeed9,evening?2.45:2.1)
  light.position.set(-46,71,33)
  scene.add(light,new T.HemisphereLight(evening?0xffded8:0xfffaff,evening?0x947fb7:0xffcebb,1.87))
  const far=group(scene)
  const rng=seed(8989)
  const clouds=new Parts()
  for(let i=0;i<22;i++){
    const a=Math.PI*2*rng(),x=235*sin(a),z=235*cos(a),y=45+rng()*40
    for(let n=-2;n<=2;n++)clouds.rock(evening?0xffc7a2:0xfff9df,x+14*n,y+rng()*4,z,39,4+rng()*(24-abs(n)*10),33)
  }
  const cloud=clouds.add(far)
  cloud.material=new T.MeshBasicMaterial({vertexColors:true,fog:false})
  const shades=[
    [0xffbb78,0xed9274,0xc16459,0x913939],
    [0xcee2ed,0x8eafc9,0x58789c,0x305b74],
    [0xff9a5a,0xd66a51,0x934356,0x492f4b]
  ][level]
  // Four jagged ridgelines step down into the valley beyond the summit.
  const peaks=new Parts()
  for(let j=0;j<4;j++){
    const radius=382-j*73, points=[], n=174
    for(let k=0;k<n;k++){
      const a=2*PI*k/n
      const high=abs(sin(a*6+j*.8))*.111+sin(a*14-j)*.033+rng()*.053
      const edge=level===1?.116:.046
      const elev=edge+high-.101*j-(1-smoothstep(abs(a-PI-.12),.03,.44))*.09
      const r=radius+rng()*19
      points.push([sin(a)*r,r*elev,cos(a)*r])
    }
    for(let k=0;k<n;k++){
      const a=points[k],b=points[(k+1)%n]
      const base=[a[0],-230,a[2]],edge=[b[0],-230,b[2]]
      const color=new T.Color(shades[j]).multiplyScalar(.96+rng()*.105)
      const light=color.clone().multiplyScalar(1.09)
      const peak=level===1&&a[1]/radius>.167?new T.Color(0xfff9dd):light
      const step=[a[0]*.97,a[1]-radius*.063,a[2]*.97]
      peaks.vertices.push(...a,...step,...b,...step,...edge,...b,...step,...base,...edge)
      for (const c of [peak,light,peak,color,light,light,color,color,light])peaks.colors.push(...c.toArray())
    }
  }
  peaks.add(far).material=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,fog:false})
  return (cam,time)=>{
    sky.position.copy(cam.position)
    far.position.copy(cam.position)
    cloud.rotation.y=.005*time
  }
}

function ground(scene,{info,end,path,height,snow},rng) {
  const vertices=[], colors=[], indices=[], uv=[]
  const canvas=document.createElement('canvas')
  canvas.width=768;canvas.height=3072
  const ctx=canvas.getContext('2d')
  ctx.fillStyle='white'
  ctx.fillRect(0,0,768,3072)
  const shade=new T.CanvasTexture(canvas)
  shade.colorSpace=T.SRGBColorSpace
  shade.anisotropy=4
  const px=768/200,py=3072/(end+200)
  ctx.scale(px,py)
  ctx.translate(100,100)
  const cast=(x,s,w,h,opacity=.19)=>{
    ctx.fillStyle=`rgba(38,23,71,${opacity})`
    ctx.beginPath()
    ctx.ellipse(x+w*.16,s+h*.26,w,h,-.5,0,2*PI)
    ctx.fill()
  }
  const green=new T.Color(info.soil), sand=new T.Color(info.road), white=new T.Color(0xe4f6ff)
  const half=info.width
  // Terrain samples line up with the edges of the road and its two wheel ruts.
  const offsets=[0,.18,.27,.39,.61,.8,.93,1,1.13,1.38,1.8,2.4,3.2,4.1,5,6.3,8,11,15,20,27,42,72]
  offsets.unshift(...offsets.slice(1).reverse().map(v=>-v))
  let prev=0
  for(let s=-100;s<end+182;s+=2){
    const row=vertices.length/3, center=path(s)
    for(const [j,off] of offsets.entries()){
      const r=abs(off), x=center+half*(off+(rng()-.5)*(r>1.3?.24:.05))
      const z=s+(rng()-.5)*(r>1?.99:.36)
      const relief=height(x,z)
      vertices.push(x,relief,-z)
      uv.push((x+100)/200,1-(z+100)/(end+200))
      const tint=(r<1?sand:green).clone()
      if(r===1)tint.lerp(sand,.43)
      tint.lerp(white,snow(z)*(r<=1?.91:1))
      tint.multiplyScalar((r<1?.94:.8)+rng()*(r<1?.105:.29))
      if(r===.27||r===.39)tint.multiplyScalar(.81)
      colors.push(tint.r,tint.g,tint.b)
      if(j && row)indices.push(prev+j-1,prev+j,row+j-1,prev+j,row+j,row+j-1)
    }
    prev=row
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(indices)
  g.computeVertexNormals()
  scene.add(new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,map:shade})))
  return cast
}

function spruce(snow) {
  const tree=new Parts().box(0x56352c,0,.72,0,.31,2,.31)
  for(let i=0;i<3;i++){
    const r=3.24-i*.63,y=2.2+i*.965
    tree.tip([0x144342,0x205651,0x32715b][i],0,y,0,r,2.86,r)
    if(snow)tree.tip(0xe6fcff,0,y+.275,0,r*.86,2.44,r*.86)
  }
  return tree.geometry()
}

function cactus(){
  const c=new Parts().barrel(0x47734b,0,1.71,0,.63,3.73,.63)
    .round(0x648946,0,3.52,0,.627,.681,.629)
  for(const s of [-1,1]){
    const y=1.44+s*.39
    c.box(0x4c7940,s*.457,y,0,.936,.382,.412)
      .barrel(0x548148,s*.79,y+.418,0,.461,1.224,.461)
      .round(0x7d9c46,s*.79,y+1.019,0,.452,.44,.46)
      .rock(0xef4027,s*.79,y+1.213,0,.254,.284,.254)
  }
  return c.geometry()
}

function scenery(scene,track,rng,cast) {
  const {level,end,height,path,info,snow}=track
  const dry=level===0
  const small=[],tall=[],white=[],gravel=[],boulders=[],cliffs=[],bias=[],posts=[]
  const shrub=new Parts()
  for(let i=-2;i<=2;i++){
    const c=dry?[0xaca52c,0xe68c27]:[0x466235,0x989d2e]
    shrub.tip(c[abs(i)%2],i*.146,.2,0,.29,.47+rng()*.69,.2,0,0,-i*.575)
  }
  const post=new Parts().box(dark,0,.74,0,.181,1.75,.181)
    .box(ice,0,1.421,0,.232,.52,.233).box(flame,0,1.41,0,.25,.225,.25)
  const pebble=new Parts().rock(0xffffff,0,.12,0,1.154,1,1.18)
  const spire=new Parts()
  for(let i=0;i<5;i++){
    const scale=1-i*.111
    spire.barrel([0x9b4837,0xb64c34,0xd96632,0xc5522d,0xf17c41][i],
      i*.021,i*.181,0,scale,i===0?.85:i===4?.13:.27,scale,.017,i*.08)
  }
  for(let s=-35;s<end+4;s+=.53) {
    const center=path(s), f=rng()<.5?1:-1
    const put=(list,d,w,h=w,shade)=>{
      const x=center+d
      if(level===1 && track.stops.some(p=>p.kind&&Math.hypot(p.x-x,p.s-s)<7))return
      if(list===tall||list===white)cast(x,s,w*1.04,w*2.39,.24)
      else if(list===boulders||list===small)cast(x,s,w*.59,w*.62)
      list.push([x,height(x,s)-.068,-s,w,h,w,rng()*PI*2,shade])
    }
    const snowy=snow(s)>.53
    const off=info.width+1.3
    if (!snowy)put(small,f*(off-1+rng()*12),.52+rng()*1.34)
    if(rng()<.5)put(gravel,(rng()-.5)*info.width*2.9,.12+rng()*.43,.128+rng()*.145,snowy?0xabbccc:dry?0xce713f:0x936b52)
    if(rng()<.65)put(boulders,-f*(off+rng()*18),.58+rng()*3.5,.4+rng()*2.9,
      snowy?0x9297a5:dry?0xb75132:0x796465)
    if(rng()<(dry?.13:.61))put(snowy?white:tall,f*(off+2+rng()*21),.56+rng()*1.42)
    if(!dry)put(snowy?white:tall,-f*(23+rng()*68),1.2+rng()*2)
    if(rng()<.063)put(cliffs,f*(57+72*rng()),24+rng()*56,10+rng()*37)
    if(rng()<.03)put(bias,-f*(30+rng()*21),13+rng()*21,6+rng()*16)
  }
  for(let s=5;s<end;s+=dry?19:14){
    for (const f of [-1,1]){
      const x=path(s)+f*(info.width+.48)
      if(track.stops.some(p=>p.kind&&Math.hypot(p.x-x,p.s-s)<6))continue
      posts.push([x,height(x,s),-s,dry?1:.76])
      cast(x,s,.17,.48,.32)
    }
  }
  instances(scene,shrub.geometry(),small)
  const rock=pebble.geometry()
  instances(scene,rock,boulders)
  instances(scene,rock,gravel)
  instances(scene,dry?cactus():spruce(false),tall)
  if(white.length)instances(scene,spruce(true),white)
  const cliff=dry?spire.geometry():new Parts()
    .tip(level===1?0x625f71:0x603957,0,.37,0,1.1,1.2,1.1)
    .tip(level===1?0xe5f0ff:0xf2ba99,0,.869,0,.21,.23,.21).geometry()
  instances(scene,cliff,cliffs)
  instances(scene,cliff,bias)
  instances(scene,post.geometry(),posts)
}

function marker(scene,stop,track){
  const {x,y,s,angle,type}=stop
  const root=group(scene,x,y,-s)
  root.rotation.y=-angle
  const w=track.info.width+.85
  const pole=new Parts()
  for(const f of [-1,1]){
    pole.box(dark,f*w,3,0,.448,9,.431)
      .box(honey,f*w,4.27,0,.538,6,.515)
      .box(ice,f*w,1.39,0,.557,.557,.557)
      .box(flame,f*(w+.831),6.85,0,1.58,1.07,.15)
    for(let i=0;i<3;i++)pole.box(dark,f*w,1.978+i*.598,0,.562,.258,.564)
  }
  pole.box(dark,0,7.44,0,w*2+.48,1.26,.53)
  for(let i=0;i<18;i++)pole.box(ice,(i-8.5)*w/9,7.44+(i%2?1:-1)*.273,.28,w/9,.579,.05)
  pole.box(honey,0,7.44,.32,4,.93,.079)
  for(let i=-1;i<=1;i++)for(let f of [-1,1])pole.box(dark,i*1.1+f*.219,7.44,.4,.676,.2,.08,0,0,-f*.65)
  pole.add(root)
  if(type==='ramp') {
    const ramp=new Parts().box(0x5d3633,0,.33,2.2,w*1.53,1.69,8.52,.244)
    for(let n=0;n<3;n++)for(const f of [-1,1]){
      ramp.box(honey,f*1.35,1.985-.49*n,-.58+n*2.02,3.32,.08,.891,.246,-.5*f)
    }
    ramp.add(root)
  }
  if(type==='block') {
    stop.wall=group(root)
    const wall=new Parts()
    for(let n=0;n<7;n++)wall.rock(n%2?0x57374a:0x6a4440,(n-3)*2.44,.72,0,5,n%2?6.2:8,5.5,.1,n*.4)
    wall.box(flame,0,2.37,2.79,2.68,2.68,.22,0,0,.785)
    for(const f of [-1,1])wall.box(ice,0,2.37,2.942,2.33,.4,.13,0,0,f*.785)
    wall.add(stop.wall)
  }
  stop.gate=root
}

function snacks(scene,{level,path,height,end}) {
  const items=[]
  const snacks=[
    new Parts().box(0xb34729,0,0,0,.916,1.24,.39).box(honey,0,0,0,.96,.78,.42)
      .round(0x8d4225,0,0,0,.54,.605,.535),
    new Parts().barrel(ice,0,0,0,.74,1.28,.74).barrel(0x299e80,0,0,0,.782,.978,.782)
      .barrel(0x879597,0,.632,0,.63,.1,.63).box(ice,0,0,0,.24,.64,.78),
    new Parts().box(0x792622,0,0,0,.84,1.1,.318).box(flame,0,.49,0,.95,.25,.429)
      .box(honey,0,-.013,0,.957,.3,.392,0,0,-.32)
  ]
  const halo=new T.TorusGeometry(1.02,.079,6,25)
  const gold=new T.MeshBasicMaterial({color:0xffdc42})
  const packs=snacks.map(p=>p.add(null))
  for(let s=level===1?14:23,i=0;s<end-10;s+=level===1?15:23,i++){
    const x=path(s)+sin(i*1.672)*2.82
    const node=group(scene,x,height(x,s)+1.514,-s)
    if(level===1)node.scale.setScalar(.79)
    if(level===2)node.scale.setScalar(1.282)
    node.add(packs[i%3].clone(),new T.Mesh(halo,gold))
    items.push({node,s,x,name:['Biologische noten','Biertje 0,0%','Beef jerky'][i%3]})
  }
  return items
}

export function world(scene,track) {
  const rng=seed(147+track.level)
  const atmosphere=sky(scene,track)
  const cast=ground(scene,track,rng)
  scenery(scene,track,rng,cast)
  for(const stop of track.stops) if (stop.type!=='photo') marker(scene,stop,track)
  const food=snacks(scene,track)
  return {atmosphere,food}
}
