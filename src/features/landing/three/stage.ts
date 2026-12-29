import {
  Color,
  InstancedMesh,
  type BufferGeometry,
  Material,
  Mesh,
  type PerspectiveCamera,
  type Scene,
  WebGLRenderer,
} from 'three';

/** The 3 tones every illustration is made of, read from the NachUI tokens. */
export interface Palette {
  paper: Color;
  ink: Color;
  mid: Color;
  dark: boolean;
}

export interface Frame {
  time: number;
  delta: number;
}

export interface Picture<Input = unknown> {
  scene: Scene;
  camera: PerspectiveCamera;
  /** `ratio` is how many pixels of the drawing make 1 px on the page. */
  resize: (aspect: number, width: number, height: number, ratio: number) => void;
  /** Moves the picture on. Returns false once it has come to rest. */
  frame: (frame: Frame) => boolean | void;
  paint: (palette: Palette) => void;
  update?: (input: Input) => void;
  point?: (x: number, y: number, inside: boolean) => void;
}

export interface View<Input = unknown> {
  update: (input: Input) => void;
  dispose: () => void;
}

const TOKENS = {
  paper: ['--background', 'oklch(14.5% 0 0)'],
  ink: ['--primary', 'oklch(92.4% 0.012 82)'],
  mid: ['--border-interactive', 'oklch(58% 0.0135 82)'],
} as const;

function readPalette(): Palette {
  const pixel = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;
  const styles = getComputedStyle(document.documentElement);
  const read = ([token, fallback]: readonly [string, string]) => {
    pixel.fillStyle = fallback;
    pixel.fillStyle = styles.getPropertyValue(token).trim() || fallback;
    pixel.fillRect(0, 0, 1, 1);
    const [r = 0, g = 0, b = 0] = pixel.getImageData(0, 0, 1, 1).data;
    return new Color().setRGB(r / 255, g / 255, b / 255, 'srgb');
  };
  const paper = read(TOKENS.paper);
  const dark = paper.getHSL({ h: 0, s: 0, l: 0 }).l < 0.5;
  return { paper, ink: read(TOKENS.ink), mid: read(TOKENS.mid), dark };
}

interface Slot {
  canvas: HTMLCanvasElement;
  context: CanvasRenderingContext2D;
  picture: Picture;
  width: number;
  height: number;
  visible: boolean;
  awake: boolean;
  drawn: boolean;
}

/**
 * One WebGL context draws every picture on the page and copies it to a plain
 * canvas, so 6 illustrations cost one context and off-screen ones cost nothing.
 */
class Stage {
  private slots = new Map<Element, Slot>();
  private palette = readPalette();
  private raf = 0;
  private last = 0;
  // Where the threads have opened up: what a drawing that stands still shows.
  private time = 7;
  private still = matchMedia('(prefers-reduced-motion: reduce)');
  private seen = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      const slot = this.slots.get(entry.target);
      if (slot) slot.visible = entry.isIntersecting;
    }
    this.wake();
  });
  private sized = new ResizeObserver((entries) => {
    for (const entry of entries) this.measure(this.slots.get(entry.target));
    this.wake();
  });

  constructor(private renderer: WebGLRenderer) {
    renderer.setScissorTest(true);
    renderer.setClearColor(0x000000, 0);
    new MutationObserver(() => {
      this.palette = readPalette();
      for (const slot of this.slots.values()) this.rouse(slot, true);
    }).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    this.still.addEventListener('change', () => {
      for (const slot of this.slots.values()) this.rouse(slot);
    });
    document.addEventListener('visibilitychange', () => this.wake());
  }

  add<Input>(canvas: HTMLCanvasElement, picture: Picture<Input>): View<Input> {
    const slot: Slot = {
      canvas,
      context: canvas.getContext('2d')!,
      picture: picture as Picture,
      width: 0,
      height: 0,
      visible: false,
      awake: true,
      drawn: false,
    };
    this.slots.set(canvas, slot);
    picture.paint(this.palette);
    this.measure(slot);
    this.seen.observe(canvas);
    this.sized.observe(canvas);

    const move = (event: PointerEvent) => {
      if (event.pointerType === 'touch' || !slot.visible) return;
      const box = canvas.getBoundingClientRect();
      const x = ((event.clientX - box.left) / box.width) * 2 - 1;
      const y = 1 - ((event.clientY - box.top) / box.height) * 2;
      picture.point?.(x, y, Math.abs(x) <= 1 && Math.abs(y) <= 1);
      this.rouse(slot);
    };
    if (picture.point) window.addEventListener('pointermove', move, { passive: true });

    return {
      update: (input) => {
        picture.update?.(input);
        this.rouse(slot);
      },
      dispose: () => {
        window.removeEventListener('pointermove', move);
        this.seen.unobserve(canvas);
        this.sized.unobserve(canvas);
        this.slots.delete(canvas);
        picture.scene.traverse((object) => {
          if (!(object instanceof Mesh)) return;
          (object.geometry as BufferGeometry).dispose();
          for (const material of [object.material].flat()) (material as Material).dispose();
          if (object instanceof InstancedMesh) object.dispose();
        });
      },
    };
  }

  private rouse(slot: Slot, repaint = false) {
    if (repaint) slot.picture.paint(this.palette);
    slot.awake = true;
    this.wake();
  }

  private measure(slot?: Slot) {
    if (!slot) return;
    // Hairlines need the extra pixels, also on a plain screen.
    const ratio = Math.min(Math.max(window.devicePixelRatio || 1, 1.5), 2);
    const width = Math.round(slot.canvas.clientWidth * ratio);
    const height = Math.round(slot.canvas.clientHeight * ratio);
    if (!width || !height || (width === slot.width && height === slot.height)) return;
    slot.canvas.width = slot.width = width;
    slot.canvas.height = slot.height = height;
    slot.picture.camera.aspect = width / height;
    slot.picture.resize(width / height, width, height, ratio);
    slot.picture.camera.updateProjectionMatrix();
    slot.awake = true;
    slot.drawn = false;
    const { width: w, height: h } = this.renderer.domElement;
    if (width > w || height > h) {
      this.renderer.setSize(Math.max(width, w), Math.max(height, h), false);
    }
  }

  private wake() {
    if (!this.raf) this.raf = requestAnimationFrame(this.tick);
  }

  private tick = (now: number) => {
    this.raf = 0;
    if (document.hidden) return;
    const still = this.still.matches;
    // A paused loop must not come back with one huge step.
    const delta = Math.min((now - this.last) / 1000, 0.05);
    this.last = now;
    if (!still) this.time += delta;
    let again = false;
    // Off-screen pictures get a first drawing too, one per frame, so none is ever blank.
    let spare = 1;
    for (const slot of this.slots.values()) {
      if (!slot.width) continue;
      if (!slot.visible) {
        if (slot.drawn) continue;
        again = true;
        if (spare-- <= 0) continue;
        slot.picture.frame({ time: this.time, delta: Infinity });
        this.draw(slot);
        continue;
      }
      if (!slot.awake) continue;
      const moving = slot.picture.frame({ time: this.time, delta: still ? Infinity : delta });
      slot.awake = !still && moving !== false;
      again ||= slot.awake;
      this.draw(slot);
    }
    if (again) this.wake();
  };

  private draw(slot: Slot) {
    const { context, picture, width, height } = slot;
    const { renderer } = this;
    renderer.setViewport(0, 0, width, height);
    renderer.setScissor(0, 0, width, height);
    renderer.clear();
    renderer.render(picture.scene, picture.camera);
    context.clearRect(0, 0, width, height);
    const top = renderer.domElement.height - height;
    context.drawImage(renderer.domElement, 0, top, width, height, 0, 0, width, height);
    slot.drawn = true;
  }
}

let stage: Stage | null | undefined;

/** Null when the browser has no WebGL: the page then keeps its flat fallback. */
export function getStage() {
  if (stage === undefined) {
    try {
      stage = new Stage(new WebGLRenderer({ alpha: true, antialias: true }));
    } catch {
      stage = null;
    }
  }
  return stage;
}

/** Share of the way to the target covered in one frame, whatever the frame rate. */
export const ease = (rate: number, delta: number) => 1 - Math.exp(-rate * delta);
export const mix = (from: number, to: number, amount: number) => from + (to - from) * amount;
export const smooth = (from: number, to: number, value: number) => {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
};
