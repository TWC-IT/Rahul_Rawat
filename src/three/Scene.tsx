import { Canvas, useFrame, useLoader, useThree } from '@react-three/fiber';
import { useEffect, useLayoutEffect, useMemo, useRef, MutableRefObject } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { build, Group, GROUPS, Member } from './model';
import { site } from '../data/portfolio';

export type View = { build: number; angle: number; dist: number; x: number };
type Ref = MutableRefObject<View>;

const LIFT = [-6, 12, 18, 28, 10, 24, 36]; // vertical offset per group, in assembly order
const SPREAD_X = [-55, -70, 65, 75, -80, 60, 70]; // horizontal sweep from outside left/right
const SPREAD_Z = [55, -50, 45, -60, 65, 50, -55]; // depth sweep from in front of / behind camera
const { smoothstep, damp, clamp } = THREE.MathUtils;
const local = (p: number, i: number) => clamp((p - i * 0.11) / 0.34, 0, 1);

// 3 on-brand metallic materials (Ch. 7 & 12)
const MATERIAL_MAP: Record<Group, { color: string; metalness: number; roughness: number }> = {
  base: { color: '#58636e', metalness: 0.85, roughness: 0.45 },
  columns: { color: '#d3d9de', metalness: 0.92, roughness: 0.3 },
  primary: { color: '#cfd6dc', metalness: 0.92, roughness: 0.3 },
  secondary: { color: '#b4bec7', metalness: 0.88, roughness: 0.35 },
  bracing: { color: '#6b7785', metalness: 0.85, roughness: 0.4 },
  connections: { color: '#f28c28', metalness: 0.75, roughness: 0.32 },
  roof: { color: '#cfd6dc', metalness: 0.92, roughness: 0.3 },
};

function iSection() {
  const s = new THREE.Shape();
  [
    [-0.5, -0.5], [0.5, -0.5], [0.5, -0.3], [0.12, -0.3], [0.12, 0.3], [0.5, 0.3],
    [0.5, 0.5], [-0.5, 0.5], [-0.5, 0.3], [-0.12, 0.3], [-0.12, -0.3], [-0.5, -0.3],
  ].forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  return new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5);
}

// Cheap, soft radial-gradient blob shadow to ground the structure (Ch. 7)
function GroundShadow() {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;
    const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 128);
    grad.addColorStop(0, 'rgba(0, 0, 0, 0.65)');
    grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.25)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
    return new THREE.CanvasTexture(canvas);
  }, []);

  useEffect(() => () => texture.dispose(), [texture]);

  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -4.25, 0]}>
      <planeGeometry args={[95, 55]} />
      <meshBasicMaterial map={texture} transparent depthWrite={false} />
    </mesh>
  );
}

// Members sweep in from outside the frame and lock into place as progress advances.
function Members({
  group,
  list,
  index,
  view,
  geo,
}: {
  group: Group;
  list: Member[];
  index: number;
  view: Ref;
  geo: THREE.BufferGeometry;
}) {
  const ref = useRef<THREE.InstancedMesh>(null!);
  const last = useRef(-1);
  const mat = MATERIAL_MAP[group];

  const parts = useMemo(() => {
    const m = new THREE.Matrix4();
    const up = new THREE.Vector3(0, 1, 0);
    return [...list]
      .sort((p, q) => p.a[0] - q.a[0])
      .map(({ a, b, t }) => {
        const A = new THREE.Vector3(...a);
        const B = new THREE.Vector3(...b);
        return {
          pos: A.clone().add(B).multiplyScalar(0.5),
          rot: new THREE.Quaternion().setFromRotationMatrix(m.lookAt(A, B, up)),
          size: new THREE.Vector3(t, t, A.distanceTo(B)),
        };
      });
  }, [list]);

  useLayoutEffect(() => {
    last.current = -1;
    ref.current.frustumCulled = false;
  }, [parts]);

  useFrame(() => {
    const p = local(view.current.build, index);
    if (Math.abs(p - last.current) < 0.0005) return;
    last.current = p;
    const m = new THREE.Matrix4();
    const at = new THREE.Vector3();
    const dir = index % 2 === 0 ? 1 : -1;

    parts.forEach((part, i) => {
      const k = smoothstep(p * 1.6 - (i / parts.length) * 0.6, 0, 1);
      const off = 1 - k;
      at.set(
        part.pos.x + SPREAD_X[index] * dir * off,
        part.pos.y + LIFT[index] * off,
        part.pos.z + SPREAD_Z[index] * off
      );
      ref.current.setMatrixAt(i, m.compose(at, part.rot, part.size));
    });
    ref.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={ref} args={[geo, undefined, list.length]}>
      <meshStandardMaterial color={mat.color} metalness={mat.metalness} roughness={mat.roughness} />
    </instancedMesh>
  );
}

function Reference({ view }: { view: Ref }) {
  const data = useMemo(build, []);
  const geo = useMemo(iSection, []);

  // Dispose procedural geometry on unmount (Ch. 10)
  useEffect(() => () => geo.dispose(), [geo]);

  return (
    <group position={[-3.5, -4, -5]}>
      {GROUPS.map((k, i) => (
        <Members key={k} group={k} index={i} list={data[k]} view={view} geo={geo} />
      ))}
    </group>
  );
}

// Real export with Draco compression support (Ch. 6): top-level nodes fly in from outside the frame.
function Exported({ url, view }: { url: string; view: Ref }) {
  const { scene } = useLoader(GLTFLoader, url, (loader) => {
    const draco = new DRACOLoader();
    draco.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.7/');
    loader.setDRACOLoader(draco);
  });

  const { nodes, fit, centre } = useMemo(() => {
    const box = new THREE.Box3().setFromObject(scene);
    const size = box.getSize(new THREE.Vector3());
    return {
      nodes: scene.children.map((n, idx) => {
        const gIdx = GROUPS.findIndex((g) => n.name.toLowerCase().includes(g));
        const i = gIdx >= 0 ? gIdx : idx % GROUPS.length;
        return { n, basePos: n.position.clone(), i };
      }),
      fit: 65 / Math.max(size.x, size.z),
      centre: box.getCenter(new THREE.Vector3()),
    };
  }, [scene]);

  useFrame(() =>
    nodes.forEach(({ n, basePos, i }) => {
      const off = 1 - smoothstep(local(view.current.build, i), 0, 1);
      const dir = i % 2 === 0 ? 1 : -1;
      n.position.set(
        basePos.x + (SPREAD_X[i] * dir * off) / fit,
        basePos.y + (LIFT[i] * off) / fit,
        basePos.z + (SPREAD_Z[i] * off) / fit
      );
    })
  );

  return (
    <group scale={fit}>
      <primitive object={scene} position={[-centre.x, -centre.y, -centre.z]} />
    </group>
  );
}

function Rig({ target, view, still }: { target: Ref; view: Ref; still: boolean }) {
  const { gl, scene } = useThree();
  const smoothPointer = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = env.texture;
    return () => {
      scene.environment = null;
      env.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);

  useFrame(({ camera, size, pointer }, rawDt) => {
    const dt = Math.min(rawDt, 0.1);
    const v = view.current;
    const t = target.current;
    (Object.keys(v) as (keyof View)[]).forEach((k) => (v[k] = damp(v[k], t[k], 3.2, dt)));

    // Smooth 2-axis cursor parallax using damp() (Ch. 5)
    const targetPx = still ? 0 : pointer.x;
    const targetPy = still ? 0 : pointer.y;
    smoothPointer.current.x = damp(smoothPointer.current.x, targetPx, 4, dt);
    smoothPointer.current.y = damp(smoothPointer.current.y, targetPy, 4, dt);

    const aspect = size.width / size.height;
    const d = v.dist * Math.max(1, 0.9 / aspect);
    if (scene.fog instanceof THREE.Fog) {
      scene.fog.near = d * 0.9;
      scene.fog.far = d * 2.4;
    }

    const angle = v.angle + smoothPointer.current.x * 0.18;
    const height = d * 0.5 + smoothPointer.current.y * 4.5;
    camera.position.set(Math.sin(angle) * d * 0.82, height, Math.cos(angle) * d * 0.82);
    camera.lookAt(0, 0, 0);

    (camera as THREE.PerspectiveCamera).setViewOffset(
      size.width,
      size.height,
      aspect > 1 ? -size.width * v.x : 0,
      aspect > 1 ? 0 : size.height * 0.2,
      size.width,
      size.height
    );
  });

  return null;
}

export default function Scene({
  target,
  still,
  onReady,
}: {
  target: Ref;
  still: boolean;
  onReady?: () => void;
}) {
  const view = useRef<View>({ ...target.current });
  const isMobile = typeof window !== 'undefined' && matchMedia('(max-width: 860px)').matches;

  return (
    <Canvas
      dpr={[1, isMobile ? 1.5 : 2]}
      camera={{ fov: 35, near: 0.1, far: 700 }}
      gl={{
        antialias: true,
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.1,
      }}
      onCreated={() => onReady?.()}
      eventSource={document.body}
      eventPrefix="client"
      role="img"
      aria-label="Interactive 3D structural steel frame that assembles as you scroll"
    >
      <fog attach="fog" args={['#0d1116', 90, 210]} />
      {/* One key light + one warm brand rim light (Ch. 7) */}
      <directionalLight position={[30, 50, 20]} intensity={2.0} color="#ffffff" />
      <directionalLight position={[-40, 14, -30]} intensity={1.4} color="#f28c28" />
      <GroundShadow />
      <gridHelper args={[220, 55, '#39434d', '#1d232a']} position={[0, -4.3, 0]} />
      <Rig target={target} view={view} still={still} />
      {site.modelUrl ? <Exported url={site.modelUrl} view={view} /> : <Reference view={view} />}
    </Canvas>
  );
}