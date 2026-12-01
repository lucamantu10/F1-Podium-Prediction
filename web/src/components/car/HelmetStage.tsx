import { ContactShadows, PresentationControls, useGLTF } from "@react-three/drei";
import { Canvas, useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { Studio } from "./CarStage";

const MODEL = "/models/helmet.glb";

/**
 * Our own helmet design, painted into the model's texture layout: the team colour,
 * a stripe in the second colour, and the car number on top. The
 * original artwork only decides where the visor is (its near-black pixels stay dark).
 */
function paintHelmet(source: CanvasImageSource & { width: number; height: number }, primary: string, secondary: string, number: number | null) {
  const S = 1024;
  const c = document.createElement("canvas");
  c.width = S;
  c.height = S;
  const g = c.getContext("2d")!;
  g.drawImage(source, 0, 0, S, S);
  const orig = g.getImageData(0, 0, S, S);

  g.fillStyle = primary;
  g.fillRect(0, 0, S, S);
  // Stripes around the shell, above and below the visor opening.
  g.fillStyle = secondary;
  g.fillRect(0, 0.355 * S, S, 0.03 * S);
  g.fillRect(0, 0.06 * S, S, 0.018 * S);
  g.fillStyle = "rgba(255,255,255,0.85)";
  g.fillRect(0, 0.39 * S, S, 0.006 * S);

  // Keep the visor dark: only large near-black areas count, so lettering in old logos does not.
  const B = 32;
  const dark = (i: number) => orig.data[i] * 0.3 + orig.data[i + 1] * 0.59 + orig.data[i + 2] * 0.11 < 28;
  const out = g.getImageData(0, 0, S, S);
  for (let by = 0; by < S / 2; by += B)
    for (let bx = 0; bx < S; bx += B) {
      let n = 0;
      for (let y = by; y < by + B; y += 4) for (let x = bx; x < bx + B; x += 4) n += dark((y * S + x) * 4) ? 1 : 0;
      if (n < (B / 4) * (B / 4) * 0.92) continue;
      for (let y = by; y < by + B; y++)
        for (let x = bx; x < bx + B; x++) {
          const i = (y * S + x) * 4;
          if (!dark(i)) continue;
          out.data[i] = 8;
          out.data[i + 1] = 8;
          out.data[i + 2] = 10;
        }
    }
  g.putImageData(out, 0, 0);

  if (number != null) {
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillStyle = "#f4f4f5";
    g.font = `italic 800 150px "Inter Tight", "Inter", system-ui, sans-serif`;
    g.fillText(String(number), 0.5 * S, 0.12 * S);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.flipY = false;
  t.anisotropy = 8;
  return t;
}

function Helmet({ primary, secondary, number, drift }: { primary: string; secondary: string; number: number | null; drift: boolean }) {
  const { scene } = useGLTF(MODEL, false, true);
  const helmet = useMemo(() => {
    const h = scene.clone(true);
    let map: THREE.Texture | null = null;
    h.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      const old = mesh.material as THREE.MeshStandardMaterial;
      if (!map && old.map?.image) map = paintHelmet(old.map.image as HTMLImageElement, primary, secondary, number);
      mesh.material = new THREE.MeshPhysicalMaterial({ map, roughness: 0.25, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.05, side: THREE.DoubleSide });
    });
    const box = new THREE.Box3().setFromObject(h);
    const size = box.getSize(new THREE.Vector3());
    const s = 2 / Math.max(size.x, size.y, size.z);
    h.scale.setScalar(s);
    const c = new THREE.Box3().setFromObject(h).getCenter(new THREE.Vector3());
    const min = new THREE.Box3().setFromObject(h).min;
    h.position.set(-c.x, -min.y, -c.z);
    return h;
  }, [scene, primary, secondary, number]);
  const spin = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    if (spin.current && drift) spin.current.rotation.y += dt * 0.35;
  });
  return (
    <group ref={spin} rotation-y={-0.6}>
      <primitive object={helmet} />
    </group>
  );
}

export default function HelmetStage(props: { primary: string; secondary: string; number: number | null; code: string | null; active: boolean; drift: boolean }) {
  return (
    <Canvas
      dpr={[1, 1.75]}
      frameloop={props.active && props.drift ? "always" : "demand"}
      camera={{ position: [0, 1.4, 5.2], fov: 30 }}
      gl={{ antialias: true, alpha: true }}
      onCreated={({ camera }) => camera.lookAt(0, 0.9, 0)}
    >
      <Studio />
      <PresentationControls global={false} cursor snap polar={[-0.3, 0.3]} azimuth={[-Math.PI, Math.PI]} speed={1.4}>
        <Helmet {...props} />
      </PresentationControls>
      <ContactShadows position={[0, 0.001, 0]} opacity={0.8} scale={6} blur={2.4} far={2} resolution={512} frames={props.drift ? Infinity : 1} />
    </Canvas>
  );
}

useGLTF.preload(MODEL, false, true);
