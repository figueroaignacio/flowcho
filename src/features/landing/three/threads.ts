import {
  BufferAttribute,
  Color,
  CustomBlending,
  DirectionalLight,
  DoubleSide,
  Group,
  HemisphereLight,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  type IUniform,
  Mesh,
  MeshStandardMaterial,
  OneFactor,
  OneMinusSrcAlphaFactor,
  PerspectiveCamera,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  Vector2,
  Vector3,
} from 'three';
import { ease, mix, type Palette } from './stage';

const NOISE = /* glsl */ `
float hash(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
float noise(float x) {
  float i = floor(x), f = fract(x);
  return mix(hash(i), hash(i + 1.0), f * f * (3.0 - 2.0 * f)) * 2.0 - 1.0;
}`;

interface ThreadsOptions {
  /**
   * GLSL with `vec3 path(float t, float s, float i)`: a point `t` of the way along
   * thread `i`, where `s` is its place across the bundle. Both go from 0 to 1. It may
   * set `gLit`, from mid to ink, and `gAlpha`.
   */
  path: string;
  /** GLSL declarations of the uniforms the path reads. */
  declare?: string;
  uniforms?: Record<string, IUniform>;
  count: number;
  points: number;
  /** In px on the page. */
  width?: number;
}

export type Threads = Mesh<InstancedBufferGeometry, ShaderMaterial>;

/** Hairlines with the same width near and far. The GPU works out where they go. */
export function threads({
  path,
  declare = '',
  uniforms = {},
  count,
  points,
  width = 1.2,
}: ThreadsOptions): Threads {
  const geometry = new InstancedBufferGeometry();
  const sides = new Float32Array((points + 1) * 6);
  const faces: number[] = [];
  for (let point = 0; point <= points; point++) {
    sides.set([point / points, -1, 0, point / points, 1, 0], point * 6);
    if (point === points) break;
    const a = point * 2;
    faces.push(a, a + 1, a + 2, a + 2, a + 1, a + 3);
  }
  const each = (value: (index: number) => number) =>
    new InstancedBufferAttribute(Float32Array.from({ length: count }, (_, i) => value(i)), 1);
  geometry.setAttribute('position', new BufferAttribute(sides, 3));
  geometry.setAttribute(
    'across',
    each((index) => (count > 1 ? index / (count - 1) : 0.5)),
  );
  geometry.setAttribute(
    'number',
    each((index) => index),
  );
  geometry.setIndex(faces);
  geometry.instanceCount = count;

  const material = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    premultipliedAlpha: true,
    blending: CustomBlending,
    blendSrc: OneFactor,
    blendDst: OneMinusSrcAlphaFactor,
    uniforms: {
      uTime: { value: 0 },
      uSize: { value: new Vector2(1, 1) },
      uWidth: { value: width },
      uNear: { value: 0 },
      uFar: { value: 1e4 },
      uDim: { value: new Color() },
      uInk: { value: new Color() },
      uGain: { value: 1 },
      ...uniforms,
    },
    vertexShader: /* glsl */ `
      attribute float across, number;
      uniform float uTime, uWidth, uNear, uFar;
      uniform vec2 uSize;
      varying float vEdge, vAlpha, vLit;
      ${NOISE}
      ${declare}
      float gLit, gAlpha;
      ${path}
      vec4 project(float t) {
        return projectionMatrix * modelViewMatrix * vec4(path(clamp(t, 0.0, 1.0), across, number), 1.0);
      }
      void main() {
        gLit = 0.0;
        gAlpha = 1.0;
        vec4 after = project(position.x + 0.0016), before = project(position.x - 0.0016);
        vec4 here = project(position.x);
        vec2 way = (after.xy / after.w - before.xy / before.w) * uSize;
        float far = length(way);
        way = far > 1e-5 ? way / far : vec2(1.0, 0.0);
        // 1 px more than it shows, for the soft edge.
        vEdge = position.y * (uWidth + 1.0);
        here.xy += vec2(-way.y, way.x) * vEdge / uSize * here.w;
        gl_Position = here;
        vAlpha = gAlpha * mix(1.0, 0.16, smoothstep(uNear, uFar, here.w));
        vLit = gLit;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uDim, uInk;
      uniform float uGain, uWidth;
      varying float vEdge, vAlpha, vLit;
      void main() {
        float alpha = clamp(uWidth * 0.5 + 0.5 - abs(vEdge), 0.0, 1.0) * vAlpha * uGain;
        gl_FragColor = vec4(mix(uDim, uInk, clamp(vLit, 0.0, 1.0)), 1.0);
        #include <colorspace_fragment>
        gl_FragColor = vec4(gl_FragColor.rgb * alpha, alpha);
      }`,
  });
  const mesh = new Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.userData.width = width;
  return mesh;
}

/** What every illustration shares: threads, and a ball that is your attention. */
export function loom(...bundles: Threads[]) {
  const scene = new Scene();
  const world = new Group();
  const key = new DirectionalLight(0xffffff, 2.2);
  key.position.set(-1, 1.6, 1.2);
  scene.add(world, key, new HemisphereLight(0xffffff, 0x555250, 0.9));
  world.add(...bundles);
  const ink = new MeshStandardMaterial({ roughness: 0.5 });
  const look = { x: 0, y: 0 };
  return {
    scene,
    world,
    ink,
    ball(radius: number) {
      const mesh = new Mesh(new SphereGeometry(radius, 48, 32), ink);
      mesh.renderOrder = 2;
      world.add(mesh);
      return mesh;
    },
    /** Threads fade out between `near` and `far`, measured from the camera. */
    size(width: number, height: number, ratio: number, near = 0, far = 1e4) {
      for (const { material, userData } of bundles) {
        const { uSize, uWidth, uNear, uFar } = material.uniforms;
        uSize!.value.set(width, height);
        uWidth!.value = userData.width * ratio;
        uNear!.value = near;
        uFar!.value = far;
      }
    },
    paint(palette: Palette) {
      for (const { material } of bundles) {
        const { uDim, uInk, uGain } = material.uniforms;
        uDim!.value.copy(palette.mid).lerp(palette.paper, palette.dark ? 0.12 : 0);
        uInk!.value.copy(palette.ink);
        uGain!.value = palette.dark ? 1 : 0.85;
      }
      ink.color.copy(palette.ink);
    },
    point(x: number, y: number) {
      look.x = Math.max(-1, Math.min(1, x));
      look.y = Math.max(-1, Math.min(1, y));
    },
    /** Moves the threads on, and leans a little towards the pointer. */
    turn(time: number, delta: number, most = 0.3) {
      for (const { material } of bundles) material.uniforms.uTime!.value = time;
      world.rotation.y = mix(world.rotation.y, look.x * most, ease(3, delta));
      world.rotation.x = mix(world.rotation.x, look.y * -0.1, ease(3, delta));
    },
  };
}

interface FrameOptions {
  fov?: number;
  from: readonly [number, number, number];
  at?: readonly [number, number, number];
  wide: number;
  tall: number;
  /** How far the picture reaches from its middle, for the fade. */
  reach: number;
}

/** A camera far enough for `wide` by `tall` to fit at any size of the canvas. */
export function framed({ fov = 16, from, at = [0, 0, 0], wide, tall, reach }: FrameOptions) {
  const camera = new PerspectiveCamera(fov, 1, 0.5, 200);
  const way = new Vector3(...from).normalize();
  const target = new Vector3(...at);
  const half = Math.tan((fov * Math.PI) / 360);
  return {
    camera,
    half,
    /** Answers where the fade goes. */
    fit(aspect: number): [near: number, far: number] {
      const distance = Math.max(tall / 2 / half, wide / 2 / (half * aspect));
      camera.position.copy(way).multiplyScalar(distance).add(target);
      camera.lookAt(target);
      return [distance - reach, distance + reach];
    },
  };
}
