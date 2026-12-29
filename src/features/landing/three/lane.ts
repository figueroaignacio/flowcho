import {
  BoxGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  Scene,
  SphereGeometry,
  TorusGeometry,
  type BufferGeometry,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { ease, light, mix, type Picture } from './stage';

/** Pins in the way: one for each character a password needs. */
export const PINS = 8;

export interface LaneInput {
  /** Where things stand, as a share of the canvas width, so they line up with the form. */
  start: number;
  pins: readonly [from: number, to: number];
  gate: number;
  /** The first field is good, so the ball may leave the start. */
  ready: boolean;
  /** Pins already down. */
  down: number;
  phase: 'filling' | 'waiting' | 'open';
}

const FOV = 14;
const TALL = 3.7;
const LIFT = 0.42;
const RADIUS = 0.5;
const PIN = 0.17;
const GATE = 0.26;
const STEP = [1.32, 0.86, 1.1, 0.98] as const;
const PULL = 30;
const FASTEST = 11;

/** A ball, 8 pins and a gate: signing in, seen from the side. */
export function lane(): Picture<LaneInput> {
  const scene = new Scene();
  light(scene, 10, 1, [-0.55, 1.75, 1.2]);
  const camera = new PerspectiveCamera(FOV, 1, 1, 80);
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

  add(new RoundedBoxGeometry(80, 0.34, 2.1, 3, 0.07), low).position.y = -0.17;
  const pins = Array.from({ length: PINS }, (_, index) => {
    const hole = add(new BoxGeometry(PIN + 0.09, 0.012, 1.18), slot);
    const pin = add(new RoundedBoxGeometry(PIN, 1, 1.08, 3, 0.05).translate(0, 0.5, 0), mid);
    return { hole, pin, x: 0, tall: STEP[index % STEP.length]!, up: 1 };
  });
  const door = {
    hole: add(new BoxGeometry(GATE + 0.09, 0.012, 1.62), slot),
    pin: add(new RoundedBoxGeometry(GATE, 1, 1.5, 3, 0.06).translate(0, 0.5, 0), ink),
    x: 0,
    tall: 1.62,
    up: 1,
  };
  const ball = new Group();
  ball.position.y = RADIUS;
  scene.add(ball);
  add(new SphereGeometry(RADIUS, 64, 40), ink, ball);
  // A seam, so you can see it roll.
  add(new TorusGeometry(RADIUS * 0.985, 0.022, 12, 96).rotateY(1.15).rotateX(0.35), mid, ball);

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
    pins.forEach((pin, index) => {
      pin.x = from + gap * (index + 0.5);
    });
    door.x = across(input.gate);
    for (const { hole, pin, x: at } of [...pins, door]) hole.position.x = pin.position.x = at;
  };

  return {
    scene,
    camera,
    resize(aspect) {
      wide = TALL * aspect;
      const distance = TALL / 2 / Math.tan((FOV * Math.PI) / 360);
      camera.position.set(0, LIFT + distance * 0.3, distance * 0.954);
      camera.lookAt(0, LIFT, 0);
      place();
    },
    paint(palette) {
      ink.color.copy(palette.ink);
      mid.color.copy(palette.mid);
      low.color.copy(palette.low);
      slot.color.copy(palette.low).lerp(palette.dark ? palette.paper : palette.mid, 0.6);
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
      const ahead = clear < PINS ? pins[clear]!.x - PIN / 2 : door.x - GATE / 2;
      let goal = input.ready || open ? ahead - RADIUS - 0.02 : across(input.start);
      // It leans on the gate while the server thinks, and leaves once the gate is out of the way.
      if (input.phase === 'waiting') goal -= 0.16 * (0.5 - 0.5 * Math.cos(time * 7));
      if (open && (still || door.up < 0.12)) goal = wide / 2 + RADIUS * 4;

      if (still) {
        x = goal;
        speed = 0;
      } else {
        const push = PULL * (goal - x) - 2 * Math.sqrt(PULL) * speed;
        speed = Math.max(-FASTEST, Math.min(FASTEST, speed + push * delta));
        x += speed * delta;
      }
      ball.position.x = x;
      ball.rotation.z = -x / RADIUS;

      let moving =
        input.phase === 'waiting' || Math.abs(speed) > 0.004 || Math.abs(goal - x) > 0.004;
      [...pins, door].forEach((part, index) => {
        const sunk = index < PINS ? index < clear || open : open;
        // A pin never comes up under the ball, or behind it.
        const under = x + RADIUS + PIN > part.x;
        const target = sunk ? 0 : under ? Math.min(part.up, 1) : 1;
        part.up = mix(part.up, target, ease(sunk ? 13 : 9, delta));
        if (Math.abs(part.up - target) > 0.004) moving = true;
        part.pin.scale.y = Math.max(0.012, part.up * part.tall);
      });
      return moving && !still;
    },
  };
}
