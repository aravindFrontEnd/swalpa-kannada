import * as THREE from "three";
import type { DriverStyle } from "../ride";
import type { Face } from "../faces";
import {
  ball,
  bar,
  box,
  drawing,
  ease,
  mesh,
  paint,
  scatter,
  slab,
  strand,
  type Point,
} from "./kit";

export type Who = "Ravi" | "Manju" | "Nisha" | "Lakshmi" | "Prakash" | "Kavya" | "Dr. Arun";
export type Mood = "idle" | "listening" | "thinking";
const looks: Record<Who, { skin: string; top: string; legs: string }> = {
  Ravi: { skin: "#b4602f", top: "#b98d3f", legs: "#5b4a36" },
  Manju: { skin: "#96502c", top: "#86dfae", legs: "#364266" },
  Nisha: { skin: "#ca774d", top: "#6355bc", legs: "#2c2b52" },
  Lakshmi: { skin: "#a95839", top: "#067f70", legs: "#dd4f66" },
  Prakash: { skin: "#a8592f", top: "#b9915a", legs: "#7c6040" },
  Kavya: { skin: "#c07a4e", top: "#e0a02f", legs: "#2f62b8" },
  "Dr. Arun": { skin: "#b06a40", top: "#f3f6fb", legs: "#33415f" },
};
const ink = "#1d1a2b";

type Pose = {
  /** Mouth corners: 1 is a full smile, -1 a full frown. */
  curve: number;
  /** Lifts one mouth corner, for a smirk. */
  skew: number;
  /** Shows an open mouth without speech, 0 to 1. */
  grin: number;
  wide: number;
  /** Raise and slope of the left and right brow. Positive slope is a scowl. */
  brows: [left: number, right: number, slope: number, uneven: number];
  /** 1 is normal, lower squints, higher stares. */
  eyes: number;
  /** Sideways glance. */
  glance: number;
  tilt: number;
  nod: number;
  red: number;
  blush: number;
  shake: number;
};
const calm: Pose = {
  curve: 1, skew: 0, grin: 0, wide: 1, brows: [0, 0, 0, 0], eyes: 1,
  glance: 0, tilt: 0, nod: 0, red: 0, blush: 0, shake: 0,
};
const poses: Record<Face, Pose> = {
  smiling: { ...calm, curve: 1.75, wide: 1.12, brows: [0.012, 0.012, -0.22, 0], eyes: 0.9, blush: 0.6 },
  laughing: { ...calm, curve: 2, grin: 1, wide: 1.25, brows: [0.034, 0.034, -0.3, 0], eyes: 0.2, blush: 1, nod: -0.13, shake: 1 },
  confused: { ...calm, curve: -0.5, skew: 0.32, wide: 0.72, brows: [-0.014, 0.046, 0.05, 0.3], eyes: 1.06, glance: 0.5, tilt: 0.24 },
  surprised: { ...calm, curve: 0.2, grin: 0.75, wide: 0.6, brows: [0.052, 0.052, -0.15, 0], eyes: 1.28, nod: -0.06 },
  sorry: { ...calm, curve: -1.1, wide: 0.85, brows: [0.014, 0.014, -0.55, 0], eyes: 0.86, tilt: 0.12, nod: 0.1 },
  sly: { ...calm, curve: 1.15, skew: 0.34, brows: [-0.026, 0.036, 0.16, 0.26], eyes: 0.6, glance: -0.8, tilt: -0.13, nod: 0.05 },
  stern: { ...calm, curve: -0.55, wide: 0.86, brows: [-0.024, -0.024, 0.3, 0], eyes: 0.84, nod: 0.03 },
  angry: { ...calm, curve: -1.6, wide: 1.05, brows: [-0.034, -0.034, 0.5, 0], eyes: 0.72, nod: 0.08, red: 1 },
};
const angryRed = new THREE.Color("#d5200f");

export class Person {
  root = new THREE.Group();
  private body = new THREE.Group();
  private head = new THREE.Group();
  private arms: { shoulder: THREE.Group; elbow: THREE.Group }[] = [];
  private legs: THREE.Group[] = [];
  private eyes: THREE.Group[] = [];
  private lids: THREE.Mesh[] = [];
  private brows: THREE.Mesh[] = [];
  private whites: THREE.Group[] = [];
  private merry: THREE.Mesh[] = [];
  private bearded: boolean;
  private cheeks: THREE.MeshStandardMaterial;
  private skin: { material: THREE.MeshStandardMaterial; from: THREE.Color }[] = [];
  private puzzled: THREE.Sprite;
  private now: Pose = { ...calm, brows: [0, 0, 0, 0] };
  private face: Face = "smiling";
  private since = 0;
  private smile: THREE.Mesh;
  private mouth = new THREE.Group();
  private open = 0;
  private talk = 0;
  private sit = 0;
  private waving = 0;
  private nextBlink = 2;
  private posture = { lean: 0, tilt: 0, turn: 0, nod: 0, look: 0 };
  sitting = false;

  constructor(readonly who: Who) {
    this.bearded = who === "Ravi" || who === "Prakash";
    const look = looks[who];
    const skin = paint(look.skin, { roughness: 0.65 }),
      top = paint(look.top),
      cloth = paint(look.legs),
      hair = paint(ink, { roughness: 0.5 });
    this.root.add(this.body);

    for (const side of [-1, 1]) {
      const leg = new THREE.Group();
      leg.position.set(side * 0.115, 0.68, 0);
      bar([0, -0.05, 0], [0, -0.55, 0], 0.095, cloth, leg);
      box([0.16, 0.1, 0.28], paint("#2b2436"), [0, -0.63, 0.05], leg, 0.05);
      this.root.add(leg);
      this.legs.push(leg);
    }
    // Lathe profile from hem to collar, flattened front to back.
    const torso = mesh(
      new THREE.LatheGeometry(
        [
          [0, 0],
          [0.225, 0],
          [0.24, 0.05],
          [0.235, 0.25],
          [0.255, 0.42],
          [0.235, 0.53],
          [0.15, 0.6],
          [0.09, 0.63],
        ].map(([x, y]) => new THREE.Vector2(x, y)),
        28,
      ),
      top,
      [0, 0.62, 0],
      this.body,
    );
    torso.scale.z = 0.74;
    bar([0, 1.2, 0], [0, 1.32, 0], 0.075, skin, this.body);

    for (const side of [-1, 1]) {
      const shoulder = new THREE.Group(),
        elbow = new THREE.Group();
      shoulder.position.set(side * 0.255, 1.12, 0);
      ball(0.092, top, [0, 0, 0], shoulder);
      bar([0, 0, 0], [0, -0.2, 0], 0.076, top, shoulder);
      elbow.position.y = -0.25;
      bar([0, 0, 0], [0, -0.2, 0], 0.056, skin, elbow);
      ball([0.066, 0.078, 0.06], skin, [0, -0.27, 0], elbow);
      ball(0.028, skin, [-side * 0.05, -0.245, 0.035], elbow, 10);
      shoulder.add(elbow);
      this.body.add(shoulder);
      this.arms.push({ shoulder, elbow });
    }

    this.head.position.y = 1.29;
    this.body.add(this.head);
    // The face reddens on its own, not the arms and neck.
    const face = paint(look.skin, { roughness: 0.65 }),
      nose = paint(new THREE.Color(look.skin).multiplyScalar(1.12), {
        roughness: 0.55,
      });
    this.skin = [face, nose].map((material) => ({
      material,
      from: material.color.clone(),
    }));
    this.cheeks = paint("#f0584f", { transparent: true, opacity: 0, depthWrite: false });
    ball([0.285, 0.31, 0.265], face, [0, 0.27, 0], this.head, 36);
    ball([0.2, 0.14, 0.165], face, [0, 0.11, 0.015], this.head, 24);
    for (const side of [-1, 1]) {
      const cheek = ball([0.052, 0.036, 0.012], this.cheeks, [side * 0.17, 0.2, 0.207], this.head);
      cheek.rotation.y = side * 0.62;
      cheek.castShadow = false;
    }
    for (const side of [-1, 1])
      ball([0.045, 0.075, 0.05], face, [side * 0.285, 0.25, 0], this.head);
    ball(
      [0.056, 0.047, 0.05],
      nose,
      [0, 0.215, 0.272],
      this.head,
    );
    for (const side of [-1, 1]) {
      const eye = new THREE.Group();
      eye.position.set(side * 0.1, 0.305, 0.222);
      eye.rotation.y = side * 0.32;
      ball([0.053, 0.06, 0.03], paint("#fffdf6", { roughness: 0.3 }), [0, 0, 0], eye);
      const pupil = new THREE.Group();
      ball([0.031, 0.037, 0.016], paint("#1a1420", { roughness: 0.2 }), [0, 0, 0.023], pupil);
      ball(0.009, new THREE.MeshBasicMaterial({ color: "#fff" }), [0.01, 0.014, 0.038], pupil, 8);
      eye.add(pupil);
      this.head.add(eye);
      this.eyes.push(pupil);
      const white = new THREE.Group();
      white.add(...eye.children);
      eye.add(white);
      this.whites.push(white);
      // Eyes curve upwards in a real laugh.
      const arc = strand(
        [
          [-0.05, -0.016, 0.018],
          [0, 0.026, 0.034],
          [0.05, -0.016, 0.018],
        ],
        0.0105,
        hair,
        eye,
      );
      arc.visible = false;
      this.merry.push(arc);
      const lid = ball([0.058, 0.064, 0.04], face, [0, 0, 0.004], eye);
      lid.visible = false;
      this.lids.push(lid);
      const brow = strand(
        [
          [-0.055, -0.008, 0],
          [0, 0.014, 0.012],
          [0.055, -0.008, 0],
        ],
        who === "Nisha" || who === "Lakshmi" || who === "Kavya" ? 0.009 : 0.015,
        hair,
        this.head,
      );
      brow.position.set(side * 0.102, 0.4, 0.232);
      brow.rotation.y = side * 0.35;
      this.brows.push(brow);
    }
    const lip = paint("#5d2422");
    this.smile = strand(
      [
        [-0.068, 0.022, -0.012],
        [-0.034, -0.002, 0.006],
        [0, -0.009, 0.012],
        [0.034, -0.002, 0.006],
        [0.068, 0.022, -0.012],
      ],
      0.009,
      lip,
      this.head,
    );
    this.smile.position.set(0, 0.118, 0.236);
    this.mouth.position.set(0, 0.128, 0.226);
    ball([0.075, 0.06, 0.022], paint("#4a1420"), [0, -0.022, 0.006], this.mouth);
    box([0.1, 0.024, 0.014], paint("#fffaf0"), [0, 0.012, 0.024], this.mouth, 0.007);
    ball([0.042, 0.022, 0.012], paint("#d95f63"), [0, -0.052, 0.02], this.mouth);
    this.mouth.visible = false;
    this.head.add(this.mouth);
    const { texture } = drawing(128, 128, (pen) => {
      pen.font = '800 112px "Baloo 2", sans-serif';
      pen.textAlign = "center";
      pen.textBaseline = "middle";
      pen.lineWidth = 14;
      pen.lineJoin = "round";
      pen.strokeStyle = "#33265c";
      pen.fillStyle = "#ffd043";
      pen.strokeText("?", 64, 68);
      pen.fillText("?", 64, 68);
    });
    this.puzzled = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: texture, transparent: true, opacity: 0, toneMapped: false }),
    );
    this.puzzled.scale.setScalar(0.24);
    this.head.add(this.puzzled);

    if (who === "Ravi" || who === "Manju" || who === "Prakash") {
      this.shirtDetails(look.top, skin);
      if (who !== "Manju") this.moustache(hair, who === "Ravi" ? 1 : 0.74);
    }
    if (who === "Ravi" || who === "Prakash") this.sweptHair(hair, who === "Ravi");
    if (who === "Manju") this.curls(hair);
    if (who === "Manju" || who === "Nisha" || who === "Kavya") this.glasses();
    if (who === "Nisha") this.nisha(hair);
    if (who === "Lakshmi") this.lakshmi(hair, "#dd4f66", true);
    if (who === "Kavya") this.lakshmi(hair, "#2f62b8", false);
    if (who === "Dr. Arun") this.doctor(hair);
    if (who === "Prakash") this.conductor();
  }

  private scalp(material: THREE.Material, tilt: number, cover = 0.52) {
    // Tilt inside a scaled group, so the cap keeps the shape of the head.
    const skull = new THREE.Group();
    skull.position.set(0, 0.275, -0.006);
    skull.scale.set(0.3, 0.327, 0.281);
    this.head.add(skull);
    const cap = mesh(
      new THREE.SphereGeometry(1, 32, 20, 0, Math.PI * 2, 0, Math.PI * cover),
      material,
      [0, 0, 0],
      skull,
    );
    cap.rotation.x = tilt;
  }
  private sweptHair(material: THREE.Material, big: boolean) {
    this.scalp(material, -0.68);
    const lift = big ? 1 : 0.68;
    for (let i = 0; i < 6; i++) {
      const x = -0.19 + i * 0.075;
      const lock = ball(
        [0.075, 0.062 * lift, 0.13],
        material,
        [x, 0.535 - Math.abs(x) * 0.36, 0.125 - Math.abs(x) * 0.24],
        this.head,
      );
      lock.rotation.set(-0.4, 0.5, -0.35 - x);
    }
    if (big)
      for (const side of [-1, 1])
        ball([0.05, 0.11, 0.1], material, [side * 0.27, 0.38, 0.02], this.head);
  }
  private curls(material: THREE.Material) {
    this.scalp(material, -0.66);
    const random = scatter(11);
    const count = 95;
    const curls = new THREE.InstancedMesh(
      new THREE.SphereGeometry(1, 12, 9),
      material,
      count,
    );
    const place = new THREE.Matrix4();
    for (let i = 0; i < count; i++) {
      const y = 1 - (i / count) * 1.1,
        turn = i * 2.39996;
      const ring = Math.sqrt(Math.max(0, 1 - y * y));
      const z = Math.sin(turn) * ring;
      // Leave the face clear.
      const size = z > 0.35 && y < 0.62 ? 0 : 0.048 + random() * 0.022;
      place.makeScale(size, size, size);
      place.setPosition(
        Math.cos(turn) * ring * 0.3,
        0.3 + y * 0.31,
        -0.01 + z * 0.275,
      );
      curls.setMatrixAt(i, place);
    }
    curls.castShadow = true;
    this.head.add(curls);
  }
  private glasses() {
    const frame = paint("#24202f", { roughness: 0.35 });
    for (const side of [-1, 1]) {
      const rim = mesh(
        new THREE.TorusGeometry(0.076, 0.0095, 8, 28),
        frame,
        [side * 0.103, 0.3, 0.27],
        this.head,
      );
      rim.scale.y = 0.86;
      rim.rotation.y = side * 0.24;
      bar(
        [side * 0.178, 0.315, 0.245],
        [side * 0.283, 0.3, 0.03],
        0.007,
        frame,
        this.head,
      );
    }
    bar([-0.028, 0.31, 0.283], [0.028, 0.31, 0.283], 0.007, frame, this.head);
  }
  private moustache(material: THREE.Material, size: number) {
    for (const side of [-1, 1]) {
      const half = slab(
        (
          [
            [0, 0.022],
            [0.045, 0.026],
            [0.09, 0.004],
            [0.128, 0.018],
            [0.112, -0.022],
            [0.07, -0.034],
            [0.025, -0.02],
            [0, -0.008],
          ] as [number, number][]
        ).map(([x, y]) => [x * side * size, y * size]),
        0.03,
        material,
        this.head,
        0.012,
      );
      half.position.set(0, 0.166, 0.262);
      half.rotation.y = side * 0.4;
    }
  }
  private shirtDetails(colour: string, skin: THREE.Material) {
    const dark = paint(new THREE.Color(colour).multiplyScalar(0.8));
    const chest = ball([0.062, 0.085, 0.03], skin, [0, 1.185, 0.098], this.body);
    chest.rotation.x = -0.75;
    for (const side of [-1, 1]) {
      const flap = box(
        [0.1, 0.15, 0.022],
        dark,
        [side * 0.077, 1.19, 0.118],
        this.body,
        0.01,
      );
      flap.rotation.set(-0.72, side * 0.15, side * 0.5);
    }
    for (let i = 0; i < 4; i++)
      ball([0.012, 0.012, 0.007], paint("#fff4da"), [0, 1.07 - i * 0.1, 0.187 - i * 0.004], this.body, 8);
    box([0.1, 0.1, 0.02], dark, [0.115, 1.0, 0.161], this.body, 0.01).rotation.y =
      0.45;
  }
  private nisha(material: THREE.Material) {
    this.scalp(material, -0.66);
    ball([0.3, 0.36, 0.17], material, [0, 0.17, -0.15], this.head, 28);
    ball([0.24, 0.2, 0.11], material, [0, -0.1, -0.17], this.head);
    for (const side of [-1, 1]) {
      strand(
        [
          [side * -0.02, 0.585, 0.1],
          [side * 0.17, 0.52, 0.175],
          [side * 0.28, 0.35, 0.1],
          [side * 0.3, 0.12, 0.02],
          [side * 0.27, -0.09, 0.03],
        ],
        0.052,
        material,
        this.head,
      );
      ball(0.018, paint("#ffd565", { metalness: 0.4, roughness: 0.3 }), [side * 0.29, 0.165, 0.05], this.head, 10);
      bar([side * 0.085, 1.22, 0.09], [side * 0.02, 0.96, 0.196], 0.009, paint("#fda786"), this.body);
    }
    box([0.115, 0.15, 0.012], paint("#fff9ef"), [0, 0.88, 0.196], this.body, 0.01);
    box([0.06, 0.06, 0.012], paint("#fda786"), [0, 0.9, 0.2], this.body, 0.01);
  }
  /** Sari, bun and gold. Flowers are optional. */
  private lakshmi(material: THREE.Material, cloth: string, garland: boolean) {
    const gold = paint("#ffcf4f", { metalness: 0.45, roughness: 0.35 });
    this.scalp(material, -0.62);
    for (const side of [-1, 1]) {
      const wing = ball(
        [0.17, 0.07, 0.12],
        material,
        [side * 0.13, 0.5, 0.135],
        this.head,
      );
      wing.rotation.set(0.75, 0, side * -0.62);
      ball(0.026, gold, [side * 0.295, 0.17, 0.02], this.head, 12);
    }
    ball(0.15, material, [0, 0.27, -0.32], this.head);
    const flowers = paint("#fff8e8");
    for (let i = 0; garland && i < 13; i++) {
      const turn = (i / 12) * Math.PI;
      ball(0.034, flowers, [Math.cos(turn) * 0.19, 0.29 + Math.sin(turn) * 0.17, -0.25], this.head, 8);
    }
    ball([0.02, 0.02, 0.008], paint("#b3122f"), [0, 0.4, 0.246], this.head, 12);
    ball(0.009, gold, [0.045, 0.21, 0.292], this.head, 8);
    // The sari drapes from the left shoulder to the right hip.
    const sari = paint(cloth),
      drape: Point[] = [
        [0.17, 1.22, -0.05],
        [0.15, 1.2, 0.1],
        [0.04, 1.04, 0.185],
        [-0.1, 0.86, 0.17],
        [-0.2, 0.7, 0.07],
      ];
    for (let i = 0; i < 4; i++) {
      const edge = i === 0;
      strand(
        drape.map(([x, y, z]) => [x + 0.035 - i * 0.036, y - 0.05 + i * 0.026, z + 0.004]),
        edge ? 0.022 : 0.036,
        edge ? gold : sari,
        this.body,
      );
    }
    const skirt = mesh(
      new THREE.CylinderGeometry(0.215, 0.3, 0.68, 26),
      sari,
      [0, 0.38, 0],
      this.body,
    );
    skirt.scale.z = 0.8;
    const necklace = mesh(new THREE.TorusGeometry(0.105, 0.01, 8, 26), gold, [0, 1.19, 0.045], this.body);
    necklace.rotation.x = 1.15;
    for (const arm of this.arms)
      for (const y of [-0.17, -0.195]) {
        const bangle = mesh(new THREE.TorusGeometry(0.06, 0.009, 8, 20), gold, [0, y, 0], arm.elbow);
        bangle.rotation.x = Math.PI / 2;
      }
  }
  private doctor(material: THREE.Material) {
    this.sweptHair(material, false);
    const coat = paint("#ffffff"),
      shirt = paint("#7fb8e6"),
      tube = paint("#2a3350", { roughness: 0.45 }),
      steel = paint("#d6dce6", { metalness: 0.6, roughness: 0.3 });
    // Shirt and tie between the coat lapels.
    ball([0.085, 0.2, 0.03], shirt, [0, 1.08, 0.152], this.body);
    box([0.036, 0.2, 0.014], paint("#c23b55"), [0, 1.05, 0.186], this.body, 0.006);
    for (const side of [-1, 1]) {
      const lapel = box([0.085, 0.27, 0.024], coat, [side * 0.088, 1.08, 0.162], this.body, 0.01);
      lapel.rotation.set(-0.16, side * 0.32, side * -0.2);
    }
    box([0.012, 0.3, 0.008], paint("#c9d2e2"), [0, 0.78, 0.182], this.body, 0);
    box([0.1, 0.09, 0.016], paint("#e4eaf4"), [0.12, 0.96, 0.164], this.body, 0.01).rotation.y = 0.45;
    // Stethoscope around the neck.
    strand(
      [
        [-0.11, 0.9, 0.215],
        [-0.13, 1.08, 0.2],
        [-0.1, 1.23, 0.08],
        [0, 1.26, -0.08],
        [0.1, 1.23, 0.08],
        [0.13, 1.08, 0.2],
        [0.1, 0.94, 0.215],
      ],
      0.013,
      tube,
      this.body,
    );
    const disc = mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.018, 22), steel, [-0.11, 0.875, 0.22], this.body);
    disc.rotation.x = Math.PI / 2;
  }
  private conductor() {
    const leather = paint("#3a2622", { roughness: 0.55 });
    strand(
      [
        [0.17, 1.2, -0.07],
        [0.16, 1.21, 0.07],
        [0.03, 1.0, 0.195],
        [-0.13, 0.8, 0.175],
        [-0.25, 0.68, 0.06],
      ],
      0.016,
      leather,
      this.body,
    );
    box([0.12, 0.23, 0.27], leather, [-0.31, 0.6, 0.05], this.body, 0.04);
    // Ticket machine in the left hand.
    const machine = new THREE.Group();
    box([0.1, 0.17, 0.05], paint("#2d3350"), [0, 0, 0], machine, 0.015);
    box([0.07, 0.05, 0.01], paint("#9df0c4", { emissive: "#4fbf8f", emissiveIntensity: 0.6 }), [0, 0.035, 0.026], machine, 0.004);
    box([0.06, 0.1, 0.004], paint("#fffdf2"), [0, 0.12, 0.01], machine, 0);
    machine.position.set(0, -0.31, 0.055);
    machine.rotation.x = 1.45;
    this.arms[1].elbow.add(machine);
  }

  wave() {
    this.waving = 1.7;
  }

  /** `loud` is 0 to 1 from the voice clip. */
  update(
    time: number,
    dt: number,
    state: { loud: number; talking: boolean; mood: Mood; style: DriverStyle; face: Face },
  ) {
    const { loud, talking, mood, style } = state;
    this.open = ease(this.open, loud, loud > this.open ? 32 : 18, dt);
    this.talk = ease(this.talk, talking ? 1 : 0, 6, dt);
    this.sit = ease(this.sit, this.sitting ? 1 : 0, 7, dt);
    this.waving = Math.max(0, this.waving - dt);

    if (state.face !== this.face) {
      this.face = state.face;
      this.since = time;
    }
    if (talking) this.since = time;
    // Big reactions settle once the line is over.
    const over = time - this.since > 5;
    const shown: Face =
      over && this.face === "laughing"
        ? "smiling"
        : over && this.face === "surprised"
          ? "confused"
          : this.face;
    const pose = poses[shown],
      f = this.now;
    for (const key of Object.keys(calm) as (keyof Pose)[])
      if (key !== "brows") f[key] = ease(f[key], pose[key], 7, dt);
    f.brows = f.brows.map((v, i) => ease(v, pose.brows[i], 9, dt)) as Pose["brows"];

    const giggle = f.shake * Math.abs(Math.sin(time * 11));
    const gape = Math.max(this.open, f.grin * (0.62 + giggle * 0.3));
    const speaking = gape > 0.1;
    this.mouth.visible = speaking;
    this.smile.visible = !speaking;
    this.mouth.scale.set((1.2 - this.open * 0.15) * f.wide, 0.3 + gape * 0.6, 1);
    this.mouth.rotation.z = f.skew * 0.6;
    // A moustache hides the lip, so a frown sits lower and flatter.
    const curve = this.bearded ? Math.max(f.curve, -0.75) : f.curve;
    this.smile.scale.set(f.wide * (this.bearded && curve < 0 ? 0.7 : 1), curve, 1);
    // A frown turns the strand over, so lift it back to the same place.
    this.smile.position.y =
      0.118 + Math.max(0, -curve) * (this.bearded ? -0.022 : 0.018);
    this.smile.rotation.z = f.skew;
    for (const { material, from } of this.skin)
      material.color.copy(from).lerp(angryRed, f.red * (0.62 + Math.sin(time * 3) * 0.06));
    this.cheeks.opacity = f.blush * 0.42;
    const puzzled = (this.puzzled.material as THREE.SpriteMaterial);
    puzzled.opacity = ease(puzzled.opacity, shown === "confused" ? 1 : 0, 8, dt);
    this.puzzled.visible = puzzled.opacity > 0.02;
    this.puzzled.position.set(0.43, 0.46 + Math.sin(time * 2.4) * 0.025, 0.1);

    const p = this.posture;
    const thinking = mood === "thinking",
      listening = mood === "listening";
    p.lean = ease(p.lean, listening ? 0.13 : style === "Rude" ? -0.05 : 0.01, 4, dt);
    p.tilt = ease(p.tilt, listening ? 0.15 : 0, 4, dt);
    p.turn = ease(p.turn, thinking ? 0.3 : 0, 4, dt);
    p.nod = ease(p.nod, thinking ? -0.13 : 0, 4, dt);
    p.look = ease(p.look, thinking ? 1 : 0, 7, dt);

    this.body.rotation.x = p.lean;
    this.body.position.set(0, Math.sin(time * 1.9) * 0.006 + giggle * 0.014, 0);
    this.body.rotation.y = Math.sin(time * 0.55) * 0.035 + this.talk * Math.sin(time * 1.6) * 0.06;
    this.head.rotation.set(
      p.nod + f.nod + giggle * 0.05 + Math.sin(time * 1.1) * 0.02 + this.open * 0.06 + (listening ? Math.max(0, Math.sin(time * 2.6)) * 0.07 : 0),
      p.turn + Math.sin(time * 0.7) * 0.05,
      p.tilt + f.tilt + this.talk * Math.sin(time * 2.3) * 0.045,
    );
    for (const eye of this.eyes)
      eye.position.set(p.look * 0.014 + f.glance * 0.013 * (1 - p.look), p.look * 0.02, 0);
    const merry = f.eyes < 0.4;
    for (const white of this.whites) {
      white.scale.y = f.eyes;
      white.visible = !merry;
    }
    for (const arc of this.merry) arc.visible = merry;

    if (time > this.nextBlink + 0.13)
      this.nextBlink = time + 1.8 + (Math.sin(time * 91) + 1) * 1.6;
    for (const lid of this.lids)
      lid.visible = f.eyes >= 0.4 && time > this.nextBlink;

    this.brows.forEach((brow, i) => {
      const side = i ? 1 : -1;
      const [left, right, slope, uneven] = f.brows;
      brow.position.y = 0.4 + (i ? right : left) + this.open * 0.012 + (listening ? 0.014 : 0);
      brow.rotation.z = side * slope + uneven * (i ? 1 : 0.35);
    });

    const gesture = this.talk;
    const hips =
      shown === "angry" && !talking && !thinking && this.who !== "Prakash";
    this.arms.forEach(({ shoulder, elbow }, i) => {
      const side = i ? 1 : -1;
      const beat = Math.sin(time * (i ? 3.1 : 2.6) + i * 1.8);
      let raise = 0.06 + gesture * (0.3 + beat * 0.16),
        out = side * (0.16 + gesture * 0.12),
        bend = 0.22 + gesture * (0.95 + beat * 0.3);
      if (this.who === "Prakash" && i) {
        raise = 0.25;
        bend = 1.35;
      }
      if (thinking && !i) {
        raise = 0.75;
        out = 0.12;
        bend = 2.15;
      }
      const scratching = shown === "confused" && !thinking && !talking && !i;
      if (scratching) {
        // Scratching the side of the head.
        raise = 0.35;
        out = -1.5;
        bend = 0.1;
      }
      if (hips) {
        // Hands on hips.
        out = side * 0.62;
        bend = 0;
      }
      if (this.sit > 0.5) {
        raise = 0.85 + (i ? 0 : gesture * 0.25);
        bend = 0.55;
        out = side * 0.05;
      }
      const waving = !i && this.waving > 0;
      if (waving) {
        raise = 0;
        out = -2.35;
        bend = 0;
      }
      const inward =
        hips && this.sit < 0.5
          ? -side * 1.35
          : waving
            ? -0.35 + Math.sin(time * 13) * 0.4
            : scratching && this.sit < 0.5
              ? -2.2 + Math.sin(time * 9) * 0.09
              : 0;
      const speed = waving ? 14 : 8;
      shoulder.rotation.x = ease(shoulder.rotation.x, -raise, speed, dt);
      shoulder.rotation.z = ease(shoulder.rotation.z, out, speed, dt);
      elbow.rotation.x = ease(elbow.rotation.x, -bend, speed, dt);
      elbow.rotation.z = ease(elbow.rotation.z, inward, speed, dt);
    });
    for (const leg of this.legs) leg.rotation.x = -this.sit * 1.45;
  }
}
