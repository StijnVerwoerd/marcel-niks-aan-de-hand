import { TorusGeometry } from 'three'
import { Parts, group, dark, honey, ice, flame, PI, sin } from './vormen.js'

const steel=0x5b636b, glass=0x25445b, rubber=0x262433, chrome=0xb6b8a7

// All vehicles face down -Z. The passenger, suspension and wheels move independently.
export function terreinwagen(parent) {
  const body = group(parent)
  const van = new Parts()
  van.box(dark,0,.53,0,2,.34,4)
    .box(0xd86a1d,0,.83,0,2.1,.69,4.13)
    .box(honey,0,1.15,0,2.13,.37,4.1)
    .box(honey,0,1.34,-1.45,2.08,.17,1.16)
    .box(0xf99516,0,1.42,-.49,2.1,.11,.44)
    .box(rubber,0,1.29,.57,1.99,.23,2.91)
    .box(glass,0,1.73,1.94,1.98,.85,.11)
    .box(0x507088,0,1.99,2,1.92,.17,.02)
    .box(ice,0,2.19,.7,2.12,.18,2.85)
    .box(dark,0,2.29,.7,2,.08,2.76)
    .box(steel,0,.58,2.12,2.22,.24,.31)
    .box(dark,0,.54,-2.05,2.16,.33,.41)
    .box(dark,0,1,-2.09,1.31,.45,.16)
    .box(dark,0,1.04,2.12,2.12,.3,.13)
    .box(0xffda49,-.651,.769,2.071,.55,.18,.04)
  for(let i=-3;i<=3;i++) van.box(steel,i*.17,1,-2.177,.075,.384,.02)
  const wheel = new Parts().barrel(rubber,0,0,0,1.05,.44,1.05,0,0,PI/2)
    .barrel(dark,0,0,0,.85,.49,.85,0,0,PI/2)
    .barrel(chrome,0,0,0,.59,.51,.59,0,0,PI/2)
    .barrel(steel,0,0,0,.445,.527,.445,0,0,PI/2)
    .barrel(dark,0,0,0,.239,.55,.239,0,0,PI/2)
  for(let i=0;i<14;i++){
    const a=PI*i/7
    wheel.box(0x36333b,0,.504*sin(a),.504*Math.cos(a),.472,.167,.077,-a)
  }
  const wheels=[], tires=wheel.add(body)
  tires.rotation.y=PI/2
  tires.position.set(0,1.22,2.26)
  for(const s of [-1,1]){
    van.box(honey,s*.987,1.735,1.92,.125,.79,.19)
      .box(honey,s*.987,1.735,.57,.135,.79,.16)
      .box(honey,s*.98,1.73,-.84,.151,.93,.144,.35)
      .box(glass,s*.974,1.69,1.19,.04,.89,1.27)
      .box(dark,s*1.14,1.55,-.65,.3,.21,.23)
      .box(dark,s*1.06,1.11,.36,.065,.09,.26)
      .box(dark,s*1.03,1.11,1.63,.081,.09,.26)
      .box(dark,s*1.01,.5,0,.4,.15,1.52)
      .box(dark,s*.72,2.405,.7,.085,.19,2.69)
      .box(0xc22522,s*.838,1.083,2.2,.315,.16,.07)
      .box(0xffdc86,s*.838,.941,2.2,.312,.095,.07)
      .barrel(ice,s*.839,1,-2.1,.36,.138,.36,PI/2)
    for (const z of [-1.34,1.34]){
      van.box(dark,s*1.01,1.09,z,.38,.15,1.4)
      const pivot=group(body,s*1.038,.531,z)
      const w=tires.clone()
      w.position.set(0,0,0)
      w.rotation.y=0
      wheels.push(w)
      pivot.add(w)
    }
    van.barrel(0x8c321f,s*.79,.42,2.06,.153,.32,.153,PI/2)
  }
  van.box(flame,-.32,2.56,.86,.61,.41,1.37)
    .box(0x354447,.346,2.553,1,.6,.351,1.1)
    .barrel(0x7d9973,0,2.619,1.57,.412,1.45,.412,0,0,PI/2)
  for(const s of [-1,1]) {
    van.box(dark,s*.48,2.718,.869,.075,.175,1.627)
      .box(dark,s*.48,2.64,1.77,.075,.446,.09)
    for(let i=0;i<2;i++)van.barrel(ice,s*(.24+i*.41),2.52,-.53,.287,.17,.287,PI/2)
  }
  const steering=new TorusGeometry(.216,.032,6,16)
  van.part(steering,rubber,-.42,1.399,-.68,1,1,1,.28)
    .box(steel,-.42,1.398,-.68,.431,.046,.048)
    .barrel(rubber,-.42,1.383,-.761,.12,.246,.12,PI/2)
    .box(steel,-.42,1.289,-.71,.045,.211,.044,.28)
  van.add(body)
  return {body,animate(t,stride,speed,air,turn) {
    for(const w of wheels){
      w.rotation.x=-stride
      if(w.parent.position.z<0)w.parent.rotation.y=-turn*.42
      w.parent.position.y=air?.36:.531+.039*speed*sin(t*34+w.parent.position.z)
    }
  }}
}

export function robot(parent) {
  const body=group(parent), chest=group(body,0,2.93,0)
  const core=new Parts()
  core.box(steel,0,-.52,0,1.5,1.1,1.34)
    .box(rubber,0,.35,0,2.28,1.05,1.68)
    .box(0xd64b1e,0,.08,-.32,2.4,.86,1.98)
    .box(honey,0,.38,-1.17,1.53,.52,.45)
    .box(0x572a22,0,-.12,.85,1.42,.84,.42)
    .box(honey,0,.97,.4,1.16,.64,.83)
    .box(0x434956,0,.65,.935,1.524,1.515,.51)
  for(let j=0;j<4;j++)core.box(0xff4917,0,.263+j*.269,1.21,1.219,.11,.052)
  const joints=[]
  for(const s of [-1,1]){
    core.box(0xfa9b15,s*1.36,.71,0,.815,1.36,1.71)
      .box(honey,s*1.36,1.226,0,.879,.49,1.744)
      .box(ice,s*1.435,1.29,.068,.25,.426,1.794)
      .box(steel,s*.85,1.59,0,.142,1.25,1.54)
      .barrel(rubber,s*.863,.54,1.22,.55,1.918,.55)
      .barrel(flame,s*.863,-.44,1.22,.48,.41,.48)
      .box(dark,s*1.54,1.94,.37,.09,.98,.09)
      .box(flame,s*1.54,2.47,.37,.17,.14,.17)
    const leg=group(body,s*.657,2.405)
    new Parts().barrel(steel,0,-.423,0,.68,1.287,.68)
      .box(honey,0,-.71,-.18,.943,.92,.875)
      .barrel(rubber,0,-1.06,-.06,.66,1.025,.66,0,0,PI/2)
      .box(steel,0,-1.741,0,.815,1.205,.98)
      .box(ice,0,-1.706,-.24,.878,.62,.91)
      .box(dark,0,-2.161,-.24,1.13,.459,1.67)
      .box(honey,0,-2.027,-.26,1.15,.282,1.68).add(leg)
    const arm=group(chest,s*1.63,.77,0)
    new Parts().barrel(steel,0,-1.13,0,.51,1.42,.51)
      .barrel(dark,0,-1.319,0,.775,.82,.775,0,0,PI/2)
      .box(honey,0,-1.913,-.131,.82,1.05,.991)
      .box(0xb53f24,0,-2.21,-.254,.848,.12,1.11)
      .box(rubber,0,-2.542,-.265,.658,.577,.818).add(arm)
    const jet=new Parts().tip(0xffcc37,0,-.971,0,.47,1.99,.47,PI)
      .tip(0xffffb6,0,-.36,0,.57,1.02,.57,PI).add(chest,s*.863,-.65,1.22)
    joints.push({leg,arm,s,jet})
  }
  core.add(chest)
  return {body,chest,animate(t,stride,speed,air,turn) {
    chest.position.y=2.93+Math.abs(sin(stride))*.135*speed
    chest.rotation.z=-turn*.087
    for (const {leg,arm,s,jet} of joints){
      leg.rotation.x=s*(air?.34:.53*speed*sin(stride))
      leg.position.y=2.385+Math.max(0,s*sin(stride+1.57))*.368*speed
      arm.rotation.x=.242-leg.rotation.x
      jet.visible=air
      jet.scale.y=1+.2*sin(t*41)
    }
  }}
}

export function snowboard(parent) {
  const b=new Parts().box(flame,0,.093,0,.509,.097,2.17)
  for(const s of [-1,1])b.box(honey,0,.168,s*1.222,.51,.11,.4,-s*.44)
    .box(dark,0,.179,s*.146,.398,.12,.199)
    .box(ice,0,.15,s*.83,.52,.04,.19)
  return b.add(parent)
}

export function drone(parent) {
  const base=new Parts().box(ice,0,0,0,.75,.326,.56)
    .box(dark,0,-.182,-.22,.37,.275,.293)
    .barrel(0x448c9c,0,-.17,-.41,.245,.15,.245,PI/2)
  const rotors=[]
  const body=group(parent)
  for(const s of [-1,1])for(const f of [-1,1]){
    base.box(dark,s*.493,0,f*.265,.84,.116,.16,0,-s*f*.527)
      .barrel(flame,s*.78,0,f*.44,.214,.257,.214)
    rotors.push(new Parts().box(steel,0,0,0,.942,.04,.084).add(body,s*.78,.195,f*.44))
  }
  base.add(body)
  return {body,animate(t){rotors.forEach((r,i)=>r.rotation.y=t*39*(i%2?1:-1))}}
}

export function animal(parent,kind) {
  const body=group(parent)
  const bear=kind==='beer', goat=kind==='berggeit', elk=kind==='eland'
  const coat=bear?0x66371f:goat?0xfff0cc:elk?0x80472a:0xbf5f27
  const muzzle=bear?0xc27b45:goat?0x60534d:0xc38652
  const parts=new Parts()
  const h=bear?1.06:goat?.87:elk?1.62:.45
  const z=bear?1:goat?.59:elk?1:.52
  const w=bear?1.2:goat?.66:elk?1.064:.43
  parts.round(coat,0,h,0,w,w*1.133,z*2.35)
    .round(coat,0,h+.25*w,-z*.678,w,w*1.1,z*1.26)
  const neck=elk?1:goat?.46:.23
  parts.round(coat,0,h+neck*.54,-z*.94,.68*w,w*.64+neck,z*.87,.35)
  const y=h+neck
  parts.round(coat,0,y,-z*1.135,w*.776,w*.76,w*.84)
    .round(muzzle,0,y-.113*w,-z*1.136-.351*w,w*.517,w*.432,w*.5)
    .round(dark,0,y-.025*w,-z*1.136-.582*w,w*.258,w*.18,w*.185)
    .round(bear?coat:ice,0,h+.08,z*.995,w*.336,w*.34,z*.541)
  const legs=[]
  for (const s of [-1,1]){
    parts.round(dark,s*.19*w,y+.05*w,-z*1.134-w*.312,.096*w,.099*w,.082*w)
      .round(coat,s*.267*w,y+.324*w,-z*1.09,w*.244,w*.264,w*.158)
    if(elk || goat)parts.tip(goat?dark:0xffe6b7,s*.36*w,y+.5*w,-z,w*.177,w*.95,w*.216,.375,0,-s*.39)
    if(elk)for(let j=0;j<3;j++){
      parts.tip(0xffe6b7,s*(.5+j*.145),y+.76,-z+.113,j*.07+.137,.6-j*.063,.183,0,0,-s*(.22+j*.21))
    }
    for(const f of [-1,1]){
      const leg=group(body,s*w*.277,h-w*.15,f*z*.667)
      const l=leg.position.y
      new Parts().box(coat,0,-l*.424,0,w*.268,l*.876,w*.292)
        .box(dark,0,-l*.86,-.04,w*.283,l*.263,w*.38).add(leg)
      legs.push(leg)
    }
  }
  parts.add(body)
  return {body,kind, height:h+.21,animate(t,running){
    legs.forEach((leg,i)=>leg.rotation.x=sin(t*12)*(running?.57:.01)*(i===1||i===2?1:-1))
  }}
}
