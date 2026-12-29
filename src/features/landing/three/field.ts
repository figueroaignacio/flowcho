import {
  Color,
  CylinderGeometry,
  Fog,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshLambertMaterial,
  MeshStandardMaterial,
  PerspectiveCamera,
  Raycaster,
  Plane,
  Scene,
  SphereGeometry,
  Vector2,
  Vector3,
} from 'three';
import { ease, hash, light, mix, smooth, type Picture } from './stage';

export interface FieldInput {
  quiet: boolean;
  progress: number;
}

const COLS = 168;
const ROWS = 18;
const GAP = 0.42;
const FOV = 10;
const EYE = new Vector3(0, 15.5, 41);
const LOOK = new Vector3(0, 1.32, -1.5);
const BALL = 0.62;

/** Noise on the left, flow on the right. The ball is your attention. */
export function field(): Picture<FieldInput> {
  const scene = new Scene();
  const fog = new Fog(0x000000, 42, 55);
  scene.fog = fog;
  light(scene, 16, 0.92);
  const camera = new PerspectiveCamera(FOV, 1, 10, 90);
  camera.position.copy(EYE);
  camera.lookAt(LOOK);

  const pins = new InstancedMesh(
    new CylinderGeometry(0.115, 0.115, 1, 12).translate(0, 0.5, 0),
    new MeshLambertMaterial(),
    COLS * ROWS,
  );
  pins.frustumCulled = false;
  const ball = new Mesh(
    new SphereGeometry(BALL, 48, 32),
    new MeshStandardMaterial({ roughness: 0.55 }),
  );
  ball.castShadow = true;
  pins.receiveShadow = true;
  scene.add(pins, ball);

  const heights = new Float32Array(COLS * ROWS).fill(0.4);
  const tones = new Float32Array(COLS * ROWS);
  const matrix = new Matrix4();
  const color = new Color();
  const tone = { rest: new Color(), ink: new Color(), noise: new Color() };
  const pointer = new Vector3(0, 0, 1e3);
  const ray = new Raycaster();
  const ground = new Plane(new Vector3(0, 1, 0), -0.9);
  let input: FieldInput = { quiet: false, progress: 0 };
  let quiet = 0;
  let aspect = 1;
  let touch = 0;
  let near = 0;

  const span = (z: number) => {
    const depth = EYE.clone()
      .sub(new Vector3(0, 0.9, z))
      .length();
    return 2 * depth * Math.tan((FOV * Math.PI) / 360) * aspect;
  };
  const spans = new Float32Array(ROWS);
  const flow = (x: number, z: number, time: number) =>
    1.15 +
    0.62 * Math.sin(x * 0.52 - time * 0.75 + z * 0.3) +
    0.2 * Math.sin(x * 0.21 + z * 0.55 - time * 0.4);

  return {
    scene,
    camera,
    resize(next) {
      aspect = next;
      for (let row = 0; row < ROWS; row++) spans[row] = span(2.6 - row * 0.62);
    },
    paint(palette) {
      fog.color.copy(palette.paper);
      tone.ink.copy(palette.ink);
      tone.noise.copy(palette.mid).lerp(palette.paper, 0.25);
      tone.rest.copy(palette.low);
      (ball.material as MeshStandardMaterial).color.copy(palette.ink);
    },
    update: (next) => void (input = next),
    point(x, y, inside) {
      near = inside && !input.quiet ? 1 : 0;
      if (!inside) return;
      ray.setFromCamera(new Vector2(x, y), camera);
      ray.ray.intersectPlane(ground, pointer);
    },
    frame({ time, delta }) {
      quiet = mix(quiet, input.quiet ? 1 : 0, ease(2.4, delta));
      touch = mix(touch, near, ease(3, delta));
      const follow = ease(7, delta);
      // While a session runs the ball is the playhead: lit behind it, dark ahead.
      const head = 0.05 + input.progress * 0.9;
      for (let row = 0; row < ROWS; row++) {
        const z = 2.6 - row * 0.62;
        for (let col = 0; col < COLS; col++) {
          const index = row * COLS + col;
          const x = (col - (COLS - 1) / 2) * GAP + (row % 2) * (GAP / 2);
          const across = x / spans[row]! + 0.5;
          const reach = Math.hypot(x - pointer.x, z - pointer.z);
          const calm = Math.max(smooth(0.1, 0.72, across), touch * smooth(4.2, 0.6, reach));
          // Every noisy pin jumps to a new height at its own pace.
          const beat = Math.floor(time * (0.5 + hash(index) * 1.3) + hash(index + 9) * 7);
          const loud = 0.15 + 3.3 * hash(index * 1.7 + beat * 3.1) ** 1.7;
          const awake = mix(loud, flow(x, z, time), calm);
          const target = mix(awake, 0.42 + 0.05 * Math.sin(x * 0.4 - time * 0.5), quiet);
          heights[index] = mix(heights[index]!, target, follow);
          const lit = mix(calm, across < head ? 1 : 0, quiet);
          tones[index] = mix(tones[index]!, lit, follow);
          matrix.makeScale(1, heights[index]!, 1).setPosition(x, 0, z);
          pins.setMatrixAt(index, matrix);
          color.copy(tone.noise).lerp(tone.rest, quiet).lerp(tone.ink, tones[index]!);
          pins.setColorAt(index, color);
        }
      }
      pins.instanceMatrix.needsUpdate = true;
      pins.instanceColor!.needsUpdate = true;

      const front = spans[3]!;
      const place = mix(0.77, head, quiet) - 0.5;
      const x = place * front;
      const z = 2.6 - 3 * 0.62;
      const rides = Math.max(flow(x - 0.4, z, time), flow(x, z, time), flow(x + 0.4, z, time));
      const height = mix(rides, 0.47, quiet);
      ball.position.set(x, mix(ball.position.y || height + BALL, height + BALL, ease(6, delta)), z);
    },
  };
}
