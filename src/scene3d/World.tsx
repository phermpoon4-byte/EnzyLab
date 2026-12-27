import { induction } from "../science/malting";
import {
  Canvas,
  useFrame,
  useThree,
  type ThreeEvent,
} from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { useLayoutEffect, useMemo, useRef } from "react";
import * as T from "three";
import { makeBench, studio } from "./bench";
import { kinetics, type snapshot } from "../science/model";

type Reading = ReturnType<typeof snapshot>;
export type Device = "bath" | "uv" | "rack" | "cell";
interface Props {
  thai: boolean;
  data: Reading;
  molecules: boolean;
  reset: number;
  onDevice: (id: Device) => void;
  onReady: () => void;
  onFail: () => void;
}
function Bench({
  data,
  onDevice,
  thai,
}: Pick<Props, "data" | "onDevice" | "thai">) {
  const bench = useMemo(makeBench, []);
  const { scene, invalidate } = useThree();
  useLayoutEffect(() => {
    const env = studio();
    scene.environment = env;
    scene.environmentIntensity = 0.84;
    return () => {
      scene.environment = null;
      env.dispose();
      bench.root.traverse((o) => {
        if (o instanceof T.Mesh) {
          o.geometry.dispose();
          o.material.map?.dispose();
          o.material.dispose();
        }
      });
    };
  }, [scene, bench]);
  useLayoutEffect(() => {
    let current = true;
    function refresh() {
      if (current) {
        bench.update(data, thai);
        invalidate();
      }
    }
    refresh();
    if (thai && !document.fonts.check("700 48px Sarabun", "ก"))
      void document.fonts.load("700 48px Sarabun", "ก").then(refresh);
    return () => {
      current = false;
    };
  }, [data, thai, invalidate, bench]);
  return (
    <primitive
      object={bench.root}
      onClick={(e: ThreeEvent<MouseEvent>) => {
        e.stopPropagation();
        if (e.delta > 5) return;
        let node = e.object;
        while (node.parent && node !== bench.root && !node.userData.device)
          node = node.parent;
        const device: unknown = node.userData.device;
        if (
          device === "rack" ||
          device === "bath" ||
          device === "uv" ||
          device === "cell"
        )
          onDevice(device);
      }}
    />
  );
}

const vec = () =>
  new T.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5);
const palette = [
  "#6352ed",
  "#9076ff",
  "#5941e3",
  "#baa0ff",
  "#ff8446",
  "#03cee6",
].map((color) => new T.Color(color));
function Molecules({ data: d }: { data: Reading }) {
  const geometry = useRef<T.InstancedMesh>(null);
  const particles = useMemo(
    () =>
      Array.from({ length: 320 }, () => ({
        pos: vec().multiply(new T.Vector3(10, 3, 4)),
        vel: vec().normalize(),
        timer: 0,
        bound: -1,
      })),
    [],
  );
  const scratch = useMemo(() => new T.Object3D(), []);
  useFrame((_, dt) => {
    const mesh = geometry.current!;
    const k = kinetics(d, d.active);
    const enzymes = Math.round(
        d.enzyme *
          6 *
          Math.min(2.6, d.assay === "classic" ? 1 : induction(d.ga3)),
      ),
      substrates = Math.round(d.s * 10);
    const n =
      enzymes +
      substrates +
      (d.mode === "None" ? 0 : Math.round(d.inhibitor * 12));
    const delta = Math.min(dt, 0.04);
    const speed = delta * Math.sqrt((273.15 + d.temp) / 310.15);
    let index = 0;
    function paint(
      pos: T.Vector3,
      r: number,
      color: T.Color,
      dx = 0,
      dy = 0,
      dz = 0,
    ) {
      scratch.position.copy(pos);
      scratch.position.x += dx;
      scratch.position.y += dy;
      scratch.position.z += dz;
      scratch.scale.setScalar(r);
      scratch.updateMatrix();
      mesh.setMatrixAt(index, scratch.matrix);
      mesh.setColorAt(index++, color);
    }
    for (let i = 0; i < n; i++) {
      const p = particles[i],
        enzyme = i < enzymes,
        inhib = i >= enzymes + substrates;
      p.timer -= delta;
      if (!enzyme && p.timer > 0 && p.bound >= 0 && p.bound < enzymes) {
        p.pos.copy(particles[p.bound].pos);
        p.pos.x += 0.27;
      } else {
        const released = p.bound >= 0;
        if (released) {
          if (!enzyme && p.bound < enzymes) {
            const center = particles[p.bound].pos;
            // Move toward the interior, past the capture sphere even near a wall.
            p.vel.set(center.x > 0 ? -1 : 1, 0, 0);
            p.pos.copy(center).addScaledVector(p.vel, 0.52);
          }
          p.bound = -1;
        }
        p.pos.addScaledVector(p.vel, speed * (enzyme ? 0.64 : 1.55));
        for (const axis of ["x", "y", "z"] as const) {
          const limit = axis === "x" ? 5.25 : axis === "y" ? 1.86 : 2;
          if (Math.abs(p.pos[axis]) > limit) {
            p.pos[axis] = Math.sign(p.pos[axis]) * limit;
            p.vel[axis] *= -1;
          }
        }
        if (!enzyme && !released)
          for (let j = 0; j < enzymes; j++) {
            const e = particles[j];
            if (e.pos.distanceToSquared(p.pos) > 0.23) continue;
            p.vel.copy(p.pos).sub(e.pos).normalize();
            const probability = inhib
              ? d.mode === "Uncompetitive"
                ? d.s / (2 + d.s)
                : 1
              : (k.ion * d.active * Math.min(1, k.thermal) * 2) / k.km;
            if (e.timer <= 0 && Math.random() < probability) {
              p.bound = j;
              e.timer = p.timer = inhib ? 1.4 : 0.65 / Math.max(0.2, k.thermal);
            }
            break;
          }
      }
      if (enzyme) {
        paint(p.pos, 0.294, palette[0], -0.11);
        paint(p.pos, 0.22, palette[1], 0.055, 0.205);
        paint(p.pos, 0.204, palette[2], 0.08, -0.18);
        paint(p.pos, 0.16, palette[3], -0.21, 0.065, 0.195);
      } else
        paint(p.pos, inhib ? 0.128 : 0.116, inhib ? palette[4] : palette[5]);
    }
    mesh.count = index;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  });
  return (
    <instancedMesh
      ref={geometry}
      args={[undefined, undefined, 460]}
      frustumCulled={false}
    >
      <sphereGeometry args={[1, 18, 12]} />
      <meshStandardMaterial roughness={0.21} />
    </instancedMesh>
  );
}
function Camera({
  molecules,
  reset,
  onReady,
  onFail,
}: Pick<Props, "molecules" | "reset" | "onReady" | "onFail">) {
  const { camera, size, gl, invalidate } = useThree();
  const pending = useRef(true);
  useFrame(() => {
    if (pending.current) {
      pending.current = false;
      requestAnimationFrame(onReady);
    }
  });
  const target = molecules ? 0 : 1.43;
  useLayoutEffect(() => {
    const cam = camera as T.PerspectiveCamera;
    cam.fov = T.MathUtils.radToDeg(
      2 * Math.atan(Math.max(5.5, (13.48 * size.height) / size.width) / 40),
    );
    cam.updateProjectionMatrix();
    invalidate();
  }, [camera, size, invalidate]);
  useLayoutEffect(() => {
    camera.position.set(
      0,
      target + (molecules ? 0 : 6.45),
      molecules ? 20 : 18.93,
    );
    camera.lookAt(0, target, 0);
    invalidate();
  }, [camera, molecules, reset, target, invalidate]);
  useLayoutEffect(() => {
    const el = gl.domElement;
    el.addEventListener("webglcontextlost", onFail);
    return () => el.removeEventListener("webglcontextlost", onFail);
  }, [gl, onFail]);
  return (
    <OrbitControls
      makeDefault
      target={[0, target, 0]}
      enablePan={false}
      minDistance={11}
      maxDistance={26}
      minPolarAngle={molecules ? 0 : 0.48}
      maxPolarAngle={molecules ? Math.PI : 1.47}
    />
  );
}
export default function World(props: Props) {
  return (
    <Canvas
      frameloop={props.molecules ? "always" : "demand"}
      dpr={[1, window.innerWidth < 760 ? 1.25 : 1.8]}
      gl={{ antialias: true, alpha: true, toneMapping: T.NoToneMapping }}
      camera={{ near: 0.1, far: 100 }}
    >
      <Camera {...props} />
      <hemisphereLight
        args={["#ffffff", "#adc8f6", props.molecules ? 1.6 : 0.68]}
      />
      <directionalLight position={[-5, 10, 5]} intensity={1.31} />
      <directionalLight
        position={[5, 3, -5]}
        color="#c2eeff"
        intensity={1.23}
      />
      {props.molecules ? (
        <Molecules data={props.data} />
      ) : (
        <Bench thai={props.thai} data={props.data} onDevice={props.onDevice} />
      )}
    </Canvas>
  );
}
