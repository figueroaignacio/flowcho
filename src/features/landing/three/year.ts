import {
  BoxGeometry,
  Color,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  Plane,
  Quaternion,
  Raycaster,
  Scene,
  SphereGeometry,
  TorusGeometry,
  Vector2,
  Vector3,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { ease, light, mix, type Picture } from './stage';

export interface YearInput {
  /** Minutes for each day, 7 for each week. Below 0 there is no day to show. */
  days: number[];
  /** The weeks on screen, and the share of the canvas they take. */
  first: number;
  count: number;
  from: number;
  to: number;
  /** Where the ball rests. */
  week: number;
  onWeek?: (week: number | null) => void;
}

const FOV = 13;
const TILT = 0.6;
const PITCH = 0.3;
const ROW = 0.33;
const RADIUS = 0.21;
/** Minutes in the tallest pin. */
const FULL = 330;
const TALL = 2.1;
const MOST = 54 * 7;
/** The lane the ball rolls on, in front of the last day of the week. */
const LANE = ROW * 3.5 + 0.52;
const LOOK = new Vector3(0, 0.52, 0.05);
const PULL = 34;
const FASTEST = 16;

/** A year seen as a field: each pin is a day, each row a weekday. The ball stops at a week. */
export function year(): Picture<YearInput> {
  const scene = new Scene();
  light(scene, 11, 1, [-0.75, 1.5, 0.9]);
  const camera = new PerspectiveCamera(FOV, 1, 1, 200);
  const ink = new MeshStandardMaterial({ roughness: 0.42 });
  const mid = new MeshStandardMaterial({ roughness: 0.75 });
  const low = new MeshStandardMaterial({ roughness: 0.95 });

  const slab = new Mesh(new BoxGeometry(120, 0.3, ROW * 7 + 1.35), low);
  slab.position.set(0, -0.15, 0.33);
  slab.receiveShadow = true;
  const world = new Group();
  scene.add(slab, world);

  const pins = new InstancedMesh(
    new RoundedBoxGeometry(0.19, 1, 0.2, 2, 0.035).translate(0, 0.5, 0),
    new MeshStandardMaterial({ roughness: 0.7 }),
    MOST,
  );
  pins.castShadow = pins.receiveShadow = true;
  pins.frustumCulled = false;
  const ball = new Group();
  ball.position.set(0, RADIUS, LANE);
  const sphere = new Mesh(new SphereGeometry(RADIUS, 48, 32), ink);
  sphere.castShadow = true;
  // A seam, so you can see it roll.
  const seam = new TorusGeometry(RADIUS * 0.985, 0.012, 10, 64).rotateY(1.15).rotateX(0.35);
  ball.add(sphere, new Mesh(seam, mid));
  world.add(pins, ball);

  const tones = { ink: new Color(), mid: new Color(), slot: new Color() };
  const heights = new Float32Array(MOST);
  const matrix = new Matrix4();
  const turn = new Quaternion();
  const place = new Vector3();
  const size = new Vector3();
  const color = new Color();
  const ray = new Raycaster();
  const floor = new Plane(new Vector3(0, 1, 0), 0);
  const hit = new Vector3();

  let input: YearInput = { days: [], first: 0, count: 53, from: 0, to: 1, week: 0 };
  let aspect = 1;
  let x = -Infinity;
  let speed = 0;
  let shift = 0;
  /** How far the ball has been: pins come up behind it. */
  let seen = -Infinity;
  let told: number | null = null;

  const at = (week: number) => (week + 0.5) * PITCH;
  const middle = () => (input.first + input.count / 2) * PITCH;

  /** Puts the weeks between `from` and `to`, measured on the lane, where the months are written. */
  const aim = () => {
    const half = Math.tan((FOV * Math.PI) / 360) * aspect;
    const up = Math.sin(TILT);
    const back = Math.cos(TILT);
    const lane = LOOK.y * up + (LOOK.z - LANE) * back;
    const wide = Math.max(0.05, input.to - input.from);
    const distance = (input.count * PITCH) / 2 / (wide * half) - lane;
    const aside = (input.from + input.to - 1) * (distance + lane) * half;
    camera.position.set(-aside, LOOK.y + up * distance, LOOK.z + back * distance);
    camera.lookAt(-aside, LOOK.y, LOOK.z);
  };

  return {
    scene,
    camera,
    resize(next) {
      aspect = next;
      aim();
    },
    paint(palette) {
      ink.color.copy(palette.ink);
      mid.color.copy(palette.mid);
      low.color.copy(palette.low);
      tones.ink.copy(palette.ink);
      tones.mid.copy(palette.mid);
      tones.slot.copy(palette.low).lerp(palette.dark ? palette.paper : palette.mid, 0.5);
    },
    update(next) {
      input = next;
      aim();
    },
    point(px, py, inside) {
      if (!input.onWeek) return;
      let week: number | null = null;
      if (inside) {
        camera.updateMatrixWorld();
        ray.setFromCamera(new Vector2(px, py), camera);
        if (ray.ray.intersectPlane(floor, hit) && Math.abs(hit.z) < LANE + 0.4) {
          const over = Math.floor((hit.x - world.position.x) / PITCH);
          if (over >= input.first && over < input.first + input.count) week = over;
        }
      }
      if (week === told) return;
      told = week;
      input.onWeek(week);
    },
    frame({ delta }) {
      const still = !Number.isFinite(delta);
      const goal = at(input.week);
      if (x === -Infinity) {
        x = at(input.first) - 1.5;
        shift = -middle();
      }
      shift = mix(shift, -middle(), ease(5, delta));
      world.position.x = shift;
      if (still) {
        x = goal;
        speed = 0;
        seen = Infinity;
      } else {
        const push = PULL * (goal - x) - 2 * Math.sqrt(PULL) * speed;
        speed = Math.max(-FASTEST, Math.min(FASTEST, speed + push * delta));
        x += speed * delta;
      }
      ball.position.x = x;
      ball.rotation.z = -x / RADIUS;

      // The weeks after the resting place come up once the ball is there.
      seen = Math.abs(goal - x) < 0.15 ? Infinity : Math.max(seen, x + 0.2);
      let moving =
        Math.abs(goal - x) > 0.003 || Math.abs(speed) > 0.003 || Math.abs(shift + middle()) > 0.003;

      const near = Math.round(x / PITCH - 0.5);
      for (let index = 0; index < MOST; index++) {
        const week = Math.floor(index / 7);
        const minutes = input.days[index];
        const goalHeight =
          minutes !== undefined && minutes > 0 && at(week) <= seen
            ? 0.07 + Math.min(1, minutes / FULL) * TALL
            : 0;
        const height = mix(heights[index]!, goalHeight, ease(6.5, delta));
        if (Math.abs(height - goalHeight) > 0.004) moving = true;
        heights[index] = height;

        const wide = minutes === undefined ? 0 : minutes < 0 ? 0.45 : 1;
        place.set(at(week), 0, ((index % 7) - 3) * ROW);
        size.set(wide, Math.max(0.012, height), wide);
        pins.setMatrixAt(index, matrix.compose(place, turn, size));
        const raised = Math.min(1, height * 9);
        const strength = Math.min(1, height / (TALL * 0.62)) * 0.5;
        color.copy(tones.slot).lerp(tones.mid, raised);
        color.lerp(tones.ink, week === near ? raised : strength);
        pins.setColorAt(index, color);
      }
      pins.instanceMatrix.needsUpdate = true;
      pins.instanceColor!.needsUpdate = true;
      return moving && !still;
    },
  };
}
