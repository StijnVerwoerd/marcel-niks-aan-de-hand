import { TorusGeometry, MeshBasicMaterial, Mesh, CircleGeometry, DoubleSide } from 'three'
import { Parts, group, decal, dark, honey, ice, flame, PI, sin, cos, clamp } from './vormen.js'

const steel=0x51566a, glass=0x244660, rubber=0x201e2a, chrome=0xc4d1cb

function badge(ctx,w,h) {
  ctx.translate(w/2,h/2)
  ctx.fillStyle='#192334'
  ctx.beginPath();ctx.arc(0,0,126,0,2*PI);ctx.fill()
  ctx.strokeStyle='#ffe397';ctx.lineWidth=7
  ctx.beginPath();ctx.arc(0,0,113,0,2*PI);ctx.stroke()
  ctx.fillStyle='#ff9721'
  ctx.beginPath();ctx.arc(34,-36,43,0,2*PI);ctx.fill()
  ctx.fillStyle='#142437'
  ctx.beginPath();ctx.moveTo(-92,28);ctx.lineTo(-14,-61);ctx.lineTo(20,-19)
  ctx.lineTo(38,-41);ctx.lineTo(92,28);ctx.fill()
  ctx.strokeStyle='#fff5d5';ctx.lineJoin='round';ctx.lineWidth=11;ctx.stroke()
  ctx.fillStyle='#ffcc27';ctx.font='900 italic 43px sans-serif';ctx.textAlign='center'
  ctx.fillText('4×4',0,80)
}

// All vehicles face down -Z. The passenger, suspension and wheels move independently.
export function terreinwagen(parent) {
  const body = group(parent)
  const van = new Parts()
  van.panel(dark,0,.53,0,2,.34,4)
    .panel(0xef661d,0,.83,0,2.1,.69,4.13)
    .panel(honey,0,1.15,0,2.13,.37,4.1)
    .panel(honey,0,1.34,-1.45,2.08,.17,1.16)
    .panel(0xffcb35,0,1.41,-1.54,1.34,.16,.98)
    .panel(dark,0,1.49,-1.29,.87,.084,.33)
    .box(ice,0,.983,0,2.136,.067,4.122)
    .box(0xf99516,0,1.42,-.49,2.1,.11,.44)
    .box(rubber,0,1.29,.57,1.99,.23,2.91)
    .panel(dark,0,1.73,1.94,2,.87,.14)
    .panel(glass,0,1.74,2.015,1.87,.64,.04)
    .box(0x436a80,0,1.915,2.036,1.82,.183,.017)
    .box(0x6792a1,.526,1.876,2.05,.17,.342,.01,0,0,-.52)
    .box(0x6792a1,.73,1.915,2.05,.061,.23,.01,0,0,-.52)
    .panel(ice,0,2.19,.7,2.17,.179,2.91)
    .panel(dark,0,2.29,.7,2,.08,2.76)
    .panel(steel,0,.56,2.088,2.29,.27,.39)
    .panel(rubber,0,.68,2.135,2.31,.13,.368)
    .panel(dark,0,.54,-2.05,2.26,.33,.41)
    .panel(dark,0,1,-2.09,1.31,.45,.16)
    .panel(dark,0,1.04,2.12,2.12,.34,.13)
    .box(dark,0,2.151,2.155,.785,.145,.07)
    .box(0xe32619,0,2.155,2.194,.671,.076,.023)
    .rod(steel,-.75,.308,-1.34,.75,.308,-1.34,.156)
    .rod(steel,-.75,.308,1.34,.75,.308,1.34,.156)
    .barrel(rubber,0,.295,0,.233,2.7,.233,PI/2)
  decal(body,.47,.547,2.291,.74,.195,(ctx,w,h)=>{
    ctx.fillStyle='#ffca23';ctx.fillRect(0,0,w,h)
    ctx.fillStyle='#171822';ctx.font='900 48px sans-serif';ctx.textAlign='center'
    ctx.fillText('MARCEL',w/2,52)
  })
  for(let i=-3;i<=3;i++) van.box(steel,i*.17,1,-2.177,.075,.384,.02)
  const wheel = new Parts().barrel(rubber,0,0,0,1.05,.44,1.05,0,0,PI/2)
    .barrel(dark,0,0,0,.85,.49,.85,0,0,PI/2)
    .barrel(chrome,0,0,0,.59,.51,.59,0,0,PI/2)
    .barrel(steel,0,0,0,.445,.527,.445,0,0,PI/2)
    .barrel(dark,0,0,0,.239,.55,.239,0,0,PI/2)
  for(let i=0;i<20;i++){
    const a=PI*i/10
    for(const s of [-1,1]){
      wheel.box(0x35323b,s*.114,.508*sin(a),.508*cos(a),.238,.131,.084,-a,0,.25*s)
      if(i%4===0)wheel.barrel(chrome,s*.27,.17*sin(a),.17*cos(a),.057,.05,.057,0,0,PI/2)
    }
  }
  const wheels=[], tires=wheel.add(body), lamps=new Parts()
  tires.rotation.y=PI/2
  tires.position.set(-.178,1.219,2.26)
  tires.scale.setScalar(1.09)
  decal(body,-.178,1.219,2.57,.899,.899,badge)
  for(const s of [-1,1]){
    van.box(honey,s*.987,1.735,1.92,.125,.79,.19)
      .box(honey,s*.987,1.735,.57,.135,.79,.16)
      .box(honey,s*.98,1.73,-.84,.151,.93,.144,.35)
      .box(glass,s*.974,1.69,1.19,.04,.89,1.27)
      .panel(dark,s*1.14,1.55,-.65,.31,.247,.213)
      .panel(0x88cede,s*1.14,1.55,-.543,.248,.18,.042)
      .box(dark,s*1.06,1.11,.36,.065,.09,.26)
      .box(dark,s*1.03,1.11,1.63,.081,.09,.26)
      .box(dark,s*1.01,.5,0,.4,.15,1.52)
      .rod(dark,s*.93,2.486,-.57,s*.93,2.486,1.99,.076)
      .panel(0x932438,s*.893,1.086,2.2,.274,.25,.07)
      .panel(0xff3d26,s*.893,1.116,2.237,.261,.155,.05)
      .panel(0xffc521,s*.893,.963,2.232,.266,.103,.057)
      .box(ice,s*.893,1.15,2.265,.209,.029,.012)
      .barrel(dark,s*.839,1,-2.1,.421,.152,.421,PI/2)
      .barrel(ice,s*.839,1,-2.169,.325,.075,.325,PI/2)
      .box(ice,s*.78,1.431,-1.505,.139,.014,.87)
      .panel(0x252631,s*.96,.483,1.926,.474,.592,.084)
      .box(flame,s*.96,.297,1.975,.438,.064,.023)
    lamps.panel(0xff8773,s*.893,1.103,2.272,.243,.105,.017)
    for (const z of [-1.34,1.34]){
      van.panel(0x303141,s*1.01,1.181,z,.481,.174,1.129)
      for(const f of [-1,1])van.panel(0x303141,s*1.01,1.011,z+f*.619,.481,.163,.418,f*.917)
      const pivot=group(parent,s*1.038,.546,z)
      const w=tires.clone()
      w.position.set(0,0,0)
      w.rotation.y=0
      wheels.push(w)
      pivot.add(w)
    }
    van.barrel(chrome,s*.681,.38,2.165,.148,.34,.148,PI/2)
      .barrel(dark,s*.681,.38,2.338,.106,.011,.106,PI/2)
  }
  lamps.box(0xff6957,0,2.155,2.21,.651,.071,.02)
  const brake=lamps.add(body)
  brake.material=new MeshBasicMaterial({vertexColors:true})
  const rack=new Parts()
  for(let i=0;i<6;i++)van.rod(steel,-.93,2.356,i*.452-.418,.93,2.356,i*.452-.418,.067)
  for(const s of [-1,1])for(const f of [-1,1])
    van.rod(dark,.93*s,2.29,.719+f*1.08,.93*s,2.49,.719+f*1.08,.08)
  rack.panel(0xc33c21,-.439,2.559,.612,.773,.354,1.24)
    .panel(flame,-.439,2.715,.612,.785,.143,1.265)
    .panel(0x24656a,.44,2.569,.631,.723,.39,1.089)
    .panel(ice,.44,2.736,.631,.749,.126,1.115)
    .barrel(0x557759,0,2.619,1.594,.449,1.646,.449,0,0,PI/2)
    .barrel(0x819353,0,2.619,1.594,.326,1.669,.326,0,0,PI/2)
    .barrel(0x293d39,0,2.619,1.594,.235,1.683,.235,0,0,PI/2)
  for(let n=0;n<3;n++)rack.panel(0xa32d22,-.638+n*.194,2.79,.627,.073,.047,.821)
  rack.box(0x992d1b,0,2.533,1.307,1.64,.257,.16)
  for(const s of [-1,1]) {
    rack.box(dark,s*.52,2.809,.66,.097,.045,1.44)
      .barrel(dark,s*.52,2.619,1.594,.472,.099,.472,0,0,PI/2)
      .box(chrome,s*.52,2.67,1.831,.143,.111,.038)
      .box(dark,s*.52,2.67,1.858,.073,.05,.017)
    for(let i=0;i<2;i++)van.barrel(dark,s*(.24+i*.41),2.52,-.53,.345,.218,.345,PI/2)
      .barrel(ice,s*(.24+i*.41),2.52,-.654,.268,.065,.268,PI/2)
  }
  const luggage=rack.add(body)
  const aerial=new Parts().barrel(dark,0,.67,0,.025,1.38,.025)
    .round(honey,0,1.398,0,.09,.09,.09)
    .panel(flame,.19,1.226,0,.389,.24,.032)
    .box(ice,.191,1.229,0,.071,.238,.038,0,0,-.367)
    .add(body,.938,2.137,1.762)
  const steering=new Parts().part(new TorusGeometry(.216,.032,6,16),rubber,0,0,0,1,1,1)
    .box(steel,0,0,0,.431,.046,.048).box(steel,0,-.1,0,.045,.211,.044)
    .barrel(rubber,0,0,-.078,.12,.246,.12,PI/2).add(body,-.42,1.421,-.487)
  steering.rotation.x=.28
  van.add(body)
  return {body,animate(t,stride,speed,{air,steer:turn,land,thrust,braking}) {
    body.position.y=-.169*land+.016*speed*sin(t*24)+.05*air
    body.rotation.x=.057*thrust-.053*land+.008*speed*sin(t*17)
    body.rotation.z=.084*turn*speed+.017*speed*sin(t*13)
    steering.rotation.z=-turn*.68
    luggage.position.y=.12*land+.023*speed*sin(t*22-.5)
    aerial.rotation.set(.14+.42*speed+.19*land+.059*sin(t*16),.14*sin(t*18),.13*sin(t*9)+.32*turn)
    brake.visible=braking
    for(const w of wheels){
      w.rotation.x=-stride
      if(w.parent.position.z<0)w.parent.rotation.y=-turn*.42
      w.parent.position.y=.54-.19*air+.02*speed*sin(t*31+w.parent.position.z)
    }
  }}
}

export function robot(parent) {
  const body=group(parent), chest=group(body,0,2.93,0)
  const core=new Parts()
  core.panel(steel,0,-.52,0,1.5,1.1,1.34)
    .panel(rubber,0,.35,0,2.28,1.05,1.68)
    .panel(0xd64b1e,0,.08,-.32,2.4,.86,1.98)
    .panel(honey,0,.38,-1.17,1.53,.52,.45)
    .panel(0x572a22,0,-.12,.85,1.42,.84,.42)
    .panel(honey,0,.97,.4,1.16,.64,.83)
    .panel(0x434956,0,.65,.935,1.524,1.515,.51)
    .barrel(dark,0,.711,1.21,1.34,.283,1.34,PI/2)
    .barrel(steel,0,.711,1.36,1.164,.096,1.164,PI/2)
    .ring(honey,0,.711,1.423,1.074,1.074,1)
    .barrel(dark,0,.711,1.44,.869,.045,.869,PI/2)
    .panel(0x12212c,0,.37,-1.421,1.152,.282,.113)
    .panel(0x38e4ee,0,.395,-1.485,.891,.097,.022)
    .panel(steel,0,1.313,.184,.814,.92,.241)
  const turbine=new Parts().ring(0x46efff,0,0,0,.562,.562,.672)
    .barrel(0xbaffff,0,0,0,.34,.06,.34,PI/2)
  for(let i=0;i<8;i++){
    const a=PI*i/4
    turbine.panel(0x21cdf0,.356*sin(a),.356*cos(a),0,.147,.088,.048,0,0,-a)
    core.barrel(chrome,.615*sin(a),.711+.615*cos(a),1.376,.056,.055,.056,PI/2)
  }
  const engine=turbine.add(chest,0,.711,1.485)
  const plasma=new MeshBasicMaterial({vertexColors:true})
  engine.material=plasma
  const joints=[]
  for(const s of [-1,1]){
    core.panel(0xf17c11,s*1.51,.842,0,1.242,1.25,1.951,0,0,-s*.13)
      .panel(honey,s*1.524,1.214,0,1.29,.731,2.03,0,0,-s*.13)
      .panel(ice,s*1.714,1.269,0,.25,.692,2.053,0,0,-s*.13)
      .panel(steel,s*.84,1.42,-.128,.179,.78,1.48)
      .rod(chrome,s*.85,1.814,.364,s*.85,1.174,-1.093,.144)
      .rod(chrome,s*.85,1.174,-1.093,s*.66,.53,-1.21,.144)
      .panel(dark,s*.341,1.131,-.827,.149,.49,.163,-.17)
      .barrel(rubber,s*.976,.542,1.16,.692,2.023,.692)
      .barrel(0xb24221,s*.976,.59,1.16,.724,1.39,.724)
      .barrel(honey,s*.976,.674,1.16,.745,.91,.745)
      .barrel(chrome,s*.976,1.54,1.16,.621,.119,.621)
      .barrel(steel,s*.976,1.61,1.16,.439,.163,.439)
      .barrel(0x33ddee,s*.976,-.48,1.16,.68,.131,.68)
      .barrel(steel,s*.976,-.638,1.16,.732,.247,.732)
      .barrel(0x3bdcf9,s*.976,-.756,1.16,.594,.106,.594)
      .rod(dark,s*1.75,1.45,.42,s*1.871,2.283,.54,.065)
      .oval(flame,s*1.871,2.283,.54,.187,.219,.187)
    for(let i=0;i<3;i++)core.panel(dark,s*1.93,.612+i*.153,1,.28,.078,.115,0,0,s*.14)
      .barrel(steel,s*.976,-.09+i*.631,1.16,.786,.104,.786)
      .box(ice,s*(.42+.157*i),.08,-1.327,.071,.203,.09,0,0,-.377)
    const hip=group(body,s*.689,2.456)
    new Parts().barrel(steel,0,-.43,0,.68,1.287,.68)
      .panel(honey,0,-.524,-.108,.943,.781,.875)
      .barrel(rubber,0,-1.125,0,.73,1.081,.73,0,0,PI/2)
      .barrel(0xd84e1f,0,-1.125,0,.475,1.11,.475,0,0,PI/2)
      .rod(chrome,s*.26,-.12,.292,s*.29,-1.17,.284,.154).add(hip)
    const knee=group(hip,0,-1.125,0)
    new Parts().panel(steel,0,-.654,0,.842,.926,.986)
      .panel(ice,0,-.476,-.306,.937,.72,.926)
      .panel(honey,0,-.259,-.365,.988,.346,.937)
      .panel(dark,0,-.579,.444,.641,.784,.246)
      .barrel(chrome,0,-.519,.576,.187,.924,.187)
      .barrel(flame,0,-.3,.576,.255,.419,.255).add(knee)
    const boot=group(knee,0,-1.02,0)
    const foot=new Parts().panel(dark,0,-.217,-.172,1.178,.317,1.768)
      .panel(honey,0,-.013,-.179,1.17,.347,1.732)
      .panel(steel,0,.056,-.76,1.19,.259,.687,-.15)
    for(let i=-2;i<=2;i++)foot.box(steel,0,-.357,-.162+.306*i,1.117,.089,.129)
    foot.add(boot)
    const arm=group(chest,s*1.836,.67,0)
    new Parts().barrel(steel,0,-.529,0,.51,1.4,.51)
      .panel(0xb44120,0,-.433,0,.732,.752,.78)
      .barrel(dark,0,-1.042,0,.775,.923,.775,0,0,PI/2)
      .barrel(chrome,0,-1.042,0,.422,.959,.422,0,0,PI/2).add(arm)
    const elbow=group(arm,0,-1.042,0)
    const fist=new Parts().panel(honey,0,-.657,0,.96,1.134,1.082)
      .panel(0xb53f24,0,-1.037,0,.985,.163,1.11)
      .panel(rubber,0,-1.404,0,.816,.592,.88)
      .panel(steel,-s*.412,-1.39,-.253,.283,.55,.278)
    for(let i=-1;i<=1;i++)fist.panel(steel,0,-1.554,i*.291,.878,.468,.259)
      .box(dark,0,-.45+i*.163,.54,.642,.069,.049)
    fist.add(elbow)
    const jet=new Parts().tip(0x1acbff,0,-1.172,0,.566,2.39,.566,PI)
      .tip(0xeaffff,0,-.495,0,.614,1.21,.614,PI).add(chest,s*.976,-.819,1.16)
    jet.material=plasma
    joints.push({hip,knee,boot,arm,elbow,s,jet})
  }
  core.add(chest)
  return {body,chest,animate(t,stride,speed,{air,steer:turn,land,pulse,rise,boost}) {
    const gait=speed*(1-air),cycle=sin(stride)
    const sink=.338*land+.22*pulse+.107*gait*cos(2*stride)
    chest.position.set(.13*cycle*gait,2.966-sink+.031*sin(t*3),0)
    chest.rotation.set(-.138*speed-.253*pulse,.15*cycle*gait-.19*turn,-turn*.087-.036*cycle*gait)
    engine.rotation.z=t*(boost?5:1)+stride*.38
    engine.scale.setScalar(1+.061*sin(t*9)+.304*pulse)
    for (const {hip,knee,boot,arm,elbow,s,jet} of joints){
      const step=s*cycle*gait
      const lift=Math.max(0,s*cos(stride))*gait
      hip.position.y=2.381-sink
      const drop=hip.position.y-.394-lift*.472-air*(.633+.297*s*rise)-.143*step*step
      const z=step*.868+air*s*.651
      const d=clamp(Math.hypot(drop,z),.14,2.1449)
      hip.rotation.x=Math.atan2(z,drop)+Math.acos((1.125**2+d*d-1.02**2)/(2*1.125*d))
      knee.rotation.x=-Math.acos((d*d-1.125**2-1.02**2)/(2*1.125*1.02))
      boot.rotation.x=-hip.rotation.x-knee.rotation.x-.31*lift+.24*air
      arm.rotation.set(-.28-.53*step+pulse*1.529-air*.51,0,s*(.15+.37*air+.23*pulse))
      elbow.rotation.x=.62+.25*gait-.41*pulse
      jet.visible=air>.02||boost||pulse>.01
      jet.scale.y=(air+.391*pulse+(boost?.38:0))*(1+.18*sin(t*41+s))
    }
  }}
}

export function snowboard(parent) {
  const b=new Parts().panel(dark,0,.066,0,.513,.066,1.874)
    .panel(0x169ca5,0,.092,0,.499,.065,1.894)
  for(const s of [-1,1])b.panel(dark,0,.135,s*1.079,.55,.067,.513,-s*.372)
    .panel(flame,0,.177,s*1.079,.533,.057,.503,-s*.372)
    .oval(honey,0,.274,s*1.31,.53,.092,.429,-s*.372)
    .panel(dark,0,.162,s*.237,.391,.103,.188,0,s*.14)
    .panel(steel,.116,.239,s*.237,.089,.215,.184,0,s*.14)
    .box(ice,0,.132,s*.779,.473,.014,.134,0,-.32)
    .box(honey,0,.133,s*.652,.463,.017,.056,0,-.32)
  return b.add(parent)
}

export function drone(parent) {
  const base=new Parts().panel(dark,0,-.041,0,.783,.26,.671)
    .panel(ice,0,.088,0,.81,.217,.659)
    .panel(flame,0,.159,0,.212,.088,.679)
    .panel(dark,0,-.219,-.228,.367,.276,.259)
    .panel(steel,0,-.042,.351,.49,.21,.067)
    .box(0x51ecda,0,-.021,.39,.348,.052,.019)
    .barrel(0x448c9c,0,-.203,-.411,.245,.15,.245,PI/2)
    .barrel(dark,0,-.203,-.501,.183,.053,.183,PI/2)
  for(const s of [-1,1])base.rod(steel,s*.276,-.117,.097,s*.401,-.338,.169,.04)
    .rod(rubber,s*.401,-.338,-.295,s*.401,-.338,.287,.053)
    .panel(0xf6382c,s*.307,-.023,.337,.084,.085,.037)
  const rotors=[]
  const body=group(parent)
  const blur=new Mesh(new CircleGeometry(.468,24),new MeshBasicMaterial({
    color:0xeeffff,transparent:true,opacity:.184,side:DoubleSide,depthWrite:false}))
  for(const s of [-1,1])for(const f of [-1,1]){
    base.box(dark,s*.493,0,f*.265,.84,.116,.16,0,-s*f*.527)
      .barrel(flame,s*.78,0,f*.49,.214,.257,.214)
      .barrel(rubber,s*.78,.143,f*.49,.174,.196,.174)
      .barrel(s===f?0x71ffd0:0xff4639,s*.78,-.131,f*.49,.193,.058,.193)
    const r=new Parts().panel(steel,0,0,0,.942,.027,.077)
      .box(ice,.424,0,0,.074,.03,.077).box(ice,-.424,0,0,.074,.03,.077).add(body,s*.78,.195,f*.49)
    const disc=blur.clone()
    disc.rotation.x=PI/2
    r.add(disc)
    rotors.push(r)
  }
  base.add(body)
  return {body,animate(t){rotors.forEach((r,i)=>r.rotation.y=t*39*(i%2?1:-1))}}
}

export function animal(parent,kind) {
  const body=group(parent)
  const bear=kind==='beer', goat=kind==='berggeit', elk=kind==='eland'
  const coat=bear?0x824029:goat?0xffedcd:elk?0x974422:0xe75a1c
  const shade=bear?0x55272a:goat?0xc5ac91:elk?0x623029:0x732f28
  const muzzle=bear?0xe4a467:goat?0x766061:elk?0xe4a171:ice
  const trim=bear?0xbd6e3b:goat?0xfff9e3:elk?0xd07939:ice
  const parts=new Parts()
  const h=bear?1.06:goat?.87:elk?1.62:.45
  const z=bear?1:goat?.59:elk?1:.52
  const w=bear?1.2:goat?.66:elk?1.064:.43
  parts.oval(coat,0,h,0,w,w*1.055,z*2.35)
    .oval(coat,0,h+.173*w,-z*.633,w*1.1,w*1.19,z*1.371)
    .oval(shade,0,h-.166*w,.05,w*.859,w*.871,z*2.034)
    .oval(coat,0,h+.02,z*.554,w*.962,w*1.057,z*1.331)
  const neck=elk?1:goat?.415:bear?.494:.213
  parts.oval(coat,0,h+neck*.51,-z*.901,.734*w,w*.76+neck,z*.867,-.4)
    .oval(trim,0,h+.03,-z*1.172,.62*w,w*.749,z*.452,-.37)
  for(let i=-1;i<=1;i++)parts.tip(trim,i*.193*w,h-.18*w,-z*1.191,w*.271,w*.379,z*.276,PI-.4,0,i*.09)
  const y=h+neck
  const head=group(body,0,y,-z*1.143)
  head.scale.setScalar(w*(bear?1.05:1.168))
  const face=new Parts().oval(coat,0,0,0,.912,.833,.871)
    .oval(muzzle,0,-.119,-.372,.576,.451,elk?.733:.519)
    .oval(dark,0,-.043,elk?-.702:-.601,.277,.189,.174)
    .oval(0x696575,-.034,-.006,elk?-.773:-.681,.081,.037,.023)
    .box(dark,0,-.182,elk?-.733:-.626,.015,.083,.012)
  if(goat)face.tip(ice,0,-.409,-.295,.237,.462,.218,PI-.11)
  const tail=group(body,0,h+.097,z*1.01)
  if(!goat&&!bear&&!elk){
    new Parts().oval(coat,0,0,.298,.243,.317,.72)
      .oval(ice,0,0,.576,.214,.26,.402).add(tail)
  }else new Parts().oval(bear?shade:ice,0,0,z*.112,w*.296,w*.29,z*.414).add(tail)
  const legs=[]
  for (const s of [-1,1]){
    face.oval(shade,s*.207,.074,-.346,.194,.237,.097)
      .oval(0x171427,s*.207,.061,-.383,.146,.175,.094)
      .round(0xfffdf4,s*.226,.088,-.427,.053,.058,.026)
      .oval(trim,s*.208,.203,-.324,.143,.05,.07,0,0,s*.24)
      .oval(shade,s*.318,.36,0,.267,bear?.271:.472,.171,0,0,-s*.47)
      .oval(0xed986e,s*.337,.39,-.068,.151,bear?.144:.277,.065,0,0,-s*.47)
      .rod(dark,0,-.21,elk?-.718:-.613,s*.111,-.189,elk?-.694:-.593,.018)
    if(goat)face.rod(shade,s*.167,.339,.022,s*.253,.691,.118,.123)
      .tip(0x594248,s*.256,.756,.184,.131,.389,.15,.774,0,-s*.09)
    if(elk){
      face.rod(0xe4ad72,s*.17,.291,.016,s*.592,.673,.155,.132)
        .rod(0xffdb9c,s*.552,.643,.15,s*.951,.771,.189,.159)
      for(let j=0;j<4;j++)face.tip(0xffdfa1,s*(.511+j*.174),.828+j*.036,.178,.166,.41+j*.066,.149,.112,0,-s*(j*.16-.087))
    }
    for(const f of [-1,1]){
      const leg=group(body,s*w*.286,h-w*.15,f*z*.667)
      const l=leg.position.y
      const paw=new Parts().oval(coat,0,-l*.18,0,w*.383,l*.889,w*.493)
        .rod(shade,0,-l*.379,0,0,-l*.85,f*.033,w*(bear?.319:.194))
        .oval(dark,0,-l*.877,-.03,w*.313,l*.253,w*.417)
      if(bear)for(let n=-1;n<=1;n++)paw.oval(0xdfb07b,n*.095,-l*.933,-.231,.067,.062,.105)
      paw.add(leg)
      legs.push({leg,s,f})
    }
  }
  face.add(head)
  const torso=parts.add(body)
  body.traverse(o=>{if(o.isMesh)o.castShadow=true})
  return {body,kind,head,height:y+(elk?.404:.072),animate(t,running,curious){
    const bounce=sin(t*12)
    const sniff=(1-curious)*Math.max(0,sin(t*1.23))**3
    head.rotation.set(-.48*sniff+.067*sin(4*t)+running*.131*bounce,.247*sin(t*1.86),.114*cos(t*2.49))
    head.position.y=y-sniff*.245*w+.036*w*sin(3*t)
    torso.scale.y=1+.016*cos(t*3)
    tail.rotation.set(-.46+.113*cos(t*5),.484*sin(t*6),0)
    for (const {leg,s,f} of legs)leg.rotation.x=bounce*running*.61*s*f
  }}
}
