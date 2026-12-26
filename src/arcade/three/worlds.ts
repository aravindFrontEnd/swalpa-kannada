import * as THREE from "three";
import {
  ball,
  bar,
  box,
  drawing,
  ease,
  glow,
  mesh,
  paint,
  scatter,
  sign,
  slab,
  strand,
  type Point,
} from "./kit";
import type { Person } from "./person";

/** Centre x, centre y, and the height and width that must stay in frame. */
export type Frame = [x: number, y: number, height: number, width: number];
export type RideView = {
  second: boolean;
  fare: number;
  meter: boolean;
  moving: boolean;
};
export type World = {
  root: THREE.Group;
  sky: string;
  sun: { color: string; power: number; from: Point };
  fill: { sky: string; ground: string; power: number };
  tall: Frame;
  wide: Frame;
  /** Where the character stands. */
  spot: Point;
  update(time: number, dt: number, person: Person): void;
  ride?(view: RideView): void;
};
type Draw = () => void;

function tower(seed: number, wall: string, lit: string) {
  const random = scatter(seed);
  return drawing(128, 256, (pen) => {
    pen.fillStyle = wall;
    pen.fillRect(0, 0, 128, 256);
    for (let y = 10; y < 246; y += 20)
      for (let x = 9; x < 118; x += 19) {
        pen.fillStyle = random() > 0.55 ? lit : "#00000026";
        pen.fillRect(x, y, 11, 12);
      }
  }).texture;
}
/** Two copies side by side, so the skyline can scroll without a gap. */
function skyline(
  width: number,
  walls: string[],
  lit: string,
  heights: [number, number],
  seed: number,
) {
  const root = new THREE.Group();
  const random = scatter(seed);
  const skins = walls.map(
    (wall, i) =>
      new THREE.MeshLambertMaterial({ map: tower(seed + i * 7 + 1, wall, lit) }),
  );
  const cube = new THREE.BoxGeometry(1, 1, 1);
  for (let x = 0; x < width - 0.5; ) {
    const w = Math.min(width - x, 1.1 + random() * 1.1),
      h = heights[0] + random() * (heights[1] - heights[0]);
    const skin = skins[Math.floor(random() * skins.length)];
    const z = -random() * 1.2;
    for (const copy of [0, 1]) {
      const item = mesh(cube, skin, [x + w / 2 + copy * width - width, h / 2, z], root);
      item.scale.set(w * 0.96, h, 1.2);
      item.castShadow = false;
    }
    x += w;
  }
  return root;
}
function tree(parent: THREE.Object3D, at: Point, size: number, leaf: string) {
  const root = new THREE.Group();
  const leaves = paint(leaf, { flatShading: true });
  bar([0, 0, 0], [0.04, 1.1, 0], 0.075, paint("#5b3f3a"), root);
  for (const [x, y, z, r] of [
    [0, 1.7, 0, 0.62],
    [-0.42, 1.4, 0.1, 0.42],
    [0.44, 1.45, 0.05, 0.45],
    [0.05, 1.35, 0.36, 0.38],
  ])
    mesh(new THREE.IcosahedronGeometry(r, 1), leaves, [x, y, z], root);
  root.position.set(...at);
  root.scale.setScalar(size);
  parent.add(root);
  return root;
}

function rickshaw(onDraw: Draw) {
  const root = new THREE.Group(),
    wheels: THREE.Object3D[] = [];
  const green = paint("#12935a", { roughness: 0.4 }),
    yellow = paint("#ffc02e", { roughness: 0.5 }),
    black = paint("#26222f", { roughness: 0.6 }),
    seat = paint("#a5512f", { roughness: 0.6 }),
    chrome = paint("#d6d9de", { metalness: 0.5, roughness: 0.3 });
  box([2.3, 0.1, 1.24], black, [-0.2, 0.36, 0], root);
  // Rear body, open cabin, narrow nose.
  slab([[-1.36, 0.42], [-1.42, 0.98], [-0.62, 0.98], [-0.5, 0.36], [-1.2, 0.3]], 1.36, green, root);
  slab([[0.78, 0.34], [0.7, 0.98], [0.98, 1.0], [1.2, 0.86], [1.28, 0.5], [1.16, 0.34]], 1.02, green, root, 0.07);
  slab([[-1.42, 1.0], [-1.36, 1.72], [-1.16, 1.86], [0.62, 1.94], [0.76, 1.86], [0.7, 1.8], [-0.86, 1.74], [-0.78, 1.0]], 1.38, yellow, root);
  box([0.5, 0.26, 0.02], paint("#cfe9ef"), [-1.08, 1.4, 0.7], root, 0.01);
  for (const z of [-0.56, 0.56]) {
    bar([0.93, 0.98, z * 0.86], [0.7, 1.84, z], 0.028, black, root);
    bar([-0.12, 0.4, z * 1.12], [-0.16, 1.78, z * 1.1], 0.024, black, root);
  }
  const glass = mesh(
    new THREE.PlaneGeometry(0.96, 0.8),
    new THREE.MeshStandardMaterial({
      color: "#d9f3ff",
      transparent: true,
      opacity: 0.24,
      roughness: 0.1,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
    [0.83, 1.4, 0],
    root,
  );
  glass.castShadow = false;
  glass.rotation.set(0, Math.PI / 2, 0);
  glass.rotateX(-0.26);
  // Passenger bench and driver's seat.
  box([0.5, 0.16, 1.12], seat, [-0.62, 0.72, 0], root, 0.06);
  box([0.14, 0.6, 1.12], seat, [-0.9, 1.0, 0], root, 0.06);
  box([0.36, 0.13, 0.62], seat, [0.12, 0.66, 0], root, 0.05);
  bar([0.7, 0.8, 0], [0.56, 1.08, 0], 0.025, black, root);
  bar([0.56, 1.08, -0.28], [0.56, 1.08, 0.28], 0.022, black, root);
  // Lamps, grille, mudguard and wheels.
  for (const z of [-0.36, 0.36]) {
    ball([0.07, 0.11, 0.11], chrome, [1.24, 0.8, z], root);
    ball([0.05, 0.088, 0.088], glow("#fff3c0", 0.9), [1.275, 0.8, z], root);
    ball([0.04, 0.055, 0.05], glow("#ff8f2b", 0.5), [1.13, 0.98, z * 1.25], root, 12);
    const mirror = ball([0.03, 0.09, 0.07], black, [0.86, 1.3, z * 2.05], root, 14);
    bar([0.86, 1.18, z * 1.4], [mirror.position.x, 1.27, z * 2], 0.012, black, root);
  }
  for (let i = 0; i < 4; i++)
    box([0.02, 0.018, 0.3], black, [1.29 - i * 0.003, 0.68 - i * 0.045, 0], root, 0.006);
  const guard = mesh(
    new THREE.CylinderGeometry(0.33, 0.33, 0.24, 24, 1, true, -0.4, Math.PI * 0.95),
    paint("#12935a", { roughness: 0.4, side: THREE.DoubleSide }),
    [1.13, 0.28, 0],
    root,
  );
  guard.rotation.x = Math.PI / 2;
  guard.rotation.y = Math.PI * 0.62;
  for (const [x, z] of [[1.13, 0], [-0.88, 0.6], [-0.88, -0.6]]) {
    const wheel = new THREE.Group();
    const tyre = mesh(new THREE.TorusGeometry(0.19, 0.075, 12, 28), black, [0, 0, 0], wheel);
    tyre.scale.z = 1.1;
    const hub = mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.1, 20), chrome, [0, 0, 0], wheel);
    hub.rotation.x = Math.PI / 2;
    for (let i = 0; i < 4; i++)
      ball(0.017, black, [Math.cos(i * 1.57) * 0.08, Math.sin(i * 1.57) * 0.08, 0.05], wheel, 6);
    wheel.position.set(x, 0.265, z);
    root.add(wheel);
    wheels.push(wheel);
  }
  // Roof rack with luggage.
  for (const z of [-0.45, 0.45]) bar([-1.0, 2.06, z], [0.3, 2.1, z], 0.02, black, root);
  for (const x of [-1.0, -0.35, 0.3]) {
    bar([x, 2.08, -0.45], [x, 2.08, 0.45], 0.018, black, root);
    for (const z of [-0.45, 0.45]) bar([x, 1.88, z], [x, 2.08, z], 0.016, black, root);
  }
  box([0.62, 0.24, 0.6], paint("#b8442f"), [-0.62, 2.22, 0.02], root, 0.05);
  const roll = bar([-0.02, 2.24, -0.24], [-0.02, 2.24, 0.24], 0.14, paint("#2d6ca8"), root);
  roll.castShadow = true;
  const plate = sign("ಆಟೋ", [0.42, 0.17], { ink: "#1b1a22", back: "#ffd44a" }, onDraw);
  plate.item.position.set(0.79, 1.93, 0);
  plate.item.rotation.y = Math.PI / 2;
  root.add(plate.item);
  const meter = new THREE.Group();
  box([0.1, 0.2, 0.3], black, [0, 0, 0], meter, 0.02);
  const digits = sign("ON", [0.26, 0.14], { ink: "#7fffbf", back: "#0e1a18", lit: true }, onDraw);
  digits.item.position.set(0, 0.01, 0.056);
  meter.add(digits.item);
  // The display faces the street side of the cabin.
  (meter.children[0] as THREE.Mesh).rotation.y = Math.PI / 2;
  meter.position.set(0.74, 1.08, 0.5);
  root.add(meter);
  return { root, wheels, green, meter, digits };
}

function street(onDraw: Draw): World {
  const root = new THREE.Group();
  const span = 26;
  const sky = drawing(8, 256, (pen) => {
    const fade = pen.createLinearGradient(0, 0, 0, 256);
    for (const [at, colour] of [[0, "#6a63c4"], [0.45, "#f4918c"], [0.7, "#ffc98a"], [1, "#ffe0a8"]] as const)
      fade.addColorStop(at, colour);
    pen.fillStyle = fade;
    pen.fillRect(0, 0, 8, 256);
  });
  const dome = mesh(
    new THREE.PlaneGeometry(70, 24),
    new THREE.MeshBasicMaterial({ map: sky.texture, fog: false }),
    [0, 8.5, -21],
    root,
  );
  dome.castShadow = dome.receiveShadow = false;
  for (const [r, colour, z] of [[2.3, "#ffd79a", -20.5], [1.7, "#fff4c4", -20.4]] as const)
    mesh(new THREE.CircleGeometry(r, 40), new THREE.MeshBasicMaterial({ color: colour, fog: false }), [4.6, 5.2, z], root).castShadow = false;

  const far = skyline(span, ["#8f7fb5", "#7c6ca6", "#a78fbc"], "#ffd9a0", [3, 6.5], 5);
  far.position.z = -14;
  const near = skyline(span, ["#6b5a97", "#59508a", "#7a5f92"], "#ffcf86", [2, 4], 21);
  near.position.z = -9.5;
  root.add(far, near);

  // Metro viaduct.
  const track = new THREE.Group();
  const concrete = paint("#8b7ca4");
  box([span * 2, 0.36, 1.2], concrete, [0, 3.0, 0], track, 0);
  box([span * 2, 0.22, 0.08], paint("#a596b8"), [0, 3.28, 0.56], track, 0);
  const piers = new THREE.Group();
  for (let i = -6; i < 7; i++) {
    bar([(i * span) / 6, 0, 0], [(i * span) / 6, 2.7, 0], 0.27, concrete, piers);
    box([0.9, 0.24, 1.1], concrete, [(i * span) / 6, 2.72, 0], piers, 0.08);
  }
  const train = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    box([2.7, 0.78, 0.8], paint("#f4efe6", { roughness: 0.35 }), [i * 2.8, 3.62, 0], train, 0.12);
    box([2.72, 0.12, 0.82], paint("#8b3aa0"), [i * 2.8, 3.38, 0], train, 0.02);
    box([2.3, 0.28, 0.82], glow("#ffe7a8", 0.45), [i * 2.8, 3.72, 0], train, 0.03);
  }
  track.add(piers, train);
  track.position.z = -6.6;
  root.add(track);

  // Tech park, trees and lamps share one loop beside the road.
  const roadside = new THREE.Group();
  for (const shift of [-span, 0]) {
    const block = new THREE.Group();
    const glassWall = new THREE.MeshStandardMaterial({
      map: tower(77, "#4b4687", "#c7b6f2"),
      roughness: 0.35,
    });
    box([4.6, 5, 2], glassWall, [-4.6, 2.5, -4], block, 0);
    box([1.5, 1.3, 0.3], paint("#cdbbe0"), [-4.3, 0.75, -2.95], block, 0.05);
    box([1.2, 1.1, 0.3], paint("#38335f"), [-4.3, 0.65, -2.9], block, 0.03);
    const name = sign("TECH PARK", [2.5, 0.46], { ink: "#ffe4a6", back: "#2a2953", lit: true }, onDraw);
    name.item.position.set(-4.3, 1.75, -2.93);
    block.add(name.item);
    tree(block, [1.7, 0.1, -2.7], 1, "#2f7a66");
    tree(block, [4.6, 0.1, -3.4], 1.25, "#28665f");
    tree(block, [9.2, 0.1, -2.9], 1.1, "#347f62");
    tree(block, [15.5, 0.1, -3.2], 1.2, "#2a6c60");
    for (const x of [3.1, 12.4]) {
      const post = paint("#353258");
      bar([x, 0, -2], [x, 3, -2], 0.045, post, block);
      strand([[x, 3, -2], [x - 0.12, 3.22, -1.9], [x - 0.5, 3.22, -1.7]], 0.035, post, block);
      ball([0.17, 0.07, 0.12], glow("#ffefb0", 1.6), [x - 0.56, 3.17, -1.68], block);
    }
    block.position.x = shift + 0;
    roadside.add(block);
  }
  root.add(roadside);
  box([span * 2, 0.12, 2.2], paint("#c98d86"), [0, 0.02, -2.9], root, 0);
  const kerbs = new THREE.Group();
  for (let i = 0; i < 40; i++)
    box([0.62, 0.17, 0.16], paint(i % 2 ? "#ffd76a" : "#3a3450"), [-13 + i * 0.65, 0.05, -1.75], kerbs, 0.02);
  const road = mesh(new THREE.PlaneGeometry(60, 12), paint("#565070", { roughness: 0.95 }), [0, 0, 4], root);
  road.rotation.x = -Math.PI / 2;
  const dashes = new THREE.Group();
  for (let i = 0; i < 14; i++)
    box([1, 0.01, 0.1], paint("#ffeec4"), [-13 + i * 2, 0.006, 1.7], dashes, 0);
  root.add(kerbs, dashes);

  const auto = rickshaw(onDraw);
  root.add(auto.root);
  auto.meter.visible = false;
  let view: RideView | undefined,
    going = 0,
    arrive = 0,
    distance = 0;
  const parked = new THREE.Vector3(-1.02, 0, -0.62),
    cruising = new THREE.Vector3(-0.42, 0, 0.1);
  const seat = new THREE.Vector3(),
    stand = new THREE.Vector3(0.42, 0, 0.55);
  return {
    root,
    sky: "#f7b08c",
    sun: { color: "#ffd2a0", power: 2.5, from: [3.5, 6, 5] },
    fill: { sky: "#cfc4ff", ground: "#a8727c", power: 1.7 },
    tall: [0.24, 1.1, 2.65, 1.75],
    wide: [0.42, 1.24, 1.8, 3],
    spot: [0.42, 0, 0.55],
    ride(next) {
      if (view && view.second !== next.second) arrive = 7;
      view = next;
      auto.green.color.set(next.second ? "#168684" : "#12935a");
      auto.meter.visible = next.meter;
      auto.digits.write(next.fare ? "₹" + next.fare : "ON");
    },
    update(time, dt, person) {
      const moving = !!view?.moving;
      going = ease(going, moving ? 1 : 0, 2.6, dt);
      if (Math.abs(going - Number(moving)) < 0.001) going = Number(moving);
      arrive = ease(arrive, 0, 3.6, dt);
      const speed = Math.max(0, going - 0.6) * 9;
      distance += speed * dt;
      const loop = (rate: number) => (distance * rate) % span;
      far.position.x = span / 2 - loop(0.12);
      near.position.x = span / 2 - loop(0.3);
      piers.position.x = -((distance * 0.6) % (span / 6));
      roadside.position.x = span - loop(1) - (loop(1) < span / 2 ? span : 0);
      kerbs.position.x = -(distance % 1.3);
      dashes.position.x = -(distance % 2);
      train.position.x = ((time * 2.1 + 9) % 34) - 20;

      auto.root.position.lerpVectors(parked, cruising, going);
      auto.root.position.x -= arrive;
      auto.root.rotation.y = -0.5 + going * 0.02;
      auto.root.position.y = going * Math.abs(Math.sin(time * 9)) * 0.014;
      auto.root.rotation.x = going * Math.sin(time * 6.3) * 0.008;
      auto.root.scale.setScalar(1.1);
      const roll = distance / 0.265 + (arrive ? -arrive / 0.265 : 0);
      for (const wheel of auto.wheels) wheel.rotation.z = -roll;

      // Hop into the driver's seat, then ride along.
      auto.root.updateMatrixWorld();
      seat.set(0.14, 0.1, 0.12).applyMatrix4(auto.root.matrixWorld);
      const hop = THREE.MathUtils.smoothstep(going, 0.05, 0.7);
      person.root.position.lerpVectors(stand, seat, hop);
      person.root.position.y += Math.sin(hop * Math.PI) * 0.3;
      person.root.position.x -= arrive;
      person.root.rotation.y = -0.1 + hop * 0.5;
      person.root.scale.setScalar(1 - hop * 0.16);
      person.sitting = hop > 0.35;
    },
  };
}

function office(onDraw: Draw): World {
  const root = new THREE.Group();
  const wood = paint("#c98956"),
    dark = paint("#2b2a4a", { roughness: 0.5 }),
    white = paint("#fdf4df");
  box([9, 0.1, 6], paint("#a99bd6"), [0, -0.05, 0], root, 0);
  // Window wall with the city outside.
  box([9, 0.75, 0.12], paint("#d8d0f5"), [0, 0.37, -1.9], root, 0);
  box([9, 0.8, 0.12], paint("#d8d0f5"), [0, 3.2, -1.9], root, 0);
  for (const x of [-3.2, -1.25, 1.25, 3.2]) box([0.1, 2.1, 0.12], white, [x, 1.8, -1.9], root, 0.02);
  box([9, 0.09, 0.26], white, [0, 0.79, -1.82], root, 0.02);
  const outside = mesh(new THREE.PlaneGeometry(30, 14), new THREE.MeshBasicMaterial({ color: "#9bdcf5" }), [0, 3, -14], root);
  outside.castShadow = false;
  const city = skyline(20, ["#a9a2cf", "#9a8fc4", "#c3b4da"], "#fff0c2", [1.6, 4.2], 9);
  city.position.set(10, -1.2, -10);
  root.add(city);
  const clouds = new THREE.Group();
  for (const [x, y, s] of [[-3, 4, 1], [1.5, 4.6, 0.8], [5, 3.9, 1.1]])
    for (const [dx, r] of [[-0.5, 0.35], [0, 0.5], [0.55, 0.38]])
      ball([r * s * 1.3, r * s * 0.8, 0.2], new THREE.MeshBasicMaterial({ color: "#fff" }), [x + dx * s, y, -13], clouds, 12).castShadow = false;
  root.add(clouds);

  const desk = new THREE.Group();
  box([3.4, 0.09, 1.0], wood, [0, 0.78, 0], desk, 0.03);
  box([3.2, 0.74, 0.06], paint("#e9dffa"), [0, 0.38, 0.38], desk, 0.02);
  // Laptop, seen from behind.
  box([0.62, 0.025, 0.4], paint("#cfd3e6", { metalness: 0.3, roughness: 0.4 }), [0.12, 0.84, 0.02], desk, 0.01);
  const lid = new THREE.Group();
  box([0.62, 0.4, 0.022], paint("#6b6f94", { metalness: 0.3, roughness: 0.4 }), [0, 0.2, 0], lid, 0.012);
  ball([0.04, 0.04, 0.006], glow("#ffca48", 0.5), [0, 0.2, 0.012], lid, 14);
  lid.position.set(0.12, 0.85, 0.22);
  lid.rotation.x = 0.28;
  desk.add(lid);
  // Side monitor with code.
  const random = scatter(31);
  const code = drawing(256, 160, (pen) => {
    pen.fillStyle = "#1e2142";
    pen.fillRect(0, 0, 256, 160);
    for (let y = 14; y < 150; y += 14) {
      let x = 14 + Math.floor(random() * 3) * 16;
      while (x < 200 && random() > 0.18) {
        const w = 14 + random() * 40;
        pen.fillStyle = ["#79d4c0", "#fda786", "#b9a6ff", "#ffe08a"][Math.floor(random() * 4)];
        pen.fillRect(x, y, w, 6);
        x += w + 7;
      }
    }
  });
  const monitor = new THREE.Group();
  box([0.98, 0.64, 0.045], dark, [0, 0.52, 0], monitor, 0.02);
  const screen = mesh(new THREE.PlaneGeometry(0.91, 0.57), new THREE.MeshBasicMaterial({ map: code.texture }), [0, 0.52, 0.026], monitor);
  screen.castShadow = false;
  bar([0, 0.03, -0.03], [0, 0.26, -0.03], 0.03, dark, monitor);
  box([0.34, 0.025, 0.22], dark, [0, 0.012, 0], monitor, 0.01);
  monitor.position.set(-1.05, 0.825, -0.12);
  monitor.rotation.y = 0.42;
  desk.add(monitor);
  // Filter coffee in a steel tumbler.
  const steel = paint("#dfe3ea", { metalness: 0.65, roughness: 0.28 });
  mesh(new THREE.CylinderGeometry(0.125, 0.1, 0.05, 24), steel, [0.72, 0.855, 0.2], desk);
  mesh(new THREE.CylinderGeometry(0.07, 0.055, 0.15, 24), steel, [0.72, 0.93, 0.2], desk);
  mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.01, 24), paint("#8a5230"), [0.72, 1.003, 0.2], desk);
  const steam = [0, 1, 2].map((i) =>
    ball(0.02, new THREE.MeshBasicMaterial({ color: "#fff", transparent: true, opacity: 0.4 }), [0.72, 1.05 + i * 0.07, 0.2], desk, 8),
  );
  steam.forEach((puff) => (puff.castShadow = false));
  // Plant.
  mesh(new THREE.CylinderGeometry(0.15, 0.11, 0.22, 20), paint("#ea7957"), [1.28, 0.93, -0.12], desk);
  for (let i = 0; i < 9; i++) {
    const leaf = ball([0.05, 0.22, 0.018], paint(i % 2 ? "#2d8f74" : "#3aa680"), [1.28, 1.2, -0.12], desk, 10);
    leaf.rotation.set(Math.cos(i * 0.7) * 0.55, i * 0.7, Math.sin(i * 0.7) * 0.55);
    leaf.translateY(0.06);
  }
  desk.position.z = 0.62;
  root.add(desk);
  // Shelf, notes and pendant lamps.
  for (const x of [-0.75, 1.55]) {
    bar([x, 2.62, -0.7], [x, 3.6, -0.7], 0.01, dark, root);
    mesh(new THREE.ConeGeometry(0.2, 0.18, 24, 1, true), paint("#fda786", { side: THREE.DoubleSide }), [x, 2.58, -0.7], root);
    ball(0.06, glow("#fff1bd", 1.5), [x, 2.51, -0.7], root, 12);
  }
  void onDraw;
  return {
    root,
    sky: "#cfc6f5",
    sun: { color: "#fff0d8", power: 2.4, from: [-3, 5.5, 5] },
    fill: { sky: "#f4efff", ground: "#8d7fc0", power: 1.9 },
    tall: [0, 1.31, 2.2, 1.5],
    wide: [0.1, 1.34, 1.7, 2.7],
    spot: [0, 0.06, 0],
    update(time) {
      clouds.position.x = ((time * 0.06 + 6) % 12) - 6;
      steam.forEach((puff, i) => {
        const age = (time * 0.35 + i / 3) % 1;
        puff.position.set(0.72 + Math.sin(age * 6 + i) * 0.02, 1.03 + age * 0.26, 0.2);
        puff.scale.setScalar(0.014 + age * 0.024);
        (puff.material as THREE.MeshBasicMaterial).opacity = 0.42 * (1 - age);
      });
    },
  };
}

function market(onDraw: Draw): World {
  const root = new THREE.Group();
  const wood = paint("#9a5a35"),
    pale = paint("#d9985a");
  box([12, 0.1, 9], paint("#d9a878"), [0, -0.05, 0], root, 0);
  // Neighbouring shops behind.
  const back = mesh(new THREE.PlaneGeometry(26, 12), new THREE.MeshBasicMaterial({ color: "#ffe3b0" }), [0, 3, -8], root);
  back.castShadow = false;
  const shops = ["#e98f6b", "#6fb7a4", "#e9b44c", "#8f86cf", "#d97b8a"];
  shops.forEach((colour, i) => {
    const x = (i - 2) * 2.3;
    box([2.2, 3 + ((i * 7) % 3) * 0.4, 1], paint(colour), [x, 1.5, -5], root, 0.03);
    box([1.5, 1.5, 0.1], paint("#5d3a3a"), [x, 0.85, -4.5], root, 0.02);
    const shade = box([1.9, 0.06, 0.8], paint(i % 2 ? "#fff4d8" : "#f6c453"), [x, 1.8, -4.2], root, 0.02);
    shade.rotation.x = 0.4;
  });
  // Stall frame and striped awning.
  for (const x of [-1.6, 1.6]) {
    bar([x, 0, -0.75], [x, 2.7, -0.75], 0.05, wood, root);
    bar([x, 0, 1.0], [x, 2.35, 1.0], 0.05, wood, root);
  }
  const awning = new THREE.Group();
  const red = paint("#db5352", { side: THREE.DoubleSide }),
    cream = paint("#fff6d8", { side: THREE.DoubleSide });
  for (let i = 0; i < 9; i++) {
    const cloth = i % 2 ? cream : red;
    box([0.4, 0.04, 2.1], cloth, [(i - 4) * 0.4, 0, 0], awning, 0);
    const scallop = mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.03, 18, 1, false, -Math.PI / 2, Math.PI), cloth, [(i - 4) * 0.4, 0, 1.05], awning);
    scallop.rotation.set(Math.PI / 2, 0, 0);
  }
  awning.position.set(0, 2.52, 0.14);
  awning.rotation.x = 0.2;
  root.add(awning);
  // Counter with tilted crates, named in Kannada.
  box([3.3, 0.72, 0.7], wood, [0, 0.36, 0.72], root, 0.03);
  for (let i = 0; i < 9; i++) box([0.02, 0.6, 0.01], paint("#7d4527"), [(i - 4) * 0.36, 0.36, 1.075], root, 0);
  const random = scatter(7);
  const goods: [string, string, Point, string][] = [
    ["ಟೊಮೇಟೊ", "#e2412f", [0.078, 0.068, 0.078], "#2f7d3c"],
    ["ಕ್ಯಾರೆಟ್", "#f47a22", [0.042, 0.042, 0.13], "#4d9b45"],
    ["ಈರುಳ್ಳಿ", "#a8436f", [0.075, 0.066, 0.075], "#d9a27a"],
    ["ಬದನೆಕಾಯಿ", "#5f2f7e", [0.06, 0.06, 0.1], "#3f8747"],
  ];
  goods.forEach(([name, colour, size, stalk], i) => {
    const crate = new THREE.Group();
    box([0.76, 0.04, 0.56], pale, [0, 0, 0], crate, 0.01);
    for (const z of [-0.28, 0.28]) box([0.78, 0.17, 0.03], pale, [0, 0.07, z], crate, 0.01);
    for (const x of [-0.38, 0.38]) box([0.03, 0.17, 0.58], pale, [x, 0.07, 0], crate, 0.01);
    const skin = paint(colour, { roughness: 0.35 }),
      top = paint(stalk);
    const count = 38;
    const pile = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 10), skin, count),
      stalks = new THREE.InstancedMesh(new THREE.ConeGeometry(1, 1, 6), top, count);
    const place = new THREE.Object3D();
    for (let n = 0; n < count; n++) {
      const layer = n < 20 ? 0 : n < 32 ? 1 : 2;
      const spread = 1 - layer * 0.26;
      place.position.set((random() - 0.5) * 0.6 * spread, 0.09 + layer * 0.066, (random() - 0.5) * (size[2] > 0.09 ? 0.26 : 0.4) * spread);
      place.rotation.set((random() - 0.5) * 0.7, (random() - 0.5) * 1.3, (random() - 0.5) * 0.7);
      place.scale.set(...size);
      place.updateMatrix();
      pile.setMatrixAt(n, place.matrix);
      const long = size[2] > 0.09;
      if (long) {
        place.translateZ(-size[2]);
        place.rotateX(-Math.PI / 2);
      } else place.translateY(size[1]);
      place.scale.set(0.028, long ? 0.06 : 0.03, 0.028);
      place.updateMatrix();
      stalks.setMatrixAt(n, place.matrix);
    }
    pile.castShadow = pile.receiveShadow = true;
    crate.add(pile, stalks);
    const tag = sign(name, [0.62, 0.17], { ink: "#5a2430", back: "#fff6d8" }, onDraw);
    tag.item.position.set(0, 0.075, 0.302);
    crate.add(tag.item);
    crate.position.set((i - 1.5) * 0.82, 0.86, 0.8);
    crate.rotation.x = 0.34;
    root.add(crate);
  });
  // Bananas on hooks and a string of bulbs.
  const bunches: THREE.Group[] = [];
  for (const x of [-1.22, 1.22]) {
    const bunch = new THREE.Group();
    bar([0, 0, 0], [0, -0.55, 0], 0.012, paint("#6b4a2f"), bunch);
    const banana = paint("#ffd23f", { roughness: 0.5 });
    for (let row = 0; row < 3; row++)
      for (let i = 0; i < 6; i++) {
        const turn = (i / 6) * Math.PI * 2 + row * 0.5,
          r = 0.12 - row * 0.012;
        const y = -0.24 - row * 0.13;
        strand(
          [
            [Math.cos(turn) * 0.02, y, Math.sin(turn) * 0.02],
            [Math.cos(turn) * r, y - 0.05, Math.sin(turn) * r],
            [Math.cos(turn) * r * 1.25, y + 0.07, Math.sin(turn) * r * 1.25],
          ],
          0.026,
          banana,
          bunch,
        );
      }
    bunch.position.set(x, 2.35, 0.55);
    root.add(bunch);
    bunches.push(bunch);
  }
  for (let i = 0; i < 7; i++)
    ball(0.045, glow("#ffe9a6", 1.4), [(i - 3) * 0.46, 2.24 - Math.cos((i - 3) * 0.5) * 0.07, 0.92], root, 12);
  return {
    root,
    sky: "#ffe1ac",
    sun: { color: "#ffedc6", power: 2.6, from: [2.6, 5, 6] },
    fill: { sky: "#fff4dc", ground: "#c48a62", power: 2 },
    tall: [0, 1.31, 2.25, 1.55],
    wide: [0.1, 1.36, 1.7, 3],
    spot: [0, 0.08, -0.02],
    update(time) {
      bunches.forEach((bunch, i) => (bunch.rotation.z = Math.sin(time * 1.1 + i * 2) * 0.05));
    },
  };
}

function bus(onDraw: Draw): World {
  const root = new THREE.Group(),
    cabin = new THREE.Group();
  root.add(cabin);
  const blue = paint("#3f82bf"),
    cream = paint("#f3ead7"),
    pole = paint("#ffbd44", { roughness: 0.35 });
  box([9, 0.1, 5], paint("#59607a"), [0, -0.05, 0], cabin, 0);
  box([9, 0.95, 0.12], blue, [0, 0.45, -1.5], cabin, 0);
  box([9, 0.9, 0.12], cream, [0, 2.75, -1.5], cabin, 0);
  box([9, 0.08, 3.4], cream, [0, 3.0, 0], cabin, 0);
  for (let i = -3; i <= 3; i++) {
    box([0.13, 1.5, 0.14], cream, [i * 1.45, 1.6, -1.5], cabin, 0.03);
    bar([i * 1.45 + 0.1, 1.62, -1.46], [(i + 1) * 1.45 - 0.1, 1.62, -1.46], 0.016, paint("#c7ccd6"), cabin);
  }
  // Destination display.
  box([1.72, 0.36, 0.08], paint("#1c1b28"), [0, 2.42, -1.36], cabin, 0.03);
  const board = sign("ಮೆಜೆಸ್ಟಿಕ್ · MAJESTIC", [1.6, 0.27], { ink: "#ffb52e", back: "#15131d", lit: true }, onDraw);
  board.item.position.set(0, 2.42, -1.315);
  cabin.add(board.item);
  // Seats along the windows and poles.
  const cover = paint("#2c5fa3"),
    trim = paint("#ffbd44");
  for (const x of [-2.5, -1.45, 1.45, 2.5]) {
    box([0.78, 0.13, 0.55], cover, [x, 0.55, -1.0], cabin, 0.05);
    box([0.78, 0.68, 0.13], cover, [x, 0.92, -1.3], cabin, 0.05);
    box([0.6, 0.12, 0.14], trim, [x, 1.2, -1.29], cabin, 0.04);
    box([0.1, 0.5, 0.4], paint("#3b3f55"), [x, 0.25, -1.0], cabin, 0.02);
  }
  for (const x of [-1.05, 1.05]) bar([x, 0, -0.35], [x, 3, -0.35], 0.028, pole, cabin);
  bar([-4, 2.42, 0.1], [4, 2.42, 0.1], 0.028, pole, cabin);
  const straps: THREE.Group[] = [];
  for (const x of [-1.5, -0.86, 0.86, 1.5]) {
    const strap = new THREE.Group();
    bar([0, 0, 0], [0, -0.22, 0], 0.015, paint("#312d42"), strap);
    const ring = mesh(new THREE.TorusGeometry(0.075, 0.016, 8, 22), cream, [0, -0.31, 0], strap);
    ring.rotation.y = 0.5;
    strap.position.set(x, 2.42, 0.1);
    cabin.add(strap);
    straps.push(strap);
  }
  // The city slides past the windows.
  const span = 24;
  const air = mesh(new THREE.PlaneGeometry(40, 18), new THREE.MeshBasicMaterial({ color: "#aee3f7" }), [0, 4, -16], root);
  air.castShadow = false;
  const far = skyline(span, ["#b4a9d6", "#9f98c9", "#c9b7d6"], "#fff2c9", [3, 6], 15);
  far.position.set(0, -0.5, -13);
  const near = skyline(span, ["#e9a27a", "#7cc0ae", "#e8c06a", "#d98c95"], "#fff2c9", [1.6, 3], 41);
  near.position.set(0, -0.6, -8);
  const trees = new THREE.Group();
  for (let i = 0; i < 8; i++) tree(trees, [(i - 4) * 6 + (i % 2), -0.4, 0], 1 + (i % 3) * 0.15, i % 2 ? "#3a9470" : "#2f8067");
  // Same tree again one loop later, so nothing pops.
  trees.position.z = -5;
  root.add(far, near, trees);
  let distance = 0;
  return {
    root,
    sky: "#bfe6f5",
    sun: { color: "#fff3d6", power: 2.3, from: [2.8, 2.7, 6] },
    fill: { sky: "#f2fbff", ground: "#8a94b4", power: 2.1 },
    tall: [0, 1.29, 2.35, 1.6],
    wide: [0.1, 1.32, 1.7, 2.9],
    spot: [0, 0, 0.3],
    update(time, dt, person) {
      distance += dt * 2.6;
      far.position.x = span / 2 - ((distance * 0.2) % span);
      near.position.x = span / 2 - ((distance * 0.6) % span);
      trees.position.x = -(distance % 12);
      const sway = Math.sin(time * 1.4) * 0.5 + Math.sin(time * 2.3) * 0.3;
      cabin.position.y = Math.sin(time * 7) * 0.004;
      cabin.rotation.z = sway * 0.007;
      person.root.rotation.z = sway * -0.018;
      straps.forEach((strap, i) => {
        strap.rotation.z = sway * 0.2 + Math.sin(time * 2 + i) * 0.03;
      });
    },
  };
}

/** Walls and floor of a plain room, with a window on the left. */
function room(wall: string, floor: string, skirting: string) {
  const root = new THREE.Group(),
    white = paint("#fffaf0");
  box([10, 0.1, 6], paint(floor), [0, -0.05, 0], root, 0);
  box([10, 4.4, 0.12], paint(wall), [0, 2.15, -1.9], root, 0);
  box([10, 0.85, 0.06], paint(skirting), [0, 0.42, -1.82], root, 0);
  box([10, 0.05, 0.09], white, [0, 0.86, -1.81], root, 0.01);
  const sky = drawing(128, 160, (pen) => {
    const air = pen.createLinearGradient(0, 0, 0, 160);
    air.addColorStop(0, "#8fd3f4");
    air.addColorStop(1, "#dff5ff");
    pen.fillStyle = air;
    pen.fillRect(0, 0, 128, 160);
    pen.fillStyle = "#ffffff";
    for (const [x, y, r] of [[34, 42, 13], [50, 36, 17], [68, 43, 13]]) {
      pen.beginPath();
      pen.arc(x, y, r, 0, 7);
      pen.fill();
    }
    pen.fillStyle = "#4fae78";
    for (const [x, y, r] of [[14, 150, 30], [58, 158, 32], [106, 148, 34]]) {
      pen.beginPath();
      pen.arc(x, y, r, 0, 7);
      pen.fill();
    }
  });
  const view = mesh(new THREE.PlaneGeometry(0.95, 1.2), new THREE.MeshBasicMaterial({ map: sky.texture }), [-2.15, 1.85, -1.83], root);
  view.castShadow = false;
  for (const x of [-2.66, -2.15, -1.64]) box([0.07, 1.34, 0.08], white, [x, 1.85, -1.8], root, 0.015);
  for (const y of [1.2, 1.85, 2.5]) box([1.09, 0.07, 0.08], white, [-2.15, y, -1.8], root, 0.015);
  return root;
}
function plant(parent: THREE.Object3D, at: Point, pot: string) {
  const root = new THREE.Group();
  mesh(new THREE.CylinderGeometry(0.15, 0.11, 0.22, 20), paint(pot), [0, 0.11, 0], root);
  for (let i = 0; i < 9; i++) {
    const leaf = ball([0.05, 0.22, 0.018], paint(i % 2 ? "#2d8f74" : "#3aa680"), [0, 0.38, 0], root, 10);
    leaf.rotation.set(Math.cos(i * 0.7) * 0.55, i * 0.7, Math.sin(i * 0.7) * 0.55);
    leaf.translateY(0.06);
  }
  root.position.set(...at);
  parent.add(root);
}
/** Round wall clock. Returns its hands. */
function wallClock(parent: THREE.Object3D, at: Point) {
  const face = mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.05, 32), paint("#fffdf6"), at, parent);
  face.rotation.x = Math.PI / 2;
  mesh(new THREE.TorusGeometry(0.2, 0.022, 10, 36), paint("#3a3560"), [at[0], at[1], at[2] + 0.02], parent);
  return [0.09, 0.14].map((length, i) => {
    const hand = new THREE.Group();
    bar([0, 0, 0], [0, length, 0], i ? 0.007 : 0.01, paint("#3a3560"), hand);
    hand.position.set(at[0], at[1], at[2] + 0.04);
    parent.add(hand);
    return hand;
  });
}

function school(onDraw: Draw): World {
  const root = room("#ffe9bf", "#c99a6b", "#f3b46b");
  const wood = paint("#b87442"),
    white = paint("#fffaf0");
  // Blackboard with the first Kannada letters.
  box([2.5, 1.2, 0.07], wood, [0.35, 1.88, -1.8], root, 0.03);
  const board = [
    sign("ಅ  ಆ  ಇ  ಈ  ಉ", [2.32, 0.5], { ink: "#fffbe8", back: "#2c6b55" }, onDraw),
    sign("ಕನ್ನಡ ಕಲಿಯೋಣ!", [2.32, 0.52], { ink: "#ffd866", back: "#2c6b55" }, onDraw),
  ];
  board.forEach(({ item }, i) => {
    item.position.set(0.35, 2.14 - i * 0.51, -1.755);
    root.add(item);
  });
  box([1.9, 0.05, 0.12], wood, [0.35, 1.26, -1.72], root, 0.01);
  for (const [x, colour] of [[-0.2, "#ffffff"], [0.05, "#ffd866"], [0.9, "#ff9fb0"]] as const)
    bar([x, 1.3, -1.7], [x + 0.09, 1.3, -1.7], 0.014, paint(colour), root);
  const hands = wallClock(root, [2.15, 2.35, -1.8]);
  // Bunting in bright colours.
  for (let i = 0; i < 17; i++) {
    const x = -3.2 + i * 0.42;
    const flag = mesh(new THREE.ConeGeometry(0.11, 0.2, 3), paint(["#ef6f6c", "#ffca45", "#45c98b", "#5b8def"][i % 4]), [x, 2.92 - Math.sin((i / 16) * Math.PI) * 0.12, -1.74], root);
    flag.rotation.x = Math.PI;
    flag.scale.z = 0.2;
  }
  // Bookshelf.
  const shelf = new THREE.Group();
  for (const y of [0, 0.44, 0.88]) box([1.05, 0.05, 0.3], wood, [0, y, 0], shelf, 0.01);
  for (const x of [-0.52, 0.52]) box([0.05, 0.95, 0.3], wood, [x, 0.44, 0], shelf, 0.01);
  const random = scatter(27);
  for (const y of [0.03, 0.47])
    for (let x = -0.44; x < 0.44; ) {
      const w = 0.05 + random() * 0.04,
        h = 0.24 + random() * 0.1;
      box([w, h, 0.2], paint(["#ef6f6c", "#5b8def", "#45c98b", "#ffca45", "#a78bfa"][Math.floor(random() * 5)]), [x + w / 2, y + h / 2, 0.02], shelf, 0.008);
      x += w + 0.008;
    }
  shelf.position.set(2.25, 0.05, -1.55);
  root.add(shelf);
  plant(shelf, [-0.25, 0.9, 0], "#ea7957");
  // Teacher's desk: globe, books, apple and pencils.
  const desk = new THREE.Group();
  box([3.3, 0.09, 0.95], wood, [0, 0.78, 0], desk, 0.03);
  box([3.1, 0.74, 0.06], paint("#d99a5e"), [0, 0.38, 0.36], desk, 0.02);
  const globe = new THREE.Group();
  const earth = drawing(256, 128, (pen) => {
    pen.fillStyle = "#4aa8e0";
    pen.fillRect(0, 0, 256, 128);
    pen.fillStyle = "#5cc27c";
    for (const [x, y, w, h] of [[50, 42, 24, 18], [66, 84, 13, 22], [132, 40, 20, 15], [140, 74, 17, 24], [190, 42, 34, 20], [222, 90, 15, 10]]) {
      pen.beginPath();
      pen.ellipse(x, y, w, h, 0.3, 0, 7);
      pen.fill();
    }
  });
  const ground = ball(0.2, new THREE.MeshStandardMaterial({ map: earth.texture, roughness: 0.6 }), [0, 0.32, 0], globe, 32);
  const ring = mesh(new THREE.TorusGeometry(0.225, 0.012, 8, 36, Math.PI * 1.15), paint("#e9b44c", { metalness: 0.4, roughness: 0.35 }), [0, 0.32, 0], globe);
  ring.rotation.z = -Math.PI / 2 - 0.2;
  mesh(new THREE.CylinderGeometry(0.05, 0.13, 0.08, 24), wood, [0, 0.04, 0], globe);
  globe.position.set(-1.0, 0.825, 0.05);
  desk.add(globe);
  [["#5b8def", 0.42], ["#ef6f6c", 0.38], ["#ffca45", 0.35]].forEach(([colour, w], i) => {
    const book = box([w as number, 0.065, 0.28], paint(colour as string), [0.8, 0.86 + i * 0.067, 0.05], desk, 0.012);
    book.rotation.y = 0.12 - i * 0.14;
  });
  ball([0.075, 0.07, 0.075], paint("#e23b3b", { roughness: 0.4 }), [0.8, 1.095, 0.05], desk);
  bar([0.8, 1.15, 0.05], [0.815, 1.19, 0.05], 0.007, paint("#5a3b22"), desk);
  mesh(new THREE.CylinderGeometry(0.06, 0.055, 0.14, 20), paint("#a78bfa"), [1.25, 0.9, 0.1], desk);
  for (let i = 0; i < 5; i++)
    bar([1.25 + (i - 2) * 0.012, 0.92, 0.1], [1.25 + (i - 2) * 0.035, 1.09, 0.1 + (i % 2) * 0.03], 0.009, paint(["#ffca45", "#ef6f6c", "#45c98b"][i % 3]), desk);
  // Open notebook.
  for (const side of [-1, 1]) {
    const page = box([0.24, 0.014, 0.3], white, [side * 0.12 - 0.1, 0.835, 0.12], desk, 0.004);
    page.rotation.z = side * 0.06;
  }
  desk.position.z = 0.66;
  root.add(desk);
  return {
    root,
    sky: "#ffe9bf",
    sun: { color: "#fff0d0", power: 2.3, from: [-3, 5, 5] },
    fill: { sky: "#fffaf0", ground: "#c99a6b", power: 1.9 },
    tall: [0, 1.31, 2.2, 1.5],
    wide: [0.1, 1.36, 1.72, 2.9],
    spot: [0, 0.06, 0],
    update(time) {
      ground.rotation.y = time * 0.35;
      hands[0].rotation.z = -1.1 - time * 0.002;
      hands[1].rotation.z = -time * 0.05;
    },
  };
}

function clinic(onDraw: Draw): World {
  const root = room("#d5f1ea", "#b9cfd6", "#8fd0c1");
  const white = paint("#ffffff"),
    steel = paint("#cfd8e3", { metalness: 0.5, roughness: 0.3 }),
    teal = paint("#1f8f85");
  const name = sign("ಆರೋಗ್ಯ ಕ್ಲಿನಿಕ್", [1.7, 0.3], { ink: "#ffffff", back: "#1f8f85" }, onDraw);
  box([1.8, 0.38, 0.05], white, [0.1, 2.52, -1.81], root, 0.03);
  name.item.position.set(0.1, 2.52, -1.78);
  root.add(name.item);
  // Eye chart in Kannada letters.
  box([0.66, 0.98, 0.04], white, [1.12, 1.68, -1.81], root, 0.02);
  ["ಅ", "ಕ ರ", "ಮ ನ ಲ", "ಸ ಹ ಯ ವ"].forEach((letters, i) => {
    const size = [0.28, 0.21, 0.155, 0.11][i];
    const row = sign(letters, [0.56, size], { ink: "#20274c", back: "#ffffff" }, onDraw);
    row.item.position.set(1.12, [1.98, 1.72, 1.52, 1.36][i], -1.78);
    root.add(row.item);
  });
  const hands = wallClock(root, [-1.05, 2.3, -1.8]);
  // Medicine shelf.
  const random = scatter(8);
  for (const y of [1.25, 1.7]) {
    box([1.15, 0.045, 0.26], white, [2.3, y, -1.68], root, 0.01);
    for (let i = 0; i < 6; i++) {
      const h = 0.16 + random() * 0.1,
        x = 1.84 + i * 0.185;
      mesh(new THREE.CylinderGeometry(0.055, 0.055, h, 16), paint(["#f4a259", "#5b8def", "#ef6f6c", "#45c98b", "#a78bfa"][Math.floor(random() * 5)], { roughness: 0.4 }), [x, y + 0.02 + h / 2, -1.66], root);
      mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.04, 16), white, [x, y + 0.04 + h, -1.66], root);
    }
  }
  // Examination bed.
  const bed = new THREE.Group();
  box([1.7, 0.14, 0.62], teal, [0, 0.72, 0], bed, 0.05);
  box([0.42, 0.11, 0.5], white, [-0.58, 0.84, 0], bed, 0.05);
  box([1.6, 0.06, 0.5], steel, [0, 0.6, 0], bed, 0.01);
  for (const x of [-0.72, 0.72]) for (const z of [-0.22, 0.22]) bar([x, 0.03, z], [x, 0.58, z], 0.022, steel, bed);
  bed.position.set(-2.0, 0, -1.2);
  root.add(bed);
  // Drip stand.
  const drip = new THREE.Group();
  bar([0, 0.02, 0], [0, 2.0, 0], 0.016, steel, drip);
  bar([-0.13, 2.0, 0], [0.13, 2.0, 0], 0.013, steel, drip);
  for (let i = 0; i < 4; i++) bar([0, 0.05, 0], [Math.cos(i * 1.57) * 0.2, 0.02, Math.sin(i * 1.57) * 0.2], 0.014, steel, drip);
  const bag = box([0.15, 0.24, 0.05], paint("#dff4ff", { transparent: true, opacity: 0.85 }), [0.12, 1.84, 0], drip, 0.02);
  strand([[0.12, 1.72, 0], [0.13, 1.4, 0.03], [0.05, 1.1, 0.04]], 0.006, paint("#9fd4ea"), drip);
  drip.position.set(-1.1, 0, -1.15);
  root.add(drip);
  // Desk: heart monitor, clipboard and a toy heart.
  const desk = new THREE.Group();
  box([3.3, 0.09, 0.95], paint("#f7fbfd"), [0, 0.78, 0], desk, 0.03);
  box([3.1, 0.74, 0.06], teal, [0, 0.38, 0.36], desk, 0.02);
  const monitor = new THREE.Group();
  box([0.66, 0.46, 0.09], paint("#eef3f8"), [0, 0.27, 0], monitor, 0.04);
  let beat = 0;
  const trace = drawing(256, 160, (pen) => {
    pen.fillStyle = "#0f2430";
    pen.fillRect(0, 0, 256, 160);
    pen.strokeStyle = "#5df2a8";
    pen.lineWidth = 5;
    pen.lineJoin = "round";
    pen.beginPath();
    for (let x = 0; x <= 256; x += 4) {
      const at = (x / 86 + beat) % 1;
      const y = at > 0.42 && at < 0.47 ? 14 : at >= 0.47 && at < 0.52 ? -52 : at >= 0.52 && at < 0.57 ? 26 : at > 0.7 && at < 0.8 ? -8 : 0;
      pen.lineTo(x, 88 + y);
    }
    pen.stroke();
    pen.fillStyle = "#ff7c8b";
    pen.font = "800 30px sans-serif";
    pen.fillText("♥ 72", 170, 36);
  });
  mesh(new THREE.PlaneGeometry(0.57, 0.36), new THREE.MeshBasicMaterial({ map: trace.texture }), [0, 0.27, 0.047], monitor).castShadow = false;
  box([0.3, 0.04, 0.2], paint("#c3ced9"), [0, 0.02, 0], monitor, 0.01);
  monitor.position.set(-0.98, 0.825, 0);
  monitor.rotation.y = 0.36;
  desk.add(monitor);
  const board = box([0.3, 0.018, 0.4], paint("#b87442"), [0.55, 0.84, 0.1], desk, 0.006);
  board.rotation.y = -0.2;
  const paper = box([0.26, 0.012, 0.34], white, [0.55, 0.853, 0.11], desk, 0.003);
  paper.rotation.y = -0.2;
  const heart = new THREE.Group();
  const red = paint("#e8415a", { roughness: 0.4 });
  for (const side of [-1, 1]) ball([0.075, 0.075, 0.06], red, [side * 0.05, 0.24, 0], heart);
  const tip = mesh(new THREE.ConeGeometry(0.112, 0.17, 24), red, [0, 0.142, 0], heart);
  tip.rotation.x = Math.PI;
  tip.scale.z = 0.55;
  mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.05, 24), steel, [0, 0.03, 0], heart);
  heart.position.set(1.05, 0.825, 0.12);
  desk.add(heart);
  desk.position.z = 0.66;
  root.add(desk);
  let drawn = 0;
  return {
    root,
    sky: "#d5f1ea",
    sun: { color: "#ffffff", power: 2.1, from: [-3, 5, 5] },
    fill: { sky: "#ffffff", ground: "#9fc4c4", power: 1.9 },
    tall: [0, 1.31, 2.2, 1.5],
    wide: [0.1, 1.36, 1.72, 2.9],
    spot: [0, 0.06, 0],
    update(time) {
      hands[0].rotation.z = -2 - time * 0.002;
      hands[1].rotation.z = -time * 0.05;
      bag.rotation.z = Math.sin(time * 0.9) * 0.03;
      const pulse = Math.max(0, Math.sin(time * 7.5)) ** 6;
      heart.scale.setScalar(1 + pulse * 0.05);
      if (time - drawn > 0.08 || time < drawn) {
        drawn = time;
        beat = (time * 0.6) % 1;
        trace.redraw();
      }
    },
  };
}

export function buildWorld(scenario: number, onDraw: Draw): World {
  const worlds: Record<number, (onDraw: Draw) => World> = {
    1: office,
    2: market,
    4: bus,
    5: school,
    6: clinic,
  };
  return (worlds[scenario] ?? street)(onDraw);
}
