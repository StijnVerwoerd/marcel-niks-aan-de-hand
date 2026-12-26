import * as T from 'three'
import { Parts, group, decal, dark, ice, honey, flame, PI, sin, cos, abs, clamp, smoothstep, seed, instances } from './vormen.js'

export const chapters=[
  {name:'Niks aan de hand', location:'Tabernas, Spanje', detail:'Scheur met je terreinwagen door de woestijn.',
    stops:[76,193,328,468,616], width:7, haze:0xffce98, sky:0x138ec1, soil:0xe49850, road:0xffc375},
  {name:'Iets dichterbij', location:'De Rockies, Canada', detail:'Fotografeer het wild en snowboard naar het dal.',
    stops:[41,91,140,183,246,322,414], width:4.7, haze:0xfff4d6, sky:0x187ec3, soil:0x93bd49, road:0xe5bb7b},
  {name:'Operatie Berggeit', location:'Sierra Nevada, VS', detail:'Klim in je mech naar het mooiste uitzicht.',
    stops:[69,152,232,311,420], width:8, haze:0xffb375, sky:0x504287, soil:0xa86a6b, road:0xf5a567}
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
      sun:{value:new T.Vector3(evening?-.16:.38,evening?.186:.249,-1).normalize()},
      radius:{value:evening?.104:.061}
    },
    vertexShader:`varying vec3 dir;
      void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 dir;
      uniform vec3 high,horizon,sun; uniform float radius;
      void main(){
        vec3 d=normalize(dir);float l=distance(d,sun);
        vec3 base=mix(horizon,high,smoothstep(-.053,.377,d.y));
        base+=vec3(1.,.51,.18)*pow(max(0.,1.-l),6.);
        base+=vec3(.44,.26,.09)*(1.-smoothstep(radius,2.1*radius,l));
        gl_FragColor=vec4(mix(base,vec3(1.,.98,.68),1.-smoothstep(radius-.003,radius,l)),1.);
        #include <colorspace_fragment>
      }`
  }))
  sky.renderOrder=-5
  scene.add(sky)
  scene.fog=new T.FogExp2(info.haze,level===1?.0072:.0059)
  const light=new T.DirectionalLight(evening?0xffbb75:0xffefe0,evening?2.84:2.6)
  const size=matchMedia('(pointer:coarse)').matches?512:1024
  const extent=level===1?17:24
  light.castShadow=true
  light.shadow.mapSize.set(size,size)
  Object.assign(light.shadow.camera,{left:-extent,right:extent,bottom:-extent,top:extent,near:1,far:113})
  light.shadow.camera.updateProjectionMatrix()
  light.shadow.bias=-.00047
  light.shadow.normalBias=.051
  light.shadow.intensity=.84
  const bounce=new T.DirectionalLight(evening?0xff9f9e:0xffebcc,.53)
  bounce.position.set(-.217,.39,1)
  scene.add(light,light.target,bounce,new T.HemisphereLight(evening?0xffc3e1:0xe3efff,evening?0xa293e9:0xe6b8bf,1.593))
  const far=group(scene)
  const rng=seed(8989)
  const clouds=new Parts()
  for(let i=0;i<31;i++){
    const a=Math.PI*2*rng(),x=266*sin(a),z=266*cos(a),y=39+rng()*74
    for(let n=-2;n<=2;n++){
      const r=6+rng()*(23-abs(n)*10)
      const X=x+cos(a)*n*12,Z=z-sin(a)*n*12
      clouds.oval(evening?0xffb28a:0xfffaeb,X,y+r*.25,Z,33,r,29)
        .round(evening?0xed7792:0xffead1,X,y-3,Z,45,5,37)
    }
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
      const edge=level===1?.146:.046
      const elev=edge+high-.101*j-(1-smoothstep(abs(a-PI-.12),.03,.44))*.09
      const r=radius+rng()*19
      points.push([sin(a)*r,r*elev,cos(a)*r])
    }
    for(let k=0;k<n;k++){
      const a=points[k],b=points[(k+1)%n]
      const base=[a[0],-230,a[2]],edge=[b[0],-230,b[2]]
      const color=new T.Color(shades[j]).multiplyScalar(.96+rng()*.105)
      const light=color.clone().multiplyScalar(1.19)
      const peak=level===1&&a[1]/radius>.167?new T.Color(0xfff9dd):light
      const step=[a[0]*.97,a[1]-radius*(.039+rng()*.078),a[2]*.97]
      peaks.vertices.push(...a,...step,...b,...step,...edge,...b,...step,...base,...edge)
      for (const c of [peak,light,peak,color,light,light,color,color,light])peaks.colors.push(...c.toArray())
    }
  }
  peaks.add(far).material=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,fog:false})
  const birds=Array.from({length:7},(_,i)=>{
    const body=group(far)
    const wings=[-1,1].map(s=>new Parts().oval(0x342839,s*.59,0,0,1.28,.099,.472,0,-s*.198)
      .oval(0x342839,s*1.41,.006,.178,.881,.057,.276,0,-s*.386).add(body))
    return {body,wings,i}
  })
  return (cam,time)=>{
    sky.position.copy(cam.position)
    far.position.copy(cam.position)
    cloud.rotation.y=.0028*time
    const target=light.target.position.copy(cam.position)
    target.addScaledVector(cam.getWorldDirection(axis),level===1?10:13)
    target.y-=2
    light.position.set(evening?-41:32,evening?26:44,-17).add(target)
    for(const {body,wings,i} of birds){
      const a=3.51-.102*time+i*.073
      body.position.set(82*sin(a),13+i*1.16+sin(time+i*.26),82*cos(a))
      body.rotation.y=a+PI/2
      body.rotation.x=.112*cos(time+i)
      wings[0].rotation.z=-.235+.257*sin(time*4.5+i)*smoothstep(sin(time+i),.04,.84)
      wings[1].rotation.z=-wings[0].rotation.z
    }
  }
}

const axis=new T.Vector3()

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
    for(const k of [1,.69]){
      ctx.fillStyle=`rgba(38,23,71,${opacity*.59})`
      ctx.beginPath()
      ctx.ellipse(x-w*.29,s-h*.21,w*k,h*k,-.5,0,2*PI)
      ctx.fill()
    }
  }
  const green=new T.Color(info.soil), sand=new T.Color(info.road), white=new T.Color(0xe6f6ff)
  const half=info.width
  // Sun-bleached tracks, worn shoulders, crosswise tyre impressions and grit.
  const detail=seed(8367)
  for(let s=-22;s<end+11;s+=.35){
    const middle=path(s)
    for(const f of [-1,1]){
      const trail=middle+f*(half*.31+.071*sin(.321*s))
      const border=middle+f*half
      ctx.fillStyle=snow(s)>.67?'#6871a211':'#702e2119'
      ctx.fillRect(trail-.215,s,.43,.371)
      if(detail()>.24)ctx.fillRect(trail-.268,s,.536,.088)
      ctx.fillRect(border-f*(.09+detail()*.54),s,.22+detail()*.48,.6+detail()*.65)
      for(let j=0;j<7;j++){
        const x=middle+f*detail()*half*1.9
        ctx.fillStyle=j%3?'#5c322216':'#7a391624'
        ctx.fillRect(x,s+detail()-.5,.043+detail()*.296,.055+detail()*.165)
      }
    }
  }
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
      if(r===.27||r===.39)tint.multiplyScalar(.87)
      if(r>.93)tint.multiplyScalar(.936+.105*sin(.65*x+.19*z))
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
  const material=new T.MeshLambertMaterial({vertexColors:true,map:shade})
  const terrain=new T.Mesh(g,material)
  terrain.receiveShadow=true
  scene.add(terrain)
  return cast
}

function spruce(snow,distant=false) {
  const tree=new Parts().box(0x603634,0,.68,0,.34,2.21,.34)
  // Scalloped branch skirts, rotated relative to the tier below.
  const rng=seed(422)
  const sides=distant?8:16
  for(let i=0;i<4;i++){
    const r=1.644-i*.292,y=1.122+i*.966
    const low=new T.Color([0x15413f,0x1d5749,0x256551,0x367958][i])
    const high=new T.Color(snow?0xf5ffff:[0x266c58,0x367657,0x489450,0x75af57][i])
    const rim=[]
    for(let n=0;n<sides;n++){
      const a=i*.572+2*PI*n/sides
      const reach=r*(n%2&&!distant?.716:1.04)*(.91+.17*rng())
      rim.push([reach*sin(a),y+(n%2?.281:-.105)+.16*rng(),reach*cos(a)])
    }
    for(let n=0;n<sides;n++){
      const a=rim[n],b=rim[(n+1)%sides]
      const tip=[.05*sin(i),y+2.037,.031]
      if(!snow||distant){
        const c=snow?new T.Color(0x9cadca):low
        tree.vertices.push(...a,...b,...tip)
        for(const color of [c,c,high])tree.colors.push(...color.toArray())
        continue
      }
      const lip=a.map((v,j)=>v*.899+tip[j]*.101)
      const next=b.map((v,j)=>v*.899+tip[j]*.101)
      const c=new T.Color(n%2?0xaac2d7:0xd9f5ff)
      tree.vertices.push(...a,...b,...lip,...b,...next,...lip,...lip,...next,...tip)
      for(const color of [low,low,low,low,low,low,c,c,high])tree.colors.push(...color.toArray())
    }
  }
  return tree.geometry()
}

function cactus(distant=false){
  const c=new Parts().barrel(0x47734b,0,1.71,0,.63,3.73,.63)
    .round(0x648946,0,3.52,0,.627,.681,.629)
  if(distant){
    for(const s of [-1,1])c.box(0x507b49,s*.426,1.44+s*.39,0,.94,.442,.442)
      .box(0x578846,s*.732,1.982+s*.39,0,.438,1.34,.438)
    return c.geometry()
  }
  for(let j=0;j<8;j++){
    const a=PI*j/4
    c.barrel(j%2?0x718c3e:0x849f48,.295*sin(a),1.782,.295*cos(a),.067,3.453,.067)
  }
  for(const s of [-1,1]){
    const y=1.44+s*.39
    c.box(0x4c7940,s*.457,y,0,.936,.382,.412)
      .barrel(0x548148,s*.79,y+.418,0,.461,1.224,.461)
      .round(0x7d9c46,s*.79,y+1.019,0,.452,.44,.46)
      .rock(0xef4027,s*.79,y+1.226,0,.304,.334,.304)
      .rock(honey,s*.79,y+1.371,0,.144,.139,.144)
      .rod(0x558547,s*.36,y,0,s*.799,y+.465,0,.413)
  }
  return c.geometry()
}

function ridge(level){
  const rng=seed(7001+level),rock=new Parts()
  const dry=!level
  const rings=dry?[[.81,-.32],[.56,.11],[.48,.29],[.46,.344],[.369,.355],[.32,.62],[.342,.64],[.31,.699],[.29,.763],[.038,.785]]:
    [[.74,-.41],[.553,.182],[.323,.523],[.176,.763],[.109,.827],[.008,1.071]]
  const tints=dry?[0x843740,0xaf4934,0xe66b33,0xe95b25,0xbb442e,0x853342,0xe16029,0xeb7235,0xffac55]:
    level===1?[0x314765,0x495778,0x5d7398,0xabbad3,0xe7fbff]:[0x493450,0x6a364a,0x88405a,0xc45c52,0xfea064]
  const points=Array.from({length:17},(_,j)=>{
    const a=2*PI*j/17
    const x=sin(a)*(.79+rng()*.29),z=cos(a)*(.78+rng()*.3)
    return rings.map(([r,y])=>[x*r+y*.14,y+(rng()-.5)*(dry?.024:.152),z*r-y*.047])
  })
  for(let j=0;j<17;j++){
    const rim=points[j],next=points[(j+1)%17]
    for(const [k,tint] of tints.entries()){
      const c=new T.Color(tint).multiplyScalar(.73+.34*rng())
      const lit=c.clone().multiplyScalar(1.13)
      rock.vertices.push(...rim[k],...next[k],...rim[k+1],...next[k],...next[k+1],...rim[k+1])
      for(const color of [c,c,lit,c,lit,lit])rock.colors.push(...color.toArray())
    }
  }
  return rock.geometry()
}

function scenery(scene,track,rng,cast) {
  const {level,end,height,path,info,snow}=track
  const dry=level===0
  const small=[],tall=[],white=[],gravel=[],boulders=[],cliffs=[],bias=[],posts=[],flowers=[]
  const shrub=new Parts()
  for(let i=-2;i<=2;i++){
    const c=dry?[0xaca52c,0xe68c27]:[0x466235,0x989d2e]
    shrub.tip(c[abs(i)%2],i*.146,.2,0,.29,.47+rng()*.69,.2,0,0,-i*.575)
  }
  const post=new Parts().box(dark,0,.74,0,.181,1.75,.181)
    .box(ice,0,1.421,0,.232,.52,.233).box(flame,0,1.41,0,.25,.225,.25)
  const pebble=new Parts().rock(0xffffff,0,.12,0,1.154,1,1.18)
    .rock(0xddd8de,.394,.071,.149,.64,.65,.873)
  const flower=new Parts()
  for(let i=0;i<4;i++){
    const x=sin(i*4)*.39,y=.33+.161*cos(i*2),z=cos(i*4)*.33
    flower.box(0x406436,x,y/2,z,.031,y,.028)
      .rock([0xff7725,0xffc913,0xf93c36,0xffec6c][i],x,y,z,.189,.144,.19)
  }
  for(let s=-35;s<end+4;s+=.53) {
    const center=path(s), f=rng()<.5?1:-1
    const put=(list,d,w,h=w,shade)=>{
      const x=center+d
      if(level===1 && track.stops.some(p=>p.kind&&Math.hypot(p.x-x,p.s-s)<8))return
      if(list===tall||list===white)cast(x,s,w*1.19,w*1.96,.21)
      else if(list===boulders||list===small)cast(x,s,w*.59,w*.62)
      list.push([x,height(x,s)-.068,-s,w,h,w,rng()*PI*2,shade])
    }
    const snowy=snow(s)>.53
    const off=info.width+1.3
    if (!snowy)put(small,f*(off-1+rng()*12),.52+rng()*1.34)
    if(!snowy&&rng()<.28)put(flowers,-f*(off-1+rng()*6),.74+rng()*.99)
    if(rng()<.5)put(gravel,(rng()-.5)*info.width*2.9,.12+rng()*.43,.128+rng()*.145,snowy?0xabbccc:dry?0xce713f:0x936b52)
    if(rng()<.65)put(boulders,-f*(off+rng()*18),.58+rng()*3.5,.4+rng()*2.9,
      snowy?0x9297a5:dry?0xb75132:0x796465)
    if(rng()<(dry?.13:.61))put(snowy?white:tall,f*(off+2+rng()*21),.56+rng()*1.42)
    if(!dry)put(snowy?white:tall,-f*(23+rng()*68),1.2+rng()*2)
    if(rng()<.063)put(cliffs,f*(68+76*rng()),28+rng()*52,18+rng()*51)
    if(rng()<.03)put(bias,-f*(30+rng()*21),13+rng()*21,6+rng()*16)
  }
  for(let s=5;s<end;s+=dry?19:14){
    for (const f of [-1,1]){
      const x=path(s)+f*(info.width+.48)
      // Keep bollards out of the approach and the viewfinder.
      if(track.stops.some(p=>p.kind&&p.s-s>-6&&p.s-s<26&&abs(p.x-x)<10))continue
      posts.push([x,height(x,s),-s,dry?1:.76])
      cast(x,s,.17,.48,.32)
    }
  }
  // Group scenery along the route, so the shadow pass only visits nearby trees.
  const tiles=[]
  function scatter(geo,points,shade=true,farGeo=null){
    const rows=new Map()
    for(const p of points){
      const k=Math.floor(-p[2]/54)
      if(!rows.has(k))rows.set(k,[])
      rows.get(k).push(p)
    }
    for(const [k,row] of rows){
      const mesh=instances(scene,geo,row)
      if(farGeo)mesh.userData.variants=[geo,farGeo]
      mesh.castShadow=shade
      mesh.receiveShadow=true
      tiles.push({mesh,s:(k+.5)*54,geo,farGeo,range:shade?(level===1?252:312):131})
    }
  }
  scatter(shrub.geometry(),small,false)
  scatter(flower.geometry(),flowers,false)
  const rock=pebble.geometry()
  scatter(rock,boulders)
  scatter(rock,gravel,false)
  scatter(dry?cactus():spruce(false),tall,true,dry?cactus(true):spruce(false,true))
  if(white.length)scatter(spruce(true),white,true,spruce(true,true))
  const cliff=ridge(level)
  instances(scene,cliff,cliffs)
  instances(scene,cliff,bias)
  scatter(post.geometry(),posts)
  return cam=>{
    for(const {mesh,s,geo,farGeo,range} of tiles){
      const distance=abs(cam.position.z+s)
      mesh.visible=distance<range
      if(farGeo)mesh.geometry=distance>103?farGeo:geo
    }
  }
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
    new Parts().panel(0xb34729,0,0,0,.916,1.24,.39).panel(honey,0,0,0,.96,.921,.432)
      .box(0x732828,0,.571,0,.997,.079,.367)
      .box(0x732828,0,-.571,0,.997,.079,.367)
      .oval(0x9c461a,-.147,.232,.221,.238,.361,.125,0,0,.643)
      .oval(0xf47321,.119,.237,.221,.223,.348,.113,0,0,-.653),
    new Parts().barrel(ice,0,0,0,.74,1.28,.74).barrel(0x299e80,0,0,0,.782,.978,.782)
      .barrel(0x879597,0,.632,0,.63,.1,.63).barrel(honey,0,.402,0,.79,.06,.79)
      .barrel(honey,0,-.375,0,.79,.06,.79),
    new Parts().panel(0x792622,0,0,0,.9,1.13,.377).box(flame,0,.49,0,.95,.25,.429)
      .panel(0xa32a1e,0,-.19,0,.933,.577,.418).box(honey,0,.325,0,.918,.073,.421),
    new Parts().barrel(0xc23221,0,0,0,1.087,.34,1.087,PI/2)
      .barrel(0xea5134,0,0,.172,.962,.082,.962,PI/2)
      .ring(ice,0,0,.209,.945,.945,.31)
  ]
  for(let n=0;n<11;n++)snacks[3].round(0xffc694,sin(n*2)*.314,cos(n*2)*.314,.204,.088,.071,.037)
  const halo=new T.TorusGeometry(.924,.042,6,32)
  const gold=new T.MeshBasicMaterial({color:0xffdd38})
  const packs=snacks.map(p=>p.add(null))
  for(const [i,name] of ['BIO','0,0','JERKY','PEP'].entries()){
    const pack=packs[i]
    decal(pack,0,i===0?-.16:0,i===1?.411:.244,.89,.41,(ctx,w,h)=>{
      ctx.textAlign='center'
      ctx.font=`900 italic ${name.length===5?68:96}px sans-serif`
      ctx.lineWidth=17
      ctx.lineJoin='round'
      ctx.strokeStyle='#322030'
      ctx.strokeText(name,w/2,h*.785)
      ctx.fillStyle='#fffcde'
      ctx.fillText(name,w/2,h*.785)
    })
  }
  for(let s=level===1?14:23,i=0;s<end-10;s+=level===1?15:23,i++){
    const x=path(s)+sin(i*1.672)*2.82
    const y=height(x,s)+1.46, angle=Math.atan((path(s+3)-path(s-3))/6)
    const node=group(scene,x,y,-s)
    if(level===1)node.scale.setScalar(.79)
    if(level===2)node.scale.setScalar(1.282)
    node.rotation.y=-angle
    node.add(packs[i%4].clone(),new T.Mesh(halo,gold))
    items.push({node,s,x,y,angle,name:['Biologische noten','Biertje 0,0%','Beef jerky','Peperoni'][i%4]})
  }
  return items
}

export function world(scene,track) {
  const rng=seed(147+track.level)
  const light=sky(scene,track)
  const cast=ground(scene,track,rng)
  const landscape=scenery(scene,track,rng,cast)
  for(const stop of track.stops) if (stop.type!=='photo') marker(scene,stop,track)
  const food=snacks(scene,track)
  function atmosphere(camera,time) {
    light(camera,time)
    landscape(camera)
    for(const item of food)item.node.visible=!item.eaten&&abs(camera.position.z+item.s)<100
    for(const stop of track.stops){
      if(stop.gate)stop.gate.visible=Math.hypot(camera.position.x-stop.x,camera.position.z+stop.s)>5.11
    }
  }
  return {atmosphere,food}
}
