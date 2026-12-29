import { PerspectiveCamera } from 'three';
import { ease, mix, smooth, type Picture } from './stage';
import { loom, threads } from './threads';

export interface ForkInput {
  side: 'free' | 'account';
}

const FOV = 13;
const TALL = 4.5;
const RADIUS = 0.22;
/** How far each way goes from the middle. */
const OUT = 0.95;
const START = 0.12;
const END = 0.88;
const EACH = 26;
const PULL = 22;
const FASTEST = 12;

/** 2 ways to the same place: a plain one in front, and one that keeps the shape of a year. */
export function fork(): Picture<ForkInput> {
  const uniforms = {
    uFrom: { value: -4 },
    uTo: { value: 4 },
    /** How lit each way is. */
    uFree: { value: 1 },
    uAccount: { value: 0 },
  };
  const ways = threads({
    count: EACH * 2,
    points: 520,
    uniforms,
    declare: 'uniform float uFrom, uTo, uFree, uAccount;',
    path: /* glsl */ `
      vec3 path(float t, float s, float i) {
        float account = step(${EACH}.0, i);
        float k = mod(i, ${EACH}.0) / ${EACH - 1}.0 * 2.0 - 1.0;
        float x = mix(uFrom * 1.6, uTo, t);
        float span = uTo - uFrom;
        float away = smoothstep(uFrom, uFrom + span * 0.2, x) * (1.0 - smoothstep(uTo - span * 0.2, uTo, x));
        float z = mix(1.0, -1.0, account) * away * ${OUT} + k * mix(0.1, 0.36, away);
        float u = (x - uFrom) / span;
        float week = abs(sin(u * 37.7)) * (0.45 + 0.55 * noise(floor(u * 12.0) * 3.1 + 2.0) * 0.5 + 0.25);
        float y = account * away * week * 0.95 * (1.0 - 0.55 * k * k);
        gLit = mix(uFree, uAccount, account);
        gAlpha = 0.92 * smoothstep(0.0, 0.12, t);
        return vec3(x, y, z);
      }`,
  });
  const goal = threads({
    count: 9,
    points: 96,
    uniforms: { uTo: uniforms.uTo },
    declare: 'uniform float uTo;',
    path: /* glsl */ `
      vec3 path(float t, float s, float i) {
        float a = t * 6.28318, radius = 0.36 + s * 0.24;
        gLit = 1.0;
        return vec3(uTo + cos(a) * radius, 0.0, sin(a) * radius);
      }`,
  });
  const camera = new PerspectiveCamera(FOV, 1, 1, 90);
  const { scene, paint, size, ball: add } = loom(ways, goal);
  const ball = add(RADIUS);

  let side: ForkInput['side'] = 'free';
  let wanted: ForkInput['side'] = 'free';
  let x = -Infinity;
  let speed = 0;

  return {
    scene,
    camera,
    paint,
    resize(aspect, width, height, ratio) {
      const wide = TALL * aspect;
      const distance = TALL / 2 / Math.tan((FOV * Math.PI) / 360);
      camera.position.set(0, 0.15 + distance * 0.42, distance * 0.907);
      camera.lookAt(0, 0.15, 0);
      uniforms.uFrom.value = (START - 0.5) * wide;
      uniforms.uTo.value = (END - 0.5) * wide;
      size(width, height, ratio);
    },
    update: (next) => void (wanted = next.side),
    frame({ delta }) {
      const still = !Number.isFinite(delta);
      const from = uniforms.uFrom.value;
      const to = uniforms.uTo.value;
      const span = to - from;
      if (x === -Infinity) x = from * 1.5;
      // Changing your mind takes the ball back to where the ways part.
      if (side !== wanted && (still || x < from + 0.12)) side = wanted;
      const target = side === wanted ? to : from;
      if (still) {
        x = target;
        speed = 0;
      } else {
        const push = PULL * (target - x) - 2 * Math.sqrt(PULL) * speed;
        speed = Math.max(-FASTEST, Math.min(FASTEST, speed + push * delta));
        x += speed * delta;
      }
      const away =
        smooth(from, from + span * 0.2, x) * (1 - smooth(to - span * 0.2, to, x)) * OUT;
      // It goes in front of the weeks, so they never hide it.
      ball.position.set(x, RADIUS, side === 'free' ? away : -away + 0.42 * (away / OUT));

      let moving = side !== wanted || Math.abs(target - x) > 0.004 || Math.abs(speed) > 0.004;
      for (const [way, own] of [
        [uniforms.uFree, 'free'],
        [uniforms.uAccount, 'account'],
      ] as const) {
        const lit = wanted === own ? 1 : 0.12;
        way.value = mix(way.value, lit, ease(5, delta));
        if (Math.abs(way.value - lit) > 0.004) moving = true;
      }
      return moving && !still;
    },
  };
}
