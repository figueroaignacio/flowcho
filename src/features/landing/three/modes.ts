import {
  BackSide,
  CatmullRomCurve3,
  CylinderGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  RingGeometry,
  Scene,
  SphereGeometry,
  TubeGeometry,
  Vector3,
  type BufferGeometry,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { ModeId } from '../../workspace/data';
import { ease, light, mix, type Picture } from './stage';

const FOV = 22;

function build(reach: number, height: number) {
  const scene = new Scene();
  light(scene, 4.5);
  const camera = new PerspectiveCamera(FOV, 1, 0.5, 60);
  const world = new Group();
  scene.add(world);
  const ink = new MeshStandardMaterial({ roughness: 0.55 });
  const mid = new MeshStandardMaterial({ roughness: 0.85 });
  const low = new MeshStandardMaterial({ roughness: 0.9 });
  const add = (geometry: BufferGeometry, material: MeshStandardMaterial) => {
    const mesh = new Mesh(geometry, material);
    mesh.castShadow = mesh.receiveShadow = true;
    world.add(mesh);
    return mesh;
  };
  const look = { x: 0, y: 0 };
  return {
    scene,
    camera,
    world,
    ink,
    mid,
    low,
    add,
    turn(delta: number) {
      world.rotation.y = mix(world.rotation.y, look.x * 0.4, ease(3, delta));
      world.rotation.x = mix(world.rotation.x, look.y * -0.12, ease(3, delta));
      return Math.abs(world.rotation.y - look.x * 0.4) > 0.002;
    },
    base: {
      resize(aspect: number) {
        const half = Math.tan((FOV * Math.PI) / 360);
        const distance = Math.max(height / half, reach / (half * aspect));
        camera.position.set(0, 0.62, 0.785).multiplyScalar(distance);
        camera.lookAt(0, 0, 0);
      },
      point(x: number, y: number) {
        look.x = Math.max(-1, Math.min(1, x));
        look.y = Math.max(-1, Math.min(1, y));
      },
      paint(palette: {
        ink: { getHex(): number };
        mid: { getHex(): number };
        low: { getHex(): number };
      }) {
        ink.color.setHex(palette.ink.getHex());
        mid.color.setHex(palette.mid.getHex());
        low.color.setHex(palette.low.getHex());
      },
    },
  };
}

/** One way down, and your attention resting at the bottom. */
function deep(): Picture {
  const { scene, camera, ink, mid, low, add, turn, base } = build(2.6, 2.15);
  const steps = 6;
  const drop = 0.27;
  const outer = 2.45;
  const shrink = 0.34;
  add(new CylinderGeometry(outer, outer, 0.5, 128, 1, true), mid).position.y = 0.55;
  for (let step = 0; step < steps; step++) {
    const from = outer - step * shrink;
    const y = 0.8 - step * drop;
    add(
      new RingGeometry(from - shrink, from, 128).rotateX(-Math.PI / 2),
      step % 2 ? low : mid,
    ).position.y = y;
    const wall = new CylinderGeometry(from - shrink, from - shrink, drop, 128, 1, true);
    const inside = (step % 2 ? low : mid).clone();
    inside.side = BackSide;
    const mesh = add(wall, inside);
    mesh.position.y = y - drop / 2;
    mesh.castShadow = false;
    mesh.onBeforeRender = () => void inside.color.copy((step % 2 ? low : mid).color);
  }
  add(
    new CylinderGeometry(outer - steps * shrink, outer - steps * shrink, 0.05, 64),
    low,
  ).position.y = 0.8 - steps * drop;
  add(new SphereGeometry(0.36, 48, 32), ink).position.y = 0.8 - steps * drop + 0.38;
  return { scene, camera, ...base, frame: ({ delta }) => turn(delta) };
}

/** No straight line: the path wanders and still comes back. */
function creative(): Picture {
  const { scene, camera, ink, mid, add, turn, base } = build(2.75, 2.2);
  const points = Array.from({ length: 96 }, (_, index) => {
    const t = (index / 96) * Math.PI * 2;
    // 3 detours on one round trip, each a different size.
    const detour = 0.92 + 0.3 * Math.sin(t + 0.6);
    return new Vector3(
      1.42 * Math.cos(t) - detour * Math.cos(4 * t),
      0.42 * Math.sin(4 * t + 0.5) + 0.2 * Math.sin(t),
      1.42 * Math.sin(t) - detour * Math.sin(4 * t),
    );
  });
  const path = new CatmullRomCurve3(points, true);
  add(new TubeGeometry(path, 480, 0.1, 24, true), mid);
  const ball = add(new SphereGeometry(0.36, 48, 32), ink);
  return {
    scene,
    camera,
    ...base,
    frame({ time, delta }) {
      path.getPointAt((time * 0.045 + 0.12) % 1, ball.position);
      turn(delta);
    },
  };
}

/** Small things, one after the other. */
function lightWork(): Picture {
  const { scene, camera, ink, mid, low, add, turn, base } = build(2.75, 2.05);
  const tiles = [-2, -1, 0, 1, 2].map((slot) => {
    const tile = add(new RoundedBoxGeometry(0.88, 0.34, 1.3, 4, 0.08), slot % 2 ? low : mid);
    tile.position.set(slot, -0.75 + (slot + 2) * 0.24, 0);
    return tile;
  });
  const rest = tiles.map((tile) => tile.position.y);
  const ball = add(new SphereGeometry(0.34, 48, 32), ink);
  return {
    scene,
    camera,
    ...base,
    frame({ time, delta }) {
      const beat = time * 0.95 + 2.5;
      const order = [0, 1, 2, 3, 4, 3, 2, 1];
      const at = order[Math.floor(beat) % 8]!;
      const next = order[(Math.floor(beat) + 1) % 8]!;
      // It waits on each tile, then hops.
      const hop = Math.min(1, Math.max(0, ((beat % 1) - 0.4) / 0.6));
      tiles.forEach((tile, index) => {
        const held = index === at && hop === 0 ? 0.09 : 0;
        tile.position.y = mix(tile.position.y, rest[index]! - held, ease(12, delta));
      });
      const ground = mix(tiles[at]!.position.y, tiles[next]!.position.y, hop) + 0.17 + 0.34;
      ball.position.set(mix(at - 2, next - 2, hop), ground + Math.sin(hop * Math.PI) * 0.85, 0);
      turn(delta);
    },
  };
}

export const MODE_PICTURES: Record<ModeId, () => Picture> = { deep, creative, light: lightWork };
