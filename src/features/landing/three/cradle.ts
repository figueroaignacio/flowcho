import {
  CylinderGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  Scene,
  SphereGeometry,
  Vector3,
  type BufferGeometry,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { ease, light, mix, type Picture } from './stage';

export interface CradleInput {
  /** Goes up by 1 each time someone pushes it. */
  pushes: number;
}

const FOV = 22;
const BALLS = 5;
const RADIUS = 0.5;
const LENGTH = 2.85;
const RAIL = 1.05;
const TOP = 2.05;
const SWING = 0.62;

/** Momentum: one push, and it carries on until it settles. */
export function cradle(): Picture<CradleInput> {
  const scene = new Scene();
  light(scene, 6.5, 1, [-0.35, 1.9, 1.15]);
  const camera = new PerspectiveCamera(FOV, 1, 1, 80);
  const world = new Group();
  scene.add(world);
  const ink = new MeshStandardMaterial({ roughness: 0.42 });
  const mid = new MeshStandardMaterial({ roughness: 0.7 });
  const low = new MeshStandardMaterial({ roughness: 0.9 });
  const add = (geometry: BufferGeometry, material: MeshStandardMaterial, parent: Group = world) => {
    const mesh = new Mesh(geometry, material);
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };

  const wide = 3.95;
  add(new RoundedBoxGeometry(wide * 2 + 0.9, 0.32, RAIL * 2 + 1, 4, 0.12), low).position.y = -1.75;
  for (const z of [-RAIL, RAIL]) {
    const rail = add(new CylinderGeometry(0.07, 0.07, wide * 2, 20).rotateZ(Math.PI / 2), mid);
    rail.position.set(0, TOP, z);
    for (const x of [-wide, wide]) {
      add(new CylinderGeometry(0.07, 0.07, TOP + 1.65, 20), mid).position.set(
        x,
        (TOP - 1.65) / 2,
        z,
      );
      add(new SphereGeometry(0.07, 20, 14), mid).position.set(x, TOP, z);
    }
  }

  const pivots = Array.from({ length: BALLS }, (_, index) => {
    const pivot = new Group();
    pivot.position.set((index - (BALLS - 1) / 2) * RADIUS * 2.01, TOP, 0);
    world.add(pivot);
    add(new SphereGeometry(RADIUS, 64, 40), ink, pivot).position.y = -LENGTH;
    for (const z of [-RAIL, RAIL]) {
      const from = new Vector3(0, 0, z);
      const to = new Vector3(0, -LENGTH + RADIUS * 0.9, 0);
      const string = add(new CylinderGeometry(0.012, 0.012, from.distanceTo(to), 6), mid, pivot);
      string.position.copy(from).add(to).multiplyScalar(0.5);
      string.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), to.sub(from).normalize());
      string.castShadow = false;
    }
    return pivot;
  });

  const look = { x: 0 };
  let since = 0;
  let pushes = 0;

  return {
    scene,
    camera,
    resize(aspect) {
      const half = Math.tan((FOV * Math.PI) / 360);
      const distance = Math.max(3 / half, 5 / (half * aspect));
      camera.position.set(0.26, 0.3, 0.92).multiplyScalar(distance);
      camera.lookAt(0, -0.05, 0);
    },
    paint(palette) {
      ink.color.copy(palette.ink);
      mid.color.copy(palette.mid);
      low.color.copy(palette.low);
    },
    update(input) {
      if (input.pushes === pushes) return;
      pushes = input.pushes;
      since = 0;
    },
    point: (x) => void (look.x = Math.max(-1, Math.min(1, x))),
    frame({ delta }) {
      // With reduced motion it is drawn once, one ball lifted.
      const still = !Number.isFinite(delta);
      if (!still) since += delta;
      const energy = SWING * Math.exp(-since / 11);
      const swing = energy * Math.cos(since * 3.1);
      // What the end balls lose, the row picks up as a small shared sway.
      const shared =
        0.075 * (1 - Math.exp(-since / 9)) * Math.exp(-since / 20) * Math.cos(since * 3.1);
      pivots.forEach((pivot, index) => {
        const lifted =
          index === 0 ? Math.min(0, swing) : index === BALLS - 1 ? Math.max(0, swing) : 0;
        pivot.rotation.z = lifted + shared;
      });
      world.rotation.y = mix(world.rotation.y, look.x * 0.16, ease(2.5, delta));
      return still || energy > 0.002 || Math.abs(world.rotation.y - look.x * 0.16) > 0.002;
    },
  };
}
