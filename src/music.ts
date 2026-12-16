import { pitch, type Score } from "./scores.ts";

function tone(
  ctx: BaseAudioContext,
  output: AudioNode,
  start: number,
  hz: number,
  duration: number,
  volume: number,
  type: OscillatorType = "sine",
  endHz = hz,
) {
  const osc = ctx.createOscillator();
  const env = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(hz, start);
  if (hz !== endHz)
    osc.frequency.exponentialRampToValueAtTime(endHz, start + duration);
  env.gain.setValueAtTime(0, start);
  env.gain.linearRampToValueAtTime(volume, start + 0.009);
  env.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  osc.connect(env).connect(output);
  osc.start(start);
  osc.stop(start + duration + 0.01);
}

/** Schedule one pulse at a time. A short overtone gives each lead its attack. */
export function islandMusic(ctx: AudioContext, score: Score) {
  const bus = ctx.createGain();
  bus.connect(ctx.destination);
  const bars = score.melody.split(" ");
  let bar = 0,
    step = 0,
    answer = false;
  function tick() {
    if (ctx.state !== "running") return;
    const start = ctx.currentTime;
    if (step === 0)
      tone(ctx, bus, start, pitch(score, score.bass[bar]) / 2, 1.25, 0.036);
    // A quiet offbeat fifth answers the bass on alternate passes.
    if (answer && step === bars[bar].length / 2) {
      tone(ctx, bus, start, pitch(score, score.bass[bar]) * 0.75, 0.78, 0.017);
    }
    const degree = bars[bar][step];
    if (degree !== ".") {
      const hz = pitch(score, degree);
      tone(ctx, bus, start, hz, score.decay, 0.033, score.voice);
      tone(ctx, bus, start, hz * score.partial, score.decay * 0.48, 0.011);
    }
    if (++step === bars[bar].length) {
      step = 0;
      bar = (bar + 1) % bars.length;
      if (!bar) answer = !answer;
    }
  }
  tick();
  const timer = window.setInterval(tick, score.beat);
  return () => {
    clearInterval(timer);
    bus.gain.setTargetAtTime(0, ctx.currentTime, 0.015);
    window.setTimeout(() => bus.disconnect(), 100);
  };
}

/** Short cues stay available with the musical bed switched off. */
export function mapCue(
  ctx: BaseAudioContext,
  score: Score,
  event: "mark" | "coin" | "clear" | "promotion",
  count = 0,
) {
  const now = ctx.currentTime;
  if (event === "mark") {
    tone(
      ctx,
      ctx.destination,
      now,
      score.mark[0],
      0.115,
      0.095,
      score.voice,
      score.mark[1],
    );
    return;
  }
  const find = event === "coin";
  const motif = find ? score.coin : event === "promotion" ? "1358658" : "1358";
  const start = now + (find ? 0.21 : 0.69);
  if (find)
    tone(ctx, ctx.destination, start, pitch(score, "8") * 4, 0.065, 0.062);
  for (let i = 0; i < motif.length; i++) {
    const hz = pitch(score, motif[i]) * (find && count > 4 ? 2 : 1);
    tone(
      ctx,
      ctx.destination,
      start + (i * score.beat) / 2600,
      hz,
      find ? 0.33 : 0.61,
      0.09,
      score.voice,
    );
  }
}

// Synthesize short mono samples once, then vary playback slightly per dig.
// A shovel hits, scrapes through the sand and sheds a little loose grit.
function shovel(ctx: AudioContext) {
  const buffer = ctx.createBuffer(
    1,
    Math.round(ctx.sampleRate * 0.45),
    ctx.sampleRate,
  );
  const samples = buffer.getChannelData(0);
  let low = 0,
    mid = 0,
    high = 0,
    grit = 0;
  const smooth = (hz: number) =>
    1 - Math.exp((-2 * Math.PI * hz) / ctx.sampleRate);
  const bass = smooth(310),
    scrape = smooth(1650),
    hiss = smooth(6800);
  for (let i = 0; i < samples.length; i++) {
    const t = i / ctx.sampleRate;
    const noise = Math.random() * 2 - 1;
    low += bass * (noise - low);
    mid += scrape * (noise - mid);
    high += hiss * (noise - high);
    if (Math.random() < 125 / ctx.sampleRate) grit = Math.random();
    grit *= 1 - 190 / ctx.sampleRate;
    const impact = Math.exp(-t * 44);
    const scoop = Math.exp(-(((t - 0.115) / 0.074) ** 2));
    const spill = Math.exp(-(((t - 0.285) / 0.066) ** 2));
    const edge = Math.min(1, t * 500, (0.45 - t) * 100);
    samples[i] =
      edge *
      (impact *
        (0.18 * Math.sin(2 * Math.PI * t * (175 - 530 * t)) + 0.37 * mid) +
        scoop *
          (0.84 * low +
            0.32 * (mid - low) +
            (0.045 + 0.14 * grit) * (high - mid)) +
        spill * (0.21 * mid + (0.08 + 0.32 * grit) * (high - mid)));
  }
  return buffer;
}

// Uneven, descending air pulses with a short second sputter.
function raspberry(ctx: AudioContext) {
  const buffer = ctx.createBuffer(
    1,
    Math.round(ctx.sampleRate * 0.47),
    ctx.sampleRate,
  );
  const samples = buffer.getChannelData(0);
  let phase = 0,
    breath = 0;
  const tau = 2 * Math.PI;
  for (let i = 0; i < samples.length; i++) {
    const t = i / ctx.sampleRate;
    breath += 0.14 * (Math.random() * 2 - 1 - breath);
    const flutter = Math.sin(tau * (14 * t + 9 * t * t));
    const pressure =
      Math.min(1, t * 75) * Math.max(0, 1 - t / 0.34) ** 0.45 +
      0.55 * Math.exp(-(((t - 0.374) / 0.033) ** 2));
    phase +=
      (tau *
        (110 - 155 * t + 15 * flutter + 8 * Math.sin(217 * t) + 32 * breath)) /
      ctx.sampleRate;
    const pulse =
      Math.sin(phase) + 0.55 * Math.sin(phase * 2) + 0.36 * Math.sin(phase * 3);
    samples[i] =
      pressure *
      (0.82 + 0.18 * flutter) *
      (0.23 * Math.tanh(1.65 * pulse) + 0.18 * breath);
  }
  return buffer;
}
let sand: AudioBuffer | undefined, fart: AudioBuffer | undefined;
export function digSound(ctx: AudioContext, miss: boolean, score: Score) {
  const play = (
    buffer: AudioBuffer,
    delay: number,
    variation: number,
    rate: number,
  ) => {
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = rate + (Math.random() - 0.5) * variation;
    source.connect(ctx.destination);
    source.start(ctx.currentTime + delay);
  };
  play((sand ??= shovel(ctx)), 0, 0.13, score.sand);
  if (miss) play((fart ??= raspberry(ctx)), 0.245, 0.2, score.miss);
}

// Render one period of each wash once per page. The extra lead-in lets
// the filters settle on the tail of the same noise before the loop begins.
async function renderWash(
  rate: number,
  period: number,
  cutoff: number,
  depth: number,
) {
  const length = Math.round(rate * period);
  const lead = Math.round(rate * 0.1);
  const ctx = new OfflineAudioContext(1, length + lead, rate);
  const noise = ctx.createBufferSource();
  noise.buffer = ctx.createBuffer(1, ctx.length, rate);
  const samples = noise.buffer.getChannelData(0);
  for (let i = lead; i < samples.length; i++)
    samples[i] = Math.random() * 2 - 1;
  samples.copyWithin(0, length);
  const high = ctx.createBiquadFilter();
  high.type = "highpass";
  high.frequency.value = 120;
  const low = ctx.createBiquadFilter();
  low.frequency.value = cutoff;
  low.Q.value = -4;
  const level = ctx.createGain();
  const swell = ctx.createOscillator();
  swell.frequency.value = rate / length;
  const color = ctx.createGain();
  color.gain.value = depth;
  const amplitude = ctx.createGain();
  amplitude.gain.value = 0.64;
  swell.connect(color).connect(low.frequency);
  swell.connect(amplitude).connect(level.gain);
  noise.connect(high).connect(low).connect(level).connect(ctx.destination);
  noise.start();
  swell.start();
  return ctx.startRendering();
}

let washes: Promise<AudioBuffer[]> | undefined;

/** Play the two independent surf loops. Cancel even if rendering hasn't finished yet. */
export function surf(ctx: AudioContext, score: Score) {
  const rate = ctx.sampleRate;
  washes ??= Promise.all([
    renderWash(rate, 10.5, 580, 310),
    renderWash(rate, 14.7, 1650, 890),
  ]);
  let stopped = false;
  const output = ctx.createGain();
  const sources: AudioBufferSourceNode[] = [];
  let start = 0;
  washes
    .then((buffers) => {
      if (stopped) return;
      start = ctx.currentTime;
      output.connect(ctx.destination);
      output.gain.setValueAtTime(0, start);
      output.gain.linearRampToValueAtTime(1, start + 2);
      buffers.forEach((buffer, i) => {
        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.loop = true;
        source.playbackRate.value = score.tide;
        source.loopStart = 0.1;
        const volume = ctx.createGain();
        volume.gain.value = i === 0 ? 0.092 : 0.032;
        const stereo = ctx.createStereoPanner();
        stereo.pan.value = i === 0 ? -0.29 : 0.34;
        source.connect(volume).connect(stereo).connect(output);
        source.start(start, source.loopStart);
        sources.push(source);
      });
    })
    .catch((error) => console.error("Could not prepare beach sounds", error));
  return () => {
    stopped = true;
    if (!sources.length) return;
    const t = ctx.currentTime;
    output.gain.cancelScheduledValues(t);
    output.gain.setValueAtTime(Math.min(1, (t - start) / 2), t);
    output.gain.linearRampToValueAtTime(0, t + 0.12);
    for (const source of sources) source.stop(t + 0.13);
    sources[0].onended = () => output.disconnect();
  };
}
