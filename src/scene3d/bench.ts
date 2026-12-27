import { absorbance, assays, type snapshot } from "../science/model";
import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
type Parent = T.Object3D;
type Paint = T.Material | string;
function surface(w: number, h: number) {
  const el = document.createElement("canvas");
  el.width = w;
  el.height = h;
  const texture = new T.CanvasTexture(el);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  return { ctx: el.getContext("2d")!, texture };
}
export function studio() {
  const { ctx, texture } = surface(1024, 512);
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  ["#ffffff", "#d7e6fb", "#1a2c56", "#fff", "#516284"].forEach((c, i) =>
    g.addColorStop(i / 4, c),
  );
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 12; i++) {
    ctx.fillStyle = i % 3 === 0 ? "#09192e" : "#ffffff";
    ctx.fillRect(i * 85, 95, i % 2 ? 50 : 19, 210);
  }
  texture.mapping = T.EquirectangularReflectionMapping;
  return texture;
}
function material(
  color: string,
  roughness = 0.34,
  metalness = 0.12,
  opacity = 1,
) {
  return new T.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    transparent: opacity < 1,
    opacity,
    depthWrite: opacity === 1,
  });
}
function add<O extends Parent>(
  parent: Parent,
  obj: O,
  x: number,
  y: number,
  z: number,
) {
  parent.add(obj);
  obj.position.set(x, y, z);
  return obj;
}
function group(parent: Parent, x: number, y: number, z: number, rot = 0) {
  const o = add(parent, new T.Group(), x, y, z);
  o.rotation.y = rot;
  return o;
}
function mesh(
  parent: Parent,
  geom: T.BufferGeometry,
  paint: Paint,
  x: number,
  y: number,
  z: number,
) {
  return add(
    parent,
    new T.Mesh(geom, typeof paint === "string" ? material(paint) : paint),
    x,
    y,
    z,
  );
}
function box(
  p: Parent,
  c: Paint,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  r = 0.025,
) {
  return mesh(
    p,
    r ? new RoundedBoxGeometry(w, h, d, 2, r) : new T.BoxGeometry(w, h, d),
    c,
    x,
    y,
    z,
  );
}
function cyl(
  p: Parent,
  c: Paint,
  r: number,
  h: number,
  x: number,
  y: number,
  z: number,
) {
  return mesh(p, new T.CylinderGeometry(r, r, h, 40), c, x, y, z);
}
function screen(
  p: Parent,
  w: number,
  h: number,
  x: number,
  y: number,
  z: number,
  tilt = 0,
) {
  const { texture, ctx } = surface(640, Math.round((640 * h) / w));
  const plane = mesh(
    p,
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({ map: texture }),
    x,
    y,
    z,
  );
  plane.rotation.x = tilt;
  return (draw: (c: CanvasRenderingContext2D) => void) => {
    draw(ctx);
    texture.needsUpdate = true;
  };
}
function shadow(
  p: Parent,
  x: number,
  z: number,
  w: number,
  d: number,
  alpha = 0.7,
) {
  const { ctx, texture } = surface(256, 256);
  const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  [0.95, 0.86, 0.43, 0.08, 0].forEach((a, i) =>
    g.addColorStop(i / 4, "rgba(25,53,91," + a * alpha + ")"),
  );
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  const plane = mesh(
    p,
    new T.PlaneGeometry(w, d),
    new T.MeshBasicMaterial({
      map: texture,
      transparent: true,
      depthWrite: false,
    }),
    x,
    0,
    z,
  );
  plane.rotation.x = -Math.PI / 2;
  plane.renderOrder = -2;
}
export function makeBench() {
  const root = new T.Group();
  const porcelain = material("#edf4fc", 0.3, 0.15),
    metal = material("#c1cbda", 0.16, 0.94),
    dark = material("#1c2f49"),
    trim = material("#344760"),
    blue = material("#1350bf");
  const glass = material("#a5cef5", 0.08, 0.68, 0.32),
    edge = material("#b3c8ee", 0.08, 0.7, 0.85);
  const shine = new T.MeshBasicMaterial({
    color: "white",
    transparent: true,
    opacity: 0.76,
    depthWrite: false,
  });
  const liquids = [
    "#6434e8",
    "#4747fa",
    "#106aff",
    "#00a7ff",
    "#00d9dc",
    "#00daaf",
  ].map((c) => material(c, 0.08, 0.16, 0.96));
  const liquid = material("#008eff", 0.1, 0.15, 0.9);
  const tick = new T.MeshBasicMaterial({ color: "#eefaff" });
  function feet(p: Parent, x: number, z: number) {
    for (const a of [-x, x])
      for (const b of [-z, z]) {
        cyl(p, dark, 0.17, 0.16, a, 0.1, b);
        shadow(p, a, b, 0.99, 0.72);
      }
  }
  function tube(
    p: Parent,
    x: number,
    z: number,
    h: number,
    c: T.Material,
    fill: number,
  ) {
    const t = group(p, x, 0, z);
    box(t, trim, 0.012, h - 0.21, 0.012, -0.189, h / 2 + 0.09, 0, 0);
    box(t, trim, 0.012, h - 0.21, 0.012, 0.189, h / 2 + 0.09, 0, 0);
    cyl(t, glass, 0.192, h - 0.2, 0, h / 2 + 0.1, 0);
    mesh(
      t,
      new T.SphereGeometry(0.192, 24, 16, 0, Math.PI * 2, Math.PI / 2),
      glass,
      0,
      0.2,
      0,
    );
    const lip = mesh(
      t,
      new T.TorusGeometry(0.196, 0.023, 10, 48),
      edge,
      0,
      h,
      0,
    );
    lip.rotation.x = Math.PI / 2;
    cyl(t, c, 0.168, fill - 0.2, 0, fill / 2 + 0.1, 0);
    mesh(
      t,
      new T.SphereGeometry(0.168, 24, 16, 0, Math.PI * 2, Math.PI / 2),
      c,
      0,
      0.2,
      0,
    );
    cyl(t, edge, 0.17, 0.014, 0, fill, 0);
    for (const a of [-0.145, -0.1, 0.155]) {
      const glint = box(
        t,
        shine,
        a === -0.145 ? 0.022 : 0.008,
        h - 0.26,
        0.006,
        a,
        h / 2 + 0.075,
        Math.sqrt(0.193 ** 2 - a * a),
        0,
      );
      glint.renderOrder = 3;
    }
    for (let j = 0; j < 7; j++)
      box(
        t,
        tick,
        j % 3 ? 0.046 : 0.083,
        0.011,
        0.005,
        0.045,
        h - 0.22 - j * 0.15,
        0.19,
        0,
      );
  }
  // Brushed steel rack with bored holders
  const rack = group(root, -3.91, 0, 1.16, 0.36);
  rack.userData.device = "rack";
  shadow(rack, 0, 0, 6.25, 2.76);
  shadow(rack, 0, 0, 5, 1.35);
  box(rack, metal, 3.65, 0.16, 1, 0, 0.13, 0, 0.055);
  for (const x of [-1.732, 1.732]) {
    box(rack, metal, 0.112, 1.43, 0.89, x, 0.86, 0);
    box(rack, trim, 0.065, 0.085, 0.01, x, 1.31, 0.45);
  }
  for (const y of [0.52, 1.46]) {
    const shape = new T.Shape();
    shape.moveTo(-1.82, -0.48);
    shape.lineTo(1.82, -0.48);
    shape.lineTo(1.82, 0.48);
    shape.lineTo(-1.82, 0.48);
    shape.closePath();
    for (let i = 0; i < 6; i++) {
      const hole = new T.Path();
      hole.absarc((i - 2.5) * 0.55, 0, 0.217, 0, 2 * Math.PI, true);
      shape.holes.push(hole);
    }
    mesh(
      rack,
      new T.ExtrudeGeometry(shape, {
        depth: 0.065,
        bevelThickness: 0.014,
        bevelSize: 0.014,
        bevelSegments: 2,
      }),
      metal,
      0,
      y,
      0,
    ).rotation.x = -Math.PI / 2;
  }
  liquids.forEach((c, i) =>
    tube(
      group(rack, 0, 0.2, 0),
      (i - 2.5) * 0.55,
      0,
      2.42,
      c,
      1.86 - 0.085 * i,
    ),
  );
  // Thermostatic bath
  const bath = group(root, -0.85, 0, -1.8, 0.18);
  bath.userData.device = "bath";
  shadow(bath, 0, 0, 7.6, 6);
  feet(bath, 1.42, 1.1);
  box(bath, trim, 3.36, 0.22, 2.78, 0, 0.25, 0, 0.09);
  box(bath, porcelain, 3.55, 1.78, 2.95, 0, 1.16, 0, 0.13);
  box(bath, metal, 3.59, 0.17, 2.99, 0, 2.045, 0, 0.065);
  box(bath, trim, 3.25, 0.062, 2.61, 0, 2.125, 0, 0.03);
  box(bath, "#82d6fa", 3.08, 0.044, 2.45, 0, 2.15, 0);
  for (const x of [-1.66, 1.66]) box(bath, metal, 0.15, 0.25, 2.87, x, 2.2, 0);
  for (const z of [-1.385, 1.385])
    box(bath, metal, 3.45, 0.25, 0.17, 0, 2.2, z);
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * 0.59;
    cyl(bath, metal, 0.239, 0.024, x, 2.175, 0.03);
    const tubeGroup = group(bath, x, 1.46, 0.03);
    tube(tubeGroup, 0, 0, 1.4, liquids[i + 1], 1.1);
    cyl(tubeGroup, i % 2 ? blue : "#2595ef", 0.222, 0.2, 0, 1.43, 0);
  }
  box(bath, dark, 2.83, 0.92, 0.09, 0, 1.18, 1.49, 0.045);
  box(bath, trim, 1.6, 0.61, 0.03, -0.4, 1.18, 1.54);
  const thermometer = screen(bath, 1.49, 0.53, -0.4, 1.18, 1.563);
  for (const [y, txt] of [
    [1.35, "▲"],
    [1.01, "▼"],
  ] as const) {
    box(bath, trim, 0.45, 0.29, 0.025, 0.91, y, 1.54);
    screen(
      bath,
      0.31,
      0.2,
      0.91,
      y,
      1.56,
    )((c) => {
      c.fillStyle = "#344760";
      c.fillRect(0, 0, 640, 420);
      c.fillStyle = "white";
      c.font = "340px Arial";
      c.fillText(txt, 150, 325);
    });
  }
  box(bath, blue, 3.46, 0.098, 2.9, 0, 0.405, 0.033);
  // UV-Vis
  const uv = group(root, 3.55, 0, 0.33, -0.51);
  uv.userData.device = "uv";
  uv.scale.setScalar(0.94);
  shadow(uv, 0, 0, 8, 6.2);
  shadow(uv, 0, 0.26, 6.3, 5.3);
  feet(uv, 1.76, 1.45);
  box(uv, trim, 4.29, 0.42, 3.66, 0, 0.37, 0, 0.165);
  box(uv, porcelain, 4.53, 1.49, 3.85, 0, 1.18, 0, 0.22);
  box(uv, blue, 4.49, 0.104, 3.83, 0, 0.6, 0.012, 0.038);
  box(uv, trim, 4.24, 0.12, 3.44, 0, 1.9, 0, 0.06);
  box(uv, porcelain, 4.49, 0.33, 3.79, 0, 2, 0, 0.15);
  box(uv, dark, 2.22, 0.28, 2.81, -0.96, 2.23, -0.14, 0.127);
  box(uv, trim, 2.09, 0.085, 2.67, -0.96, 2.346, -0.14, 0.041);
  box(uv, dark, 1.19, 0.046, 0.24, -0.96, 2.396, 0.88);
  for (let i = 0; i < 11; i++)
    box(uv, trim, 0.016, 0.56, 0.057, -2.264, 1.26, -1.31 + i * 0.15, 0.007);
  for (let i = 0; i < 12; i++)
    box(uv, trim, 0.015, 0.48, 0.048, 2.264, 1.2, -1.36 + i * 0.135, 0.007);
  for (let i = 0; i < 8; i++)
    box(uv, trim, 0.037, 0.27, 0.012, 0.34 + i * 0.083, 1.06, 1.926, 0.004);
  const panel = group(uv, 1.065, 2.37, 0.18);
  panel.rotation.x = -1.17;
  box(panel, porcelain, 1.97, 2.43, 0.35, 0, 0, -0.12, 0.16);
  box(panel, dark, 1.8, 2.26, 0.116, 0, 0, 0.062, 0.055);
  const display = screen(panel, 1.57, 1.96, 0, 0, 0.123);
  screen(
    uv,
    1.72,
    0.47,
    -0.92,
    1.33,
    1.931,
  )((c) => {
    c.fillStyle = "#c9d3e4";
    c.fillRect(0, 0, 640, 220);
    c.fillStyle = "#243859";
    c.font = "bold 90px Arial";
    c.fillText("UV–VIS", 24, 119);
    c.fillStyle = "#2565de";
    c.fillRect(408, 52, 150, 63);
  });
  cyl(uv, trim, 0.209, 0.063, 1.51, 1.22, 1.93).rotation.x = Math.PI / 2;
  cyl(uv, "#12eed0", 0.126, 0.071, 1.51, 1.22, 1.94).rotation.x = Math.PI / 2;
  // Optical cells
  for (let i = 0; i < 2; i++) {
    const cell = group(root, -0.65 + i * 0.71, 0, 2.39 - i * 0.19, -0.22);
    cell.userData.device = "cell";
    shadow(cell, 0, 0, 1.86, 1.4);
    box(cell, glass, 0.508, 1.38, 0.508, 0, 0.71, 0, 0.014);
    box(cell, i ? liquid : liquids[4], 0.438, 0.89, 0.438, 0, 0.555, 0, 0.014);
    box(cell, edge, 0.49, 0.066, 0.49, 0, 0.065, 0);
    for (const s of [-1, 1]) {
      box(cell, edge, 0.019, 1.38, 0.02, s * 0.25, 0.71, -0.251, 0);
      box(cell, edge, 0.019, 1.38, 0.02, s * 0.25, 0.71, 0.251, 0);
      box(
        cell,
        shine,
        0.018,
        1.33,
        0.012,
        s * 0.222,
        0.71,
        0.255,
        0,
      ).renderOrder = 3;
      box(cell, edge, 0.506, 0.022, 0.024, 0, 1.399, s * 0.242);
      box(cell, edge, 0.024, 0.022, 0.49, s * 0.242, 1.399, 0);
    }
  }
  function update(d: ReturnType<typeof snapshot>, thai: boolean) {
    const { temp, wavelength: nm, od, analyte, assay } = d;
    const { peak, extinction } = assays[assay];
    liquid.color
      .set(assay === "dns" ? "#ffda76" : "#0bd3fc")
      .lerp(
        new T.Color(assay === "dns" ? "#b53008" : "#4012c7"),
        1 - Math.exp(-extinction * analyte),
      );
    thermometer((c) => {
      c.fillStyle = "#071b32";
      c.fillRect(0, 0, 640, 240);
      c.fillStyle = "#82ffe4";
      c.font = "bold 174px monospace";
      c.fillText(temp.toFixed(1), 32, 177);
      c.font = "94px Arial";
      c.fillText("°C", 477, 138);
    });
    display((c) => {
      c.fillStyle = "#0d2b49";
      c.fillRect(0, 0, 640, 820);
      c.fillStyle = "#1257b6";
      c.fillRect(0, 0, 640, 101);
      c.fillStyle = "white";
      c.font = thai ? "700 48px Sarabun" : "bold 49px Arial";
      c.fillText(thai ? "การดูดกลืนแสง" : "ABSORBANCE", 33, 70);
      c.fillStyle = "#7bfef6";
      c.font = "bold 136px monospace";
      c.fillText(od.toFixed(3), 30, 269, 590);
      c.fillStyle = "#e3efff";
      c.font = "58px Arial";
      c.fillText(nm + " nm", 36, 356);
      for (let i = 0; i < 3; i++) {
        c.fillStyle = ["#2185ff", "#22568b", "#22568b"][i];
        c.fillRect(29 + i * 200, 654, 178, 110);
      }
      c.strokeStyle = "#2e6084";
      c.lineWidth = 4;
      for (let i = 0; i < 5; i++) {
        c.beginPath();
        c.moveTo(30, 411 + 49 * i);
        c.lineTo(600, 411 + 49 * i);
        c.stroke();
      }
      c.strokeStyle = "#52f3ed";
      c.lineWidth = 10;
      c.beginPath();
      for (let i = 0; i <= 560; i += 5)
        c.lineTo(
          34 + i,
          610 -
            (190 *
              absorbance(analyte, peak - 125 + (250 * i) / 560, 1, assay)) /
              Math.max(0.5, absorbance(analyte, peak, 1, assay)),
        );
      c.stroke();
    });
  }
  return { root, update };
}
