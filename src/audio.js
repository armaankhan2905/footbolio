// Crowd ambience, cheer and kick, synthesised so there are no files to download.
export function createAudio(button) {
  let ctx, crowd, on = false;

  function init() {
    ctx = new AudioContext();
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < data.length; i++) {
      last = (last + (Math.random() * 2 - 1) * 0.06) / 1.02;
      data[i] = last * 3;
    }
    const source = new AudioBufferSourceNode(ctx, { buffer, loop: true });
    const filter = new BiquadFilterNode(ctx, { type: 'bandpass', frequency: 620, Q: 0.6 });
    crowd = new GainNode(ctx, { gain: 0 });
    source.connect(filter).connect(crowd).connect(ctx.destination);
    source.start();
  }

  button.onclick = () => {
    if (!ctx) init();
    on = !on;
    ctx.resume();
    crowd.gain.cancelScheduledValues(ctx.currentTime);
    crowd.gain.setTargetAtTime(on ? 0.12 : 0, ctx.currentTime, 0.3);
    button.textContent = on ? 'Sound on' : 'Sound off';
    button.setAttribute('aria-pressed', on);
  };

  return {
    cheer() {
      if (!on) return;
      const t = ctx.currentTime;
      crowd.gain.setTargetAtTime(0.7, t, 0.08);
      crowd.gain.setTargetAtTime(0.12, t + 1.6, 0.8);
    },
    whistle() {
      if (!on) return;
      const t = ctx.currentTime;
      for (const [start, length] of [[0, 0.16], [0.22, 0.34]]) {
        const osc = new OscillatorNode(ctx, { type: 'square', frequency: 2150 });
        const trill = new OscillatorNode(ctx, { frequency: 34 });
        const depth = new GainNode(ctx, { gain: 120 });
        const gain = new GainNode(ctx, { gain: 0.045 });
        trill.connect(depth).connect(osc.frequency);
        osc.connect(gain).connect(ctx.destination);
        for (const n of [osc, trill]) { n.start(t + start); n.stop(t + start + length); }
      }
    },
    kick() {
      if (!on) return;
      const t = ctx.currentTime;
      const osc = new OscillatorNode(ctx, { type: 'sine', frequency: 150 });
      const gain = new GainNode(ctx, { gain: 0.6 });
      osc.frequency.exponentialRampToValueAtTime(45, t + 0.14);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.2);
    },
  };
}
