import { ContactShadows, Environment, Lightformer, PresentationControls, useGLTF } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { DecalGeometry } from "three/examples/jsm/geometries/DecalGeometry.js";

const MODEL = "/models/f1-2026.glb";
/** Length the livery cars are scaled to, matching the plain car so the cameras fit both. */
const CAR_LENGTH = 5.1;
const WHEEL_RADIUS = 0.36;

export type CarView = "hero" | "three-quarter" | "side";
/** What is written on the car: all optional, all drawn by us (no team or sponsor artwork). */
export type CarMarkings = { number?: number | null; code?: string | null; team?: string | null };

const VIEWS: Record<CarView, { position: [number, number, number]; fov: number; yaw: number }> = {
  hero: { position: [0, 1.0, 7.1], fov: 26, yaw: -0.42 },
  "three-quarter": { position: [0, 1.5, 7.9], fov: 26, yaw: -0.8 },
  side: { position: [0, 0.9, 9.4], fov: 24, yaw: 0 },
};

/** Text drawn to a transparent canvas, used as a decal on the bodywork. */
function label(text: string, { italic = false, weight = 800, ratio = 2 }: { italic?: boolean; weight?: number; ratio?: number } = {}) {
  const h = 256;
  const w = Math.round(h * ratio);
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;
  let size = 210;
  const font = () => `${italic ? "italic " : ""}${weight} ${size}px "Inter Tight", "Inter", system-ui, sans-serif`;
  g.font = font();
  while (g.measureText(text).width > w * 0.92 && size > 40) {
    size -= 8;
    g.font = font();
  }
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = "#f4f4f5";
  g.fillText(text, w / 2, h / 2 + size * 0.04);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** The start-gantry mark: five lights in a row. */
function lightsMark() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 128;
  const g = c.getContext("2d")!;
  g.fillStyle = "#ff2b22";
  for (let i = 0; i < 5; i++) {
    g.beginPath();
    g.arc(64 + i * 96, 64, 34, 0, Math.PI * 2);
    g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Paint the model, find its wheels and stick the markings onto the bodywork. */
function useCar(accent: string, markings: CarMarkings) {
  const { scene } = useGLTF(MODEL, false, true);
  const { number, code, team } = markings;
  return useMemo(() => {
    const car = scene.clone(true);
    const paint = new THREE.MeshPhysicalMaterial({ color: accent, metalness: 0.55, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.1 });
    const carbon = new THREE.MeshStandardMaterial({ color: "#0b0b0d", metalness: 0.5, roughness: 0.42 });
    const tyre = new THREE.MeshStandardMaterial({ color: "#060606", metalness: 0.1, roughness: 0.8 });
    const metal = new THREE.MeshStandardMaterial({ color: "#55575c", metalness: 1, roughness: 0.35 });
    const wheels: THREE.Object3D[] = [];
    const painted: THREE.Mesh[] = [];
    car.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      const part = mesh.name;
      if (/wheel/.test(part)) {
        mesh.material = tyre;
        wheels.push(mesh);
      } else if (/suspension|exhaust/.test(part)) mesh.material = metal;
      else if (/floor|halo|front-wing/.test(part)) mesh.material = carbon;
      else {
        mesh.material = paint;
        painted.push(mesh);
      }
    });

    // Sit the car on the floor, centred, inside a root group the decals share.
    const root = new THREE.Group();
    root.add(car);
    const box = new THREE.Box3().setFromObject(car);
    const c = box.getCenter(new THREE.Vector3());
    car.position.set(-c.x, -box.min.y, -c.z);
    root.updateMatrixWorld(true);

    const ray = new THREE.Raycaster();
    const stick = (map: THREE.Texture, from: THREE.Vector3, dir: THREE.Vector3, size: [number, number], roll = 0) => {
      ray.set(from, dir);
      const hit = ray.intersectObjects(painted, false)[0];
      if (!hit?.face) return;
      // Project straight along the ray, so text stays level whatever the surface does.
      const aim = new THREE.Object3D();
      aim.position.copy(hit.point);
      aim.lookAt(hit.point.clone().sub(dir));
      aim.rotateZ(roll);
      const material = new THREE.MeshStandardMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, roughness: 0.4 });
      // Lettering can span several body panels, so it is projected onto each of them.
      for (const mesh of painted) {
        const geometry = new DecalGeometry(mesh, hit.point, aim.rotation, new THREE.Vector3(size[0], size[1], 0.9));
        if (geometry.attributes.position?.count) root.add(new THREE.Mesh(geometry, material));
      }
    };

    const left = new THREE.Vector3(0, 0, -1);
    const right = new THREE.Vector3(0, 0, 1);
    const down = new THREE.Vector3(0, -1, 0);
    if (number != null) {
      const n = label(String(number), { italic: true, ratio: 1.4 });
      stick(n, new THREE.Vector3(1.05, 0.72, 4), left, [0.7, 0.5]);
      stick(n, new THREE.Vector3(1.05, 0.72, -4), right, [0.7, 0.5]);
      stick(n, new THREE.Vector3(-1.75, 4, 0), down, [0.36, 0.26], -Math.PI / 2);
    }
    const side = team ?? code;
    if (side) {
      const t = label(side.toUpperCase(), { weight: 700, ratio: 4 });
      stick(t, new THREE.Vector3(0.3, 0.46, 4), left, [0.95, 0.24]);
      stick(t, new THREE.Vector3(0.3, 0.46, -4), right, [0.95, 0.24]);
    }
    if (code && team) {
      const t = label(code.toUpperCase(), { weight: 700, ratio: 2.4 });
      stick(t, new THREE.Vector3(-0.75, 4, 0), down, [0.4, 0.17], -Math.PI / 2);
    }
    if (number == null && !side) {
      const m = lightsMark();
      stick(m, new THREE.Vector3(0.75, 0.6, 4), left, [1, 0.25]);
      stick(m, new THREE.Vector3(0.75, 0.6, -4), right, [1, 0.25]);
    }
    return { root, wheels };
  }, [scene, accent, number, code, team]);
}

/** A team's own car with its real livery: only centred, turned nose-left and scaled. */
function useLiveryCar(src: string) {
  const { scene } = useGLTF(src, false, true);
  return useMemo(() => {
    const car = scene.clone(true);
    car.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (mesh.isMesh) mesh.frustumCulled = false;
    });
    const root = new THREE.Group();
    const turn = new THREE.Group();
    turn.add(car);
    root.add(turn);
    // Point the long side along x with the nose to -x, as the plain car is.
    let box = new THREE.Box3().setFromObject(car);
    let size = box.getSize(new THREE.Vector3());
    if (size.z > size.x) turn.rotation.y = Math.PI / 2;
    turn.updateMatrixWorld(true);
    box = new THREE.Box3().setFromObject(turn);
    size = box.getSize(new THREE.Vector3());
    const s = CAR_LENGTH / size.x;
    turn.scale.setScalar(s);
    turn.updateMatrixWorld(true);
    box = new THREE.Box3().setFromObject(turn);
    const c = box.getCenter(new THREE.Vector3());
    turn.position.set(-c.x, -box.min.y, -c.z);
    return { root, wheels: [] as THREE.Object3D[] };
  }, [scene]);
}

const easeOut = (t: number) => 1 - Math.pow(1 - t, 4);
const DRIVE_IN = 2.6;
const DISTANCE = 15;

function PlainCar(props: { accent: string; yaw: number; drift: boolean; entrance: boolean; markings: CarMarkings }) {
  const car = useCar(props.accent, props.markings);
  return <Moving {...props} car={car} />;
}

function LiveryCar({ src, flip = true, ...props }: { src: string; flip?: boolean; yaw: number; drift: boolean; entrance: boolean }) {
  const car = useLiveryCar(src);
  return <Moving {...props} yaw={props.yaw + (flip ? Math.PI : 0)} car={car} />;
}

function Moving({
  car: { root, wheels },
  yaw,
  drift,
  entrance,
}: {
  car: { root: THREE.Object3D; wheels: THREE.Object3D[] };
  yaw: number;
  drift: boolean;
  entrance: boolean;
}) {
  const turn = useRef<THREE.Group>(null);
  const travel = useRef<THREE.Group>(null);
  const started = useRef<number | null>(null);
  useFrame(({ clock }) => {
    if (!turn.current || !travel.current || !drift) return;
    const now = clock.elapsedTime;
    if (started.current == null) started.current = now;
    const t = entrance ? Math.min(1, (now - started.current) / DRIVE_IN) : 1;
    // The car drives in nose first (its nose points to -x), braking to a stop at the centre.
    const x = (1 - easeOut(t)) * DISTANCE;
    travel.current.position.x = x;
    for (const w of wheels) w.rotation.z = -x / WHEEL_RADIUS;
    turn.current.rotation.y = yaw + (t >= 1 ? Math.sin((now - started.current - DRIVE_IN) * 0.25) * 0.14 : 0);
  });
  return (
    <group ref={turn} rotation-y={yaw}>
      <group ref={travel} position-x={entrance && drift ? DISTANCE : 0}>
        <primitive object={root} />
      </group>
    </group>
  );
}

/** On a narrow canvas the camera backs away so the whole car stays in frame. */
function Fit({ view }: { view: CarView }) {
  const { camera, size, invalidate } = useThree();
  useEffect(() => {
    const [x, y, z] = VIEWS[view].position;
    const k = Math.max(1, 1.9 / (size.width / size.height));
    camera.position.set(x, y * k, z * k);
    camera.lookAt(0, 0.55, 0);
    invalidate();
  }, [camera, size, view, invalidate]);
  return null;
}

/** A night studio built from light strips, so nothing is fetched from a CDN. */
export function Studio() {
  return (
    <>
      <ambientLight intensity={0.15} />
      <spotLight position={[4, 7, 5]} angle={0.5} penumbra={1} intensity={60} />
      <Environment resolution={256} frames={1}>
        <color attach="background" args={["#020203"]} />
        <Lightformer form="rect" intensity={6} position={[0, 5, 0]} rotation-x={Math.PI / 2} scale={[12, 1.6, 1]} />
        <Lightformer form="rect" intensity={3} position={[0, 5, -3]} rotation-x={Math.PI / 2} scale={[10, 0.5, 1]} />
        <Lightformer form="rect" intensity={2.2} position={[-7, 1.5, 2]} rotation-y={Math.PI / 2} scale={[8, 0.7, 1]} />
        <Lightformer form="rect" intensity={1.6} position={[7, 1.2, -2]} rotation-y={-Math.PI / 2} scale={[8, 0.5, 1]} />
        <Lightformer form="ring" color="#ff2b22" intensity={5} position={[6, 0.6, -4]} scale={2} />
      </Environment>
    </>
  );
}

export default function CarStage({
  accent,
  view,
  active,
  drift,
  entrance = false,
  markings = {},
  src,
}: {
  accent: string;
  view: CarView;
  active: boolean;
  drift: boolean;
  entrance?: boolean;
  markings?: CarMarkings;
  /** A team's own car model; without it the plain car is painted in `accent`. */
  src?: string | null;
}) {
  const v = VIEWS[view];
  return (
    <Canvas
      dpr={[1, 1.75]}
      frameloop={active && drift ? "always" : "demand"}
      camera={{ position: v.position, fov: v.fov }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      onCreated={({ camera }) => camera.lookAt(0, 0.55, 0)}
    >
      <Fit view={view} />
      <Studio />
      <PresentationControls global={false} cursor snap polar={[0, 0]} azimuth={[-Math.PI, Math.PI]} speed={1.4}>
        {src ? (
          <LiveryCar src={src} yaw={v.yaw} drift={drift} entrance={entrance} />
        ) : (
          <PlainCar accent={accent} yaw={v.yaw} drift={drift} entrance={entrance} markings={markings} />
        )}
      </PresentationControls>
      <ContactShadows position={[0, 0.001, 0]} opacity={0.85} scale={entrance ? 40 : 14} blur={2.4} far={3} resolution={512} frames={drift ? Infinity : 1} />
    </Canvas>
  );
}

useGLTF.preload(MODEL, false, true);
