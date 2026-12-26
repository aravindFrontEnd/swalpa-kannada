import { useEffect, useRef } from "react";
import * as THREE from "three";
import type { DriverStyle } from "../ride";
import type { Face } from "../faces";
import { mouthLevel, type SpokenClip } from "../voiceShape";
import { ease, release } from "./kit";
import { Person, type Mood, type Who } from "./person";
import { buildWorld, type Frame, type RideView } from "./worlds";

export type StageView = RideView & {
  who: Who;
  style: DriverStyle;
  mood: Mood;
  face: Face;
  talking: boolean;
};
type Voice = { current: SpokenClip | undefined };

class Stage {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(30, 1, 0.1, 80);
  private world;
  private person: Person;
  private clock = 0;
  private last = 0;
  private request = 0;
  private slow = 0;
  private ratio = Math.min(devicePixelRatio || 1, 2);
  private visible = true;
  private look = { x: 0, y: 0, toX: 0, toY: 0 };
  private watch: ResizeObserver;
  private sight: IntersectionObserver;
  private calm = matchMedia("(prefers-reduced-motion: reduce)");
  private stopEvents = new AbortController();

  constructor(
    private host: HTMLElement,
    scenario: number,
    private view: StageView,
    private voice: Voice,
    onLost: () => void,
  ) {
    // Throws when WebGL is unavailable. The caller then shows the 2D scene.
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: "low-power",
    });
    const { renderer, scene } = this,
      canvas = renderer.domElement;
    renderer.shadowMap.enabled = true;
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.toneMappingExposure = 1.4;
    canvas.setAttribute("aria-hidden", "true");
    this.world = buildWorld(scenario, () => this.wake());
    const { world } = this;
    scene.background = new THREE.Color(world.sky);
    scene.fog = new THREE.Fog(world.sky, 12, 34);
    scene.add(
      world.root,
      new THREE.HemisphereLight(
        world.fill.sky,
        world.fill.ground,
        world.fill.power,
      ),
    );
    const sun = new THREE.DirectionalLight(world.sun.color, world.sun.power);
    sun.position.set(...world.sun.from);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.normalBias = 0.025;
    sun.shadow.radius = 4;
    Object.assign(sun.shadow.camera, {
      left: -3.6,
      right: 3.6,
      top: 3.6,
      bottom: -3.6,
      far: 18,
    });
    scene.add(sun);
    this.person = this.cast(view.who);
    world.ride?.(view);
    host.append(canvas);

    const { signal } = this.stopEvents;
    canvas.addEventListener(
      "webglcontextlost",
      () => {
        if (!signal.aborted) onLost();
      },
      { signal },
    );
    this.controls(canvas, signal);
    document.addEventListener("visibilitychange", () => this.wake(), { signal });
    this.calm.addEventListener("change", () => this.wake(), { signal });
    this.watch = new ResizeObserver(() => this.resize());
    this.watch.observe(host);
    this.sight = new IntersectionObserver(([entry]) => {
      this.visible = entry.isIntersecting;
      this.wake();
    });
    this.sight.observe(host);
    this.resize();
  }
  private cast(who: Who) {
    const person = new Person(who);
    person.root.position.set(...this.world.spot);
    this.scene.add(person.root);
    return person;
  }
  private controls(canvas: HTMLCanvasElement, signal: AbortSignal) {
    let from: { x: number; y: number; moved: boolean } | undefined;
    const { look } = this;
    canvas.addEventListener(
      "pointerdown",
      (e) => {
        from = { x: e.clientX, y: e.clientY, moved: false };
        canvas.setPointerCapture(e.pointerId);
      },
      { signal },
    );
    canvas.addEventListener(
      "pointermove",
      (e) => {
        if (!from) return;
        const dx = e.clientX - from.x,
          dy = e.clientY - from.y;
        if (!from.moved && Math.hypot(dx, dy) < 5) return;
        from = { x: e.clientX, y: e.clientY, moved: true };
        look.toX = THREE.MathUtils.clamp(look.toX - dx * 0.006, -0.5, 0.5);
        look.toY = THREE.MathUtils.clamp(look.toY + dy * 0.004, -0.06, 0.28);
        this.wake();
      },
      { signal },
    );
    canvas.addEventListener(
      "pointerup",
      () => {
        if (from && !from.moved && !this.calm.matches) this.person.wave();
        from = undefined;
      },
      { signal },
    );
    // The browser cancels the pointer when a swipe scrolls the page.
    canvas.addEventListener("pointercancel", () => (from = undefined), {
      signal,
    });
  }
  set(view: StageView) {
    if (view.who !== this.view.who) {
      release(this.person.root);
      this.person = this.cast(view.who);
    }
    this.view = view;
    this.world.ride?.(view);
    this.wake();
  }
  private resize() {
    const { clientWidth: width, clientHeight: height } = this.host;
    if (!width || !height) return;
    this.renderer.setPixelRatio(this.ratio);
    this.renderer.setSize(width, height);
    this.camera.aspect = width / height;
    // On a phone the name and buttons cover the top, so frame a little lower.
    const low = innerWidth <= 900 && innerHeight > 540 ? 24 : 0;
    this.camera.setViewOffset(width, height, 0, -low, width, height);
    this.wake();
  }
  private aim() {
    const { camera, look, world } = this;
    // Move from a full view in a tall panel to a closer view in a wide strip.
    const mix = THREE.MathUtils.smoothstep(camera.aspect, 1.1, 2);
    const [x, y, height, width] = world.tall.map((value, i) =>
      THREE.MathUtils.lerp(value, world.wide[i], mix),
    ) as Frame;
    const half = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const away = Math.max(height, width / camera.aspect) / 2 / half;
    camera.position.set(
      x + Math.sin(look.x) * away,
      y + Math.sin(look.y + 0.04) * away,
      Math.cos(look.x) * Math.cos(look.y) * away,
    );
    camera.lookAt(x, y, 0);
  }
  wake() {
    if (this.request || !this.visible || document.hidden) return;
    this.last = 0;
    this.request = requestAnimationFrame(this.frame);
  }
  private frame = (now: number) => {
    this.request = 0;
    if (!this.visible || document.hidden) return;
    const calm = this.calm.matches,
      { view, look } = this;
    // Idle scenes run at about 30 frames a second to save battery.
    const busy = view.talking || Math.abs(look.toX - look.x) > 0.002;
    if (!calm && !busy && this.last && now - this.last < 30) {
      this.request = requestAnimationFrame(this.frame);
      return;
    }
    const gap = this.last ? now - this.last : 0;
    this.last = now;
    if (calm) {
      // A still picture, settled into its final pose.
      look.x = look.toX;
      look.y = look.toY;
      const still = { loud: 0, talking: false, mood: view.mood, style: view.style, face: view.face };
      for (let i = 0; i < 2; i++) {
        this.world.update(0.5, 10, this.person);
        this.person.update(0.5, 10, still);
      }
    } else {
      const dt = Math.min(gap / 1000, 0.1);
      this.clock += dt;
      look.x = ease(look.x, look.toX, 10, dt);
      look.y = ease(look.y, look.toY, 10, dt);
      this.world.update(this.clock, dt, this.person);
      this.person.update(this.clock, dt, {
        loud: view.talking ? mouthLevel(this.voice.current) : 0,
        talking: view.talking,
        mood: view.mood,
        style: view.style,
        face: view.face,
      });
      this.adapt(gap);
      this.request = requestAnimationFrame(this.frame);
    }
    this.aim();
    this.renderer.render(this.scene, this.camera);
    this.host.dataset.ready = "true";
  };
  /** Drop resolution, then shadows, on a device that cannot keep up. */
  private adapt(gap: number) {
    this.slow = gap > 50 && gap < 1000 ? this.slow + 1 : Math.max(0, this.slow - 0.5);
    if (this.slow < 25) return;
    this.slow = 0;
    if (this.ratio > 1) {
      this.ratio = Math.max(1, this.ratio * 0.7);
      this.resize();
    } else if (this.renderer.shadowMap.autoUpdate)
      this.renderer.shadowMap.autoUpdate = false;
  }
  end() {
    this.stopEvents.abort();
    cancelAnimationFrame(this.request);
    this.visible = false;
    this.watch.disconnect();
    this.sight.disconnect();
    release(this.person.root);
    release(this.world.root);
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    this.renderer.domElement.remove();
  }
}

export function Stage3D({
  scenario,
  view,
  voice,
  label,
  onFail,
}: {
  scenario: number;
  view: StageView;
  voice: Voice;
  label: string;
  onFail: () => void;
}) {
  const host = useRef<HTMLDivElement>(null),
    stage = useRef<Stage>(undefined),
    latest = useRef(view);
  latest.current = view;
  useEffect(() => {
    try {
      stage.current = new Stage(
        host.current!,
        scenario,
        latest.current,
        voice,
        onFail,
      );
    } catch (error) {
      console.warn("3D scene unavailable, using 2D.", error);
      onFail();
    }
    return () => {
      stage.current?.end();
      stage.current = undefined;
    };
  }, [scenario]);
  const { who, style, mood, face, talking, second, fare, meter, moving } = view;
  useEffect(() => {
    stage.current?.set(latest.current);
  }, [who, style, mood, face, talking, second, fare, meter, moving]);
  return (
    <div
      ref={host}
      className="stage"
      data-talking={talking}
      data-face={face}
      role="img"
      aria-label={label}
    />
  );
}
