import { ease, mix, type Picture } from './stage';
import { framed, loom, threads } from './threads';

export interface FieldInput {
  quiet: boolean;
  progress: number;
}

/** Which thread the ball rides, across the ribbon. */
const RIDES = 0.72;

/** Noise on the left, flow on the right: the same threads. The ball is your attention. */
export function field(): Picture<FieldInput> {
  const uniforms = {
    uHalf: { value: 6 },
    uQuiet: { value: 0 },
    uHead: { value: 0 },
    uPointer: { value: 0 },
    uTouch: { value: 0 },
  };
  const ribbon = threads({
    count: 92,
    points: 420,
    uniforms,
    declare: 'uniform float uHalf, uQuiet, uHead, uPointer, uTouch;',
    path: /* glsl */ `
      vec3 path(float t, float s, float i) {
        float x = (t - 0.5) * 2.24 * uHalf;
        float share = x / (uHalf * 2.0) + 0.5;
        float touch = uTouch * (1.0 - smoothstep(0.3, 1.7, abs(x - uPointer)));
        float calm = max(max(smoothstep(0.1, 0.68, share + (hash(i) - 0.5) * 0.16), uQuiet), touch);
        float k = (s - 0.5) * 2.0;
        float turn = x * 0.42 - uTime * 0.16 + k * 0.25;
        float wide = 1.18 + 0.16 * sin(x * 0.7 - uTime * 0.3);
        vec3 flow = vec3(x, k * wide * cos(turn) + 0.14 * sin(x * 0.9 - uTime * 0.5), k * wide * sin(turn));
        vec3 rest = vec3(x, k * 0.2 + 0.03 * sin(x * 1.4 - uTime * 0.6 + k), k * 0.9);
        flow = mix(flow, rest, uQuiet);
        float q = uTime * 0.22;
        vec3 stray = vec3(
          noise(x * 0.7 + i * 7.1 + q),
          noise(x * 0.85 + i * 3.7 - q * 1.3) + 0.4 * noise(x * 2.3 + i * 9.2 + q * 2.0),
          noise(x * 0.7 + i * 5.3 + q * 0.8));
        vec3 loose = vec3(
          x + stray.x * 0.7,
          stray.y * 1.02 * (0.55 + 0.45 * smoothstep(-0.1, 0.45, share)),
          stray.z * 1.3);
        vec3 p = mix(flow, loose, smoothstep(0.0, 1.0, 1.0 - calm));
        float light = smoothstep(0.35, 1.0, calm) * (0.45 + 0.55 * smoothstep(-1.2, 1.2, p.z));
        gLit = mix(light, step(share, uHead) * 0.9 + 0.1, uQuiet);
        gAlpha = mix(0.7, 0.95, calm);
        return p;
      }`,
  });
  const view = framed({ from: [0, 0.22, 1], wide: 1, tall: 3.5, reach: 2.2 });
  const { scene, paint, size, turn, ball: add } = loom(ribbon);
  const ball = add(0.13);
  const { uHalf, uQuiet, uHead, uPointer, uTouch } = uniforms;
  let input: FieldInput = { quiet: false, progress: 0 };
  let near = 0;

  return {
    scene,
    camera: view.camera,
    paint,
    resize(aspect, width, height, ratio) {
      size(width, height, ratio, ...view.fit(aspect));
      uHalf.value = view.half * view.camera.position.length() * aspect;
    },
    update: (next) => void (input = next),
    point(x, _, inside) {
      near = inside && !input.quiet ? 1 : 0;
      if (inside) uPointer.value = x * uHalf.value;
    },
    frame({ time, delta }) {
      turn(time, delta, 0);
      uQuiet.value = mix(uQuiet.value, input.quiet ? 1 : 0, ease(2, delta));
      uTouch.value = mix(uTouch.value, near, ease(3, delta));
      // While a session runs the ball is the playhead: lit behind it, dark ahead.
      uHead.value = 0.05 + input.progress * 0.9;

      const quiet = uQuiet.value;
      const x = (mix(0.77, uHead.value, quiet) - 0.5) * 2 * uHalf.value;
      const k = RIDES;
      const angle = x * 0.42 - time * 0.16 + k * 0.25;
      const wide = 1.18 + 0.16 * Math.sin(x * 0.7 - time * 0.3);
      const y = k * wide * Math.cos(angle) + 0.14 * Math.sin(x * 0.9 - time * 0.5);
      ball.position.set(x, mix(y, 0.05, quiet), mix(k * wide * Math.sin(angle), 0, quiet));
    },
  };
}
