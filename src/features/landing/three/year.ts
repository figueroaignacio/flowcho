import {
  DataTexture,
  FloatType,
  NearestFilter,
  PerspectiveCamera,
  Plane,
  Raycaster,
  RedFormat,
  Vector2,
  Vector3,
} from 'three';
import { ease, mix, type Picture } from './stage';
import { loom, threads } from './threads';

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
const RADIUS = 0.15;
/** Minutes in the tallest day. */
const FULL = 330;
const TALL = 2.1;
const WEEKS = 54;
const MOST = WEEKS * 7;
/** Threads from one weekday to the next. */
const BETWEEN = 6;
/** The lane the ball rolls on, in front of the last day of the week. */
const LANE = ROW * 3.5 + 0.4;
const LOOK = new Vector3(0, 0.52, 0.05);
const PULL = 34;
const FASTEST = 16;

/** A year as one cloth: a thread for each weekday, as high as the time you gave it. */
export function year(): Picture<YearInput> {
  const heights = new Float32Array(MOST);
  const data = new DataTexture(heights, 7, WEEKS, RedFormat, FloatType);
  data.minFilter = data.magFilter = NearestFilter;
  const uniforms = {
    uHeights: { value: data },
    uAt: { value: 0 },
    /** Where the year starts and ends, for the ground. */
    uEnd: { value: WEEKS },
  };
  const declare = /* glsl */ `
    uniform sampler2D uHeights;
    uniform float uAt, uEnd;
    float day(float week, float row) {
      if (week < 0.0 || week > ${WEEKS - 1}.0) return 0.0;
      return texelFetch(uHeights, ivec2(int(row), int(week)), 0).r;
    }
    // Exact on each day, and smooth on the way to the next.
    float cloth(float week, float row) {
      float w = floor(week), r = min(floor(row), 5.0);
      float a = smoothstep(0.0, 1.0, week - w), b = smoothstep(0.0, 1.0, row - r);
      return mix(mix(day(w, r), day(w + 1.0, r), a), mix(day(w, r + 1.0), day(w + 1.0, r + 1.0), a), b);
    }`;
  const cloth = threads({
    count: BETWEEN * 6 + 1,
    points: WEEKS * 14,
    uniforms,
    declare,
    path: /* glsl */ `
      vec3 path(float t, float s, float i) {
        float week = t * uEnd - 0.5, row = i / ${BETWEEN}.0;
        float y = cloth(week, row);
        float main_ = 1.0 - step(0.01, fract(row));
        float raised = smoothstep(0.0, 1.1, y);
        gLit = raised * 0.7 + main_ * 0.18 + 0.8 * (1.0 - smoothstep(0.35, 0.8, abs(week - uAt)));
        gAlpha = mix(0.3, 0.72, raised) + main_ * 0.24;
        return vec3((week + 0.5) * ${PITCH}, y, (row - 3.0) * ${ROW});
      }`,
  });
  // The week you are reading, from its first day to its last.
  const chosen = threads({
    count: 1,
    points: 96,
    width: 2.4,
    uniforms,
    declare,
    path: /* glsl */ `
      vec3 path(float t, float s, float i) {
        gLit = 1.0;
        return vec3((uAt + 0.5) * ${PITCH}, cloth(uAt, t * 6.0) + 0.012, (t * 6.0 - 3.0) * ${ROW});
      }`,
  });
  const camera = new PerspectiveCamera(FOV, 1, 1, 200);
  const { scene, world, paint, size, ball: add } = loom(cloth, chosen);
  const ball = add(RADIUS);
  ball.position.set(0, RADIUS, LANE);

  const ray = new Raycaster();
  const floor = new Plane(new Vector3(0, 1, 0), 0);
  const hit = new Vector3();

  let input: YearInput = { days: [], first: 0, count: 53, from: 0, to: 1, week: 0 };
  let aspect = 1;
  let x = -Infinity;
  let speed = 0;
  let shift = 0;
  /** How far the ball has been: days come up behind it. */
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
    paint,
    resize(next, width, height, ratio) {
      aspect = next;
      size(width, height, ratio);
      aim();
    },
    update(next) {
      input = next;
      // Up to the last week that has a day, so the ground ends with the year.
      uniforms.uEnd.value = Math.max(1, Math.min(WEEKS, Math.ceil(next.days.length / 7)));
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
      uniforms.uAt.value = x / PITCH - 0.5;

      // The weeks after the resting place come up once the ball is there.
      seen = Math.abs(goal - x) < 0.15 ? Infinity : Math.max(seen, x + 0.2);
      let moving =
        Math.abs(goal - x) > 0.003 || Math.abs(speed) > 0.003 || Math.abs(shift + middle()) > 0.003;

      for (let index = 0; index < MOST; index++) {
        const minutes = input.days[index] ?? 0;
        const up = minutes > 0 && at(Math.floor(index / 7)) <= seen;
        const target = up ? 0.07 + Math.min(1, minutes / FULL) * TALL : 0;
        heights[index] = mix(heights[index]!, target, ease(6.5, delta));
        if (Math.abs(heights[index]! - target) > 0.004) moving = true;
      }
      data.needsUpdate = true;
      return moving && !still;
    },
  };
}
