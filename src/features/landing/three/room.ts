import type { SoundId } from '../../workspace/data';
import { ease, mix, type Picture } from './stage';
import { framed, loom, threads } from './threads';

/** Level of each sound, from 0 to 1. */
export type RoomInput = Record<SoundId, number>;

/** From the middle out, in the order of the faders. */
const RINGS: SoundId[] = ['brown', 'white', 'pink', 'rain', 'forest', 'ocean', 'wind', 'cafe'];
const EACH = 16;

/** One ring of threads for each sound. It lies still until you turn it up. */
export function room(): Picture<RoomInput> {
  const levels = { value: RINGS.map(() => 0) };
  const rings = threads({
    count: RINGS.length * EACH,
    points: 360,
    width: 1.15,
    uniforms: { uLevels: levels },
    declare: `uniform float uLevels[${RINGS.length}];`,
    path: /* glsl */ `
      vec3 path(float t, float s, float i) {
        float ring = floor(i / ${EACH}.0), k = mod(i, ${EACH}.0) / ${EACH - 1}.0;
        float level = uLevels[int(ring)];
        float a = t * 6.28318;
        float waves = 2.0 + mod(ring * 2.0, 3.0);
        float way = mod(ring, 2.0) * 2.0 - 1.0;
        float radius = 0.72 + ring * 0.46 + (k - 0.5) * 0.3 * (0.3 + level);
        float y = sin(a * waves + uTime * (0.5 + ring * 0.11) * way + k * 0.7) * 0.85
          + sin(a * (waves * 2.0 + 1.0) - uTime * 0.7 + k * 0.9 + ring) * 0.15;
        float swell = 0.6 + 0.4 * sin(a + ring * 1.3 + uTime * 0.25);
        gLit = smoothstep(0.02, 0.35, level) * (0.6 + 0.4 * k);
        gAlpha = mix(0.4, 0.9, smoothstep(0.0, 0.2, level));
        return vec3(sin(a) * radius, level * y * swell * 0.62, cos(a) * radius);
      }`,
  });
  const view = framed({ from: [0, 0.6, 1], at: [0, 0.05, 0], wide: 9, tall: 5.7, reach: 4.4 });
  const { scene, paint, point, size, turn, ball } = loom(rings);
  ball(0.17);
  let target: RoomInput | null = null;

  return {
    scene,
    camera: view.camera,
    paint,
    point,
    resize: (aspect, width, height, ratio) => size(width, height, ratio, ...view.fit(aspect)),
    update: (next) => void (target = next),
    frame({ time, delta }) {
      turn(time, delta, 0.4);
      const follow = ease(5, delta);
      RINGS.forEach((id, index) => {
        levels.value[index] = mix(levels.value[index]!, target?.[id] ?? 0, follow);
      });
    },
  };
}
