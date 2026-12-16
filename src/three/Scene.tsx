import { Canvas, useFrame, useLoader, useThree } from '@react-three/fiber';
import { useEffect, useLayoutEffect, useMemo, useRef, MutableRefObject } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { build, GROUPS, Member } from './model';
import { site } from '../data/portfolio';

export type View = { build: number; angle: number; dist: number; x: number };
type Ref = MutableRefObject<View>;
const LIFT = [-5, 10, 17, 27, 8, 22, 36]; // exploded height per group, in assembly order
const { smoothstep, damp, clamp } = THREE.MathUtils;
const local = (p: number, i: number) => clamp((p - i * 0.11) / 0.34, 0, 1);

function iSection() {
  const s = new THREE.Shape();
  [[-0.5, -0.5], [0.5, -0.5], [0.5, -0.3], [0.12, -0.3], [0.12, 0.3], [0.5, 0.3], [0.5, 0.5], [-0.5, 0.5], [-0.5, 0.3], [-0.12, 0.3], [-0.12, -0.3], [-0.5, -0.3]]
    .forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  return new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5);
}

// Members erect one after another, left to right, as the group's progress advances.
function Members({ list, index, view, geo }: { list: Member[]; index: number; view: Ref; geo: THREE.BufferGeometry }) {
  const ref = useRef<THREE.InstancedMesh>(null!);
  const last = useRef(-1);
  const parts = useMemo(() => {
    const m = new THREE.Matrix4(), up = new THREE.Vector3(0, 1, 0);
    return [...list].sort((p, q) => p.a[0] - q.a[0]).map(({ a, b, t }) => {
      const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
      return {
        pos: A.clone().add(B).multiplyScalar(0.5),
        rot: new THREE.Quaternion().setFromRotationMatrix(m.lookAt(A, B, up)),
        size: new THREE.Vector3(t, t, A.distanceTo(B)),
      };
    });
  }, [list]);
  useLayoutEffect(() => { last.current = -1; ref.current.frustumCulled = false; }, [parts]);
  useFrame(() => {
    const p = local(view.current.build, index);
    if (Math.abs(p - last.current) < 0.0005) return;
    last.current = p;
    const m = new THREE.Matrix4(), at = new THREE.Vector3();
    parts.forEach((part, i) => {
      const k = smoothstep(p * 1.6 - (i / parts.length) * 0.6, 0, 1);
      at.copy(part.pos).y += LIFT[index] * (1 - k);
      ref.current.setMatrixAt(i, m.compose(at, part.rot, part.size));
    });
    ref.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={ref} args={[geo, undefined, list.length]}>
      <meshStandardMaterial color="#d3d9de" metalness={0.92} roughness={0.3} />
    </instancedMesh>
  );
}

function Reference({ view }: { view: Ref }) {
  const data = useMemo(build, []);
  const geo = useMemo(iSection, []);
  return (
    <group position={[-3.5, -4, -5]}>
      {GROUPS.map((k, i) => <Members key={k} index={i} list={data[k]} view={view} geo={geo} />)}
    </group>
  );
}

// Real export: top-level nodes whose names contain a group name animate with that group.
function Exported({ url, view }: { url: string; view: Ref }) {
  const { scene } = useLoader(GLTFLoader, url);
  const { nodes, fit, centre } = useMemo(() => {
    const box = new THREE.Box3().setFromObject(scene);
    const size = box.getSize(new THREE.Vector3());
    return {
      nodes: scene.children.map((n) => ({ n, y: n.position.y, i: Math.max(0, GROUPS.findIndex((g) => n.name.toLowerCase().includes(g))) })),
      fit: 65 / Math.max(size.x, size.z),
      centre: box.getCenter(new THREE.Vector3()),
    };
  }, [scene]);
  useFrame(() => nodes.forEach(({ n, y, i }) => (n.position.y = y + (LIFT[i] / fit) * (1 - smoothstep(local(view.current.build, i), 0, 1)))));
  return <group scale={fit}><primitive object={scene} position={[-centre.x, -centre.y, -centre.z]} /></group>;
}

function Rig({ target, view }: { target: Ref; view: Ref }) {
  const { gl, scene } = useThree();
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = env.texture;
    return () => { scene.environment = null; env.dispose(); pmrem.dispose(); };
  }, [gl, scene]);
  useFrame(({ camera, size, pointer }, dt) => {
    const v = view.current, t = target.current;
    (Object.keys(v) as (keyof View)[]).forEach((k) => (v[k] = damp(v[k], t[k], 3.2, dt)));
    const aspect = size.width / size.height;
    const d = v.dist * Math.max(1, 1.3 / aspect);
    const angle = v.angle + pointer.x * 0.05;
    camera.position.set(Math.sin(angle) * d * 0.82, d * 0.5, Math.cos(angle) * d * 0.82);
    camera.lookAt(0, 0, 0);
    (camera as THREE.PerspectiveCamera).setViewOffset(size.width, size.height, aspect > 1 ? -size.width * v.x : 0, aspect > 1 ? 0 : -size.height * 0.18, size.width, size.height);
  });
  return null;
}

export default function Scene({ target }: { target: Ref }) {
  const view = useRef<View>({ ...target.current });
  return (
    <Canvas dpr={[1, 1.5]} camera={{ fov: 36, far: 700 }} eventSource={document.body} eventPrefix="client" aria-hidden>
      <fog attach="fog" args={['#0d1116', 90, 210]} />
      <directionalLight position={[30, 50, 20]} intensity={1.6} />
      <directionalLight position={[-40, 14, -30]} intensity={1.8} color="#f28c28" />
      <directionalLight position={[10, 8, -45]} intensity={1.2} color="#7fb4e8" />
      <gridHelper args={[220, 55, '#39434d', '#1d232a']} position={[0, -4.3, 0]} />
      <Rig target={target} view={view} />
      {site.modelUrl ? <Exported url={site.modelUrl} view={view} /> : <Reference view={view} />}
    </Canvas>
  );
}
