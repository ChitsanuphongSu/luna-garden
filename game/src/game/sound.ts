import {preferences,subscribe} from './preferences';
class CozySoundEngine {
  private ctx: AudioContext | null = null;
  private enabled = true;
  private windNoise?:AudioBuffer;
  private buses=new Map<'music'|'ambient'|'effects',GainNode>();
  constructor(){
    subscribe(()=>this.mix());
    if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && this.ctx) this.getContext();
    });
  }
  private mix(){
    for(const [key,bus] of this.buses){
      bus.gain.setTargetAtTime(this.enabled?preferences()[key]/100:0,bus.context.currentTime,.035);
    }
  }
  private bus(ctx:AudioContext,key:'music'|'ambient'|'effects'){
    let bus=this.buses.get(key);
    if(!bus){
      bus=ctx.createGain();
      bus.gain.value=preferences()[key]/100;
      bus.connect(ctx.destination);
      this.buses.set(key,bus);
    }
    return bus;
  }

  setEnabled(enabled: boolean) {
    this.enabled = enabled;
    this.mix();
  }

  private getContext(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state !== 'running') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.12,
    delay = 0,
    slideToFreq?: number,
    channel: 'music'|'ambient'|'effects'='effects'
  ) {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideToFreq) {
      osc.frequency.exponentialRampToValueAtTime(slideToFreq, now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(this.bus(ctx,channel));

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  step(grass:boolean){
    this.playTone(grass?176:128,.075,'triangle',.042,0,68);
  }
  hop(){this.playTone(335,.105,'sine',.041,0,568)}

  garden(night:boolean,rain:boolean){
    const ctx=this.getContext();
    if(!ctx)return;
    if(!this.windNoise){
      this.windNoise=ctx.createBuffer(1,ctx.sampleRate*4,ctx.sampleRate);
      const data=this.windNoise.getChannelData(0);
      for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
    }
    const source=ctx.createBufferSource();
    source.buffer=this.windNoise;
    source.loop=true;
    // Water hiss and slow, filtered gusts share a noise source.
    const wind=ctx.createBiquadFilter(),water=ctx.createBiquadFilter();
    wind.frequency.value=410;
    water.type='bandpass';
    water.frequency.value=rain?2600:1400;
    const lfo=ctx.createOscillator(),depth=ctx.createGain();
    lfo.frequency.value=.115;
    depth.gain.value=195;
    lfo.connect(depth).connect(wind.frequency);
    const volume=ctx.createGain();
    volume.gain.value=0;
    volume.gain.setTargetAtTime(rain?.103:.065,ctx.currentTime,.5);
    source.connect(wind).connect(volume);
    source.connect(water).connect(volume);
    volume.connect(this.bus(ctx,'ambient'));
    source.start();
    lfo.start();
    let beat=0;
    const timer=window.setInterval(()=>{
      if(ctx.state!=='running')return;
      const note=[392,493.88,587.33,740,659.25,493.88,440,329.63][beat%8];
      this.playTone(note*(night?.5:1),1.35,'sine',.052,0,undefined,'music');
      if(!rain && beat%(night?3:6)===1){
        for(let i=0;i<(night?4:2);i++)this.playTone(night?3810:1680+i*340,
          night?.065:.19,'sine',night?.012:.029,i*(night?.105:.24),night?3980:2670,'ambient');
      }
      beat++;
    },1050);
    return ()=>{
      clearInterval(timer);
      volume.gain.setTargetAtTime(0,ctx.currentTime,.03);
      source.stop(ctx.currentTime+.16);
      lfo.stop(ctx.currentTime+.16);
      source.onended=()=>{volume.disconnect();depth.disconnect()};
    };
  }

  storyNote(note:number){
    this.playTone(note,.13,'sine',.055,0,note*1.12);
    this.playTone(note*1.5,.18,'triangle',.023,.08);
  }

  playClick() {
    this.playTone(520, 0.07, 'triangle', 0.06, 0, 620);
  }

  playTill() {
    this.playTone(170, 0.11, 'triangle', 0.14, 0, 110);
    this.playTone(290, 0.07, 'sine', 0.06, 0.03, 210);
  }

  playPlant() {
    this.playTone(392, 0.09, 'sine', 0.1, 0, 494);
    this.playTone(587.33, 0.12, 'triangle', 0.09, 0.06);
  }

  playWater() {
    this.playTone(420, 0.09, 'sine', 0.08, 0, 640);
    this.playTone(540, 0.1, 'sine', 0.08, 0.06, 780);
    this.playTone(680, 0.11, 'sine', 0.06, 0.12, 920);
  }

  playHarvest(isSpecial = false) {
    this.playTone(523.25, 0.12, 'triangle', 0.11, 0);
    this.playTone(659.25, 0.14, 'triangle', 0.11, 0.06);
    this.playTone(783.99, 0.18, 'sine', 0.12, 0.12);
    if (isSpecial) {
      this.playTone(1046.5, 0.28, 'sine', 0.12, 0.18);
      this.playTone(1318.5, 0.32, 'sine', 0.08, 0.25);
    }
  }

  playCoin() {
    this.playTone(880, 0.1, 'sine', 0.1, 0);
    this.playTone(1174.66, 0.22, 'triangle', 0.11, 0.07);
  }

  playPetHeart() {
    this.playTone(587.33, 0.1, 'sine', 0.09, 0, 783.99);
    this.playTone(880, 0.16, 'sine', 0.09, 0.09, 987.77);
  }

  playHybridSuccess() {
    const notes = [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.51];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.34, idx % 2 === 0 ? 'sine' : 'triangle', 0.1, idx * 0.075);
    });
  }

  playMorningChime() {
    const chord = [392.0, 493.88, 587.33, 783.99];
    chord.forEach((n, idx) => {
      this.playTone(n, 0.55, 'sine', 0.085, idx * 0.09);
    });
  }

  playWarn() {
    this.playTone(260, 0.1, 'triangle', 0.09, 0, 220);
    this.playTone(210, 0.12, 'triangle', 0.08, 0.09, 185);
  }
}

export const soundFX = new CozySoundEngine();
