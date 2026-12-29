import type { SoundId } from '../workspace/data';

/**
 * Every sound is computed, not recorded. Each one is a loop with no seam: noise
 * runs through its filters twice and only the second lap is kept, single events
 * wrap around the end, and slow movement completes whole cycles per lap.
 */
export type Stereo = [Float32Array<ArrayBuffer>, Float32Array<ArrayBuffer>];

/** Enough for what these sounds hold, and a third less memory than 48 kHz. */
export const RATE = 32_000;

type Random = () => number;
type Filter = (sample: number) => number;

function seeded(seed: number): Random {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const TAU = Math.PI * 2;
const range = (random: Random, from: number, to: number) => from + random() * (to - from);
const pick = <Item>(random: Random, items: readonly Item[]) =>
  items[Math.floor(random() * items.length)]!;

function white(length: number, random: Random) {
  const out = new Float32Array(length);
  for (let i = 0; i < length; i++) out[i] = random() * 2 - 1;
  return out;
}

/** Runs the loop through the filters once to warm them up and once for real. */
function through(input: Float32Array, ...filters: Filter[]) {
  const out = new Float32Array(input.length);
  for (let lap = 0; lap < 2; lap++) {
    for (let i = 0; i < input.length; i++) {
      let sample = input[i]!;
      for (const filter of filters) sample = filter(sample);
      out[i] = sample;
    }
  }
  return out;
}

function biquad(type: 'low' | 'high' | 'band', frequency: number, q = Math.SQRT1_2): Filter {
  const w = (TAU * frequency) / RATE;
  const cos = Math.cos(w);
  const alpha = Math.sin(w) / (2 * q);
  const a0 = 1 + alpha;
  const edge = type === 'low' ? 1 - cos : 1 + cos;
  const b0 = (type === 'band' ? alpha : edge / 2) / a0;
  const b1 = (type === 'band' ? 0 : type === 'low' ? edge : -edge) / a0;
  const b2 = type === 'band' ? -b0 : b0;
  const a1 = (-2 * cos) / a0;
  const a2 = (1 - alpha) / a0;
  let x1 = 0;
  let x2 = 0;
  let y1 = 0;
  let y2 = 0;
  return (x) => {
    const y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
    x2 = x1;
    x1 = x;
    y2 = y1;
    y1 = y;
    return y;
  };
}

/** Paul Kellet's filter: minus 3 dB per octave. */
function pinking(): Filter {
  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  return (x) => {
    b0 = 0.99765 * b0 + x * 0.099046;
    b1 = 0.963 * b1 + x * 0.2965164;
    b2 = 0.57 * b2 + x * 1.0526913;
    return b0 + b1 + b2 + x * 0.1848;
  };
}

/** Minus 6 dB per octave, held above 20 Hz so it does not drift. */
function browning(): Filter {
  let last = 0;
  const lift = biquad('high', 24);
  return (x) => {
    last = last * 0.998 + x * 0.05;
    return lift(last);
  };
}

/** Slow curves are kept at one value for every STEP samples. */
const STEP = 16;

/** A band whose centre moves along `cutoff`, a slow curve in Hz. */
function sweep(input: Float32Array, cutoff: Float32Array, q: number) {
  const out = new Float32Array(input.length);
  const k = 1 / q;
  let s1 = 0;
  let s2 = 0;
  let g = 0;
  for (let lap = 0; lap < 2; lap++) {
    for (let i = 0; i < input.length; i++) {
      if (i % STEP === 0) {
        g = Math.tan((Math.PI * Math.min(cutoff[i / STEP]!, RATE * 0.45)) / RATE);
      }
      const v1 = (s1 + g * (input[i]! - s2)) / (1 + g * (g + k));
      const v2 = s2 + g * v1;
      s1 = 2 * v1 - s1;
      s2 = 2 * v2 - s2;
      out[i] = v1 * k;
    }
  }
  return out;
}

/** A slow curve from 0 to 1. Each entry in `cycles` is a whole number of turns per lap. */
function drift(samples: number, cycles: number[], random: Random) {
  const length = samples / STEP;
  const out = new Float32Array(length);
  for (const cycle of cycles) {
    const phase = random() * TAU;
    const step = (TAU * cycle) / length;
    for (let i = 0; i < length; i++) out[i]! += Math.sin(phase + step * i);
  }
  let low = Infinity;
  let high = -Infinity;
  for (const value of out) {
    if (value < low) low = value;
    if (value > high) high = value;
  }
  for (let i = 0; i < length; i++) out[i] = (out[i]! - low) / (high - low);
  return out;
}

const at = (curve: Float32Array, index: number) => curve[(index / STEP) | 0]!;

function add(target: Float32Array, source: Float32Array, gain: (index: number) => number) {
  for (let i = 0; i < target.length; i++) target[i]! += source[i]! * gain(i);
}

/** Writes a short event into the loop, wrapping past the end. */
function stamp(
  [left, right]: Stereo,
  from: number,
  length: number,
  pan: number,
  sample: (index: number) => number,
) {
  const l = Math.cos(((pan + 1) * Math.PI) / 4);
  const r = Math.sin(((pan + 1) * Math.PI) / 4);
  const size = left.length;
  const start = Math.floor(from);
  for (let i = 0; i < length; i++) {
    const index = (start + i) % size;
    const value = sample(i);
    left[index]! += value * l;
    right[index]! += value * r;
  }
}

/**
 * Rounds off any peak that would clip, and brings a loop to its loudness. The
 * values below were set so that all 8 measure within 1 dB of each other (BS.1770).
 */
function level(stereo: Stereo, loudness: number): Stereo {
  let power = 0;
  for (const channel of stereo) for (const value of channel) power += value * value;
  const gain = loudness / Math.sqrt(power / (stereo[0].length * 2));
  for (const channel of stereo) {
    for (let i = 0; i < channel.length; i++) {
      const value = channel[i]! * gain;
      const size = Math.abs(value);
      channel[i] =
        size < 0.6 ? value : Math.sign(value) * (0.6 + 0.35 * Math.tanh((size - 0.6) / 0.35));
    }
  }
  return stereo;
}

const sides = (make: (side: number) => Float32Array<ArrayBuffer>): Stereo => [make(0), make(1)];

function steady(seed: number, seconds: number, loudness: number, filters: () => Filter[]) {
  const random = seeded(seed);
  const length = seconds * RATE;
  return level(
    sides(() => through(white(length, random), ...filters())),
    loudness,
  );
}

function rain(): Stereo {
  const random = seeded(41);
  const length = 30 * RATE;
  const gusts = drift(length, [2, 3, 7], random);
  const out = sides(() => {
    const hiss = through(white(length, random), biquad('high', 700), biquad('low', 6500, 0.5));
    const body = through(white(length, random), pinking(), biquad('low', 420));
    const channel = new Float32Array(length);
    add(channel, hiss, (i) => 0.11 * (0.75 + 0.5 * at(gusts, i)));
    add(channel, body, () => 0.022);
    return channel;
  });
  for (let drop = 0; drop < 30 * 170; drop++) {
    const step = (TAU * range(random, 1400, 7200)) / RATE;
    const decay = range(random, 0.0012, 0.0045) * RATE;
    const loud = 0.03 + 0.26 * random() ** 5;
    stamp(out, random() * length, decay * 6, range(random, -0.9, 0.9), (i) => {
      return loud * Math.sin(step * i) * Math.exp(-i / decay);
    });
  }
  // The odd heavy drop landing in a puddle: low, round and rising.
  for (let drop = 0; drop < 30 * 3; drop++) {
    const from = range(random, 420, 980);
    const decay = range(random, 0.012, 0.028) * RATE;
    const loud = range(random, 0.03, 0.11);
    stamp(out, random() * length, decay * 6, range(random, -0.8, 0.8), (i) => {
      const t = i / RATE;
      return loud * Math.sin(TAU * (from * t + 3800 * t * t)) * Math.exp(-i / decay);
    });
  }
  return level(out, 0.061);
}

function ocean(): Stereo {
  const random = seeded(53);
  const seconds = 46;
  const length = seconds * RATE;
  // 5 waves, none the same size or the same distance apart.
  const waves = [0, 8.6, 18.4, 26.1, 36.9].map((from) => ({
    from,
    size: range(random, 0.6, 1),
  }));
  const swell = (time: number) => {
    let height = 0;
    for (const { from, size } of waves) {
      const since = (((time - from) % seconds) + seconds) % seconds;
      const rise = Math.min(1, since / 3.4);
      height +=
        size * (since < 3.4 ? rise * rise * (3 - 2 * rise) : Math.exp(-(since - 3.4) / 2.9));
    }
    return Math.min(1.2, height);
  };
  return level(
    sides((side) => {
      const deep = through(white(length, random), browning(), biquad('low', 380));
      const wash = through(white(length, random), pinking(), biquad('band', 850, 0.45));
      const foam = through(white(length, random), biquad('high', 2300), biquad('low', 7500));
      const channel = new Float32Array(length);
      const late = side * 0.45;
      let near = 0;
      let after = 0;
      for (let i = 0; i < length; i++) {
        if (i % 64 === 0) {
          near = swell(i / RATE - late);
          after = swell(i / RATE - late - 1.1);
        }
        channel[i] =
          deep[i]! * (0.35 + 0.75 * near) +
          wash[i]! * 0.55 * (0.06 + near ** 1.6) +
          foam[i]! * 0.13 * (0.03 + after ** 2.2);
      }
      return channel;
    }),
    0.078,
  );
}

function wind(): Stereo {
  const random = seeded(67);
  const length = 38 * RATE;
  const gusts = drift(length, [1, 2, 3, 5, 8], random);
  return level(
    sides(() => {
      const own = drift(length, [2, 3, 7, 11], random);
      const air = through(white(length, random), pinking());
      const channel = new Float32Array(length);
      const centre = gusts.map((gust, i) => 230 * 2 ** (1.5 * (0.7 * gust + 0.3 * own[i]!)));
      add(channel, sweep(air, centre, 1.4), (i) => 0.25 + 0.9 * at(gusts, i) ** 1.5);
      // A thin whistle that only comes in with the strongest gusts.
      const high = gusts.map((gust, i) => 620 * 2 ** (0.9 * (0.6 * gust + 0.4 * own[i]!)));
      add(channel, sweep(air, high, 11), (i) => 0.55 * at(gusts, i) ** 3);
      add(channel, through(air, biquad('low', 170)), () => 0.5);
      return channel;
    }),
    0.118,
  );
}

type Note = { at: number; length: number; from: number; to: number; loud: number };

/** 4 kinds of call, each a list of short glides in seconds and Hz. */
const CALLS: ((random: Random) => Note[])[] = [
  (random) => {
    const high = range(random, 3900, 4500);
    return Array.from({ length: 2 * Math.round(range(random, 3, 5)) }, (_, i) => ({
      at: i * 0.15,
      length: 0.1,
      from: i % 2 ? high * 0.79 : high,
      to: (i % 2 ? high * 0.79 : high) * 0.98,
      loud: 1,
    }));
  },
  (random) => {
    const top = range(random, 4600, 5600);
    return Array.from({ length: Math.round(range(random, 9, 15)) }, (_, i) => ({
      at: i * 0.062,
      length: 0.045,
      from: top - i * 70,
      to: top * 0.72 - i * 60,
      loud: 0.7 + 0.3 * Math.sin(i),
    }));
  },
  (random) => {
    const base = range(random, 2100, 2600);
    return [
      { at: 0, length: 0.34, from: base, to: base * 1.1, loud: 0.8 },
      { at: 0.46, length: 0.5, from: base * 1.12, to: base * 0.94, loud: 1 },
    ];
  },
  (random) => {
    let at = 0;
    return Array.from({ length: Math.round(range(random, 5, 8)) }, () => {
      const length = range(random, 0.07, 0.2);
      const from = range(random, 1900, 3300);
      const note = {
        at,
        length,
        from,
        to: from * range(random, 0.85, 1.2),
        loud: range(random, 0.6, 1),
      };
      at += length + range(random, 0.02, 0.09);
      return note;
    });
  },
];

/** What reaches you after the trunks: later, quieter and from the other side. */
const ECHOES = [
  [0, 1, 1],
  [0.071, 0.3, -0.7],
  [0.137, 0.2, 0.8],
  [0.229, 0.12, -0.9],
] as const;

function forest(): Stereo {
  const random = seeded(83);
  const seconds = 54;
  const length = seconds * RATE;
  const breeze = drift(length, [1, 3, 4, 7], random);
  const out = sides(() => {
    const leaves = through(
      white(length, random),
      pinking(),
      biquad('high', 1100),
      biquad('low', 6000),
    );
    const floor = through(white(length, random), pinking(), biquad('low', 500));
    const channel = new Float32Array(length);
    add(channel, leaves, (i) => 0.022 + 0.05 * at(breeze, i) ** 1.6);
    add(channel, floor, () => 0.035);
    return channel;
  });
  const calls = 19;
  for (let call = 0; call < calls; call++) {
    const start = ((call + range(random, 0.1, 0.9)) / calls) * seconds;
    const pan = range(random, -0.85, 0.85);
    const near = 0.06 + 0.26 * random() ** 2;
    for (const note of pick(random, CALLS)(random)) {
      const size = note.length * RATE;
      for (const [delay, gain, side] of ECHOES) {
        stamp(out, (start + note.at + delay) * RATE, size, pan * side, (i) => {
          const t = i / size;
          const phase = TAU * note.length * (note.from * t + ((note.to - note.from) * t * t) / 2);
          return near * gain * note.loud * Math.sin(Math.PI * t) ** 1.4 * Math.sin(phase);
        });
      }
    }
  }
  return level(out, 0.058);
}

/** A mouth takes about 20 ms to get from one vowel to the next. */
function smooth(): Filter {
  let last = 500;
  return (x) => (last += (x - last) * 0.025);
}

/** First 2 resonances of a few vowels, in Hz. */
const VOWELS = [
  [310, 2050],
  [430, 1850],
  [560, 1650],
  [720, 1180],
  [520, 920],
  [360, 850],
] as const;

function cafe(): Stereo {
  const random = seeded(97);
  const seconds = 42;
  const length = seconds * RATE;
  const dry: Stereo = [new Float32Array(length), new Float32Array(length)];

  for (let voice = 0; voice < 13; voice++) {
    // A whole number of cycles per lap, so the pitch meets itself at the seam.
    const pitch = Math.round(range(random, 95, 225) * seconds) / seconds;
    const tune = drift(length, [5, 9, 14, 23], random);
    const talk = new Float32Array(length);
    const first = new Float32Array(length / STEP).fill(500);
    const second = new Float32Array(length / STEP).fill(1400);
    for (let time = range(random, 0, 2); time < seconds; ) {
      const until = time + range(random, 1.2, 4);
      while (time < until) {
        const size = Math.floor(range(random, 0.12, 0.26) * RATE);
        const loud = range(random, 0.35, 1);
        const [f1, f2] = pick(random, VOWELS);
        const from = Math.floor(time * RATE);
        for (let i = 0; i < size; i++) {
          const index = (from + i) % length;
          talk[index]! += loud * Math.sin((Math.PI * i) / size) ** 2;
          if (index % STEP === 0) {
            first[index / STEP] = f1;
            second[index / STEP] = f2;
          }
        }
        time += (size / RATE) * range(random, 0.72, 1.05);
      }
      time += range(random, 0.5, 3.2);
    }
    const source = new Float32Array(length);
    let phase = 0;
    for (let i = 0; i < length; i++) {
      phase += (pitch * (0.92 + 0.16 * at(tune, i))) / RATE;
      phase -= Math.floor(phase);
      if (talk[i] === 0) continue;
      const fold = 1 - phase;
      source[i] = (fold * fold * fold - 0.25 + 0.12 * (random() - 0.5)) * talk[i]!;
    }
    const low = sweep(source, through(first, smooth()), 5);
    const high = sweep(source, through(second, smooth()), 7);
    const pan = range(random, -0.9, 0.9);
    const near = range(random, 0.35, 1);
    const l = near * Math.cos(((pan + 1) * Math.PI) / 4);
    const r = near * Math.sin(((pan + 1) * Math.PI) / 4);
    for (let i = 0; i < length; i++) {
      const value = low[i]! + 1.1 * high[i]!;
      dry[0][i]! += value * l;
      dry[1][i]! += value * r;
    }
  }

  // Cups and spoons: a few high partials that do not line up.
  for (let clink = 0; clink < 15; clink++) {
    const base = range(random, 2100, 3400);
    const loud = range(random, 0.02, 0.07);
    const pan = range(random, -0.8, 0.8);
    const start = random() * length;
    const hits = random() < 0.4 ? 2 : 1;
    for (let hit = 0; hit < hits; hit++) {
      stamp(dry, start + hit * 0.11 * RATE, 0.4 * RATE, pan, (i) => {
        const t = i / RATE;
        return (
          loud *
          (Math.sin(TAU * base * t) * Math.exp(-t * 16) +
            0.6 * Math.sin(TAU * base * 1.62 * t) * Math.exp(-t * 24) +
            0.35 * Math.sin(TAU * base * 2.41 * t) * Math.exp(-t * 38))
        );
      });
    }
  }

  // The room around them, which is what turns 13 voices into a murmur.
  const out = sides((side) => {
    const channel = new Float32Array(length);
    for (const [index, time] of [0.0297, 0.0371, 0.0411, 0.0437].entries()) {
      const delay = Math.floor((time + side * 0.0013) * RATE);
      const line = new Float32Array(delay);
      const damp = biquad('low', 2400);
      let position = 0;
      const wet = through(dry[index % 2 === side ? 0 : 1], (x) => {
        const back = line[position]!;
        line[position] = x + damp(back) * 0.78;
        position = (position + 1) % delay;
        return back;
      });
      add(channel, wet, () => 0.3);
    }
    add(channel, dry[side]!, () => 0.4);
    const room = through(white(length, random), pinking(), biquad('low', 600));
    const voices = through(channel, biquad('high', 140), biquad('low', 3800));
    add(voices, room, () => 0.03);
    return voices;
  });
  return level(out, 0.083);
}

const RECIPES: Record<SoundId, () => Stereo> = {
  brown: () => steady(11, 24, 0.113, () => [browning()]),
  white: () => steady(23, 20, 0.051, () => [biquad('low', 11_000, 0.5)]),
  pink: () => steady(31, 22, 0.064, () => [pinking(), biquad('high', 30)]),
  rain,
  forest,
  ocean,
  wind,
  cafe,
};

export const synthesize = (id: SoundId) => RECIPES[id]();
