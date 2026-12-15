import {
  ACESFilmicToneMapping,
  BufferGeometry,
  CanvasTexture,
  CircleGeometry,
  Color,
  Curve,
  DirectionalLight,
  Group,
  BackSide,
  DoubleSide,
  Material,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  Scene,
  SphereGeometry,
  SRGBColorSpace,
  Texture,
  Timer,
  TubeGeometry,
  Vector3,
  WebGLRenderer,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { MODULE_COUNT, moduleCentroid, moduleRange, trefoil } from './hexad-geometry';

export interface HexadOptions {
  /** Phones and low-power devices: fewer segments, lower pixel ratio. */
  lowPower: boolean;
  /** prefers-reduced-motion: no idle rotation, float or pointer response. */
  reducedMotion: boolean;
  /** Called when the GL context is lost (false) or restored (true). */
  onContextChange?: (available: boolean) => void;
  /** Called once after the first frame is on screen. */
  onFirstFrame?: () => void;
}

/** A segment of the trefoil, parameterised 0..1 over [start, end]. */
class KnotSegment extends Curve<Vector3> {
  constructor(
    private readonly start: number,
    private readonly end: number,
  ) {
    super();
  }

  override getPoint(u: number, target = new Vector3()): Vector3 {
    const p = trefoil(this.start + (this.end - this.start) * u);
    return target.set(p.x, p.y, p.z);
  }
}

const TUBE_RADIUS = 0.38;

/**
 * Hexad — six machined modules forming one suspended trefoil knot, one per DevToolkit tool.
 * Owns every GPU resource it creates and releases them all in dispose().
 */
export class HexadScene {
  private readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(26, 1, 0.1, 60);
  private readonly sculpture = new Group();
  private shadow: Mesh | null = null;
  private readonly pivots: Group[] = [];
  private readonly directions: Vector3[] = [];
  private readonly disposables: { dispose(): void }[] = [];
  private readonly timer = new Timer();

  private running = false;
  private firstFrame = false;
  private progress = 0;
  private pointer = { x: 0, y: 0 };
  private tilt = { x: 0, y: 0 };
  private spin = 0;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly options: HexadOptions,
  ) {
    this.renderer = new WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: options.lowPower ? 'low-power' : 'high-performance',
    });
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.outputColorSpace = SRGBColorSpace;
    this.renderer.toneMapping = ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1;
    this.renderer.setPixelRatio(
      Math.min(globalThis.devicePixelRatio || 1, options.lowPower ? 1.25 : 1.5),
    );

    this.timer.connect(document);
    this.buildStudio();
    this.buildSculpture();
    this.buildShadow();
    this.scene.add(this.sculpture);

    canvas.addEventListener('webglcontextlost', this.onContextLost);
    canvas.addEventListener('webglcontextrestored', this.onContextRestored);
  }

  /** Canvas size in CSS pixels. Reframes the camera for tall (mobile) stages. */
  resize(width: number, height: number): void {
    if (width === 0 || height === 0) return;
    this.renderer.setSize(width, height, false);
    const aspect = width / height;
    this.camera.aspect = aspect;
    // The knot (≈ 4 units across, more when exploded) fills ~75 % of the stage:
    // wide stages are height-bound, narrow ones width-bound.
    const distance = Math.max(11.2, 10.4 / Math.max(aspect, 0.45));
    this.camera.position.set(0, 0.2, distance);
    this.camera.lookAt(0, -0.15, 0);
    this.camera.updateProjectionMatrix();
    if (!this.running) this.renderFrame(0);
  }

  /** Scroll progress through the hero, 0..1: drives the exploded view. */
  setProgress(value: number): void {
    this.progress = MathUtils.clamp(value, 0, 1);
    if (!this.running) this.renderFrame(0);
  }

  /** Pointer position normalised to -1..1 over the stage. */
  setPointer(x: number, y: number): void {
    if (this.options.reducedMotion) return;
    this.pointer = { x: MathUtils.clamp(x, -1, 1), y: MathUtils.clamp(y, -1, 1) };
  }

  /** Starts or pauses the animation loop (off-screen, hidden tab, reduced motion). */
  setRunning(run: boolean): void {
    const shouldRun = run && !this.options.reducedMotion;
    if (shouldRun === this.running) return;
    this.running = shouldRun;
    this.timer.reset();
    this.renderer.setAnimationLoop(shouldRun ? (t) => this.tick(t) : null);
    if (!shouldRun) this.renderFrame(0);
  }

  dispose(): void {
    this.renderer.setAnimationLoop(null);
    this.running = false;
    this.canvas.removeEventListener('webglcontextlost', this.onContextLost);
    this.canvas.removeEventListener('webglcontextrestored', this.onContextRestored);
    this.timer.dispose();
    for (const item of this.disposables) item.dispose();
    this.disposables.length = 0;
    this.scene.clear();
    this.renderer.dispose();
  }

  // ── Scene construction ────────────────────────────────────────────────

  private buildStudio(): void {
    // Procedural photo studio baked into a PMREM environment: bright cyclorama, a few
    // softboxes and black flags, so polished metal shows crisp gradients instead of a
    // flat grey room. Nothing is downloaded (CSP: img-src/connect-src 'self').
    const studio = new Scene();
    const parts: { geometry: BufferGeometry; material: Material }[] = [];
    const add = (mesh: Mesh) => {
      parts.push({ geometry: mesh.geometry, material: mesh.material as Material });
      studio.add(mesh);
      return mesh;
    };
    add(
      new Mesh(
        new SphereGeometry(14, 32, 16),
        new MeshBasicMaterial({ color: 0x9a9a98, side: BackSide }),
      ),
    );
    // [width, height, x, y, z, intensity] — intensities > 1 read as light sources; ~0 as flags.
    const panels: [number, number, number, number, number, number][] = [
      [10, 3, 0, 9, 2, 5], // overhead strip
      [2.2, 9, -8, 2, 3, 3.2], // key softbox, left
      [1.2, 8, 8, 1, -3, 4], // rim strip, right-back
      [6, 1, 0, -2, -9, 2.2], // low back bounce
      [3, 5, 4, 4, 9, 1.6], // frontal fill
      [3, 10, -6, 0, -8, 0.02], // black flag, left-back
      [3, 10, 9, 0, 5, 0.02], // black flag, right-front
      [12, 2.5, 0, -7, 4, 0.05], // dark floor sweep
    ];
    for (const [w, h, x, y, z, i] of panels) {
      const panel = add(
        new Mesh(
          new PlaneGeometry(w, h),
          new MeshBasicMaterial({ color: new Color(i, i, i), side: DoubleSide }),
        ),
      );
      panel.position.set(x, y, z);
      panel.lookAt(0, 0, 0);
    }

    const pmrem = new PMREMGenerator(this.renderer);
    const env = pmrem.fromScene(studio, 0.03).texture;
    pmrem.dispose();
    for (const { geometry, material } of parts) {
      geometry.dispose();
      material.dispose();
    }
    this.scene.environment = env;
    this.scene.environmentIntensity = 1;
    this.disposables.push(env);

    // A touch of direct light for specular kicks the environment alone cannot give.
    const key = new DirectionalLight(0xffffff, 1.1);
    key.position.set(-4.5, 6, 5);
    const rim = new DirectionalLight(0xffffff, 0.9);
    rim.position.set(5, 1.5, -6);
    this.scene.add(key, rim);
  }

  private buildSculpture(): void {
    const lowPower = this.options.lowPower;
    const tubular = lowPower ? 72 : 140;
    const radial = lowPower ? 20 : 36;

    // Polished titanium, brushed aluminium (anisotropic) and matte graphite.
    const titanium = new MeshPhysicalMaterial({
      color: new Color('#c9c9c6'),
      metalness: 1,
      roughness: 0.12,
      clearcoat: 0.6,
      clearcoatRoughness: 0.08,
    });
    const aluminium = new MeshPhysicalMaterial({
      color: new Color('#d4d4d4'),
      metalness: 1,
      roughness: 0.34,
      anisotropy: 0.9,
      anisotropyRotation: Math.PI / 2,
    });
    const graphite = new MeshPhysicalMaterial({
      color: new Color('#3a3a3a'),
      metalness: 0.5,
      roughness: 0.5,
      clearcoat: 0.3,
      clearcoatRoughness: 0.45,
    });
    this.disposables.push(titanium, aluminium, graphite);

    // Order follows the tools: JSON, Base64, UUID, Hash, JWT, Regex.
    const finishes = [titanium, aluminium, graphite, titanium, aluminium, graphite];

    for (let i = 0; i < MODULE_COUNT; i++) {
      const [start, end] = moduleRange(i);
      const curve = new KnotSegment(start, end);
      const geometry = this.withCaps(
        new TubeGeometry(curve, tubular, TUBE_RADIUS, radial, false),
        curve,
        radial,
      );
      this.disposables.push(geometry);

      const c = moduleCentroid(i);
      const centroid = new Vector3(c.x, c.y, c.z);
      const mesh = new Mesh(geometry, finishes[i]);
      mesh.position.copy(centroid).multiplyScalar(-1);

      const pivot = new Group();
      pivot.position.copy(centroid);
      pivot.add(mesh);
      this.pivots.push(pivot);
      this.directions.push(centroid.clone().normalize());
      this.sculpture.add(pivot);
    }
    this.sculpture.rotation.set(-0.32, 0.5, 0.08);
  }

  /** Closes both tube ends with flat machined caps so the joints read as solid parts. */
  private withCaps(tube: TubeGeometry, curve: KnotSegment, radial: number): BufferGeometry {
    const caps: BufferGeometry[] = [];
    for (const u of [0, 1]) {
      const cap = new CircleGeometry(TUBE_RADIUS, radial);
      const tangent = curve.getTangent(u).normalize();
      const facing = u === 0 ? tangent.clone().negate() : tangent;
      cap.lookAt(facing);
      const p = curve.getPoint(u);
      cap.translate(p.x, p.y, p.z);
      caps.push(cap);
    }
    const merged = mergeGeometries([tube.toNonIndexed(), ...caps.map((c) => c.toNonIndexed())]);
    tube.dispose();
    caps.forEach((c) => c.dispose());
    return merged ?? tube;
  }

  /** Soft, distant shadow under the floating sculpture: no plinth, nothing to stand on. */
  private buildShadow(): void {
    const texture = this.contactShadowTexture();
    const geometry = new PlaneGeometry(4.6, 4.6);
    const material = new MeshBasicMaterial({
      map: texture,
      transparent: true,
      depthWrite: false,
      color: 0x000000,
      opacity: 0.16,
    });
    const shadow = new Mesh(geometry, material);
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = -2.85;
    shadow.scale.set(1, 0.62, 1);
    this.shadow = shadow;
    this.disposables.push(texture, geometry, material);
    this.scene.add(shadow);
  }

  /** Soft radial contact shadow painted on a local canvas (no image download). */
  private contactShadowTexture(): Texture {
    const size = 128;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
      g.addColorStop(0, 'rgba(255,255,255,0.9)');
      g.addColorStop(0.45, 'rgba(255,255,255,0.35)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, size, size);
    }
    // Used as an alpha-like mask multiplied by a black material.
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    return texture;
  }

  // ── Frame loop ────────────────────────────────────────────────────────

  private tick(time: number): void {
    this.timer.update(time);
    this.renderFrame(Math.min(this.timer.getDelta(), 0.05));
  }

  private renderFrame(dt: number): void {
    const motion = !this.options.reducedMotion;
    const elapsed = this.timer.getElapsed();

    // Critically damped approach to the pointer target.
    const k = 1 - Math.exp(-dt * 3.2);
    this.tilt.x += (this.pointer.y * 0.11 - this.tilt.x) * k;
    this.tilt.y += (this.pointer.x * 0.16 - this.tilt.y) * k;
    if (motion) this.spin += dt * 0.12;

    const p = this.progress;
    const eased = p * p * (3 - 2 * p);
    this.sculpture.rotation.set(
      -0.32 + this.tilt.x + eased * 0.35,
      0.5 + this.spin + this.tilt.y + eased * 0.6,
      0.08 + eased * 0.12,
    );
    const float = motion ? Math.sin(elapsed * 0.7) * 0.09 : 0;
    this.sculpture.position.y = float + eased * 0.35;
    this.sculpture.scale.setScalar(1 - eased * 0.08);
    if (this.shadow) {
      // The shadow tightens and darkens as the piece sinks, and fades as it lifts away.
      const s = 1 - float * 0.6 - eased * 0.25;
      this.shadow.scale.set(s, s * 0.62, 1);
      (this.shadow.material as MeshBasicMaterial).opacity = 0.16 * (1 - float * 1.5) * (1 - eased);
    }

    for (let i = 0; i < this.pivots.length; i++) {
      const pivot = this.pivots[i];
      const dir = this.directions[i];
      const c = pivot.children[0].position;
      pivot.position.set(-c.x, -c.y, -c.z).addScaledVector(dir, eased * 0.55);
      pivot.rotation.z = eased * 0.28 * (i % 2 === 0 ? 1 : -1);
      pivot.rotation.x = eased * 0.12 * (i % 3 === 0 ? -1 : 1);
    }

    this.renderer.render(this.scene, this.camera);
    if (!this.firstFrame) {
      this.firstFrame = true;
      this.options.onFirstFrame?.();
    }
  }

  private readonly onContextLost = (event: Event): void => {
    event.preventDefault();
    this.renderer.setAnimationLoop(null);
    this.options.onContextChange?.(false);
  };

  private readonly onContextRestored = (): void => {
    this.options.onContextChange?.(true);
    const wasRunning = this.running;
    this.running = false;
    this.setRunning(wasRunning);
    if (!wasRunning) this.renderFrame(0);
  };
}
