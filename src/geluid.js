// Short synthesized effects. No external sound files or microphone access.
export function sound(enabled) {
  let ctx, master, engine, engineLevel, noise
  function init() {
    if(!enabled || !window.AudioContext)return
    if(ctx){if(ctx.state==='suspended')ctx.resume().catch(()=>{});return}
    ctx=new AudioContext()
    master=ctx.createGain()
    master.gain.value=.45
    master.connect(ctx.destination)
    engine=ctx.createOscillator()
    engine.type='triangle'
    engineLevel=ctx.createGain()
    engineLevel.gain.value=0
    engine.connect(engineLevel).connect(master)
    engine.start()
    noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate)
    const out=noise.getChannelData(0)
    for(let i=0;i<out.length;i++)out[i]=Math.random()*2-1
  }
  function sweep(a,b,life,volume,type='sine',delay=0){
    const start=ctx.currentTime+delay
    const amp=ctx.createGain()
    let node
    if(type==='noise'){
      node=ctx.createBufferSource()
      node.buffer=noise
      const lp=ctx.createBiquadFilter()
      lp.frequency.setValueAtTime(a,start)
      lp.frequency.exponentialRampToValueAtTime(b,start+life)
      node.connect(lp).connect(amp)
    }else{
      node=ctx.createOscillator()
      node.type=type
      node.frequency.setValueAtTime(a,start)
      node.frequency.exponentialRampToValueAtTime(b,start+life)
      node.connect(amp)
    }
    amp.connect(master)
    amp.gain.setValueAtTime(0,start)
    amp.gain.linearRampToValueAtTime(volume,start+.007)
    amp.gain.exponentialRampToValueAtTime(.0001,start+life)
    node.start(start);node.stop(start+life+.03)
  }
  function play(cue){
    if(!ctx||!enabled)return
    switch(cue){
      case 'crash': sweep(5600,80,.92,1.3,'noise');sweep(120,25,.49,.95,'triangle');sweep(800,155,.32,.18,'square',.18);break
      case 'jump': sweep(155,675,.39,.39,'triangle');sweep(460,2300,.53,.27,'noise');break
      case 'shock': sweep(255,24,.75,.81,'sawtooth');sweep(4200,160,.8,1,'noise');break
      case 'camera': sweep(8900,330,.093,.7,'noise');sweep(4500,210,.096,.76,'noise',.11);break
      case 'bug': sweep(310,115,.35,.23,'square');break
      case 'step': sweep(850,165,.23,.69,'noise');sweep(99,28,.26,.49);break
      case 'snack': sweep(577,1442,.22,.35);break
      case 'goal': sweep(322,967,.46,.39);sweep(654,1550,.53,.2,'triangle',.11);break
      default: sweep(400,218,.108,.27,'triangle')
    }
  }
  function motor(type,speed=0) {
    if(!ctx)return
    const t=ctx.currentTime
    engine.frequency.setTargetAtTime(type==='drone'?142+speed*27:47+speed*79,t,.062)
    engineLevel.gain.setTargetAtTime(type==='drone'?.105:type==='car'?.048+speed*.185:0,t,.09)
  }
  return {init,play,motor,toggle(){
    enabled=!enabled
    init()
    if(master)master.gain.value=enabled?.45:0
    if(enabled)play()
    return enabled
  },get on(){return enabled}}
}
