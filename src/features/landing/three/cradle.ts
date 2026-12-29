import { InstancedMesh, Matrix4, SphereGeometry } from 'three';
import type { Picture } from './stage';
import { framed, loom, threads } from './threads';

export interface CradleInput {
  /** Goes up by 1 each time someone pushes it. */
  pushes: number;
}

const COUNT = 24;
const LENGTH = 2.75;
const DEEP = 4.6;

/** Momentum: 24 pendulums that drift apart and find each other again. */
export function cradle(): Picture<CradleInput> {
  const uniforms = { uSwing: { value: 0 }, uPhase: { value: 0 }, uApart: { value: 0 } };
  const { uSwing, uPhase, uApart } = uniforms;
  const strings = threads({
    count: COUNT,
    points: 8,
    uniforms,
    declare: 'uniform float uSwing, uPhase, uApart;',
    path: /* glsl */ `
      vec3 path(float t, float s, float i) {
        float a = uSwing * cos(uPhase + i * uApart);
        gLit = 0.15 + 0.85 * t;
        gAlpha = smoothstep(0.0, 0.5, t);
        return vec3(sin(a) * t * ${LENGTH}, -cos(a) * t * ${LENGTH}, (s - 0.5) * ${DEEP});
      }`,
  });
  const view = framed({
    fov: 15,
    from: [0.72, 0.3, 1],
    at: [0, -1.4, 0],
    wide: 6.2,
    tall: 4.7,
    reach: 2.9,
  });
  const { scene, world, ink, paint, point, size, turn } = loom(strings);
  const balls = new InstancedMesh(new SphereGeometry(0.105, 32, 24), ink, COUNT);
  balls.frustumCulled = false;
  balls.renderOrder = 2;
  world.add(balls);
  const matrix = new Matrix4();
  let pushes = 0;
  /** Since the last push. It never stops: it is the last picture on the page. */
  let since = 0;
  let clock = 14;

  return {
    scene,
    camera: view.camera,
    paint,
    point,
    resize: (aspect, width, height, ratio) => size(width, height, ratio, ...view.fit(aspect)),
    update(input) {
      if (input.pushes === pushes) return;
      pushes = input.pushes;
      since = 0;
    },
    frame({ time, delta }) {
      turn(time, delta, 0.2);
      if (Number.isFinite(delta)) {
        since += delta;
        clock += delta;
      }
      // A push builds up over half a second, so nothing jumps.
      const push = Math.min(1, since * 2) * Math.exp(-since / 12);
      uSwing.value = 0.34 + 0.24 * push;
      uPhase.value = clock * 2.35;
      uApart.value = 0.3 * Math.sin(clock * 0.11);
      for (let index = 0; index < COUNT; index++) {
        const angle = uSwing.value * Math.cos(uPhase.value + index * uApart.value);
        matrix.makeTranslation(
          Math.sin(angle) * LENGTH,
          -Math.cos(angle) * LENGTH,
          (index / (COUNT - 1) - 0.5) * DEEP,
        );
        balls.setMatrixAt(index, matrix);
      }
      balls.instanceMatrix.needsUpdate = true;
    },
  };
}
