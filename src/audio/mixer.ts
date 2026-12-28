import type { Vector3 } from "three";
export class Mixer {
  ctx?: AudioContext;
  master?: GainNode;
  noise?: AudioBuffer;
  line = new Audio();
  knocks: number[] = [];
  score = new Audio();
  sea = new Audio();
  sound = 0.76;
  music = 0.58;
  start() {
    if (!this.ctx) {
      const c = (this.ctx = new AudioContext());
      this.master = c.createGain();
      this.master.connect(c.destination);
      this.noise = c.createBuffer(1, c.sampleRate, c.sampleRate);
      const samples = this.noise.getChannelData(0);
      for (let i = 0; i < samples.length; i++)
        samples[i] = Math.random() * 2 - 1;
      this.score.src = "./audio/vespers.mp3";
      this.sea.src = "./audio/sea.mp3";
      this.score.loop = this.sea.loop = true;
    }
    this.levels();
    this.ctx.resume().catch(() => {});
    for (const a of [this.score, this.sea]) a.play().catch(() => {});
  }
  speak(index: number) {
    this.stopLine();
    if (index === 7) {
      for (const ms of [50, 580, 1120])
        this.knocks.push(window.setTimeout(() => this.play("knock"), ms));
      return;
    }
    this.line.src = "./audio/line-" + index + ".mp3";
    this.line.volume = this.sound;
    this.line.play().catch(() => {});
  }
  stopLine() {
    this.line.pause();
    this.knocks.forEach(clearTimeout);
    this.knocks = [];
  }
  pause() {
    this.line.pause();
    this.score.pause();
    this.sea.pause();
    this.ctx?.suspend().catch(() => {});
  }
  levels() {
    if (this.master) this.master.gain.value = this.sound;
    this.score.volume = this.music * 0.68;
    this.sea.volume = this.sound * 0.37;
  }
  play(name: string, loc?: Vector3, listener?: Vector3, yaw = 0) {
    const c = this.ctx;
    if (!c || !this.master) return;
    const p = c.createPanner();
    p.distanceModel = "inverse";
    p.refDistance = 3;
    p.rolloffFactor = 0.65;
    if (loc && listener) {
      const d = loc.clone().sub(listener);
      p.positionX.value = d.x * Math.cos(yaw) - d.z * Math.sin(yaw);
      p.positionZ.value = d.z * Math.cos(yaw) + d.x * Math.sin(yaw);
    }
    p.connect(this.master);
    function tone(
      f: number,
      to: number,
      len: number,
      vol: number,
      material: OscillatorType | "noise" = "sine",
    ) {
      const t = c!.currentTime,
        g = c!.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + 0.009);
      g.gain.exponentialRampToValueAtTime(0.0001, t + len);
      g.connect(p);
      if (material !== "noise") {
        const osc = c!.createOscillator();
        osc.type = material;
        osc.frequency.setValueAtTime(f, t);
        osc.frequency.exponentialRampToValueAtTime(to, t + len);
        osc.connect(g);
        osc.start();
        osc.stop(t + len);
      } else {
        const a = c!.createBufferSource(),
          filter = c!.createBiquadFilter();
        a.buffer = noise!;
        filter.type = "bandpass";
        filter.frequency.setValueAtTime(f, t);
        filter.frequency.linearRampToValueAtTime(to, t + len);
        a.connect(filter);
        filter.connect(g);
        a.start(t, Math.random() * 0.28);
        a.stop(t + len);
      }
    }
    const noise = this.noise;
    switch (name) {
      case "bell":
      case "chime":
      case "parry":
      case "click": {
        const hz = { bell: 149, chime: 567, parry: 863, click: 441 }[name];
        const d = { bell: 4, chime: 1.7, parry: 0.78, click: 0.19 }[name];
        for (const a of [1, 2.007, 2.71, 4.04, 5.39])
          tone(hz * a, hz * a * 0.997, d / Math.sqrt(a), 0.21 / a);
        tone(4600, 2400, 0.18, 0.16, "noise");
        break;
      }
      case "slash":
      case "throw":
        tone(2300, 220, 0.39, 0.53, "noise");
        break;
      case "knock":
        tone(237, 177, 0.52, 0.54);
        tone(880, 840, 0.37, 0.2);
        tone(1160, 500, 0.17, 0.88, "noise");
        break;
      case "step":
        tone(260, 84, 0.18, 0.44, "noise");
        tone(3200, 1500, 0.14, 0.078, "noise");
        break;
      case "warn":
        tone(130, 46, 0.72, 0.088, "sawtooth");
        tone(810, 290, 0.62, 0.41, "noise");
        break;
      case "fall":
        tone(114, 23, 1.2, 0.42, "triangle");
        tone(520, 94, 0.68, 0.59, "noise");
        break;
      case "pain":
      case "strike":
      case "crack":
        tone(146, 34, 0.38, 0.56);
        tone(1370, 130, 0.32, 0.83, "noise");
        if (name === "strike")
          for (const f of [1340, 2130, 3690]) tone(f, f * 0.96, 0.51, 0.073);
        break;
    }
  }
}
