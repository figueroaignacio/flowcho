import {
  BoxGeometry,
  CircleGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  Group,
  InstancedMesh,
  LatheGeometry,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  Quaternion,
  Scene,
  SphereGeometry,
  TorusGeometry,
  Vector2,
  Vector3,
  type BufferGeometry,
} from 'three';
import type { SoundId } from '../../workspace/data';
import { ease, hash, light, mix, smooth, type Picture } from './stage';

/** Level of each sound, from 0 to 1. */
export type RoomInput = Record<SoundId, number>;

const UP = new Vector3(0, 1, 0);
const FOV = 22;

const RINGS = [
  { id: 'brown', count: 26, radius: 5.85, width: 1.1, depth: 0.62, tall: 1.15, pace: 0.7 },
  { id: 'pink', count: 58, radius: 6.65, width: 0.46, depth: 0.42, tall: 0.95, pace: 1.7 },
  { id: 'white', count: 124, radius: 7.28, width: 0.16, depth: 0.3, tall: 0.8, pace: 4.2 },
] as const;

const TREES = Array.from({ length: 90 }, (_, index) => {
  const angle = Math.PI * (0.5 + hash(index + 40) * 0.56);
  const radius = 0.9 + 3.6 * Math.sqrt(hash(index + 80));
  return {
    x: Math.cos(angle) * radius,
    z: -Math.sin(angle) * radius,
    size: 0.75 + hash(index) * 0.7,
  };
}).reduce<{ x: number; z: number; size: number }[]>((kept, tree) => {
  const clear = kept.every((other) => Math.hypot(tree.x - other.x, tree.z - other.z) > 0.95);
  if (clear && kept.length < 15) kept.push(tree);
  return kept;
}, []);

const CELL = 0.36;
const WATER = Array.from({ length: 28 * 28 }, (_, index) => ({
  x: ((index % 28) - 13.5) * CELL,
  z: (Math.floor(index / 28) - 13.5) * CELL,
})).filter(({ x, z }) => x > 1.1 + 0.35 * Math.sin(z * 0.9) && Math.hypot(x, z) < 4.75);

const DROPS = 170;
const SKY = 5.4;
const PUFFS = 18;

/** A small room that only holds what the mixer has turned up. */
export function room(): Picture<RoomInput> {
  const scene = new Scene();
  light(scene, 9);
  const camera = new PerspectiveCamera(FOV, 1, 1, 120);
  const world = new Group();
  scene.add(world);

  const ink = new MeshStandardMaterial({ roughness: 0.75 });
  const mid = new MeshStandardMaterial({ roughness: 0.85 });
  const low = new MeshStandardMaterial({ roughness: 0.95 });
  const dark = new MeshStandardMaterial({ roughness: 0.6 });
  const water = new MeshStandardMaterial({ roughness: 0.6 });

  const many = (geometry: BufferGeometry, material: MeshStandardMaterial, count: number) => {
    const mesh = new InstancedMesh(geometry, material, count);
    mesh.frustumCulled = false;
    mesh.castShadow = mesh.receiveShadow = true;
    world.add(mesh);
    return mesh;
  };
  const solid = (geometry: BufferGeometry, material: MeshStandardMaterial, parent = world) => {
    const mesh = new Mesh(geometry, material);
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };

  solid(new CylinderGeometry(5.05, 5.05, 0.5, 128), low).position.y = -0.25;

  const rings = RINGS.map((ring) => {
    const material = new MeshStandardMaterial({ roughness: 0.8 });
    const box = new BoxGeometry(ring.width, 1, ring.depth).translate(0, 0.5, 0);
    return {
      ...ring,
      material,
      mesh: many(box, material, ring.count),
      heights: new Float32Array(ring.count),
    };
  });
  const cones = many(new ConeGeometry(0.5, 1.7, 40).translate(0, 1.15, 0), mid, TREES.length);
  const trunks = many(
    new CylinderGeometry(0.07, 0.09, 0.4, 12).translate(0, 0.2, 0),
    low,
    TREES.length,
  );
  const sea = many(
    new BoxGeometry(CELL * 0.86, 1, CELL * 0.86).translate(0, 0.5, 0),
    water,
    WATER.length,
  );
  const rain = many(new CylinderGeometry(0.018, 0.018, 0.62, 6), ink, DROPS);
  rain.receiveShadow = rain.castShadow = false;

  const cup = new Group();
  cup.position.set(-1.7, 0, 2.35);
  world.add(cup);
  const profile = [
    [0, 0.12],
    [0.34, 0.12],
    [0.5, 0.24],
    [0.66, 0.62],
    [0.74, 1.06],
    [0.69, 1.06],
    [0.6, 0.62],
    [0.44, 0.3],
    [0, 0.24],
  ].map(([x, y]) => new Vector2(x, y));
  solid(new LatheGeometry(profile, 64), ink, cup);
  solid(new CylinderGeometry(1.02, 0.7, 0.1, 64), ink, cup).position.y = 0.05;
  const handle = solid(new TorusGeometry(0.24, 0.055, 16, 40), ink, cup);
  handle.position.set(0.83, 0.66, 0.1);
  handle.rotation.y = -0.15;
  const coffee = solid(new CircleGeometry(0.69, 48).rotateX(-Math.PI / 2), dark, cup);
  coffee.position.y = 0.92;
  const steam = new InstancedMesh(new SphereGeometry(0.13, 20, 14), mid, PUFFS);
  steam.frustumCulled = false;
  cup.add(steam);

  const gusts = [0, 1, 2, 3].map((index) => {
    const arc = new Mesh(
      new TorusGeometry(3.1 + index * 0.62, 0.032, 10, 90, 1 + hash(index + 3) * 1.1).rotateX(
        Math.PI / 2,
      ),
      ink,
    );
    arc.position.y = 2.15 + (index % 3) * 0.62;
    world.add(arc);
    return arc;
  });

  const level: RoomInput = {
    brown: 0,
    white: 0,
    pink: 0,
    rain: 0,
    forest: 0,
    ocean: 0,
    wind: 0,
    cafe: 0,
  };
  let target: RoomInput = { ...level };
  const ids = Object.keys(level) as SoundId[];
  const tone = { rest: new Color(), ink: new Color(), mid: new Color(), low: new Color() };
  const matrix = new Matrix4();
  const turn = new Quaternion();
  const lean = new Quaternion();
  const place = new Vector3();
  const size = new Vector3();
  const axis = new Vector3();
  const look = { x: 0, y: 0 };
  let gust = 0;
  let fall = 0;

  return {
    scene,
    camera,
    resize(aspect) {
      const half = Math.tan((FOV * Math.PI) / 360);
      const distance = Math.max(5.75 / half, 8.1 / (half * aspect));
      camera.position.set(0, 0.46, 0.89).multiplyScalar(distance);
      camera.lookAt(0, 0.95, 0);
    },
    paint(palette) {
      tone.ink.copy(palette.ink);
      tone.mid.copy(palette.mid);
      tone.low.copy(palette.low);
      tone.rest.copy(palette.low).lerp(palette.paper, 0.35);
      ink.color.copy(palette.ink);
      mid.color.copy(palette.mid);
      low.color.copy(palette.low);
      dark.color.copy(palette.dark ? palette.paper : palette.ink);
    },
    update: (next) => void (target = next),
    point(x, y) {
      look.x = Math.max(-1, Math.min(1, x));
      look.y = Math.max(-1, Math.min(1, y));
    },
    frame({ time, delta }) {
      const follow = ease(4.5, delta);
      for (const id of ids) level[id] = mix(level[id], target[id], follow);
      const step = Number.isFinite(delta) ? delta : 0;
      gust += step * (0.25 + level.wind * 1.9);
      fall += step * (5.5 + level.rain * 3);
      world.rotation.y = mix(
        world.rotation.y,
        0.22 * look.x + 0.05 * Math.sin(time * 0.2),
        ease(2, delta),
      );
      world.rotation.x = mix(world.rotation.x, -0.05 * look.y, ease(2, delta));

      for (const { id, count, radius, tall, pace, material, mesh, heights } of rings) {
        material.color.copy(tone.rest).lerp(tone.ink, smooth(0, 0.35, level[id]));
        for (let index = 0; index < count; index++) {
          const angle = (index / count) * Math.PI * 2;
          const beat = Math.floor(time * pace + hash(index + radius) * 5);
          const loud = (0.25 + 0.75 * hash(index * 2.3 + beat * 5.7)) * tall * level[id];
          heights[index] = mix(heights[index]!, 0.05 + loud, ease(pace + 2.5, delta));
          place.set(Math.sin(angle) * radius, -0.5, Math.cos(angle) * radius);
          size.set(1, 0.18 + heights[index]!, 1);
          mesh.setMatrixAt(index, matrix.compose(place, turn.setFromAxisAngle(UP, angle), size));
        }
        mesh.instanceMatrix.needsUpdate = true;
      }

      TREES.forEach((tree, index) => {
        const start = (index / TREES.length) * 0.55;
        const grown = smooth(start, start + 0.35, level.forest) * tree.size;
        const sway = level.wind * (0.13 + 0.07 * Math.sin(time * 2.1 + index));
        place.set(tree.x, 0, tree.z);
        turn.setFromAxisAngle(axis.set(0, 0, 1), -sway);
        matrix.compose(place, turn, size.setScalar(Math.max(grown, 1e-4)));
        cones.setMatrixAt(index, matrix);
        trunks.setMatrixAt(index, matrix);
      });
      cones.instanceMatrix.needsUpdate = trunks.instanceMatrix.needsUpdate = true;

      water.color.copy(tone.low).lerp(tone.ink, smooth(0, 0.5, level.ocean) * 0.8);
      WATER.forEach(({ x, z }, index) => {
        const swell =
          0.5 +
          0.34 * Math.sin(x * 1.5 + z * 0.55 - time * 1.35) +
          0.16 * Math.sin(z * 1.7 - time * 0.9);
        const height = 0.012 + level.ocean * (0.1 + swell * 0.95);
        sea.setMatrixAt(index, matrix.makeScale(1, height, 1).setPosition(x, 0, z));
      });
      sea.instanceMatrix.needsUpdate = true;

      const drift = level.wind * 0.42;
      lean.setFromAxisAngle(axis.set(0, 0, 1), -Math.atan(drift));
      const falling = level.rain * DROPS;
      for (let index = 0; index < DROPS; index++) {
        const angle = hash(index + 200) * Math.PI * 2;
        const radius = 4.6 * Math.sqrt(hash(index + 500));
        const y = SKY - ((hash(index + 900) * SKY + fall * (0.85 + hash(index) * 0.3)) % SKY);
        const land = Math.min(1, y * 2.2, (SKY - y) * 0.9);
        place.set(
          Math.cos(angle) * radius - drift * y + drift * 1.4,
          y + 0.25,
          Math.sin(angle) * radius,
        );
        size.set(1, 1, 1).multiplyScalar(index < falling ? Math.max(land, 1e-4) : 1e-4);
        rain.setMatrixAt(index, matrix.compose(place, lean, size));
      }
      rain.instanceMatrix.needsUpdate = true;

      cup.scale.setScalar(Math.max(1e-4, smooth(0, 0.45, level.cafe) * 1.5));
      for (let index = 0; index < PUFFS; index++) {
        const side = index % 2 ? 1 : -1;
        const rise = (hash(index + 60) * 0.2 + index / PUFFS + time * 0.16) % 1;
        const swing = Math.sin(rise * 7 + side + time * 0.6) * 0.14;
        place.set(side * 0.2 + swing + level.wind * rise * 0.9, 1.1 + rise * 1.7, 0);
        size.setScalar(Math.max(1e-4, Math.sin(rise * Math.PI) * 0.85 * level.cafe));
        steam.setMatrixAt(index, matrix.compose(place, turn.identity(), size));
      }
      steam.instanceMatrix.needsUpdate = true;

      gusts.forEach((arc, index) => {
        arc.visible = level.wind > 0.02;
        arc.rotation.y = -gust * (0.8 + index * 0.22) + index * 1.9;
        arc.scale.set(1, 0.3 + level.wind * 1.2, 1);
      });
    },
  };
}
