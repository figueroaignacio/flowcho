import { PerspectiveCamera } from 'three';
import { ease, mix, type Picture } from './stage';
import { loom, threads } from './threads';

/** Knots in the way: one for each character a password needs. */
export const PINS = 8;

export interface LaneInput {
  /** Where things stand, as a share of the canvas width, so they line up with the form. */
  start: number;
  pins: readonly [from: number, to: number];
  gate: number;
  /** The first field is good, so the ball may leave the start. */
  ready: boolean;
  /** Knots already undone. */
  down: number;
  phase: 'filling' | 'waiting' | 'open';
}

const FOV = 14;
const TALL = 3.7;
const LIFT = 0.1;
const RADIUS = 0.24;
const PULL = 30;
const FASTEST = 11;

/** A ball on a ribbon with 8 knots and a tall one at the end: signing in. */
export function lane(): Picture<LaneInput> {
  const parts = PINS + 1;
  const uniforms = {
    uHalf: { value: 6 },
    uBall: { value: 0 },
    uAt: { value: new Array<number>(parts).fill(0) },
    uUp: { value: new Array<number>(parts).fill(1) },
    uSpan: { value: 0.5 },
  };
  const ribbon = threads({
    count: 44,
    points: 640,
    uniforms,
    declare: `uniform float uHalf, uBall, uSpan, uAt[${parts}], uUp[${parts}];`,
    path: /* glsl */ `
      vec3 path(float t, float s, float i) {
        float k = (s - 0.5) * 2.0;
        vec3 p = vec3((t - 0.5) * 2.2 * uHalf, 0.0, k * 0.62);
        for (int n = 0; n < ${PINS}; n++) {
          float d = (p.x - uAt[n]) / uSpan;
          if (abs(d) >= 1.0) continue;
          float knot = (1.0 - d * d) * (1.0 - d * d) * uUp[n];
          float id = i * 1.7 + float(n) * 31.0;
          float a = d * (2.5 + 3.0 * hash(id)) + hash(id + 5.0) * 6.28318;
          float size = 0.3 + 0.5 * hash(id + 9.0);
          p.y += knot * size * sin(a) * (0.8 + 0.25 * hash(float(n) + 3.0));
          p.z = mix(p.z, size * cos(a), knot);
        }
        // The last one is tidy and tall, and closes the way.
        float d = (p.x - uAt[${PINS}]) / 0.52;
        if (abs(d) < 1.0) {
          float gate = (1.0 - d * d) * (1.0 - d * d) * uUp[${PINS}];
          float a = s * 6.28318;
          p.y = mix(p.y, sin(a) * 0.95, gate);
          p.z = mix(p.z, cos(a) * 0.95, gate);
        }
        gLit = mix(0.2, 1.0, 1.0 - smoothstep(-0.1, 0.1, p.x - uBall));
        gAlpha = 0.9;
        return p;
      }`,
  });
  const camera = new PerspectiveCamera(FOV, 1, 1, 80);
  const { scene, paint, size, ball: add } = loom(ribbon);
  const ball = add(RADIUS);
  ball.position.y = RADIUS;
  const { uHalf, uBall, uAt, uUp, uSpan } = uniforms;

  let input: LaneInput = {
    start: 0.12,
    pins: [0.25, 0.78],
    gate: 0.9,
    ready: false,
    down: 0,
    phase: 'filling',
  };
  let wide = TALL;
  let x = -Infinity;
  let speed = 0;

  const across = (share: number) => (share - 0.5) * wide;
  const place = () => {
    const from = across(input.pins[0]);
    const gap = (across(input.pins[1]) - from) / PINS;
    for (let index = 0; index < PINS; index++) uAt.value[index] = from + gap * (index + 0.5);
    uAt.value[PINS] = across(input.gate);
    uSpan.value = Math.min(0.62, gap * 0.52);
  };

  return {
    scene,
    camera,
    paint,
    resize(aspect, width, height, ratio) {
      wide = TALL * aspect;
      uHalf.value = wide / 2;
      const distance = TALL / 2 / Math.tan((FOV * Math.PI) / 360);
      camera.position.set(0, LIFT + distance * 0.34, distance * 0.94);
      camera.lookAt(0, LIFT, 0);
      size(width, height, ratio);
      place();
    },
    update(next) {
      input = next;
      place();
    },
    frame({ time, delta }) {
      const still = !Number.isFinite(delta);
      if (x === -Infinity) x = -wide / 2 - RADIUS * 3;

      const clear = Math.min(input.down, PINS);
      const open = input.phase === 'open';
      const reach = clear < PINS ? uSpan.value * 0.55 : 0.4;
      let goal = across(input.start);
      if (input.ready || open) goal = Math.max(goal, uAt.value[clear]! - reach - RADIUS);
      // It leans on the last one while the server thinks, and leaves once the way is clear.
      if (input.phase === 'waiting') goal -= 0.16 * (0.5 - 0.5 * Math.cos(time * 7));
      if (open && (still || uUp.value[PINS]! < 0.12)) goal = wide / 2 + RADIUS * 6;

      if (still) {
        x = goal;
        speed = 0;
      } else {
        const push = PULL * (goal - x) - 2 * Math.sqrt(PULL) * speed;
        speed = Math.max(-FASTEST, Math.min(FASTEST, speed + push * delta));
        x += speed * delta;
      }
      ball.position.x = uBall.value = x;

      let moving =
        input.phase === 'waiting' || Math.abs(speed) > 0.004 || Math.abs(goal - x) > 0.004;
      uUp.value.forEach((up, index) => {
        const undone = index < PINS ? index < clear || open : open;
        // A knot never comes back under the ball, or behind it.
        const under = x + RADIUS + 0.1 > uAt.value[index]!;
        const target = undone ? 0 : under ? up : 1;
        uUp.value[index] = mix(up, target, ease(undone ? 10 : 8, delta));
        if (Math.abs(uUp.value[index]! - target) > 0.004) moving = true;
      });
      return moving && !still;
    },
  };
}
