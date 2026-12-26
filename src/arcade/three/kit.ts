import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

export type Point = [number, number, number];

export function paint(
  color: THREE.ColorRepresentation,
  options: THREE.MeshStandardMaterialParameters = {},
) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.75, ...options });
}
export function glow(color: THREE.ColorRepresentation, strength = 1) {
  return paint(color, { emissive: color, emissiveIntensity: strength });
}
export function mesh(
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
  at: Point = [0, 0, 0],
  parent?: THREE.Object3D,
) {
  const item = new THREE.Mesh(geometry, material);
  item.position.set(...at);
  item.castShadow = item.receiveShadow = true;
  parent?.add(item);
  return item;
}
export function box(
  size: Point,
  material: THREE.Material,
  at: Point = [0, 0, 0],
  parent?: THREE.Object3D,
  radius = 0.03,
) {
  const limit = Math.min(...size) / 2 - 0.0001;
  return mesh(
    radius
      ? new RoundedBoxGeometry(...size, 3, Math.min(radius, limit))
      : new THREE.BoxGeometry(...size),
    material,
    at,
    parent,
  );
}
export function ball(
  radius: number | Point,
  material: THREE.Material,
  at: Point = [0, 0, 0],
  parent?: THREE.Object3D,
  detail = 20,
) {
  const item = mesh(
    new THREE.SphereGeometry(1, detail, Math.ceil(detail * 0.7)),
    material,
    at,
    parent,
  );
  if (typeof radius === "number") item.scale.setScalar(radius);
  else item.scale.set(...radius);
  return item;
}
/** A round bar between two points. */
export function bar(
  from: Point,
  to: Point,
  radius: number,
  material: THREE.Material,
  parent?: THREE.Object3D,
) {
  const a = new THREE.Vector3(...from),
    b = new THREE.Vector3(...to);
  const way = b.clone().sub(a);
  const item = mesh(
    new THREE.CapsuleGeometry(radius, way.length(), 4, 10),
    material,
    [0, 0, 0],
    parent,
  );
  item.position.copy(a).addScaledVector(way, 0.5);
  item.quaternion.setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    way.normalize(),
  );
  return item;
}
/** A tube through points, for hair strands, straps and wire. */
export function strand(
  points: Point[],
  radius: number,
  material: THREE.Material,
  parent?: THREE.Object3D,
) {
  const curve = new THREE.CatmullRomCurve3(
    points.map((p) => new THREE.Vector3(...p)),
  );
  return mesh(
    new THREE.TubeGeometry(curve, 20, radius, 8),
    material,
    [0, 0, 0],
    parent,
  );
}
/** Extrude a side view drawn in x and y, centred on z. */
export function slab(
  outline: [number, number][],
  depth: number,
  material: THREE.Material,
  parent?: THREE.Object3D,
  bevel = 0.04,
) {
  const shape = new THREE.Shape(
    outline.map((p) => new THREE.Vector2(...p)),
  );
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: depth - bevel * 2,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 3,
  });
  geometry.translate(0, 0, bevel - depth / 2);
  return mesh(geometry, material, [0, 0, 0], parent);
}
export function drawing(
  width: number,
  height: number,
  draw: (pen: CanvasRenderingContext2D) => void,
) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const pen = canvas.getContext("2d")!;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  const redraw = () => {
    pen.clearRect(0, 0, width, height);
    draw(pen);
    texture.needsUpdate = true;
  };
  redraw();
  return { texture, redraw };
}
/** A sign that redraws once the Kannada font has loaded. */
export function sign(
  text: string,
  size: [number, number],
  colours: { ink: string; back: string; lit?: boolean },
  onDraw: () => void,
) {
  const height = 128,
    width = Math.round((height * size[0]) / size[1]);
  let label = text;
  const { texture, redraw } = drawing(width, height, (pen) => {
    pen.fillStyle = colours.back;
    pen.fillRect(0, 0, width, height);
    pen.fillStyle = colours.ink;
    pen.textAlign = "center";
    pen.textBaseline = "middle";
    let px = 74;
    do pen.font = `800 ${px}px "Baloo 2", "Noto Sans Kannada", sans-serif`;
    while (pen.measureText(label).width > width * 0.88 && (px -= 4) > 20);
    pen.fillText(label, width / 2, height * 0.54);
  });
  void Promise.all([
    document.fonts.load('700 40px "Noto Sans Kannada"', "ಕ"),
    document.fonts.load('800 40px "Baloo 2"', "A"),
  ])
    .then(() => {
      redraw();
      onDraw();
    })
    .catch(() => {});
  const item = mesh(
    new THREE.PlaneGeometry(...size),
    colours.lit
      ? new THREE.MeshBasicMaterial({ map: texture })
      : new THREE.MeshStandardMaterial({ map: texture, roughness: 0.8 }),
  );
  item.castShadow = false;
  return {
    item,
    write(next: string) {
      if (next === label) return;
      label = next;
      redraw();
    },
  };
}
/** Free everything a scene put on the graphics card. */
export function release(root: THREE.Object3D) {
  root.traverse((item) => {
    if (item instanceof THREE.InstancedMesh) item.dispose();
    if (item instanceof THREE.Sprite) {
      item.material.map?.dispose();
      item.material.dispose();
    }
    if (item instanceof THREE.Mesh) {
      item.geometry.dispose();
      for (const material of [item.material].flat()) {
        (material as THREE.MeshStandardMaterial).map?.dispose();
        material.dispose();
      }
    }
  });
  root.removeFromParent();
}
/** Repeatable scatter, so scenes look the same on every visit. */
export function scatter(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}
/** Frame-rate independent easing towards a target. */
export const ease = (from: number, to: number, speed: number, dt: number) =>
  from + (to - from) * (1 - Math.exp(-speed * dt));
