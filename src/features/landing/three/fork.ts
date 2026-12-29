import {
  BoxGeometry,
  type BufferGeometry,
  CylinderGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  Scene,
  SphereGeometry,
  TorusGeometry,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { ease, light, mix, smooth, type Picture } from './stage';

export interface ForkInput {
  side: 'free' | 'account';
}

const FOV = 13;
const TALL = 4.5;
const RADIUS = 0.46;
/** How far each lane is from the middle. */
const OUT = 0.92;
const START = 0.12;
const END = 0.88;
const STEP = [1.2, 0.8, 1, 0.9] as const;
const PINS = 8;
const PULL = 22;
const FASTEST = 12;

/** 2 ways to the same place: a clear lane in front, and one with 8 pins and a gate behind. */
export function fork(): Picture<ForkInput> {
  const scene = new Scene();
  light(scene, 10, 1, [-0.55, 1.75, 1.2]);
  const camera = new PerspectiveCamera(FOV, 1, 1, 90);
  const ink = new MeshStandardMaterial({ roughness: 0.42 });
  const mid = new MeshStandardMaterial({ roughness: 0.75 });
  const low = new MeshStandardMaterial({ roughness: 0.95 });
  const slot = new MeshStandardMaterial({ roughness: 1 });
  const add = (
    geometry: BufferGeometry,
    material: MeshStandardMaterial,
    parent: Scene | Group = scene,
  ) => {
    const mesh = new Mesh(geometry, material);
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };

  add(new RoundedBoxGeometry(90, 0.34, 3.9, 3, 0.07), low).position.y = -0.17;
  const track = add(new BoxGeometry(1, 0.012, 0.09), slot);
  track.position.z = OUT;
  const cup = add(new CylinderGeometry(0.62, 0.62, 0.014, 64), slot);
  const rim = add(new TorusGeometry(0.64, 0.035, 12, 96).rotateX(Math.PI / 2), ink);
  rim.position.y = 0.01;
  const gates = Array.from({ length: PINS + 1 }, (_, index) => {
    const last = index === PINS;
    const thick = last ? 0.24 : 0.16;
    const deep = last ? 1.4 : 1;
    const hole = add(new BoxGeometry(thick + 0.09, 0.012, deep + 0.1), slot);
    const pin = add(
      new RoundedBoxGeometry(thick, 1, deep, 3, 0.05).translate(0, 0.5, 0),
      last ? ink : mid,
    );
    hole.position.z = pin.position.z = -OUT;
    return { hole, pin, x: 0, tall: last ? 1.5 : STEP[index % STEP.length]!, up: 1 };
  });
  const ball = new Group();
  scene.add(ball);
  add(new SphereGeometry(RADIUS, 64, 40), ink, ball);
  add(new TorusGeometry(RADIUS * 0.985, 0.022, 12, 96).rotateY(1.15).rotateX(0.35), mid, ball);

  let side: ForkInput['side'] = 'free';
  let wanted: ForkInput['side'] = 'free';
  let wide = TALL;
  let x = -Infinity;
  let speed = 0;

  return {
    scene,
    camera,
    resize(aspect) {
      wide = TALL * aspect;
      const distance = TALL / 2 / Math.tan((FOV * Math.PI) / 360);
      camera.position.set(0, 0.3 + distance * 0.42, distance * 0.907);
      camera.lookAt(0, 0.3, 0);

      const from = (START - 0.5) * wide;
      const span = (END - START) * wide;
      gates.forEach((gate, index) => {
        gate.x = from + span * (index === PINS ? 0.83 : 0.2 + (0.5 * index) / (PINS - 1));
        gate.hole.position.x = gate.pin.position.x = gate.x;
      });
      track.scale.x = span * 0.74;
      track.position.x = from + span * 0.51;
      cup.position.x = rim.position.x = from + span;
    },
    paint(palette) {
      ink.color.copy(palette.ink);
      mid.color.copy(palette.mid);
      low.color.copy(palette.low);
      slot.color.copy(palette.low).lerp(palette.dark ? palette.paper : palette.mid, 0.6);
    },
    update(next) {
      wanted = next.side;
    },
    frame({ delta }) {
      const still = !Number.isFinite(delta);
      const from = (START - 0.5) * wide;
      const to = (END - 0.5) * wide;
      const span = to - from;
      if (x === -Infinity) x = -wide / 2 - RADIUS * 3;
      // Changing your mind takes the ball back to where the lanes part.
      if (side !== wanted && (still || x < from + 0.12)) side = wanted;
      const goal = side === wanted ? to : from;
      if (still) {
        x = goal;
        speed = 0;
      } else {
        const push = PULL * (goal - x) - 2 * Math.sqrt(PULL) * speed;
        speed = Math.max(-FASTEST, Math.min(FASTEST, speed + push * delta));
        x += speed * delta;
      }
      const away =
        smooth(from, from + span * 0.14, x) * (1 - smooth(from + span * 0.88, to, x)) * OUT;
      ball.position.set(x, RADIUS - 0.1 * smooth(to - 0.7, to, x), side === 'free' ? away : -away);
      ball.rotation.z = -x / RADIUS;

      let moving = side !== wanted || Math.abs(goal - x) > 0.004 || Math.abs(speed) > 0.004;
      for (const gate of gates) {
        const target = side === 'account' && x + RADIUS + 0.75 > gate.x ? 0 : 1;
        gate.up = mix(gate.up, target, ease(target ? 9 : 15, delta));
        if (Math.abs(gate.up - target) > 0.004) moving = true;
        gate.pin.scale.y = Math.max(0.012, gate.up * gate.tall);
      }
      return moving && !still;
    },
  };
}
