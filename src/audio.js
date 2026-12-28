// Crowd ambience, cheer and kick, synthesised so there are no files to download.
// Sound is on unless the visitor has switched it off. Browsers only let a page
// make noise after a click, tap or key press, so it starts at the first one.
import { store } from './extras/hub.js';

// the background crowd sits far under everything else (it was 0.12, which hissed)
const HUM = 0.018;

export function createAudio(button) {
  let ctx, crowd, whistled = 0, on = store.get('sound', true);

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

  // nothing should be heard from a background tab or the plain-page view
  const quiet = () => document.hidden || document.body.classList.contains('facts');

  function apply() {
    if (!ctx) return;
    if (quiet()) {
      ctx.suspend();
      window.speechSynthesis?.cancel();
      return;
    }
    ctx.resume();
    crowd.gain.cancelScheduledValues(ctx.currentTime);
    crowd.gain.setTargetAtTime(on ? HUM : 0, ctx.currentTime, 0.3);
  }

  function label() {
    button.querySelector('use').setAttribute('href', on ? '#i-sound' : '#i-mute');
    button.setAttribute('aria-pressed', on);
    button.setAttribute('aria-label', on ? 'Turn sound off' : 'Turn sound on');
  }

  const gestures = ['pointerdown', 'pointerup', 'keydown', 'click'];
  function unlock(e) {
    // the sound button handles its own clicks
    if (!on || button.contains(e.target) || e.target.closest?.('#enter-quiet')) return;
    if (!ctx) init();
    apply();
    if (ctx.state === 'running') gestures.forEach((g) => removeEventListener(g, unlock, true));
  }
  gestures.forEach((g) => addEventListener(g, unlock, true));
  document.addEventListener('visibilitychange', apply);
  new MutationObserver(apply).observe(document.body, { attributeFilter: ['class'] });

  button.onclick = () => {
    on = !on;
    store.set('sound', on);
    if (on && !ctx) init();
    label();
    apply();
  };
  label();

  return {
    cheer() {
      if (!on || !ctx) return;
      const t = ctx.currentTime;
      // drop the last cheer's fade, or it cuts this one short
      crowd.gain.cancelScheduledValues(t);
      crowd.gain.setTargetAtTime(0.5, t, 0.08);
      crowd.gain.setTargetAtTime(HUM, t + 1.6, 0.8);
    },
    whistle() {
      // one whistle at a time, however fast the buttons are pressed
      if (!on || !ctx || ctx.currentTime < whistled) return;
      const t = ctx.currentTime;
      whistled = t + 0.8;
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
      if (!on || !ctx) return;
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
