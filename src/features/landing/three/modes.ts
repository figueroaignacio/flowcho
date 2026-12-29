import type { Vector3 } from 'three';
import type { ModeId } from '../../workspace/data';
import type { Picture } from './stage';
import { framed, loom, threads } from './threads';

type Bundle = Omit<Parameters<typeof threads>[0], 'declare' | 'uniforms'>;
type View = Parameters<typeof framed>[0];

const picture =
  (bundle: Bundle, frame: View, move: (ball: Vector3, time: number) => void) => (): Picture => {
    const view = framed(frame);
    const { scene, paint, point, size, turn, ball: add } = loom(threads(bundle));
    const ball = add(0.17);
    return {
      scene,
      camera: view.camera,
      paint,
      point,
      resize: (aspect, width, height, ratio) => size(width, height, ratio, ...view.fit(aspect)),
      frame({ time, delta }) {
        turn(time, delta);
        move(ball.position, time);
      },
    };
  };

/** Every thread leads down to the same place. */
const deep = picture(
  {
    count: 96,
    points: 120,
    path: /* glsl */ `
      vec3 path(float t, float s, float i) {
        float radius = mix(2.3, 0.13, pow(t, 0.62));
        float a = s * 6.22 + t * 2.6 + uTime * 0.09;
        gLit = 0.25 + 0.75 * smoothstep(0.1, 0.9, t);
        gAlpha = smoothstep(0.0, 0.3, t);
        return vec3(cos(a) * radius, 0.75 - 2.05 * exp(-radius / 0.78), sin(a) * radius);
      }`,
  },
  { from: [0, 0.62, 1], at: [0, -0.1, 0], wide: 5, tall: 3.5, reach: 2.6 },
  (ball) => ball.set(0, -0.98, 0),
);

/** No straight line: the ribbon wanders and still comes back. */
const creative = picture(
  {
    count: 26,
    points: 420,
    path: /* glsl */ `
      vec3 path(float t, float s, float i) {
        float a = t * 6.28318;
        float radius = 1.25 + 0.55 * cos(3.0 * a);
        vec3 out_ = vec3(cos(2.0 * a), 0.0, sin(2.0 * a));
        vec3 middle = out_ * radius + vec3(0.0, 0.72 * sin(3.0 * a), 0.0);
        float twist = a * 2.0 + uTime * 0.2;
        gLit = 0.25 + 0.75 * s;
        gAlpha = 0.85;
        return middle + (out_ * cos(twist) + vec3(0.0, sin(twist), 0.0)) * (s - 0.5) * 0.62;
      }`,
  },
  { from: [0.1, 0.8, 1], wide: 4.9, tall: 3.9, reach: 2 },
  (ball, time) => {
    const a = time * 0.22;
    const radius = 1.25 + 0.55 * Math.cos(3 * a);
    ball.set(radius * Math.cos(2 * a), 0.72 * Math.sin(3 * a), radius * Math.sin(2 * a));
  },
);

/** Small things, one after the other. */
const light = picture(
  {
    count: 26,
    points: 300,
    path: /* glsl */ `
      vec3 path(float t, float s, float i) {
        float hop = abs(sin(t * 15.70796));
        float k = s - 0.5;
        gLit = smoothstep(0.2, 1.0, hop);
        gAlpha = 0.85;
        float tall = (1.1 - 0.6 * abs(k)) * (0.92 + 0.08 * sin(uTime + k * 3.0));
        return vec3((t - 0.5) * 5.0 + k * 0.5, hop * tall - 0.55, k * 1.5);
      }`,
  },
  { from: [-0.32, 0.42, 1], at: [0, -0.05, 0], wide: 5.9, tall: 2.9, reach: 2 },
  (ball, time) => {
    // There and back, so it never jumps to the start.
    const t = 0.5 - 0.5 * Math.cos(Math.PI * ((time * 0.1) % 2));
    const hop = Math.abs(Math.sin(t * Math.PI * 5));
    ball.set((t - 0.5) * 5, hop * 1.1 * (0.92 + 0.08 * Math.sin(time)) - 0.38, 0);
  },
);

export const MODE_PICTURES: Record<ModeId, () => Picture> = { deep, creative, light };
